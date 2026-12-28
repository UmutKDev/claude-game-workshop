// The parts of the view that node can run without a browser and without three.js: the stage
// switches, the record loop and the key map. Events here are objects handed to the page's own
// listeners: this checks the wiring. It is not a browser and not a playtest.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STEP, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { STAGES, createStages } from '../src/stages.js'
import { RECORD_TICK, recordLoop } from '../src/record.js'
import { createInput } from '../src/input.js'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

// ---- stages.js

// Three stages of recording layers: every call is written to `calls`.
function fakeStages() {
  const calls = []
  const layer = (id, extra = {}) => ({ id, enter: () => calls.push(`enter ${id}`), exit: () => calls.push(`exit ${id}`), ...extra })
  const stageList = [
    { number: 1, name: 'one', layers: [layer('1', { update: (ctx, tick) => calls.push(`update 1 ${tick}`) })] },
    { number: 2, name: 'two', layers: [layer('a', { on: (event) => calls.push(`on a ${event.name}`) }), layer('b', { render: () => calls.push('render b') })] },
    { number: 3, name: 'three', layers: [layer('c', { gesture: () => calls.push('gesture c'), resize: () => calls.push('resize c') }), layer('d', { render: () => calls.push('render d') })] },
  ]
  const take = () => calls.splice(0)
  return { stageList, take }
}

test('the six stages declare the layer ids of the contract, each once', () => {
  assert.deepEqual(STAGES.map((s) => `${s.number} ${s.name}`), ['1 blockout', '2 light and grounding', '3 surface', '4 atmosphere', '5 hit feel and sound', '6 finishing'])
  assert.deepEqual(STAGES.map((s) => s.layers.map((l) => l.id)), [
    ['1'], ['2', '3', '4'], ['5', '6'], ['7', '8', '9'],
    ['10', '11', '12', '13', 'hit-stop', 'sound', 'body', 'attack', 'tail', 'fall', 'ambience'],
    ['14', '15', '16'],
  ])
  for (const layer of STAGES.flatMap((s) => s.layers)) assert.ok(typeof layer.enter === 'function' && typeof layer.exit === 'function', layer.id)
  assert.match(read('src/stages.js'), /^\/\/ The six stages[\s\S]*THE STAGE AND LAYER CONTRACT[\s\S]*\nimport /, 'the contract is the comment at the top of stages.js')
})

test('stages switch as 1 to n: layers enter in order and exit in reverse order', () => {
  const { stageList, take } = fakeStages()
  const stages = createStages({}, { stage: 2, stageList })
  assert.deepEqual(take(), ['enter 1', 'enter a', 'enter b'])
  assert.equal(stages.label, '2 two')
  assert.equal(stages.setStage(3), true)
  assert.deepEqual(take(), ['enter c', 'enter d'])
  assert.equal(stages.setStage(1), true)
  assert.deepEqual(take(), ['exit d', 'exit c', 'exit b', 'exit a'])
  assert.equal(stages.stage, 1)
  for (const bad of [0, 4, 1.5, '2', undefined]) assert.equal(stages.setStage(bad), false, String(bad))
  assert.deepEqual(take(), [])
  assert.throws(() => createStages({}, { stageList: [{ number: 1, name: 'x', layers: [stageList[0].layers[0], stageList[0].layers[0]] }] }), /share one id/)
})

test('one layer is switched alone, and the layers after it are exited first and entered again', () => {
  const { stageList, take } = fakeStages()
  const stages = createStages({}, { stage: 3, off: ['b', 'nope', '1'], stageList })
  assert.deepEqual(take(), ['enter 1', 'enter a', 'enter c', 'enter d'])
  assert.deepEqual(stages.unknown, ['nope', '1'], 'the blockout has no switch')
  assert.equal(stages.isOn('b'), false)
  assert.equal(stages.setLayer('b', true), true)
  assert.deepEqual(take(), ['exit d', 'exit c', 'enter b', 'enter c', 'enter d'])
  assert.equal(stages.setLayer('a', false), true)
  assert.deepEqual(take(), ['exit d', 'exit c', 'exit b', 'exit a', 'enter b', 'enter c', 'enter d'])
  assert.equal(stages.setLayer('a', false), true, 'switching a layer to what it is changes nothing')
  assert.equal(stages.setLayer('1', false), false)
  assert.equal(stages.setLayer('nope', true), false)
  assert.deepEqual(take(), [])
  assert.deepEqual(stages.layers().map((l) => `${l.id}${l.on ? '+' : '-'}${l.entered ? 'in' : 'out'}`), ['1+in', 'a-out', 'b+in', 'c+in', 'd+in'])
  // A layer of a stage that is not switched on only remembers its switch.
  stages.setStage(1)
  take()
  stages.setLayer('c', false)
  assert.deepEqual(take(), [])
  stages.setStage(3)
  assert.deepEqual(take(), ['enter b', 'enter d'])
})

test('events, ticks, gestures and resizes reach the entered layers only, and the last entered layer with render draws', () => {
  const { stageList, take } = fakeStages()
  const stages = createStages({}, { stage: 1, stageList })
  take()
  stages.emit({ name: 'hit' })
  stages.gesture()
  stages.resize()
  stages.update(0.5)
  assert.deepEqual(take(), ['update 1 0.5'])
  assert.equal(stages.render(), false, 'no layer owns the final image: scene.js draws')
  stages.setStage(3)
  take()
  stages.emit({ name: 'hit' })
  stages.gesture()
  stages.resize()
  assert.equal(stages.render(), true)
  assert.deepEqual(take(), ['on a hit', 'gesture c', 'resize c', 'render d'])
  stages.setLayer('d', false)
  take()
  stages.render()
  assert.deepEqual(take(), ['render b'])
})

test('stages 2 to 6 and the sound layers run with nothing built: every switch works on the real list', () => {
  const blockout = { number: 1, name: 'blockout', layers: [{ id: '1', enter() {}, exit() {} }] } // the real one needs three.js
  const stages = createStages({}, { stage: 6, off: ['sound', '3'], stageList: [blockout, ...STAGES.slice(1)] })
  assert.deepEqual(stages.unknown, [])
  assert.equal(stages.layers().filter((l) => l.entered).length, 23 - 2)
  assert.equal(stages.setLayer('sound', true), true)
  assert.equal(stages.setLayer('hit-stop', false), true)
  stages.emit({ name: 'run-started' })
  stages.update(STEP)
  assert.equal(stages.render(), false)
  for (let n = 5; n >= 1; n--) stages.setStage(n)
  assert.equal(stages.layers().filter((l) => l.entered).length, 1)
})

// ---- record.js

// A run that takes one step a tick, except in the ticks listed in `frozen`. Returns what the loop asked for.
async function recorded(options, { frozen = [], endsAt = 100 } = {}) {
  let step = 0
  let ticks = 0
  const frames = []
  const sent = await recordLoop(options, {
    advance(seconds) { assert.equal(seconds, RECORD_TICK); if (!frozen.includes(++ticks) && step < endsAt) step++ },
    step: () => step,
    ended: () => step >= endsAt,
    capture: async (index) => { frames.push({ index, step, ticks }) },
  })
  assert.equal(sent, frames.length)
  return frames
}

test('record loop: a tick is always 1/60 s, and nothing is captured before fromStep has run', async () => {
  assert.equal(RECORD_TICK, 1 / 60)
  assert.deepEqual(await recorded({ fromStep: 0, frames: 3, every: 1 }), [{ index: 0, step: 0, ticks: 0 }, { index: 1, step: 1, ticks: 1 }, { index: 2, step: 2, ticks: 2 }])
  assert.deepEqual(await recorded({ fromStep: 40, frames: 1, every: 1 }), [{ index: 0, step: 40, ticks: 40 }])
  assert.deepEqual((await recorded({ fromStep: 40, frames: 4, every: 3 })).map((f) => f.step), [40, 43, 46, 49], 'every third tick')
})

test('record loop: a freeze adds frames that run no step, so a frame is asked for by step', async () => {
  // Two frozen ticks before step 10, and two right after it, as a hit stop on a hit in step 10 gives.
  const frames = await recorded({ fromStep: 10, frames: 5, every: 1 }, { frozen: [5, 6, 13, 14] })
  assert.deepEqual(frames.map((f) => [f.step, f.ticks]), [[10, 12], [10, 13], [10, 14], [11, 15], [12, 16]])
})

test('record loop: without frames it ends with the first frame that shows the ended run, and frames can run past the end', async () => {
  const toEnd = await recorded({ fromStep: 95, frames: null, every: 2 })
  assert.deepEqual(toEnd.map((f) => f.step), [95, 97, 99, 100])
  assert.deepEqual((await recorded({ fromStep: 500, frames: null, every: 1 })).map((f) => f.step), [100], 'a fromStep beyond the run gives its last state')
  assert.deepEqual((await recorded({ fromStep: 99, frames: 4, every: 1 })).map((f) => [f.step, f.ticks]), [[99, 99], [100, 100], [100, 101], [100, 102]])
})

// ---- input.js

function keyboard({ demo = null } = {}) {
  const route = createRoute()
  const run = createRun(route, tuning)
  const listeners = {}
  const seen = { stage: [], sound: 0, gestures: 0 }
  const button = (input) => ({ dataset: { input }, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn } })
  const buttons = ['left', 'right', 'restart', 'swing'].map(button)
  createInput({
    run, demo, buttons,
    target: { addEventListener: (type, fn) => { listeners[type] = fn } },
    onStage: (n) => seen.stage.push(n), onSound: () => seen.sound++, onGesture: () => seen.gestures++,
  })
  // Returns true when the page called preventDefault on the event.
  const key = (type, code, extra = {}) => {
    let prevented = false
    listeners[type]({ code, repeat: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault() { prevented = true }, ...extra })
    return prevented
  }
  return { run, seen, key, listeners, buttons, presses: () => run.log.presses.map((p) => `${p.action}${p.value ?? ''} ${p.by}`) }
}

test('keys are matched by position: Space and J swing, Enter and R restart, and a held key acts once', () => {
  const k = keyboard()
  for (const code of ['Enter', 'Space', 'KeyJ', 'KeyR']) assert.equal(k.key('keydown', code), true, `${code} does not scroll or type`)
  assert.deepEqual(k.presses(), ['restart Enter', 'swing Space', 'swing KeyJ', 'restart KeyR'])
  for (let i = 0; i < 30; i++) assert.equal(k.key('keydown', 'Space', { repeat: true }), true, 'key repeat is swallowed')
  for (let i = 0; i < 30; i++) k.key('keydown', 'Enter', { repeat: true })
  assert.equal(k.presses().length, 4)
  assert.equal(k.seen.gestures, 4, 'every key press is handed on as a gesture, a repeat is not')
})

test('other keys and browser shortcuts are left alone', () => {
  const k = keyboard()
  assert.equal(k.key('keydown', 'KeyW'), false)
  assert.equal(k.key('keydown', 'Digit7'), false)
  assert.equal(k.key('keydown', 'KeyR', { metaKey: true }), false, 'reload stays the browser\'s')
  assert.equal(k.key('keydown', 'KeyR', { ctrlKey: true }), false)
  assert.deepEqual(k.presses(), [])
  assert.equal(k.seen.gestures, 4, 'and each still counts as a gesture for the sound')
})

test('the keys 1 to 6 switch the stage and M the sound, and neither is a press of the run', () => {
  const k = keyboard()
  for (const n of [1, 2, 3, 4, 5, 6]) assert.equal(k.key('keydown', `Digit${n}`), true)
  k.key('keydown', 'KeyM')
  k.key('keydown', 'KeyM', { repeat: true })
  assert.deepEqual(k.seen.stage, [1, 2, 3, 4, 5, 6])
  assert.equal(k.seen.sound, 1)
  assert.deepEqual(k.presses(), [])
})

test('steering is held: arrows and A, D give -1, 0 or 1, and a restart or a lost focus drops what is held', () => {
  const k = keyboard()
  assert.equal(k.key('keydown', 'ArrowLeft'), true, 'the arrows do not scroll the page')
  assert.equal(k.run.record.steer, -1)
  k.key('keydown', 'KeyD')
  assert.equal(k.run.record.steer, 0, 'both sides held cancel')
  k.key('keyup', 'ArrowLeft')
  assert.equal(k.run.record.steer, 1)
  k.key('keydown', 'KeyR')
  k.run.tick(STEP)
  assert.equal(k.run.record.steer, 0, 'the new run does not start already steering')
  k.key('keydown', 'KeyA')
  assert.equal(k.run.record.steer, -1, 'KeyD is still down since before the restart and does not count')
  k.key('keyup', 'KeyD')
  k.listeners.blur()
  assert.equal(k.run.record.steer, 0)
})

test('the touch buttons give the same actions as the keys', () => {
  const k = keyboard()
  const [left, , restart, swing] = k.buttons
  const tap = (b) => b.listeners.pointerdown({ preventDefault() {} })
  tap(restart)
  tap(swing)
  for (const end of ['pointerup', 'pointercancel', 'pointerleave']) {
    tap(left); assert.equal(k.run.record.steer, -1)
    left.listeners[end](); assert.equal(k.run.record.steer, 0, `${end} lets go`)
  }
  assert.deepEqual(k.presses(), ['restart touch', 'swing touch', ...Array(3).fill(['steer-1 touch', 'steer0 touch']).flat()])
  k.listeners.pointerdown()
  assert.equal(k.seen.gestures, 1)
})

test('with the demo list the swing and steer keys are not read, and the list presses and steers by step', () => {
  const k = keyboard({ demo: [{ step: 3, action: 'swing' }, { step: 4, action: 'steer', value: -1 }] })
  k.key('keydown', 'Enter')
  k.key('keydown', 'Space')
  k.key('keydown', 'ArrowRight')
  for (let i = 0; i < 6; i++) { k.run.tick(STEP); k.listeners.blur() }
  assert.deepEqual(k.presses(), ['restart Enter', 'swing demo', 'steer-1 demo'])
  assert.deepEqual(k.run.log.events.map((e) => [e.name, e.step]), [['run-started', 0], ['swing-started', 3]])
  assert.equal(k.run.record.steer, -1, 'the list steers: the right arrow did not, and a lost focus does not cut its hold')
  assert.ok(k.run.record.state.runner.offset < 0)
})

test('index.html has what main.js asks for, and the import map pins three.js and its addons to one version', () => {
  const html = read('index.html')
  const main = read('src/main.js')
  for (const [, id] of main.matchAll(/byId\('([\w-]+)'\)/g)) assert.match(html, new RegExp(`\\sid="${id}"`), id)
  assert.deepEqual([...html.matchAll(/data-input="(\w+)"/g)].map((m) => m[1]).sort(), ['left', 'restart', 'right', 'swing'])
  const map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]).imports
  assert.deepEqual(map, {
    three: 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js',
    'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/',
  })
})
