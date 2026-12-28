#!/usr/bin/env node
// Receives the frames the game sends in record mode (?record=<set>&post=<origin>) and writes them as
// <out>/<set>/0000.png, 0001.png, ... for make-media.mjs to read.
// Any page open in a browser can send a request to a local port. So the server listens on 127.0.0.1
// only, takes requests only from a page served from this machine, builds every file path from a
// checked set name and a checked frame number, and stops writing at MAX_TOTAL_BYTES.
import { createServer } from 'node:http'
import { mkdirSync, writeFileSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const DEFAULT_PORT = 8766
export const MAX_BODY_BYTES = 8 * 1024 * 1024
export const MAX_INDEX = 9999
// What one start of the server writes at most: about five whole runs at 1280x720.
export const MAX_TOTAL_BYTES = 8 * 1024 ** 3
const DISK_BLOCK = 4096 // a file takes about this much of the disk, however short it is
const SET_NAME = '[a-z0-9-]{1,40}'
const SET = new RegExp(`^${SET_NAME}$`)
const FRAME_ROUTE = new RegExp(`^/frame/(${SET_NAME})/(\\d{1,4})$`)
const DONE_ROUTE = new RegExp(`^/done/(${SET_NAME})$`)
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']
const ROUTES = 'POST /frame/<set>/<index>, POST /done/<set>, GET /status'

const usageError = (message) => Object.assign(new Error(message), { exitCode: 2 })

// A flag without its value, or a mistyped flag, is refused: "--out --port 9000" would otherwise write frames into a folder named "--port".
export function parseArgs(argv) {
  const a = { port: String(DEFAULT_PORT) }
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].startsWith('--') ? argv[i].slice(2) : undefined
    if (name === undefined) throw usageError(`unexpected argument "${argv[i]}"`)
    if (!['out', 'port'].includes(name)) throw usageError(`unknown flag --${name}`)
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw usageError(`--${name} needs a value`)
    a[name] = argv[++i]
  }
  // An empty --out would resolve to the current folder.
  if (!a.out) throw usageError('--out <dir> is required')
  const port = /^\d+$/.test(a.port) ? Number(a.port) : NaN
  if (!(port <= 65535)) throw new Error(`--port must be a whole number from 0 to 65535 (0 takes any free port), got "${a.port}"`)
  return { out: resolve(a.out), port }
}

// The set and the index come out of the patterns above or not at all: a path with "..", "%2e", a
// longer name or a fifth digit matches no route.
export function parseRoute(method, url) {
  if (method === 'OPTIONS') return { kind: 'preflight' }
  const path = String(url).split('?')[0]
  if (method === 'GET' && path === '/status') return { kind: 'status' }
  if (method !== 'POST') return null
  const frame = FRAME_ROUTE.exec(path)
  if (frame) return { kind: 'frame', set: frame[1], index: Number(frame[2]) }
  const done = DONE_ROUTE.exec(path)
  return done ? { kind: 'done', set: done[1] } : null
}

// No Origin header means a tool such as curl, not a page. A page always sends one with a POST.
export function originAllowed(origin) {
  if (origin === undefined) return true
  let url
  try { url = new URL(origin) } catch { return false }
  return ['http:', 'https:'].includes(url.protocol) && LOCAL_HOSTS.includes(url.hostname)
}

// Both builders check their arguments again, so no caller can hand them unchecked request text.
function setDir(out, set) {
  if (typeof set !== 'string' || !SET.test(set)) throw new Error(`"${set}" is not a set name: use 1 to 40 of a-z, 0-9 and "-"`)
  return join(out, set)
}

export function framePath(out, set, index) {
  if (!(Number.isInteger(index) && index >= 0 && index <= MAX_INDEX)) throw new Error(`"${index}" is not a frame number from 0 to ${MAX_INDEX}`)
  return join(setDir(out, set), `${String(index).padStart(4, '0')}.png`)
}

export const donePath = (out, set) => join(setDir(out, set), 'done.json')

export const isPng = (body) => body.length >= PNG_SIGNATURE.length && body.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)

// The body, or null when it is over the limit.
// shortcut: an oversized body is read to its end and dropped, so the 413 always reaches the sender. Cut the connection instead if this ever listens beyond the loopback address.
function readBody(req, limit) {
  return new Promise((done, fail) => {
    let chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) chunks = null
      else chunks.push(chunk)
    })
    req.on('end', () => done(chunks && Buffer.concat(chunks)))
    req.on('error', fail)
  })
}

export function createCaptureServer({ out, log = () => {}, maxTotalBytes = MAX_TOTAL_BYTES }) {
  // set name -> { indexes, done }. A frame that arrives after "done" starts a new recording of that set.
  const sets = new Map()
  let written = 0

  async function handle(req, res) {
    const origin = req.headers.origin
    const allowed = originAllowed(origin)
    // Set before anything can fail: without them the page cannot read the reason of a 500 either.
    if (allowed && origin !== undefined) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
    }
    const send = (status, body) => {
      const text = `${JSON.stringify(body)}\n`
      res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) })
      res.end(text)
    }
    const route = allowed ? parseRoute(req.method, req.url) : null
    if (route?.kind !== 'frame') req.resume()

    if (!allowed) return send(403, { error: 'this origin may not send frames: only a page on localhost, 127.0.0.1 or [::1] may' })
    if (!route) return send(404, { error: `no such route. Routes: ${ROUTES}. A set is 1 to 40 of a-z, 0-9 and "-"; an index is 0 to ${MAX_INDEX}.` })
    if (route.kind === 'preflight') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' })
      return res.end()
    }
    if (route.kind === 'status') {
      return send(200, { sets: Object.fromEntries([...sets].map(([name, s]) => [name, { frames: s.indexes.size, done: s.done }])) })
    }

    const { set } = route
    if (route.kind === 'frame') {
      const body = await readBody(req, MAX_BODY_BYTES)
      if (!body) return send(413, { error: `the body is over ${MAX_BODY_BYTES} bytes` })
      if (!isPng(body)) return send(415, { error: 'the body is not a PNG file' })
      const taken = Math.max(body.length, DISK_BLOCK)
      if (written + taken > maxTotalBytes) return send(507, { error: `this server has written its limit of ${maxTotalBytes} bytes: start it again to record more` })
      const file = framePath(out, set, route.index)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, body)
      written += taken
      const s = sets.get(set) ?? { indexes: new Set(), done: false }
      if (s.done) { s.indexes.clear(); s.done = false }
      sets.set(set, s)
      s.indexes.add(route.index)
      return send(200, { set, index: route.index, bytes: body.length })
    }

    const s = sets.get(set)
    if (!s) return send(409, { error: `no frame of the set ${set} has arrived since this server started` })
    const file = donePath(out, set)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, `${JSON.stringify({ set, frames: s.indexes.size })}\n`)
    s.done = true
    log(`set ${set} done, frames: ${s.indexes.size}`)
    return send(200, { set, frames: s.indexes.size })
  }

  return createServer((req, res) => {
    handle(req, res).catch((e) => {
      if (res.headersSent) return res.destroy()
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(`${JSON.stringify({ error: e.message })}\n`)
    })
  })
}

function main(argv) {
  const { out, port } = parseArgs(argv)
  mkdirSync(out, { recursive: true })
  const server = createCaptureServer({ out, log: console.log })
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `port ${port} is in use: stop the other server or pass another --port` : e.message)
    process.exitCode = 1
  })
  server.listen(port, '127.0.0.1', () => console.log(`capture server on http://127.0.0.1:${server.address().port}, writing to ${out}`))
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) {
    console.error(e.exitCode === 2 ? `${e.message}\nUsage: capture-server.mjs --out <dir> [--port ${DEFAULT_PORT}]` : e.message)
    process.exitCode = e.exitCode ?? 1
  }
}
