// src/menu.js and what src/input.js hands it, on the real markup of index.html and without a browser.
// The DOM below is as small as the two files allow: it knows no layout and no style, so what the
// style sheet hides is marked as hidden by the test. Whether a screen looks right is judged on a
// screenshot, not here.
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STEP, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { STAGES } from '../src/stages.js'
import { DEFAULTS, createSettings } from '../src/settings.js'
import { createInput } from '../src/input.js'
import { createMenu } from '../src/menu.js'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const html = read('index.html')
const EARLY = { lost: 600, won: 1700 } // ms: as long as this Space chooses nothing on the plate, and Enter neither where the plate comes up late
let clock = 0 // ms, what performance.now() says
mock.method(performance, 'now', () => clock)

// ---- the DOM

function element(tag, attributes = {}, parent = null) {
  const data = Object.entries(attributes).filter(([name]) => name.startsWith('data-')).map(([name, value]) => [name.slice(5), value])
  const has = (one, name, value) => { const found = name.startsWith('data-') ? one.dataset[name.slice(5)] : one.attributes[name]; return found !== undefined && (value === undefined || found === value) }
  // One simple selector: a tag, classes and [attribute="value"].
  const is = (one, simple) => [...simple.matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]|([\w-]+)/g)].every(([, name, attribute, value, tagName]) => (name ? one.attributes.class?.split(' ').includes(name) : attribute ? has(one, attribute, value) : one.tag === tagName))
  const one = {
    tag, attributes, parent, dataset: Object.fromEntries(data), children: [], listeners: {}, disabled: false, hidden: false, value: '',
    get type() { return attributes.type },
    set type(value) { attributes.type = value },
    setAttribute(name, value) { attributes[name] = value },
    removeAttribute(name) { delete attributes[name] },
    append(...more) { for (const child of more) { if (child.tag) child.parent = one; one.children.push(child) } },
    replaceChildren(...more) { one.children = []; one.append(...more) },
    get textContent() { return one.children.map((child) => child.textContent ?? child).join('').trim() },
    set textContent(text) { one.children = [text] },
    get nextElementSibling() { const all = parent.children.filter((child) => child.tag); return all[all.indexOf(one) + 1] },
    get all() { return one.children.filter((child) => child.tag).flatMap((child) => [child, ...child.all]) },
    matches: (selector) => selector.split(',').some((chain) => {
      const parts = chain.trim().split(/\s+/)
      if (!is(one, parts.pop())) return false
      for (let at = one.parent; at && parts.length; at = at.parent) if (is(at, parts.at(-1))) parts.pop()
      return !parts.length
    }),
    closest: (selector) => (one.matches(selector) ? one : one.parent?.closest(selector) ?? null),
    querySelectorAll: (selector) => one.all.filter((child) => child.matches(selector)),
    querySelector: (selector) => one.querySelectorAll(selector)[0] ?? null,
    getClientRects: () => (one.hidden ? [] : [{}]),
    focus() { if (!one.disabled) document.activeElement = one },
    blur() { document.activeElement = document.body },
    addEventListener(type, listener) { one.listeners[type] = listener },
    fire(type) { for (let at = one; at; at = at.parent) at.listeners[type]?.({ target: one }) },
  }
  return one
}

// The markup of #hud as elements.
function markup() {
  const start = html.indexOf('<div id="hud">')
  const top = element('body')
  let at = top
  for (const [, close, tag, attributes, single, text] of html.slice(start, html.indexOf('<pre id="selftest"')).matchAll(/<(\/?)(\w+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
    if (text) { at.children.push(text); continue }
    if (close) { assert.equal(at.tag, tag, 'every element is closed where it was opened'); at = at.parent; continue }
    const made = element(tag, Object.fromEntries([...attributes.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? ''])), at)
    at.children.push(made)
    if (!single && tag !== 'input') at = made
  }
  assert.equal(at, top)
  return top.children[0]
}

// ---- the page: the menu on that markup, over a game that writes down what it was asked for

function page({ phase = 'title', settings = createSettings({ storage: null }) } = {}) {
  const root = markup()
  const body = element('body')
  globalThis.document = { body, activeElement: body, createElement: (tag) => element(tag) }
  const calls = []
  let paused = false
  const setPaused = (on) => { if (paused !== on) { paused = on; menu.paused() } }
  // The same names as `game` in src/main.js. There a start reaches the menu with the first tick of the run.
  const game = {
    start: () => { calls.push('start'); setPaused(false); menu.phase('run') },
    retry: () => { calls.push('retry'); setPaused(false); menu.phase('run') },
    pause: () => { calls.push('pause'); setPaused(true) },
    resume: () => { calls.push('resume'); setPaused(false) },
    quit: () => { calls.push('quit'); setPaused(false); menu.phase('title') },
    get paused() { return paused },
    settings,
    sound: { on: true, set(on) { this.on = on } },
    stages: { names: STAGES.map((stage) => stage.name), now: STAGES.length, last: STAGES.length, set(n) { this.now = n } },
  }
  const menu = createMenu({ root, game })
  menu.phase(phase)
  const find = (selector) => root.querySelector(selector) ?? assert.fail(`index.html has no ${selector}`)
  const screen = (name = menu.top) => find(`[data-screen="${name}"]`)
  return {
    root, game, menu, calls, find, screen,
    choices: (name) => screen(name).querySelectorAll('button, input'),
    key: (code, more) => menu.key({ code, repeat: false, ...more }),
    get focus() { return document.activeElement === body ? null : document.activeElement },
    take: () => calls.splice(0),
  }
}
const FOOT = { title: 'title', pause: 'pause', plate: 'lost' } // the screens that stand on none, and the phase each comes with
function pageAt(foot, options) {
  const p = page({ phase: foot === 'pause' ? 'run' : FOOT[foot], ...options })
  if (foot === 'pause') p.game.pause()
  p.take()
  return p
}

// ---- index.html and menu.js know the same names

test('every screen, choice and setting of index.html is known to menu.js, and the other way round', () => {
  const inHtml = (name) => [...new Set([...html.matchAll(new RegExp(`data-${name}="([\\w-]+)"`, 'g'))].map((m) => m[1]))].sort()
  const opened = inHtml('open')
  assert.deepEqual(inHtml('screen'), [...Object.keys(FOOT), ...opened].sort(), 'a screen is the foot of the stack or some choice opens it')
  for (const foot of Object.keys(FOOT)) assert.equal(pageAt(foot).menu.top, foot)
  assert.deepEqual(inHtml('setting'), [...Object.keys(DEFAULTS), 'sound'].sort())
  const known = /const DO = \{([\s\S]*?)\n {2}\}/.exec(read('src/menu.js'))[1].split(',').map((part) => /^\s*(\w+)/.exec(part)?.[1]).filter(Boolean)
  assert.deepEqual(inHtml('do'), known.sort())
  for (const name of inHtml('screen')) assert.ok(html.includes(`#hud[data-top="${name}"] [data-screen="${name}"]`), `the style sheet shows ${name} when it is on top`)
})

test('main.js gives the menu everything it asks for, and the game of these tests has the same names', () => {
  const asked = new Set([...read('src/menu.js').matchAll(/\bgame\.(\w+)/g)].map((m) => m[1]))
  const given = [.../\nconst game = \{([\s\S]*?)\n\}/.exec(read('src/main.js'))[1].matchAll(/\n {2}(?:get )?(\w+)/g)].map((m) => m[1])
  assert.deepEqual([...asked].sort(), given.sort())
  assert.deepEqual(Object.keys(page().game).sort(), given)
})

test('each choice does what it is named for, by a click on it or on what is written in it', () => {
  const does = { start: 'start', retry: 'retry', fresh: 'start', pause: 'pause', resume: 'resume', quit: 'quit' }
  for (const [name, call] of Object.entries(does)) {
    const p = pageAt(name === 'start' ? 'title' : name === 'resume' ? 'pause' : 'plate')
    const one = p.find(`[data-do="${name}"]`)
    ;(one.all[0] ?? one).fire('click')
    assert.deepEqual(p.take(), [call], name)
  }
  const p = page()
  p.screen().fire('click')
  assert.deepEqual([p.calls, p.menu.top], [[], 'title'], 'a click beside the choices chooses nothing')
})

// ---- the stack of screens

test('the foot of the stack is the screen of the phase: title, nothing in a run, pause, and the plate at either end', () => {
  const p = page()
  const seen = () => [p.menu.top, p.root.dataset.phase, p.root.dataset.top, p.focus?.textContent ?? null]
  assert.deepEqual(seen(), ['title', 'title', 'title', 'Take the road'])
  p.menu.phase('run')
  assert.deepEqual(seen(), [null, 'run', 'run', null], 'no button keeps the focus in a run: Space would press it')
  p.game.pause()
  assert.deepEqual(seen(), ['pause', 'run', 'pause', 'Go on'])
  p.game.resume()
  assert.deepEqual(seen(), [null, 'run', 'run', null])
  for (const end of ['lost', 'won']) {
    p.menu.phase(end)
    assert.deepEqual([p.menu.top, p.root.dataset.phase, p.root.dataset.top, p.focus.dataset.do], ['plate', end, 'plate', 'retry'])
  }
})

test('a page opens on top with its first choice in focus, and every way back returns the focus to where it came from', () => {
  for (const foot of Object.keys(FOOT)) {
    const p = pageAt(foot)
    const openers = p.choices().filter((one) => one.dataset.open)
    assert.ok(openers.length, foot)
    const ways = [() => p.key('Escape'), () => p.key('Backspace'), () => p.key('KeyP'), () => p.screen().querySelector('[data-do="back"]').fire('click')]
    for (const opener of openers) for (const back of ways) {
      opener.focus()
      p.key('Enter')
      assert.deepEqual([p.menu.top, p.root.dataset.top], [opener.dataset.open, opener.dataset.open])
      assert.equal(p.focus, p.choices()[0])
      back()
      assert.deepEqual([p.menu.top, p.focus], [foot, opener])
    }
    assert.deepEqual(p.calls, [], 'and the game heard nothing of it')
  }
})

test('one step back from the pause goes on with the run, and there is no way back from the title or the plate', () => {
  for (const code of ['Escape', 'KeyP', 'Backspace']) {
    const p = pageAt('pause')
    assert.equal(p.key(code), true)
    assert.deepEqual([p.take(), p.menu.top], [['resume'], null], code)
    for (const foot of ['title', 'plate']) {
      const other = pageAt(foot)
      assert.equal(other.key(code), true)
      assert.deepEqual([other.calls, other.menu.top], [[], foot], `${code} on ${foot}`)
    }
  }
})

test('whatever lies on top is closed when the phase or the pause changes', () => {
  const p = pageAt('pause')
  p.find('[data-open="settings"]').fire('click')
  p.game.resume()
  assert.equal(p.menu.top, null)
  p.game.pause()
  assert.equal(p.menu.top, 'pause')
  p.find('[data-open="settings"]').fire('click')
  p.menu.phase('title')
  p.key('Escape')
  assert.deepEqual([p.menu.top, p.focus.dataset.do], ['title', 'start'])
})

// ---- the keys

test('the arrows, W and S go round the list and skip what is not shown', () => {
  const p = pageAt('plate')
  const [again, fresh, ...others] = p.choices()
  assert.equal(fresh.dataset.do, 'fresh')
  assert.match(html, /#plate\[data-checkpoint="false"\] \[data-do="fresh"\] \{ display: none; \}/)
  const round = (code, steps) => Array.from({ length: steps }, () => { assert.equal(p.key(code), true); return p.focus })
  assert.deepEqual(round('ArrowDown', 4), [fresh, ...others, again])
  assert.deepEqual(round('ArrowUp', 4), [...[...others].reverse(), fresh, again])
  fresh.hidden = true
  assert.deepEqual(round('KeyS', 3), [...others, again])
  assert.deepEqual(round('KeyW', 3), [...[...others].reverse(), again])
  p.key('ArrowDown', { repeat: true })
  assert.equal(p.focus, others[0], 'a held arrow goes on')
  for (const [code, end] of [['ArrowDown', again], ['ArrowUp', others.at(-1)]]) {
    p.focus.blur() // a click beside the choices
    p.key(code)
    assert.equal(p.focus, end, 'with no focus an arrow enters at its own end')
  }
})

test('the mouse and the keys share one selection', () => {
  const p = page()
  const [first, second, third] = p.choices()
  third.fire('pointerover')
  assert.equal(p.focus, third)
  p.screen().fire('pointerover')
  assert.equal(p.focus, third, 'beside the choices nothing changes')
  p.key('ArrowUp')
  assert.equal(p.focus, second)
  p.key('ArrowUp')
  assert.equal(p.focus, first)
})

test('a slider moves by a tenth between its ends, and says what it stands at', () => {
  const p = pageAt('pause')
  p.find('[data-open="settings"]').fire('click')
  const music = p.find('[data-setting="music"]')
  music.focus()
  const says = () => [p.game.settings.get('music'), music.value, music.attributes['aria-valuetext'], music.nextElementSibling.textContent]
  assert.deepEqual(says(), [1, '100', '100 %', '100 %'])
  p.key('ArrowLeft')
  assert.deepEqual(says(), [0.9, '90', '90 %', '90 %'])
  for (let i = 0; i < 12; i++) p.key('KeyA', { repeat: true })
  assert.deepEqual(says(), [0, '0', '0 %', '0 %'], 'a held key goes on to the end and no further')
  for (let i = 0; i < 3; i++) p.key('KeyD')
  assert.deepEqual(says(), [0.3, '30', '30 %', '30 %'], 'the steps add up without a rest')
  p.key('Enter')
  p.key('Space')
  assert.deepEqual([p.game.settings.get('music'), p.menu.top], [0.3, 'settings'], 'there is nothing to choose on a slider')
  for (let i = 0; i < 12; i++) p.key('ArrowRight')
  assert.equal(p.game.settings.get('music'), 1)
  music.value = '45' // dragged
  music.fire('input')
  assert.deepEqual(says(), [0.45, '45', '45 %', '45 %'])
  assert.equal(p.game.settings.get('effects'), 1, 'the other slider is another setting')
})

test('a switch goes over with Enter, Space, a click and either arrow, and shows where it stands', () => {
  const p = pageAt('pause')
  p.find('[data-open="settings"]').fire('click')
  const value = { sound: () => p.game.sound.on, shake: () => p.game.settings.get('shake'), calm: () => p.game.settings.get('calm') }
  for (const [name, now] of Object.entries(value)) {
    const one = p.find(`[data-setting="${name}"]`)
    assert.equal(one.attributes.role, 'switch')
    one.focus()
    for (const turn of [() => p.key('Enter'), () => p.key('Space'), () => one.fire('click'), () => p.key('ArrowLeft'), () => p.key('ArrowRight')]) {
      const before = now()
      turn()
      assert.equal(now(), !before, name)
      assert.deepEqual([one.attributes['aria-checked'], one.textContent], [String(now()), now() ? 'On' : 'Off'])
    }
    const still = now()
    p.key('Enter', { repeat: true })
    assert.equal(now(), still, 'a held key acts once')
  }
  const picture = p.find('[data-setting="quality"]')
  picture.focus()
  assert.equal(picture.textContent, 'High')
  p.key('Enter')
  assert.deepEqual([p.game.settings.get('quality'), picture.textContent], ['low', 'Low'])
  p.key('ArrowRight')
  assert.deepEqual([p.game.settings.get('quality'), picture.textContent], ['high', 'High'])
  p.game.sound.on = false // by M, which is the game's own
  p.menu.sync()
  assert.equal(p.find('[data-setting="sound"]').textContent, 'Off')
})

test('Space on the plate waits, so that a swing pressed too late chooses nothing; Enter waits after the gate alone, and no other screen waits', () => {
  const p = pageAt('plate')
  for (const [later, calls] of [[0, []], [EARLY.lost, []], [1, ['retry']]]) {
    clock += later
    assert.equal(p.key('Space'), true, 'taken all the same: it must not press the button by itself')
    assert.deepEqual(p.take(), calls)
  }
  p.menu.phase('lost')
  p.key('Space')
  assert.deepEqual(p.take(), [], 'each plate anew')
  p.key('Enter')
  assert.deepEqual(p.take(), ['retry'])
  p.menu.phase('won')
  for (const code of ['Space', 'Enter']) p.key(code)
  clock += EARLY.won
  for (const code of ['Space', 'Enter']) p.key(code)
  assert.deepEqual(p.take(), [], 'the plate has not come up yet')
  clock += 1
  p.key('Enter')
  assert.deepEqual(p.take(), ['retry'])
  const title = page()
  title.key('Space')
  assert.deepEqual(title.take(), ['start'])
})

test('R goes back to the last checkpoint and N to the start of the road from the pause and the plate, and neither starts the first run', () => {
  for (const foot of ['pause', 'plate']) for (const [code, call] of [['KeyR', 'retry'], ['KeyN', 'start']]) {
    for (const open of [false, true]) {
      const p = pageAt(foot)
      if (open) p.screen().querySelector('[data-open="settings"]').fire('click')
      assert.equal(p.key(code, { repeat: true }), true)
      assert.deepEqual(p.calls, [], 'a held key does not')
      p.key(code)
      assert.deepEqual([p.take(), p.menu.top], [[call], null], `${code} on ${foot}`)
    }
  }
  for (const code of ['KeyR', 'KeyN']) {
    const p = page()
    assert.equal(p.key(code), true)
    assert.deepEqual([p.calls, p.menu.top], [[], 'title'], code)
  }
})

test('R and N do not start the first run from a page that lies on the title either', () => {
  for (const code of ['KeyR', 'KeyN']) {
    const p = page()
    p.find('[data-open="settings"]').fire('click')
    p.key(code)
    assert.deepEqual([p.calls, p.menu.top], [[], 'settings'], code)
  }
})

test('Enter on the number pad chooses as Enter does, and a held one acts once', () => {
  const p = page()
  assert.equal(p.key('NumpadEnter', { repeat: true }), true)
  assert.deepEqual(p.calls, [])
  assert.equal(p.key('NumpadEnter'), true)
  assert.deepEqual(p.calls, ['start'])
})

test('the page of stages lists what the game has, marks the one that is on, and offers none the game cannot show', () => {
  const p = page()
  p.game.stages.last = 3 // the models did not load
  const { root } = p
  const menu = createMenu({ root, game: p.game })
  menu.phase('title')
  const list = p.find('[data-list]').children
  const on = () => list.filter((one) => one.attributes['aria-current'] === 'true').map((one) => one.dataset.stage)
  assert.deepEqual(list.map((one) => one.textContent), STAGES.map((stage) => `${stage.number} ${stage.name}`))
  assert.deepEqual(list.map((one) => one.disabled), STAGES.map((stage) => stage.number > 3))
  assert.deepEqual(on(), [String(STAGES.length)])
  p.find('[data-open="stages"]').fire('click')
  list[1].focus()
  menu.key({ code: 'Enter' })
  assert.deepEqual([p.game.stages.now, on(), menu.top], [2, ['2'], 'stages'], 'the page stays: another one can be tried')
  menu.key({ code: 'ArrowDown' })
  menu.key({ code: 'ArrowDown' })
  assert.equal(document.activeElement.dataset.do, 'back', 'the arrows skip a stage that cannot be chosen')
})

// ---- the menu and the run on one keyboard

function keyboard() {
  const p = page()
  const run = createRun(createRoute(), tuning)
  const listeners = {}
  const seen = { stage: [], sound: 0, gestures: 0 }
  // As in main.js: a choice asks the run itself, and not through input.js.
  Object.assign(p.game, { start: () => { run.restart('menu', { fresh: true }); p.menu.phase('run') }, retry: () => { run.restart('menu'); p.menu.phase('run') } })
  createInput({
    run, menu: p.menu, target: { addEventListener: (type, listener) => { listeners[type] = listener } },
    onStage: (n) => seen.stage.push(n), onSound: () => seen.sound++, onPause: p.game.pause, onGesture: () => seen.gestures++,
  })
  const press = (type) => (code, more) => { let prevented = false; listeners[type]({ code, repeat: false, preventDefault() { prevented = true }, ...more }); return prevented }
  return { ...p, run, seen, down: press('keydown'), up: press('keyup'), presses: () => run.log.presses.map((one) => `${one.action}${one.value ?? ''} ${one.by}`) }
}

test('a key belongs to the menu while a screen is on, and to the run otherwise', () => {
  const k = keyboard()
  assert.equal(k.down('ArrowDown'), true, 'the page does not scroll')
  assert.equal(document.activeElement, k.choices('title')[1])
  k.down('ArrowUp')
  assert.deepEqual(k.presses(), [])
  k.down('Enter')
  assert.deepEqual(k.presses(), ['restart menu'])
  k.run.tick(STEP)
  for (const code of ['Space', 'ArrowLeft']) assert.equal(k.down(code), true)
  assert.deepEqual(k.presses().slice(1), ['swing Space', 'steer-1 ArrowLeft'])
  assert.equal(k.down('Enter'), false, 'nothing to choose in a run')
  k.down('Escape')
  assert.equal(k.menu.top, 'pause')
  for (const code of ['KeyJ', 'ArrowRight', 'KeyD']) assert.equal(k.down(code), true)
  assert.equal(k.presses().length, 3, 'the run gets none of them')
  k.up('ArrowLeft')
  assert.equal(k.run.record.steer, 0, 'a key let go in the pause is let go in the run')
  k.down('Escape')
  assert.equal(k.menu.top, null)
  k.down('KeyD')
  assert.equal(k.run.record.steer, 1)
})

test('the keys 1 to 8 and M are the game\'s own on every screen, and what belongs to the browser is left to it', () => {
  const k = keyboard()
  for (const name of [null, 'controls', 'settings', 'stages']) {
    if (name) k.find(`[data-open="${name}"]`).fire('click')
    const top = k.menu.top
    k.seen.stage = []
    k.seen.sound = 0
    for (const { number } of STAGES) assert.equal(k.down(`Digit${number}`), true)
    k.down('KeyM')
    assert.deepEqual([k.seen.stage, k.seen.sound, k.menu.top], [STAGES.map((stage) => stage.number), 1, top])
    for (const code of ['Tab', 'F5', 'F12']) assert.equal(k.down(code), false, code)
    for (const held of ['ctrlKey', 'metaKey', 'altKey']) assert.equal(k.down('KeyR', { [held]: true }), false, held)
    if (name) k.down('Escape')
  }
  assert.deepEqual([k.presses(), k.menu.top], [[], 'title'])
  const before = k.seen.gestures
  k.down('ArrowDown')
  assert.equal(k.seen.gestures, before + 1, 'a key the menu takes is a gesture for the sound too')
})

test('a steer key held since before a restart from a menu does not count until it is pressed again', () => {
  const k = keyboard()
  k.down('Enter')
  k.run.tick(STEP)
  k.down('ArrowLeft')
  k.menu.phase('lost')
  k.down('Enter')
  k.run.tick(STEP)
  assert.equal(k.run.record.steer, 0)
  k.down('KeyD')
  assert.equal(k.run.record.steer, 1)
})
