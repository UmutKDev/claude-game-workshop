// Plays a browser game with real key events when there is no browser tool and no automation library.
// It drives a Chromium that is already installed, unseen and muted, and downloads nothing.
//
//   import { play } from '<this file>'
//   await play({ folder: 'my-game' }, async (page) => {
//     await page.goto('?seed=1')
//     await page.press('Enter')
//     await page.press('ArrowUp', 500)                      // held for 500 ms
//     await page.until("window.__game.phase === 'failed'")
//     console.log(await page.evaluate('window.__game'), page.log)
//   })
//
// The browser, its profile and the server are gone when play() returns, also after an error. For the
// project's own pages only: some of the switches below lower the browser's protection.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const ANSWER_LIMIT = 30000 // ms: a page stuck in an endless loop never answers

// --- Finding the browser ---

const IN_PLAYWRIGHT = [
  'chrome-headless-shell', 'headless_shell', 'chrome-headless-shell.exe', 'headless_shell.exe',
  'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'Chromium.app/Contents/MacOS/Chromium',
  'chrome', 'chrome.exe',
]
const list = (dir) => { try { return readdirSync(dir) } catch { return [] } }

// Every place a browser may be, best first: the newest of Playwright's cache, then the usual places.
export function browserPlaces({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  const cache = env.PLAYWRIGHT_BROWSERS_PATH || {
    darwin: join(home, 'Library/Caches/ms-playwright'),
    win32: join(env.LOCALAPPDATA ?? join(home, 'AppData/Local'), 'ms-playwright'),
  }[platform] || join(env.XDG_CACHE_HOME || join(home, '.cache'), 'ms-playwright')
  const cached = list(cache)
    .map((name) => ({ name, shell: name.includes('shell'), build: Number(/^chromium(?:_headless_shell)?-(\d+)$/.exec(name)?.[1]) }))
    .filter((one) => one.build)
    .sort((a, b) => b.build - a.build || b.shell - a.shell)
    .flatMap(({ name }) => list(join(cache, name)).filter((sub) => sub.startsWith('chrome-')).flatMap((sub) => IN_PLAYWRIGHT.map((file) => join(cache, name, sub, file))))
  if (platform === 'darwin') {
    return [...cached, ...['/Applications', join(home, 'Applications')].flatMap((dir) => ['Google Chrome', 'Chromium'].map((app) => join(dir, `${app}.app/Contents/MacOS/${app}`)))]
  }
  if (platform === 'win32') {
    return [...cached, ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((dir) => ['Google/Chrome', 'Chromium'].map((app) => join(dir, app, 'Application/chrome.exe')))]
  }
  return [...cached, ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].flatMap((name) => (env.PATH ?? '').split(':').filter(Boolean).map((dir) => join(dir, name)))]
}

// Returns null when there is none.
export const findBrowser = (where) => browserPlaces(where).find((path) => existsSync(path)) ?? null

// --- Keys ---

const NAMED = {
  Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9], Backspace: ['Backspace', 8], Delete: ['Delete', 46],
  ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40],
  ShiftLeft: ['Shift', 16], ShiftRight: ['Shift', 16], ControlLeft: ['Control', 17], ControlRight: ['Control', 17],
  AltLeft: ['Alt', 18], AltRight: ['Alt', 18], MetaLeft: ['Meta', 91], MetaRight: ['Meta', 93],
  Minus: ['-', 189], Equal: ['=', 187], Comma: [',', 188], Period: ['.', 190], Slash: ['/', 191], Semicolon: [';', 186],
  Quote: ["'", 222], BracketLeft: ['[', 219], BracketRight: [']', 221], Backslash: ['\\', 220], Backquote: ['`', 192],
}
const MODIFIER = { Alt: 1, Control: 2, Meta: 4, Shift: 8 }

// What a US keyboard sends for a key named by its event.code, while the keys in `held` are down.
// shortcut: Shift changes letters only ('A', but '1' and not '!'), add the signs when a game reads them.
export function keyEvent(code, held = []) {
  const [, letter, digit, f] = /^(?:Key([A-Z])|Digit(\d)|F([1-9]|1[0-2]))$/.exec(code) ?? []
  const modifiers = [...new Set([...held].map((one) => MODIFIER[NAMED[one]?.[0]] ?? 0))].reduce((sum, bit) => sum + bit, 0)
  const [key, windowsVirtualKeyCode] = NAMED[code]
    ?? (letter && [modifiers & MODIFIER.Shift ? letter : letter.toLowerCase(), letter.charCodeAt(0)])
    ?? (digit && [digit, digit.charCodeAt(0)])
    ?? (f && [code, 111 + Number(f)])
    ?? []
  if (!key) throw new Error(`unknown key "${code}": name a key by its event.code, for example KeyW, Digit1, Space, Enter, ArrowUp, ShiftLeft`)
  const text = key === 'Enter' ? '\r' : key.length === 1 && !(modifiers & ~MODIFIER.Shift) ? key : undefined
  return { code, key, windowsVirtualKeyCode, modifiers, text }
}

// --- Serving a folder ---

// Only the types a browser insists on. It recognises pictures, sounds and fonts by their content.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }

// Serves the folder on a free port of 127.0.0.1. Nothing is cached, so an edit shows at the next load.
export async function serve(folder) {
  const root = resolve(folder)
  if (!existsSync(root)) throw new Error(`no such folder to serve: ${root}`)
  const server = createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
      if (path === '/favicon.ico' && !existsSync(join(root, path))) return response.writeHead(204).end() // the browser asks for it, not the game
      const file = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`)
      if (!file.startsWith(root + sep)) throw new Error('outside the folder')
      const body = await readFile(file)
      response.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body)
    } catch { response.writeHead(404).end() }
  })
  await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done))
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.close(); server.closeAllConnections?.() } }
}

// --- Starting and driving the browser ---

function start(path, args) {
  const profile = mkdtempSync(join(tmpdir(), 'playtest-profile-'))
  const ownGroup = process.platform !== 'win32' // so that its helpers can be ended with it; on Windows this would open a console
  // Over a pipe Chromium needs no port and no WebSocket, and it ends by itself when this process is gone.
  const child = spawn(path, [
    '--headless', '--mute-audio', '--remote-debugging-pipe', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update',
    '--use-mock-keychain', '--password-store=basic', // or an installed Chrome may ask the user for the keychain
    '--enable-unsafe-swiftshader', // a machine without a graphics card draws WebGL on the processor instead of not at all
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), // as root, in a container, Chromium does not start with it
    ...args, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], detached: ownGroup })

  const waiting = new Map()
  let listener = () => {}
  let ended = null // why no answer can come any more
  let stderr = ''
  let rest = ''
  let id = 0
  const end = (reason) => {
    ended ??= new Error(`${reason}: ${path}${stderr && `\n${stderr.trim()}`}`)
    for (const { fail } of waiting.values()) fail(ended)
    waiting.clear()
  }
  const gone = new Promise((done) => { child.once('close', done); child.once('error', done) })
  child.once('error', (error) => end(`the browser did not start (${error.message})`))
  child.once('close', () => end('the browser ended'))
  child.stderr.setEncoding('utf8').on('data', (text) => { stderr = (stderr + text).slice(-2000) })
  const [, , , toBrowser, fromBrowser] = child.stdio
  toBrowser.on('error', () => {}) // a write to a browser that just ended; 'close' reports it
  fromBrowser.on('error', () => {})
  fromBrowser.setEncoding('utf8').on('data', (text) => {
    const messages = (rest + text).split('\0')
    rest = messages.pop()
    for (const message of messages.map((one) => JSON.parse(one))) {
      if (message.method === 'Inspector.targetCrashed') end('the page crashed')
      if (!message.id) { listener(message); continue }
      const call = waiting.get(message.id)
      waiting.delete(message.id)
      if (message.error) call?.fail(new Error(`${call.method}: ${message.error.message}`))
      else call?.done(message.result)
    }
  })

  const kill = () => {
    try { if (ownGroup) process.kill(-child.pid, 'SIGKILL'); else child.kill('SIGKILL') } catch { /* it has already ended */ }
    // Chromium's crash handler has a group of its own and may still write when the browser is gone, on a busy
    // machine after the folder was removed. It is found by the folder's name, which no other process carries.
    if (ownGroup) spawnSync('pkill', ['-KILL', '-f', basename(profile)], { stdio: 'ignore' })
  }
  // Without pkill the handler may bring the folder back, so the folder has to stay away. Nothing can be
  // awaited while a process exits.
  const remove = () => {
    for (let away = 0, tries = 0; away < 2 && tries < 20; tries++) {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
      away = existsSync(profile) ? 0 : away + 1
    }
  }
  const atExit = () => { kill(); remove() }
  const atSignal = (signal) => process.exit(signal === 'SIGINT' ? 130 : 143) // runs atExit, which a signal alone would not
  const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP']
  process.on('exit', atExit)
  for (const signal of SIGNALS) process.on(signal, atSignal)

  return {
    listen(to) { listener = to },
    send: (method, params = {}, sessionId) => new Promise((done, fail) => {
      if (ended) return fail(ended)
      const call = ++id
      const late = setTimeout(() => { waiting.delete(call); fail(new Error(`${method}: no answer in ${ANSWER_LIMIT / 1000} s, the page may still be loading or be stuck in a loop`)) }, ANSWER_LIMIT)
      const settle = (then) => (value) => { clearTimeout(late); then(value) }
      waiting.set(call, { method, done: settle(done), fail: settle(fail) })
      toBrowser.write(`${JSON.stringify({ id: call, method, params, sessionId })}\0`)
    }),
    async close() {
      kill()
      await gone
      remove()
      process.off('exit', atExit)
      for (const signal of SIGNALS) process.off(signal, atSignal)
    },
  }
}

const textOf = (value) => String('value' in value ? value.value : value.unserializableValue ?? value.description ?? value.type)
const failureOf = (details) => details.exception?.description ?? (details.exception ? textOf(details.exception) : details.text)

async function openPage(browser, address, width, height) {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => browser.send(method, params, sessionId)
  const log = []
  const held = new Set()
  browser.listen(({ method, params }) => {
    if (method === 'Runtime.consoleAPICalled') log.push({ type: params.type, text: params.args.map(textOf).join(' ') })
    if (method === 'Runtime.exceptionThrown') log.push({ type: 'error', text: failureOf(params.exceptionDetails) })
    if (method === 'Page.javascriptDialogOpening') { // alert() and confirm() stop the page until somebody answers
      log.push({ type: 'dialog', text: params.message })
      send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
    }
    if (method === 'Log.entryAdded') log.push({ type: params.entry.level, text: [params.entry.text, params.entry.url].filter(Boolean).join(' ') })
  })
  for (const domain of ['Page', 'Runtime', 'Log', 'Inspector']) await send(`${domain}.enable`)
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }) // a full Chrome gives the page its focus only later

  const page = {
    address, // of the served folder, or undefined
    log, // { type, text } of every console message, page error, failed request and dialog, in order; errors have the type 'error'
    send, // any other command of the DevTools protocol, for example a mouse move
    async resize(w, h) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }) },
    // Returns after the load event. What the game loads later is awaited with until().
    async goto(to = '') {
      const { errorText } = await send('Page.navigate', { url: new URL(to, address).href })
      if (errorText) throw new Error(`${to || address} did not load: ${errorText}`)
      await page.evaluate("document.readyState === 'complete' || new Promise((done) => addEventListener('load', () => done(true)))")
    },
    async evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
      if (exceptionDetails) throw new Error(`${expression.slice(0, 120)}: ${failureOf(exceptionDetails)}`)
      return result.value
    },
    // Waits until the expression is true in the page and returns its value.
    async until(expression, ms = 10000) {
      for (const end = Date.now() + ms; ;) {
        const value = await page.evaluate(expression)
        if (value) return value
        if (Date.now() > end) throw new Error(`not true after ${ms} ms: ${expression}\nlast error of the page: ${log.findLast((one) => one.type === 'error')?.text ?? 'none'}`)
        await sleep(20)
      }
    },
    async down(code) {
      const { text, ...event } = keyEvent(code, [...held, code])
      await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', text, autoRepeat: held.has(code), ...event })
      held.add(code)
    },
    async up(code) {
      held.delete(code)
      const { text, ...event } = keyEvent(code, held)
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
    },
    // A tap is long enough for a game that looks at its keys once in a frame, and so is the pause
    // after it: the game has then seen the key go up.
    // shortcut: a held key sends no repeats as a keyboard does, call down() again for one.
    async press(code, ms = 50) { await page.down(code); await sleep(ms); await page.up(code); await sleep(50) },
    // A real mouse button on the middle of an element, which a game sees as pointer events.
    async click(selector, ms = 50) {
      const at = await page.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      if (!at) throw new Error(`nothing on the page matches ${selector}`)
      const mouse = (type, more) => send('Input.dispatchMouseEvent', { type, ...at, ...more })
      await mouse('mouseMoved')
      await mouse('mousePressed', { button: 'left', buttons: 1, clickCount: 1 })
      await sleep(ms)
      await mouse('mouseReleased', { button: 'left', clickCount: 1 })
      await sleep(50)
    },
    async screenshot(file) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      mkdirSync(dirname(resolve(file)), { recursive: true })
      writeFileSync(file, Buffer.from(data, 'base64'))
    },
    // Times between animation frames in ms, and what drew them: with SwiftShader or llvmpipe in the
    // name it was the processor, and the times say nothing about the graphics card.
    async frameTimes(count = 240) {
      const ms = await page.evaluate(`new Promise((done) => { const at = []; const tick = (now) => { at.push(now); at.length > ${count} ? done(at.slice(1).map((t, i) => t - at[i])) : requestAnimationFrame(tick) }; requestAnimationFrame(tick) })`)
      const sorted = [...ms].sort((a, b) => a - b)
      const pick = (share) => sorted[Math.ceil(share * sorted.length) - 1]
      const { gpu } = await browser.send('SystemInfo.getInfo')
      return { median: pick(0.5), p95: pick(0.95), max: pick(1), renderer: gpu.auxAttributes?.glRenderer ?? 'unknown', ms }
    },
  }
  await page.resize(width, height)
  return page
}

// folder: serve it and resolve addresses against it. browser: the path of a Chromium to use.
// args: more switches for Chromium. Returns what `script` returns.
export async function play({ folder, browser: path = findBrowser(), width = 1280, height = 720, args = [] }, script) {
  if (!path) throw new Error("no Chromium or Chrome found in Playwright's cache or the usual places, and nothing was downloaded: hand in the path of one as { browser }")
  if (!existsSync(path)) throw new Error(`no browser at ${path}`)
  const served = folder === undefined ? null : await serve(folder)
  let browser
  try {
    browser = start(path, args)
    return await script(await openPage(browser, served?.url, width, height))
  } finally {
    await browser?.close()
    served?.close()
  }
}
