// The driver that plays a browser game with real key events. The tests that need a browser skip
// themselves when no Chromium is installed; nothing here uses the network.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { browserPlaces, findBrowser, keyEvent, play, serve } from '../../plugins/engine-web/skills/web-real-input-playtest/kit/browser.mjs'

const root = realpathSync(mkdtempSync(join(tmpdir(), 'browser-driver-')))
after(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }))
const folder = (name) => { const dir = join(root, name); mkdirSync(dir, { recursive: true }); return dir }
// The driver makes its profiles in the system's temporary folder. Here that is a folder that can be looked into.
const temp = folder('temp')
Object.assign(process.env, { TMPDIR: temp, TEMP: temp, TMP: temp })

const profiles = (dir) => readdirSync(dir).filter((name) => name.startsWith('playtest-profile-'))

const chromium = findBrowser()
const needsBrowser = { skip: !chromium && 'no Chromium or Chrome is installed', timeout: 120000 }

test('a key is what a US keyboard sends for its event.code', () => {
  assert.deepEqual(keyEvent('KeyW'), { code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87, modifiers: 0, text: 'w' })
  assert.deepEqual(keyEvent('Digit1'), { code: 'Digit1', key: '1', windowsVirtualKeyCode: 49, modifiers: 0, text: '1' })
  assert.deepEqual(keyEvent('F12'), { code: 'F12', key: 'F12', windowsVirtualKeyCode: 123, modifiers: 0, text: undefined })
  assert.equal(keyEvent('Space').key, ' ')
  assert.equal(keyEvent('Enter').text, '\r', 'Enter presses the focused button of a menu')
  assert.equal(keyEvent('ArrowUp').text, undefined)
})

test('a held modifier shows in the keys pressed with it', () => {
  const run = keyEvent('KeyW', ['ShiftLeft', 'ShiftRight', 'ArrowUp'])
  assert.deepEqual([run.key, run.modifiers, run.text], ['W', 8, 'W'])
  assert.deepEqual([keyEvent('KeyS', ['ControlLeft']).modifiers, keyEvent('KeyS', ['ControlLeft']).text], [2, undefined], 'a shortcut types nothing')
})

test('a name that is no event.code is refused with an example', () => {
  for (const name of ['w', 'Up', 'F13', '']) assert.throws(() => keyEvent(name), /event\.code, for example KeyW/)
})

test('the newest browser of the Playwright cache comes first, then the usual places', () => {
  const cache = folder('cache')
  for (const dir of ['chromium-999/chrome-mac', 'chromium-1234/chrome-linux64', 'chromium_headless_shell-1234/chrome-headless-shell-linux64', 'ffmpeg-1011', 'firefox-9999/firefox']) mkdirSync(join(cache, dir), { recursive: true })
  const order = (platform, env = {}) => browserPlaces({ platform, home: join(root, 'home'), env: { PLAYWRIGHT_BROWSERS_PATH: cache, ...env } })
  const linux = order('linux', { PATH: '/usr/local/bin:/usr/bin' })
  const first = (part) => linux.findIndex((path) => path.startsWith(join(cache, part)))
  assert.equal(first('chromium_headless_shell-1234'), 0)
  assert.ok(first('chromium-1234') > 0 && first('chromium-999') > first('chromium-1234'), '999 is older than 1234')
  assert.ok(!linux.some((path) => /ffmpeg|firefox/.test(path)))
  assert.ok(linux.indexOf(join('/usr/bin', 'google-chrome')) > first('chromium-999'))
  assert.ok(order('darwin').includes(join('/Applications', 'Google Chrome.app/Contents/MacOS/Google Chrome')))
  assert.ok(order('win32', { PROGRAMFILES: 'C:/Program Files' }).includes(join('C:/Program Files', 'Google/Chrome/Application/chrome.exe')))
})

test('without a browser anywhere the search gives null', () => {
  for (const platform of ['linux', 'win32']) assert.equal(findBrowser({ platform, home: join(root, 'nobody'), env: {} }), null)
})

test('play says what is wrong when it cannot start a browser, and leaves nothing behind', async () => {
  const never = () => assert.fail('there is no page to play on')
  await assert.rejects(play({ browser: null }, never), /no Chromium or Chrome found .* nothing was downloaded: hand in the path/)
  await assert.rejects(play({ browser: join(root, 'nowhere') }, never), /no browser at .*nowhere/)
  await assert.rejects(play({ browser: process.execPath }, never), /the browser ended: [^]*bad option/, 'node is no browser: its own words are in the message')
  assert.deepEqual(profiles(temp), [])
})

test('a folder is served with the types modules need, uncached, and nothing outside it', async () => {
  const site = folder('site/sub')
  writeFileSync(join(root, 'secret.txt'), 'secret')
  for (const file of ['index.html', 'a b.js', 'x.glb']) writeFileSync(join(site, '..', file), file)
  writeFileSync(join(site, 'index.html'), 'sub')
  const { url, close } = await serve(join(root, 'site'))
  try {
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
    const get = async (path) => { const r = await fetch(url + path); return [r.status, r.headers.get('content-type'), await r.text(), r.headers.get('cache-control')] }
    assert.deepEqual(await get('?seed=1'), [200, 'text/html', 'index.html', 'no-store'])
    assert.deepEqual((await get('a%20b.js')).slice(0, 2), [200, 'text/javascript'])
    assert.deepEqual((await get('x.glb')).slice(0, 2), [200, 'application/octet-stream'])
    assert.equal((await get('sub/'))[2], 'sub')
    assert.equal((await get('favicon.ico'))[0], 204, 'a missing icon is no error of the game')
    for (const path of ['none.js', '..%2fsecret.txt', '%2e%2e%2fsecret.txt', '%']) assert.equal((await get(path))[0], 404, path)
  } finally { close() }
  await assert.rejects(serve(join(root, 'nowhere')), /no such folder to serve/)
})

const PAGE = `<!doctype html><body style="margin:0"><button id="go">go</button><input id="name"><script type="module">
window.seen = []
for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click']) addEventListener(type, (e) => seen.push({ type, code: e.code, key: e.key, shift: e.shiftKey, repeat: e.repeat, real: e.isTrusted, on: e.target.id, at: performance.now() }))
window.focused = document.hasFocus()
console.log('hello', 1, null)
console.warn('careful')
setTimeout(() => { throw new Error('thrown later') })
</script>`

test('keys, mouse, pictures, messages and frame times of a real page', needsBrowser, async () => {
  writeFileSync(join(folder('page'), 'index.html'), PAGE)
  const picture = join(root, 'shots/new/one.png')
  const result = await play({ folder: join(root, 'page'), width: 640, height: 360 }, async (page) => {
    await page.goto('?seed=7')
    assert.equal(await page.evaluate('location.search'), '?seed=7')
    assert.equal(await page.evaluate('focused'), true)

    await page.press('ArrowUp', 300)
    await page.down('ShiftLeft')
    await page.down('KeyW')
    await page.down('KeyW')
    await page.up('KeyW')
    await page.up('ShiftLeft')
    await page.click('#go')
    await page.click('#name')
    await page.press('KeyQ')
    assert.equal(await page.evaluate('document.getElementById("name").value'), 'q')
    const seen = await page.evaluate('seen')
    assert.ok(seen.every((one) => one.real), 'every event is one the browser made, not a script')
    const [down, up] = seen
    assert.deepEqual([down.type, down.code, up.type], ['keydown', 'ArrowUp', 'keyup'])
    assert.ok(up.at - down.at >= 290, `held for ${up.at - down.at} ms`)
    assert.deepEqual(seen.filter((one) => one.code === 'KeyW').map((one) => [one.type, one.key, one.shift, one.repeat]), [['keydown', 'W', true, false], ['keydown', 'W', true, true], ['keyup', 'W', true, false]])
    assert.deepEqual(seen.filter((one) => one.on === 'go').map((one) => one.type), ['pointerdown', 'pointerup', 'click'])

    await page.screenshot(picture)
    const png = readFileSync(picture)
    assert.deepEqual([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ['PNG', 640, 360])
    await page.resize(375, 812)
    assert.deepEqual(await page.evaluate('[innerWidth, innerHeight]'), [375, 812])

    const frames = await page.frameTimes(20)
    assert.equal(frames.ms.length, 20)
    assert.ok(frames.median > 0 && frames.median <= frames.p95 && frames.p95 <= frames.max)
    assert.equal(typeof frames.renderer, 'string')

    await page.until('new Promise((done) => setTimeout(done, 5, true))')
    assert.deepEqual(page.log.slice(0, 2), [{ type: 'log', text: 'hello 1 null' }, { type: 'warning', text: 'careful' }])
    assert.match(page.log[2].text, /thrown later/)
    assert.equal(page.log[2].type, 'error')

    assert.equal(await page.evaluate("confirm('again?')"), true, 'a dialog is answered, or the page would stand still')
    assert.deepEqual(page.log.at(-1), { type: 'dialog', text: 'again?' })
    await assert.rejects(page.evaluate('nothing.here'), /nothing\.here: ReferenceError/)
    await assert.rejects(page.until('false', 50), /not true after 50 ms: false[^]*thrown later/)
    await assert.rejects(page.click('#none'), /nothing on the page matches #none/)
    await assert.rejects(page.press('w'), /unknown key "w"/)
    return 'what the script returned'
  })
  assert.equal(result, 'what the script returned')
  assert.deepEqual(profiles(temp), [], 'the profile is gone')
})

test('the slice template can be started, lost and restarted with real keys and buttons', needsBrowser, async () => {
  // The real template with the stand-in for three.js, so that no network is needed: nothing is drawn.
  const template = fileURLToPath(new URL('../../plugins/engine-web/skills/new-slice/template/', import.meta.url))
  const slice = folder('slice')
  cpSync(template, slice, { recursive: true })
  const edit = (from, to, find, put) => { const text = readFileSync(from, 'utf8'); assert.ok(text.includes(find), find); writeFileSync(to, text.replace(find, put)) }
  edit(join(slice, 'index.html'), join(slice, 'index.html'), 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js', './three.js')
  edit(fileURLToPath(new URL('./three-stub.mjs', import.meta.url)), join(slice, 'three.js'), '{ this.loop = callback }', '{ const tick = () => { callback(); requestAnimationFrame(tick) }; tick() }')

  await play({ folder: slice }, async (page) => {
    const game = () => page.evaluate('window.__game')
    await page.goto('?seed=1')
    await page.until('window.__game')
    const fresh = await game()
    assert.deepEqual([fresh.phase, fresh.score, fresh.time], ['ready', 0, 0])

    await page.press('Enter')
    await page.until("window.__game.phase === 'playing' && window.__game.time > 0")
    await page.press('ArrowUp', 300)
    await page.until("window.__game.held === ''")
    const moved = await game()
    assert.ok(moved.player.z > fresh.player.z)

    // Fail on purpose: line up with the first obstacle, then drive into it.
    const target = moved.obstacles[0]
    const side = target.x > moved.player.x ? 'ArrowRight' : 'ArrowLeft'
    await page.down(side)
    await page.until(`Math.abs(window.__game.player.x - ${target.x}) < 0.9`)
    await page.up(side)
    await page.down('ArrowUp')
    await page.until("window.__game.phase === 'failed'")
    const failed = await game()

    // ArrowUp is still down through the restart and must not move the new run.
    assert.deepEqual(await game(), failed)
    await page.press('KeyR')
    await page.until("window.__game.phase === 'ready'")
    assert.deepEqual(await game(), fresh)
    await page.press('Enter')
    await page.until('window.__game.time > 0.2')
    assert.equal((await game()).player.z, fresh.player.z)
    await page.up('ArrowUp')
    await page.press('ArrowUp', 200)
    assert.ok((await game()).player.z > fresh.player.z)

    await page.click('[data-input=restart]')
    await page.until("window.__game.phase === 'ready'")
    await page.click('[data-input=start]')
    await page.until("window.__game.phase === 'playing'")
    await page.click('[data-input=up]', 200)
    assert.ok((await game()).player.z > fresh.player.z)
    assert.deepEqual(page.log.filter((one) => one.type === 'error'), [])
  })
})

const kit = new URL('../../plugins/engine-web/skills/web-real-input-playtest/kit/browser.mjs', import.meta.url).href
const processesOf = (dir) => spawnSync('ps', ['-axww', '-o', 'args'], { encoding: 'utf8' }).stdout.split('\n').filter((line) => line.includes(dir))

test('browser and profile are gone after an error, a signal and a crash of the script', { ...needsBrowser, skip: needsBrowser.skip || (process.platform === 'win32' && 'reads the process list with ps') }, async () => {
  const run = async (name, body) => {
    const dir = folder(`end-${name}`)
    const script = join(root, `${name}.mjs`)
    writeFileSync(script, `import { play } from ${JSON.stringify(kit)}\nawait play({}, async (page) => { console.log('ready'); await new Promise((go) => process.stdin.once('data', go)); ${body} })\n`)
    const child = spawn(process.execPath, [script], { env: { ...process.env, TMPDIR: dir }, stdio: 'pipe' })
    let output = ''
    let running = 0
    child.stderr.on('data', (text) => { output += text })
    child.stdout.once('data', () => { running = processesOf(dir).length; child.stdin.write('go') })
    const status = await new Promise((done) => child.once('close', done))
    for (let i = 0; i < 50 && processesOf(dir).length; i++) await sleep(100)
    assert.ok(running > 0, 'the browser ran')
    return { status, output, processes: processesOf(dir), profiles: profiles(dir) }
  }
  const [error, signal, crash] = await Promise.all([
    run('error', "throw new Error('the script failed')"),
    run('signal', "process.kill(process.pid, 'SIGTERM'); await page.until('false', 60000)"),
    run('crash', "setTimeout(() => { throw new Error('outside of play') }); await page.until('false', 60000)"),
  ])
  assert.match(error.output, /the script failed/)
  assert.match(crash.output, /outside of play/)
  assert.deepEqual([error.status, signal.status, crash.status], [1, 143, 1])
  for (const [name, one] of Object.entries({ error, signal, crash })) assert.deepEqual([one.processes, one.profiles], [[], []], name)
})

test('a helper that outlives the browser does not bring the profile back', { skip: process.platform === 'win32' && 'needs a script that can be started as a program', timeout: 60000 }, async () => {
  const fake = join(root, 'fake-browser')
  writeFileSync(fake, `#!/usr/bin/env node
const { spawn } = require('node:child_process'), { mkdirSync, writeFileSync } = require('node:fs')
if (process.env.HELPER) {
  const dir = process.argv.find((one) => one.startsWith('--user-data-dir=')).slice(16) + '/Default'
  setInterval(() => { mkdirSync(dir, { recursive: true }); writeFileSync(dir + '/late', '') }, 5)
  setTimeout(() => process.exit(), 5000)
} else {
  // One in the browser's process group and one in a group of its own, as Chromium's crash handler is.
  for (const detached of [false, true]) spawn(process.execPath, [__filename, ...process.argv.slice(2)], { env: { ...process.env, HELPER: '1' }, stdio: 'ignore', detached })
  setInterval(() => {}, 1000)
}
`, { mode: 0o755 })
  const dir = folder('end-helper')
  const script = join(root, 'helper.mjs')
  writeFileSync(script, `import { play } from ${JSON.stringify(kit)}\nawait play({ browser: ${JSON.stringify(fake)} }, () => {})\n`)
  const child = spawn(process.execPath, [script], { env: { ...process.env, TMPDIR: dir }, stdio: 'ignore' })
  const ended = new Promise((done) => child.once('close', done))
  while (!profiles(dir).some((name) => readdirSync(join(dir, name)).includes('Default'))) await sleep(20)
  child.kill('SIGTERM')
  assert.equal(await ended, 143)
  await sleep(300)
  assert.deepEqual([processesOf(dir), profiles(dir)], [[], []])
})
