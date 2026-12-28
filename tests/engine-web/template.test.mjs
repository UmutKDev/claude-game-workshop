// Boots the template's real main.js and input.js in node, against a fake page built from the real
// index.html and a stand-in for three.js. Events here are objects handed to the page's own
// listeners: this checks the wiring. It is not a browser and not a playtest.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import module from 'node:module'
import { readFileSync, readdirSync, rmSync } from 'node:fs'
import { runHook, tempProject } from '../helpers/run-hook.mjs'

const plugin = new URL('../../plugins/engine-web/', import.meta.url)
const template = new URL('skills/new-slice/template/', plugin)
const read = (file, base = template) => readFileSync(new URL(file, base), 'utf8')
const html = read('index.html')
const PIN = 'https://cdn.jsdelivr.net/npm/three@0.188.0/'
const FRAME = 1000 / 60

const canBoot = typeof module.registerHooks === 'function'
if (canBoot) {
  module.registerHooks({
    resolve: (specifier, context, next) => (specifier === 'three'
      ? { url: new URL('./three-stub.mjs', import.meta.url).href, shortCircuit: true }
      : next(specifier, context)),
  })
}
const needsHooks = canBoot ? {} : { skip: 'needs module.registerHooks (Node 22.15 or later)' }

let boots = 0
async function boot(search = '') {
  const listeners = {}
  const element = (dataset = {}) => ({
    textContent: '', hidden: false, dataset, listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn) },
    fire(type) { for (const fn of this.listeners[type] ?? []) fn({ preventDefault() {} }) },
  })
  // Only ids and buttons that exist in index.html exist here, so a typo in main.js fails the boot.
  const byId = Object.fromEntries([...html.matchAll(/\sid="([\w-]+)"/g)].map((m) => [m[1], element()]))
  byId.selftest.hidden = /<pre id="selftest" hidden>/.test(html)
  const buttons = Object.fromEntries([...html.matchAll(/data-input="(\w+)"/g)].map((m) => [m[1], element({ input: m[1] })]))
  let clock = 1000
  Object.assign(globalThis, {
    window: {
      location: { search }, innerWidth: 800, innerHeight: 600, devicePixelRatio: 2,
      addEventListener(type, fn) { (listeners[type] ??= []).push(fn) },
    },
    document: { getElementById: (id) => byId[id] ?? null, querySelectorAll: () => Object.values(buttons) },
  })
  Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true, writable: true })

  await import(`${new URL('src/main.js', template).href}?boot=${++boots}`)
  const { WebGLRenderer } = await import('./three-stub.mjs')
  const renderer = WebGLRenderer.last
  const page = {
    window: globalThis.window, byId, buttons, renderer,
    get game() { return globalThis.window.__game },
    frames(count = 1, ms = FRAME) { for (let i = 0; i < count; i++) { clock += ms; renderer.loop() } return page },
    // Returns true when the page called preventDefault on the event.
    key(type, code, extra = {}) {
      let prevented = false
      for (const fn of listeners[type] ?? []) fn({ code, repeat: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault() { prevented = true }, ...extra })
      return prevented
    },
    tap(code) { page.key('keydown', code); page.key('keyup', code); return page },
    blur() { for (const fn of listeners.blur ?? []) fn({}); return page },
    resize(width, height) {
      Object.assign(globalThis.window, { innerWidth: width, innerHeight: height })
      for (const fn of listeners.resize ?? []) fn({})
      return page
    },
  }
  return page
}

test('the import map pins three.js and its addons to 0.188.0 and comes before the module script', () => {
  const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1])
  assert.deepEqual(map, { imports: { three: `${PIN}build/three.module.js`, 'three/addons/': `${PIN}examples/jsm/` } })
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('type="module"'))
})

test('the version guard of studio-core asks when the pin of the template changes, in both entries or in one', (t) => {
  const cwd = tempProject({ 'index.html': html })
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const guard = (old_string, new_string, replace_all = false) => runHook('plugins/studio-core/hooks/version-guard.mjs', { tool_name: 'Edit', cwd, tool_input: { file_path: 'index.html', old_string, new_string, replace_all } }).json?.hookSpecificOutput
  for (const answer of [guard('three@0.188.0', 'three@0.186.0', true), guard('three@0.188.0/build', 'three@0.186.0/build'), guard('three@0.188.0/examples', 'three@0.186.0/examples')]) {
    assert.equal(answer?.permissionDecision, 'ask')
    assert.match(answer.permissionDecisionReason, /0\.188\.0 -> 0\.186\.0/)
  }
  assert.equal(guard('Playable slice', 'My slice'), undefined, 'another edit of the page is not a version change')
})

test('the manifest declares exactly the hosts the template reaches at run time', () => {
  const files = ['index.html', ...readdirSync(new URL('src/', template)).map((f) => `src/${f}`)]
  const hosts = new Set(files.flatMap((f) => [...read(f).matchAll(/https?:\/\/([\w.-]+)/g)].map((m) => m[1])))
  assert.deepEqual(JSON.parse(read('.claude-plugin/plugin.json', plugin)).network.hosts, [...hosts])
  assert.deepEqual([...hosts], ['cdn.jsdelivr.net'])
})

test('the skill lists exactly the three.js classes main.js uses, so they can be checked against another revision', () => {
  const used = [...new Set([...read('src/main.js').matchAll(/THREE\.(\w+)/g)].map((m) => m[1]))].sort()
  const listed = read('skills/new-slice/SKILL.md', plugin).match(/uses only ([\s\S]*?)\. It was written against r188/)[1]
  assert.deepEqual([...listed.matchAll(/`(\w+)`/g)].map((m) => m[1]).sort(), used)
})

test('boot: ready on the requested seed, with the overlay, the message and the state hooks', needsHooks, async () => {
  const page = await boot('?seed=5')
  assert.equal(page.renderer.shadowMap.enabled, true)
  assert.deepEqual(page.renderer.size, { width: 800, height: 600 })
  assert.equal(page.renderer.pixelRatio, 2)
  assert.equal(page.renderer.options.preserveDrawingBuffer, false)
  for (const id of ['message', 'debug', 'touch']) assert.equal(page.byId[id].hidden, false, id)
  assert.deepEqual(page.resize(1024, 500).renderer.size, { width: 1024, height: 500 })
  page.frames(20)
  assert.equal(page.byId.message.textContent, 'Enter or Space to start')
  assert.match(page.byId.debug.textContent, /^frame 16\.7 ms \(worst 16\.7\)\ndraw calls 12\nseed 5 {2}state ready\nscore 0\/5 {2}time 0\.00 s$/)
  assert.equal(page.byId.selftest.hidden, true)
  assert.equal(page.window.__selftest, undefined)
  assert.deepEqual(JSON.parse(page.window.render_game_to_text()), page.game)
  page.game.score = 99
  assert.equal(page.game.score, 0, 'window.__game is a copy; writing to it changes nothing')
  assert.equal((await boot('?seed=abc')).game.seed, 1, 'a seed that is not a number falls back to 1')
})

test('keys: a tap shorter than one step starts the run, and arrows and WASD share a channel', needsHooks, async () => {
  const page = await boot()
  page.tap('Enter').frames(2)
  assert.equal(page.game.phase, 'playing')
  assert.equal(page.key('keydown', 'ArrowUp'), true, 'arrow keys must not scroll the page')
  page.frames(10)
  assert.equal(page.game.held, 'up')
  page.key('keydown', 'KeyW')
  page.key('keyup', 'ArrowUp')
  assert.equal(page.frames(2).game.held, 'up', 'W still holds the channel after the arrow is released')
  page.key('keyup', 'KeyW')
  page.key('keydown', 'KeyD')
  assert.equal(page.frames(2).game.held, 'right')
  assert.ok(page.game.player.z > 2 && page.game.player.x > 0)
  assert.equal(page.byId.message.textContent, '')
  // The camera stays behind and above the box and aims ahead of it (scene z is the negated game z).
  const { position, lookedAt } = page.renderer.camera
  assert.ok(position.z > -page.game.player.z && position.y > 0 && lookedAt.z < -page.game.player.z)
})

test('blur drops held keys, and a browser shortcut is left alone', needsHooks, async () => {
  const page = await boot()
  page.tap('Space').frames(2)
  page.key('keydown', 'ArrowUp')
  assert.equal(page.frames(5).game.held, 'up')
  page.blur()
  assert.equal(page.frames(2).game.held, '')
  page.key('keydown', 'ArrowUp', { repeat: true })
  assert.equal(page.frames(2).game.held, '', 'auto-repeat does not bring the key back')
  const time = page.game.time
  assert.equal(page.key('keydown', 'KeyR', { metaKey: true }), false, 'reload shortcut is not swallowed')
  assert.ok(page.frames(2).game.time > time, 'and it did not restart the run')
})

test('restart through the key listeners: fresh state, no slide, and a key still held does nothing until pressed again', needsHooks, async () => {
  const page = await boot('?seed=1')
  const fresh = page.game
  assert.ok(Math.abs(fresh.obstacles[0].x) < 1.25, 'this seed puts the first obstacle straight ahead')
  page.tap('Enter').frames(2)
  page.key('keydown', 'ArrowUp')
  page.frames(120)
  assert.equal(page.game.phase, 'failed')
  assert.equal(page.byId.message.textContent, 'Failed. R to restart')
  const failedView = page.renderer.camera.position.z
  page.tap('KeyR') // ArrowUp is never released
  for (let i = 0; i < 6; i++) {
    // Start z is 2 and the follow distance 9. Short frames land between steps, where a blend from the old run would show.
    const z = page.frames(1, 10).renderer.camera.position.z
    assert.ok(z === failedView || z === -2 + 9, `the view must snap to the new run, not slide there (z ${z})`)
  }
  assert.deepEqual(page.game, fresh)
  assert.equal(page.renderer.camera.position.z, -2 + 9)
  page.tap('Enter').frames(20)
  assert.equal(page.game.phase, 'playing')
  assert.equal(page.game.player.z, 2)
  page.key('keyup', 'ArrowUp')
  page.key('keydown', 'ArrowUp')
  assert.ok(page.frames(10).game.player.z > 2)
})

test('touch buttons write the same channels as keys', needsHooks, async () => {
  const page = await boot()
  assert.deepEqual(Object.keys(page.buttons).sort(), ['down', 'left', 'restart', 'right', 'start', 'up'])
  page.buttons.start.fire('pointerdown')
  page.buttons.start.fire('pointerup')
  assert.equal(page.frames(2).game.phase, 'playing')
  page.buttons.up.fire('pointerdown')
  assert.equal(page.frames(5).game.held, 'up')
  page.buttons.restart.fire('pointerdown') // second finger, the first is still on "up"
  page.buttons.restart.fire('pointerup')
  page.frames(2)
  page.buttons.start.fire('pointerdown')
  page.buttons.start.fire('pointerup')
  assert.equal(page.frames(10).game.player.z, 2, 'the finger that stayed down does not move the new run')
  page.buttons.up.fire('pointerleave')
  page.buttons.up.fire('pointerdown')
  assert.ok(page.frames(10).game.player.z > 2)
})

test('a long hitch is capped instead of simulated as a burst', needsHooks, async () => {
  const page = await boot()
  page.tap('Enter').frames(2)
  const before = page.game.time
  page.frames(1, 5000)
  const simulated = page.game.time - before
  assert.ok(simulated > 0 && simulated <= 0.1 + 1 / 60 + 1e-9, `simulated ${simulated} s for a 5 s gap`)
})

test('?shadows=0 and ?capture: no shadow pass, a canvas of the asked size at pixel ratio 1, only the scene on screen', needsHooks, async () => {
  const page = await boot('?seed=5&shadows=0&capture=640x360')
  assert.equal(page.renderer.shadowMap.enabled, false)
  assert.equal(page.renderer.pixelRatio, 1)
  assert.equal(page.renderer.options.preserveDrawingBuffer, true, 'a saved canvas must hold the frame')
  for (const id of ['message', 'debug', 'touch']) assert.equal(page.byId[id].hidden, true, id)
  assert.equal(page.byId.selftest.hidden, true)
  page.resize(1024, 500).frames(2)
  assert.deepEqual(page.renderer.size, { width: 640, height: 360 }, 'the window does not change the frame')
  assert.equal(page.renderer.camera.aspect, 640 / 360)
  assert.deepEqual(page.game, (await boot('?seed=5')).game, 'neither parameter touches the game state')
  const keys = await boot('?capture=640x360')
  assert.equal(keys.renderer.shadowMap.enabled, true, 'capture alone leaves shadows on')
  assert.equal(keys.tap('Enter').frames(2).game.phase, 'playing', 'keys still work in capture mode')
  assert.equal((await boot('?capture=640')).byId.debug.hidden, false, 'a malformed size is ignored and the overlays stay')
})

test('every URL parameter the page reads is documented where a reader looks for it', () => {
  const keys = [...read('src/params.js').matchAll(/params\.get\('(\w+)'\)/g)].map((m) => m[1])
  assert.deepEqual(keys.sort(), ['capture', 'seed', 'selftest', 'shadows'])
  const docs = { 'index.html': html.match(/<!--[\s\S]*?-->/)[0], 'new-slice': read('skills/new-slice/SKILL.md', plugin), 'web-real-input-playtest': read('skills/web-real-input-playtest/SKILL.md', plugin) }
  for (const [name, text] of Object.entries(docs)) {
    for (const key of keys) assert.ok(text.includes(`?${key}=`), `${name} does not mention ?${key}=`)
    assert.match(text, /game-records\/baseline\.json/, `${name} must say where the capture size is recorded`)
  }
  // #touch sets display: flex, which wins over the hidden attribute unless this rule is present.
  assert.match(html, /\[hidden\]\s*\{\s*display:\s*none\s*!important/)
})

test('?selftest=1 publishes the result, shows it, and leaves a fresh game', needsHooks, async () => {
  const page = await boot('?selftest=1&seed=9')
  assert.equal(page.window.__selftest.ok, true)
  assert.equal(page.window.__selftest.steps.length, 8)
  assert.equal(page.byId.selftest.hidden, false)
  assert.deepEqual(JSON.parse(page.byId.selftest.textContent), page.window.__selftest)
  assert.deepEqual(page.game, (await boot('?seed=9')).game)
})
