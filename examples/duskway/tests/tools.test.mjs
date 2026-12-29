import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { request } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { DEFAULT_PORT, MAX_BODY_BYTES, parseArgs as serverArgs, parseRoute, originAllowed, framePath, donePath, isPng, createCaptureServer } from '../tools/capture-server.mjs'
import { GAP, parseArgs as mediaArgs, clipArgs, gifArgs, holdArgs, sideArgs, sheetArgs, stillArgs, pngSize, sequenceOf, sizeReport, compareSets } from '../tools/make-media.mjs'

// A one-colour PNG, written here so the tests need no picture file. zlib.crc32 only exists from Node 22, hence the table.
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
function tinyPng(width, height, rgb) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bits per channel
  header[9] = 2 // RGB
  const row = Buffer.from([0, ...Array.from({ length: width }, () => rgb).flat()])
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))), chunk('IEND', Buffer.alloc(0))])
}

const usage = (message) => (e) => e.exitCode === 2 && message.test(e.message)
const graphOf = (args) => args[args.indexOf('-filter_complex') + 1]
const inputsOf = (args) => args.flatMap((a, i) => (a === '-i' ? [args[i + 1]] : []))

// ---- capture-server.mjs

test('server options: --out is required, the port is a whole number and a mistyped flag is refused', () => {
  assert.deepEqual(serverArgs(['--out', 'frames']), { out: resolve('frames'), port: DEFAULT_PORT })
  assert.equal(DEFAULT_PORT, 8766)
  assert.deepEqual(serverArgs(['--port', '0', '--out', '/rec']), { out: resolve('/rec'), port: 0 })
  assert.throws(() => serverArgs([]), usage(/--out <dir> is required/))
  assert.throws(() => serverArgs(['--out', '']), usage(/--out <dir> is required/))
  assert.throws(() => serverArgs(['--out']), usage(/--out needs a value/))
  assert.throws(() => serverArgs(['--out', '--port', '9000']), usage(/--out needs a value/))
  assert.throws(() => serverArgs(['--out', 'x', '--prot', '9000']), usage(/unknown flag --prot/))
  assert.throws(() => serverArgs(['--out', 'x', 'extra']), usage(/unexpected argument "extra"/))
  for (const port of ['80.5', '70000', 'abc', '-1', '1e3', ' 80']) {
    assert.throws(() => serverArgs(['--out', 'x', '--port', port]), (e) => e.exitCode === undefined && e.message.includes(`got "${port}"`), port)
  }
})

test('routes: only a checked set name and frame number make a route', () => {
  assert.deepEqual(parseRoute('POST', '/frame/stage-1/7'), { kind: 'frame', set: 'stage-1', index: 7 })
  assert.deepEqual(parseRoute('POST', '/frame/a/0009'), { kind: 'frame', set: 'a', index: 9 })
  assert.deepEqual(parseRoute('POST', '/frame/a/9999?t=1'), { kind: 'frame', set: 'a', index: 9999 })
  assert.deepEqual(parseRoute('POST', `/frame/${'a'.repeat(40)}/0`), { kind: 'frame', set: 'a'.repeat(40), index: 0 })
  assert.deepEqual(parseRoute('POST', '/done/stage-1'), { kind: 'done', set: 'stage-1' })
  assert.deepEqual(parseRoute('GET', '/status'), { kind: 'status' })
  assert.deepEqual(parseRoute('OPTIONS', '/frame/stage-1/7'), { kind: 'preflight' })
  for (const path of [
    '/frame/a/10000', '/frame/a/-1', '/frame/a/1.5', '/frame/a/', '/frame/a/x', '/frame/a/1/', '/frame/a/1\n', '/frame/a/1/../2',
    '/frame/A/1', '/frame/a_b/1', '/frame/a.b/1', '/frame/../1', '/frame/%2e%2e/1', '/frame/..%2f..%2fx/1', '/frame/a/b/1', '/frame//1',
    `/frame/${'a'.repeat(41)}/1`, '/done/', '/done/..', '/done/a/b', '/done/A', '/status', '/', '',
  ]) assert.equal(parseRoute('POST', path), null, JSON.stringify(path))
  assert.equal(parseRoute('GET', '/frame/a/1'), null)
  assert.equal(parseRoute('PUT', '/frame/a/1'), null)
  assert.equal(parseRoute('GET', '/status/x'), null)
})

test('origin: a page on this machine may send, any other origin may not', () => {
  for (const origin of [undefined, 'http://localhost', 'http://localhost:5173', 'http://127.0.0.1:8080', 'http://[::1]:3000', 'https://localhost:8443']) {
    assert.equal(originAllowed(origin), true, String(origin))
  }
  for (const origin of [
    'http://example.com', 'http://example.com:8766', 'http://localhost.example.com', 'http://127.0.0.1.example.com', 'http://192.168.1.5:3000',
    'http://0.0.0.0:3000', 'http://[::2]:3000', 'null', '', 'localhost:3000', 'file://localhost',
  ]) assert.equal(originAllowed(origin), false, origin)
})

test('paths: a frame number is padded to four digits and no path leaves the output folder', () => {
  const out = resolve('/rec')
  assert.equal(framePath(out, 'stage-1', 7), join(out, 'stage-1', '0007.png'))
  assert.equal(framePath(out, 'a', 9999), join(out, 'a', '9999.png'))
  assert.equal(donePath(out, 'stage-1'), join(out, 'stage-1', 'done.json'))
  assert.doesNotMatch(relative(out, framePath(out, '--', 0)), /^\.\./)
  for (const set of ['..', '../x', 'a/b', 'a\\b', 'A', '', 'a.b', 'a'.repeat(41), 'a\n', undefined, 7]) {
    assert.throws(() => framePath(out, set, 0), /is not a set name/, String(set))
    assert.throws(() => donePath(out, set), /is not a set name/, String(set))
  }
  for (const index of [-1, 10000, 1.5, '7', NaN, undefined]) assert.throws(() => framePath(out, 'a', index), /is not a frame number/, String(index))
})

test('a body is a PNG only when it starts with the PNG signature', () => {
  assert.equal(isPng(tinyPng(2, 2, [1, 2, 3])), true)
  assert.equal(isPng(SIGNATURE.subarray(0, 7)), false)
  assert.equal(isPng(Buffer.from('GIF89a, not a PNG')), false)
  assert.equal(isPng(Buffer.alloc(0)), false)
})

// One request to a server on `port`. agent: false gives each its own connection, so server.close() does not wait for an idle one.
const sender = (port) => (method, path, { origin, body } = {}) => new Promise((done, fail) => {
  const req = request({ host: '127.0.0.1', port, method, path, agent: false, headers: origin === undefined ? {} : { Origin: origin } }, (res) => {
    const chunks = []
    res.on('data', (c) => chunks.push(c))
    res.on('end', () => done({ status: res.statusCode, headers: res.headers, json: res.statusCode === 204 ? null : JSON.parse(Buffer.concat(chunks).toString()) }))
  })
  req.on('error', fail)
  req.end(body)
})

test('the server writes a posted PNG and refuses a wrong body, a large body, a foreign origin and a path outside the folder', async () => {
  const out = mkdtempSync(join(tmpdir(), 'capture-server-'))
  const server = createCaptureServer({ out })
  const small = createCaptureServer({ out, maxTotalBytes: 8192 }) // room for two files of one disk block
  for (const one of [server, small]) await new Promise((done) => one.listen(0, '127.0.0.1', done))
  const send = sender(server.address().port)
  const png = tinyPng(4, 4, [200, 60, 40])
  const page = 'http://localhost:5173'
  try {
    const first = await send('POST', '/frame/stage-1/7', { origin: page, body: png })
    assert.equal(first.status, 200)
    assert.equal(first.headers['access-control-allow-origin'], page)
    assert.deepEqual(first.json, { set: 'stage-1', index: 7, bytes: png.length })
    assert.deepEqual(readFileSync(join(out, 'stage-1', '0007.png')), png)
    assert.equal((await send('POST', '/frame/stage-1/8', { body: png })).status, 200, 'no Origin header, as curl sends it')

    assert.equal((await send('POST', '/frame/stage-1/20', { origin: page, body: 'not a png' })).status, 415)
    assert.equal((await send('POST', '/frame/stage-1/21', { origin: page })).status, 415, 'an empty body')
    const large = await send('POST', '/frame/stage-1/22', { origin: page, body: Buffer.concat([SIGNATURE, Buffer.alloc(MAX_BODY_BYTES)]) })
    assert.equal(large.status, 413)
    const foreign = await send('POST', '/frame/stage-1/23', { origin: 'http://example.com', body: png })
    assert.equal(foreign.status, 403)
    assert.equal(foreign.headers['access-control-allow-origin'], undefined)
    assert.equal((await send('POST', '/done/stage-1', { origin: 'null' })).status, 403)
    assert.equal((await send('POST', '/done/stage-2', { origin: page })).status, 409, 'a set with no frame gets no folder')
    for (const path of ['/frame/../../escaped/1', '/frame/..%2f..%2fescaped/1', '/frame/stage-1/10000', '/done/..']) {
      assert.equal((await send('POST', path, { origin: page, body: png })).status, 404, path)
    }
    assert.deepEqual(readdirSync(out), ['stage-1'])
    assert.deepEqual(readdirSync(join(out, 'stage-1')), ['0007.png', '0008.png'], 'a refused request writes nothing')

    const preflight = await send('OPTIONS', '/frame/stage-1/9', { origin: 'http://127.0.0.1:5173' })
    assert.equal(preflight.status, 204)
    assert.equal(preflight.headers['access-control-allow-origin'], 'http://127.0.0.1:5173')
    assert.match(preflight.headers['access-control-allow-methods'], /POST/)
    assert.match(preflight.headers['access-control-allow-headers'], /content-type/i)
    assert.equal((await send('OPTIONS', '/frame/stage-1/9', { origin: 'http://example.com' })).status, 403)

    assert.deepEqual((await send('GET', '/status')).json, { sets: { 'stage-1': { frames: 2, done: false } } })
    const done = await send('POST', '/done/stage-1', { origin: page })
    assert.deepEqual(done.json, { set: 'stage-1', frames: 2 })
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'stage-1', 'done.json'), 'utf8')), { set: 'stage-1', frames: 2 })
    assert.deepEqual((await send('GET', '/status')).json, { sets: { 'stage-1': { frames: 2, done: true } } })
    // The same set recorded again: the count starts over, it does not add to the last recording.
    await send('POST', '/frame/stage-1/0', { origin: page, body: png })
    assert.deepEqual((await send('GET', '/status')).json, { sets: { 'stage-1': { frames: 1, done: false } } })

    // A page on this machine cannot fill the disk, however small its bodies and however many its sets.
    const sendSmall = sender(small.address().port)
    for (const [set, status] of [['flood-1', 200], ['flood-2', 200], ['flood-3', 507]]) assert.equal((await sendSmall('POST', `/frame/${set}/0`, { origin: page, body: png })).status, status, set)
    assert.equal(existsSync(join(out, 'flood-3')), false)

    // A write that fails: the page may read why.
    writeFileSync(join(out, 'blocked'), 'a file where the folder of the set would be')
    const failed = await send('POST', '/frame/blocked/0', { origin: page, body: png })
    assert.equal(failed.status, 500)
    assert.match(failed.json.error, /blocked/)
    assert.equal(failed.headers['access-control-allow-origin'], page)
  } finally {
    for (const one of [server, small]) await new Promise((done) => one.close(done))
    rmSync(out, { recursive: true, force: true })
  }
})

// ---- make-media.mjs

const frames = { pattern: '/rec/run/%04d.png', start: 12 }
const builders = {
  gif: gifArgs({ frames, out: 'run.gif' }),
  hold: holdArgs({ stills: ['a.png', 'b.png', 'c.png'], out: 'stages.gif' }),
  side: sideArgs({ left: frames, right: { pattern: '/rec/final/%04d.png', start: 0 }, out: 'side.gif' }),
  sheet: sheetArgs({ stills: ['a.png', 'b.png', 'c.png', 'd.png', 'e.png'], out: 'sheet.jpg' }),
  still: stillArgs({ input: 'in.png', out: 'out.png' }),
}

test('media options: each command takes its own options and nothing else', () => {
  assert.deepEqual(mediaArgs(['gif', 'frames', 'out.gif', '--fps', '25', '--width', '320']), { command: 'gif', _: ['frames', 'out.gif'], options: { fps: '25', width: '320' } })
  assert.deepEqual(mediaArgs(['hold', 'out.gif', '--seconds', '2', 'a.png', 'b.png']), { command: 'hold', _: ['out.gif', 'a.png', 'b.png'], options: { seconds: '2' } })
  assert.deepEqual(mediaArgs(['report', 'a.gif', '--max-file-mb', '1', '--max-total-mb', '4']).options, { 'max-file-mb': '1', 'max-total-mb': '4' })
  assert.throws(() => mediaArgs([]), usage(/^Usage:/))
  assert.throws(() => mediaArgs(['movie', 'a', 'b']), usage(/unknown command "movie"/))
  assert.throws(() => mediaArgs(['constructor']), usage(/unknown command "constructor"/))
  assert.throws(() => mediaArgs(['gif', 'a', 'b', '--seconds', '1']), usage(/unknown option --seconds for gif/))
  assert.throws(() => mediaArgs(['still', 'a', 'b', '--widht', '320']), usage(/unknown option --widht for still/))
  assert.throws(() => mediaArgs(['gif', 'a', 'b', '--fps']), usage(/--fps needs a value/))
  assert.throws(() => mediaArgs(['gif', 'a', 'b', '--fps', '--width', '320']), usage(/--fps needs a value/))
})

test('every argument list is made of strings, overwrites its output and uses no drawtext', () => {
  for (const [name, args] of Object.entries(builders)) {
    assert.ok(args.every((a) => typeof a === 'string'), `${name}: spawn takes strings only`)
    assert.deepEqual(args.slice(0, 5), ['-hide_banner', '-nostdin', '-v', 'error', '-y'], name)
    assert.doesNotMatch(args.join(' '), /drawtext/, name)
    assert.match(args.join(' '), /format=rgb24,scale=\d+:-2/, `${name}: alpha is dropped before scaling`)
  }
})

test('gif: the sequence is read at the given rate and one palette is made from the same frames', () => {
  const args = builders.gif
  assert.deepEqual(args.slice(5, args.indexOf('-filter_complex')), ['-framerate', '20', '-start_number', '12', '-i', '/rec/run/%04d.png'])
  assert.match(graphOf(args), /^\[0:v\]format=rgb24,scale=640:-2:flags=lanczos,split\[a\]\[b\];\[a\]palettegen=max_colors=128\[p\];\[b\]\[p\]paletteuse/)
  assert.deepEqual(args.slice(-3), ['-loop', '0', 'run.gif'])
  const custom = gifArgs({ frames, out: 'x.gif', fps: 12.5, width: 320, colors: 64 })
  assert.equal(custom[custom.indexOf('-framerate') + 1], '12.5')
  assert.match(graphOf(custom), /scale=320:-2.*palettegen=max_colors=64/)
})

test('hold: each still is one frame that lasts the given time', () => {
  const args = builders.hold
  assert.deepEqual(inputsOf(args), ['a.png', 'b.png', 'c.png'])
  assert.equal(args.filter((a) => a === '1000/1200').length, 3, 'every still gets the frame rate that sets its length')
  const graph = graphOf(args)
  assert.match(graph, /\[0:v\].*scale=800:-2.*\[s0\];\[1:v\].*\[s1\];\[2:v\].*\[s2\];\[s0\]\[s1\]\[s2\]concat=n=3:v=1:a=0,setpts=N\*1\.2\/TB,split/)
  assert.match(graph, /palettegen=stats_mode=single\[p\];\[b\]\[p\]paletteuse=new=1$/, 'a palette for each still')
  const half = holdArgs({ stills: ['a.png', 'b.png'], out: 'x.gif', seconds: 0.5, width: 400 })
  assert.equal(half[half.indexOf('-framerate') + 1], '1000/500')
  assert.match(graphOf(half), /scale=400:-2.*concat=n=2:v=1:a=0,setpts=N\*0\.5\/TB/)
  assert.match(graphOf(holdArgs({ stills: Array(8).fill('a.png'), out: 'stages.gif' })), /\[7:v\].*\[s7\];(\[s\d\]){8}concat=n=8:v=1:a=0/, 'one for each of the eight stages')
})

test('side: two sequences, a gap between them, cut to the shorter, and the halves add up to the width', () => {
  const args = builders.side
  assert.deepEqual(inputsOf(args), ['/rec/run/%04d.png', '/rec/final/%04d.png'])
  assert.deepEqual(args.flatMap((a, i) => (a === '-start_number' ? [args[i + 1]] : [])), ['12', '0'])
  assert.match(graphOf(args), /\[l\]\[r\]hstack=shortest=1,split.*palettegen.*paletteuse/)
  for (const width of [800, 801, 640]) {
    const [, left, padded, right] = /\[0:v\]format=rgb24,scale=(\d+):-2[^;]*,pad=(\d+):ih:0:0:white\[l\];\[1:v\]format=rgb24,scale=(\d+):-2/.exec(graphOf(sideArgs({ left: frames, right: frames, out: 'x.gif', width })))
    assert.equal(left, right, 'both halves have one size')
    assert.equal(Number(padded) + Number(right), width)
    assert.ok(Number(padded) - Number(left) >= GAP, 'the gap is there')
  }
})

test('sheet: a grid with enough rows for every still and no more columns than stills', () => {
  const args = builders.sheet
  assert.deepEqual(inputsOf(args), ['a.png', 'b.png', 'c.png', 'd.png', 'e.png'])
  // Four cells and three gaps in 1600 pixels: (1600 - 3 * 4) / 4.
  assert.match(graphOf(args), /\[4:v\]format=rgb24,scale=397:-2.*concat=n=5:v=1:a=0,tile=4x2:padding=4:color=white$/)
  const eight = graphOf(sheetArgs({ stills: Array(8).fill('a.png'), out: 'stages.jpg' }))
  assert.match(eight, /\[7:v\].*concat=n=8:v=1:a=0,tile=4x2:/, 'the eight stages fill the sheet')
  assert.deepEqual(args.slice(-7), ['-frames:v', '1', '-update', '1', '-q:v', '3', 'sheet.jpg'])
  assert.match(graphOf(sheetArgs({ stills: ['a.png', 'b.png'], out: 'x.jpg', columns: 5, width: 500 })), /scale=248:-2.*tile=2x1:/)
  assert.match(graphOf(sheetArgs({ stills: Array(7).fill('a.png'), out: 'x.jpg', columns: 2 })), /tile=2x4:/)
})

test('still: one resized frame', () => {
  assert.deepEqual(builders.still.slice(5), ['-i', 'in.png', '-vf', 'format=rgb24,scale=960:-2:flags=lanczos', '-frames:v', '1', '-update', '1', 'out.png'])
  assert.ok(stillArgs({ input: 'in.png', out: 'out.png', width: 480 }).includes('format=rgb24,scale=480:-2:flags=lanczos'))
})

test('the frames of a folder are found by name, and a missing number is refused', () => {
  assert.deepEqual(sequenceOf(['0002.png', '0000.png', 'done.json', '0001.png', '.DS_Store', 'notes.png', '00010.png', '0003.PNG']), { start: 0, count: 3 })
  assert.deepEqual(sequenceOf(['0008.png', '0007.png']), { start: 7, count: 2 })
  assert.throws(() => sequenceOf([], 'rec/run'), /"rec\/run" holds no frames/)
  assert.throws(() => sequenceOf(['a.png', 'done.json'], 'rec/run'), /holds no frames/)
  assert.throws(() => sequenceOf(['0000.png', '0001.png', '0003.png', '0004.png'], 'rec/run'), /"rec\/run" has no 0002\.png/)
})

test('the size of a PNG is read from its header, and another file gives null', () => {
  assert.deepEqual(pngSize(tinyPng(32, 18, [0, 0, 0])), { width: 32, height: 18 })
  assert.equal(pngSize(tinyPng(32, 18, [0, 0, 0]).subarray(0, 20)), null)
  assert.equal(pngSize(Buffer.from('GIF89a and then enough bytes to pass the length check')), null)
  assert.equal(pngSize(Buffer.concat([SIGNATURE, Buffer.alloc(16)])), null, 'the signature without an IHDR chunk')
})

test('the size report lists each file and the total, and names what is over a limit', () => {
  const files = [{ name: 'run.gif', bytes: 2_000_000 }, { name: 'sheet.jpg', bytes: 600_000 }]
  const ok = sizeReport(files)
  assert.deepEqual(ok.lines.map((l) => l.trim()), ['2.00 MB  run.gif', '0.60 MB  sheet.jpg', '2.60 MB  total of 2'])
  assert.deepEqual(ok.over, [])
  assert.deepEqual(sizeReport([{ name: 'a.gif', bytes: 2_500_000 }]).over, [], 'exactly at the limit is inside it')
  assert.deepEqual(sizeReport(files, { maxFileMb: 1.5 }).over, ['run.gif is 2.00 MB, over the 1.5 MB limit for one file'])
  assert.deepEqual(sizeReport(files, { maxTotalMb: 2.5 }).over, ['the total is 2.60 MB, over the 2.5 MB limit'])
  assert.equal(sizeReport(files, { maxFileMb: 0.5, maxTotalMb: 1 }).over.length, 3)
})

const cli = fileURLToPath(new URL('../tools/make-media.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })

// Every input is checked before ffmpeg is started, so these need no ffmpeg.
test('a wrong input gives one line and exit 1, a wrong option exit 2', () => {
  const dir = mkdtempSync(join(tmpdir(), 'make-media-'))
  try {
    const good = join(dir, 'good')
    const empty = join(dir, 'empty')
    const fake = join(dir, 'fake')
    for (const d of [good, empty, fake]) mkdirSync(d)
    writeFileSync(join(good, '0000.png'), tinyPng(8, 8, [10, 20, 30]))
    writeFileSync(join(fake, '0000.png'), 'text with the name of a frame')
    const stale = join(dir, 'stale') // three frames, then the same set recorded again with two
    mkdirSync(stale)
    for (const i of [0, 1, 2]) writeFileSync(join(stale, `000${i}.png`), tinyPng(8, 8, [i, 20, 30]))
    writeFileSync(join(stale, 'done.json'), '{"set":"stale","frames":2}\n')
    writeFileSync(join(empty, 'notes.txt'), 'no frames here')
    const small = join(dir, 'small.png')
    writeFileSync(small, tinyPng(4, 4, [10, 20, 30]))
    const first = join(good, '0000.png')
    const out = join(dir, 'out.gif')
    for (const [args, message] of [
      [['gif', join(dir, 'missing'), out], /missing" is not a folder$/],
      [['gif', first, out], /0000\.png" is not a folder$/],
      [['gif', empty, out], /empty" holds no frames/],
      [['gif', fake, out], /0000\.png" is not a PNG file$/],
      [['gif', stale, out], /stale" holds 3 frames, but its last recording sent 2: /],
      [['gif', good, out, '--fps', '12,5'], /^--fps expects a frame rate above 0 and at most 50, got "12,5"/],
      [['gif', good, out, '--fps', '60'], /^--fps expects/],
      [['gif', good, out, '--width', 'abc'], /^--width expects a whole number of pixels from 16 to 4096, got "abc"/],
      [['gif', good, out, '--width', '320.5'], /^--width expects/],
      [['gif', good, out, '--colors', '1'], /^--colors expects a whole number of colours from 2 to 256, got "1"/],
      [['gif', good, join(dir, 'out.mp4')], /out\.mp4" must end in \.gif$/],
      [['hold', out, first, join(dir, 'missing.png')], /missing\.png" was not found$/],
      [['hold', out, first, small], /small\.png" is 4x4 but ".*0000\.png" is 8x8: the pictures must have one size$/],
      [['hold', out, first, '--seconds', '0'], /^--seconds expects a time in seconds from 0\.02 to 60, got "0"/],
      [['side', good, empty, out], /empty" holds no frames/],
      [['sheet', join(dir, 'sheet.gif'), first], /sheet\.gif" must end in \.jpg or \.jpeg$/],
      [['sheet', join(dir, 'sheet.jpg'), first, '--columns', '0'], /^--columns expects a whole number of columns from 1 to 12, got "0"/],
      [['still', join(fake, '0000.png'), join(dir, 'still.png')], /is not a PNG file$/],
      [['still', first, first], /^the output is the input file/],
      [['report', join(dir, 'missing.gif')], /missing\.gif" was not found$/],
      [['report', first, '--max-file-mb', 'two'], /^--max-file-mb expects a size in megabytes above 0, got "two"/],
    ]) {
      const r = run(...args)
      assert.equal(r.status, 1, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
      assert.match(r.stderr.trimEnd(), message)
      assert.equal(r.stderr.trimEnd().split('\n').length, 1, `one line: ${r.stderr}`)
      assert.equal(r.stdout, '')
    }
    assert.deepEqual(readdirSync(dir).sort(), ['empty', 'fake', 'good', 'small.png', 'stale'], 'a refused command writes nothing')

    for (const args of [[], ['gif', good], ['gif', good, out, 'extra'], ['hold', out], ['still', first], ['report'], ['movie', good, out], ['gif', good, out, '--seconds', '1']]) {
      const r = run(...args)
      assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
      assert.equal(r.stdout, '')
    }
    assert.match(run().stderr, /^Usage:\n  make-media\.mjs gif /)

    const listed = run('report', first, small)
    assert.equal(listed.status, 0, listed.stderr)
    assert.match(listed.stdout, /0\.00 MB  .*small\.png\n +0\.00 MB  total of 2\n$/)
    const over = run('report', first, small, '--max-file-mb', '0.00001', '--max-total-mb', '0.0001')
    assert.equal(over.status, 1)
    assert.match(over.stdout, /total of 2/, 'the sizes are still printed')
    assert.equal(over.stderr.trimEnd().split('\n').length, 3, 'two files and the total are over')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('compare: two sets are the same when every frame has the same bytes in both', () => {
  const frame = (name, rgb) => ({ name, bytes: tinyPng(4, 4, rgb) })
  const a = [frame('0000.png', [1, 2, 3]), frame('0001.png', [4, 5, 6]), frame('0002.png', [7, 8, 9])]
  assert.deepEqual(compareSets(a, a.map((f) => ({ ...f, bytes: Buffer.from(f.bytes) }))), { frames: 3, missing: [], different: [] })
  assert.deepEqual(compareSets(a, [a[0], frame('0001.png', [4, 5, 7]), a[2]]), { frames: 3, missing: [], different: ['0001.png'] }, 'one value of one pixel')
  assert.deepEqual(compareSets(a, a.slice(0, 2)), { frames: 3, missing: ['0002.png'], different: [] })
  assert.deepEqual(compareSets(a.slice(1), a.slice(0, 2)), { frames: 3, missing: ['0000.png', '0002.png'], different: [] })
  assert.deepEqual(mediaArgs(['compare', 'a', 'b']), { command: 'compare', _: ['a', 'b'], options: {} })
  assert.throws(() => mediaArgs(['compare', 'a', 'b', '--width', '4']), usage(/unknown option --width for compare/))
})

test('compare: the command names the frames that differ and exits 1, and needs no ffmpeg', () => {
  const dir = mkdtempSync(join(tmpdir(), 'make-media-compare-'))
  try {
    const [first, second, changed, shorter, empty] = ['first', 'second', 'changed', 'shorter', 'empty'].map((name) => join(dir, name))
    for (const d of [first, second, changed, shorter, empty]) mkdirSync(d)
    for (let i = 0; i < 12; i++) {
      const name = `${String(i).padStart(4, '0')}.png`
      for (const d of [first, second]) writeFileSync(join(d, name), tinyPng(8, 8, [i, 20, 30]))
      writeFileSync(join(changed, name), tinyPng(8, 8, [i, 20, i === 7 ? 31 : 30]))
      if (i < 10) writeFileSync(join(shorter, name), tinyPng(8, 8, [i, 20, 30]))
    }
    // done.json names its own set, so it is no part of the comparison.
    writeFileSync(join(first, 'done.json'), '{"set":"first","frames":12}\n')
    writeFileSync(join(second, 'done.json'), '{"set":"second","frames":12}\n')

    const same = run('compare', first, second)
    assert.equal(same.status, 0, same.stderr)
    assert.match(same.stdout, /^identical: 12 frames in ".*first" and ".*second"\n$/)
    assert.equal(same.stderr, '')
    const differs = run('compare', first, changed)
    assert.equal(differs.status, 1)
    assert.equal(differs.stderr, '1 of 12 frames differ: 0007.png\n')
    assert.equal(differs.stdout, '')
    const short = run('compare', first, shorter)
    assert.equal(short.status, 1)
    assert.equal(short.stderr, '2 of 12 frames are in one folder only: 0010.png, 0011.png\n')
    const none = run('compare', first, empty)
    assert.equal(none.status, 1)
    assert.match(none.stderr, /empty" holds no frames/)
    for (const args of [['compare', first], ['compare', first, second, changed]]) assert.equal(run(...args).status, 2, args.join(' '))
    assert.match(run().stderr, /\n  make-media\.mjs compare <framesDirA> <framesDirB>\n$/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

test('ffmpeg makes a GIF from three PNG frames, and the other files from the same frames', { skip: !hasFfmpeg && 'ffmpeg is not on PATH' }, () => {
  // The folder name has a space and a percent sign: both must reach ffmpeg unharmed.
  const dir = mkdtempSync(join(tmpdir(), 'make media 100% '))
  try {
    const colors = [[200, 60, 40], [40, 160, 80], [50, 80, 200]]
    const [long, short] = [join(dir, 'long'), join(dir, 'short')]
    for (const d of [long, short]) mkdirSync(d)
    // The long set starts at frame 5, as one does whose first frames were deleted: the start number must reach ffmpeg.
    colors.forEach((rgb, i) => writeFileSync(join(long, `000${i + 5}.png`), tinyPng(64, 36, rgb)))
    colors.slice(0, 2).forEach((rgb, i) => writeFileSync(join(short, `000${i}.png`), tinyPng(64, 36, rgb)))
    const stills = colors.map((_, i) => join(long, `000${i + 5}.png`))
    const ok = (...args) => { const r = run(...args); assert.equal(r.status, 0, `${args[0]}: ${r.stderr}`); assert.match(r.stdout, /^wrote .* MB\)\n$/) }
    // The time of each frame in seconds, read from the file's packets without decoding them, so no
    // frame-rate conversion of the ffmpeg at hand can add or drop a frame on the way.
    const frameTimes = (file) => {
      const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-c', 'copy', '-f', 'framecrc', '-'], { encoding: 'utf8' })
      assert.equal(r.status, 0, r.stderr)
      const [num, den] = /^#tb 0: (\d+)\/(\d+)/m.exec(r.stdout).slice(1).map(Number)
      return r.stdout.split('\n').filter((line) => /^\d/.test(line)).map((line) => (Number(line.split(',')[2]) * num) / den)
    }
    const firstPixel = (file, n) => {
      const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `select=eq(n\\,${n})`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
      assert.equal(r.status, 0, r.stderr.toString())
      return [...r.stdout.subarray(0, 3)]
    }
    const showsInOrder = (file, label) => colors.forEach((rgb, n) => {
      const pixel = firstPixel(file, n)
      assert.ok(pixel.length === 3 && pixel.every((v, i) => Math.abs(v - rgb[i]) <= 12), `${label} frame ${n}: ${pixel} is not near ${rgb}`)
    })
    const sizeOf = (file) => { const bytes = readFileSync(file); return [bytes.toString('latin1', 0, 6), bytes.readUInt16LE(6), bytes.readUInt16LE(8)] }

    const gif = join(dir, 'media', 'run.gif')
    ok('gif', long, gif, '--width', '32', '--fps', '10')
    assert.deepEqual(sizeOf(gif), ['GIF89a', 32, 18])
    assert.deepEqual(frameTimes(gif), [0, 0.1, 0.2])
    showsInOrder(gif, 'gif')

    const hold = join(dir, 'media', 'stages.gif')
    ok('hold', hold, ...stills, '--width', '32', '--seconds', '0.5')
    assert.deepEqual(sizeOf(hold), ['GIF89a', 32, 18])
    assert.deepEqual(frameTimes(hold), [0, 0.5, 1], 'one frame for each still, the last one included')
    showsInOrder(hold, 'hold')

    const side = join(dir, 'media', 'side.gif')
    ok('side', long, short, side, '--width', '64')
    assert.equal(sizeOf(side)[1], 64, 'the width asked for')
    assert.deepEqual(frameTimes(side), [0, 0.05], 'cut to the shorter sequence')

    const sheet = join(dir, 'media', 'sheet.jpg')
    ok('sheet', sheet, ...stills, '--columns', '2', '--width', '64')
    assert.deepEqual([...readFileSync(sheet).subarray(0, 3)], [0xff, 0xd8, 0xff], 'a JPEG file')

    const still = join(dir, 'media', 'still.png')
    ok('still', stills[0], still, '--width', '32')
    assert.deepEqual(pngSize(readFileSync(still)), { width: 32, height: 18 })
    assert.ok(existsSync(stills[0]), 'the input is left in place')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('clip and side as WebP: every set is an input, no palette, and the quality reaches the encoder', () => {
  const set = (name) => ({ pattern: `/rec/${name}/%04d.png`, start: 0 })
  const args = clipArgs({ sets: [set('a'), set('b')], out: 'run.webp', quality: 45 })
  assert.equal(args.filter((a) => a === '-i').length, 2)
  assert.match(args[args.indexOf('-filter_complex') + 1], /concat=n=2:v=1:a=0$/)
  assert.deepEqual(args.slice(args.indexOf('-c:v'), args.indexOf('-c:v') + 4), ['-c:v', 'libwebp_anim', '-quality', '45'])
  const side = (out) => sideArgs({ left: set('a'), right: set('b'), out }).join(' ')
  assert.ok(!side('x.webp').includes('palette') && side('x.webp').includes('libwebp_anim') && side('x.gif').includes('palettegen'))
})
