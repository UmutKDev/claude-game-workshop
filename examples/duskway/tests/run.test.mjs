// run.js: the one owner of the time scale, the freeze, the input buffer, restart and run-started.
// Synthetic: presses are calls, ticks are numbers handed in. No clock is read anywhere.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEP, STEPS_PER_SECOND, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun, createRecord } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'

const T = tuning
const SWING = T.swingWindup + T.swingActive + T.swingRecovery
const route = createRoute()
const emptyRoad = { seed: 5, length: 270, keeperPost: 24, laneOffset: 2, centre: [], enemies: [], blocks: [] }
const names = (run, name) => run.log.events.filter((e) => e.name === name)
const byStep = (events) => events.map(({ run, ...event }) => JSON.stringify(event))

// A started run. to(n) ticks one step at a time until n steps have run; pressAt gives the press as the input of that step.
function started(road = emptyRoad, custom = T) {
  const run = createRun(road, custom)
  run.restart('test')
  run.tick(0)
  const game = {
    run,
    to(n) { while (run.record.state.step < n && run.record.state.phase === 'running') run.tick(STEP); return game },
    pressAt(...steps) { for (const s of steps) { game.to(s - 1); run.press('test') } return game },
  }
  return game
}
// Plays a demo list through the buffer to the end of the run, one fixed tick at a time. Returns the ticks it took.
function play(run, list, { limit = 4000 } = {}) {
  playList(run, list)
  let ticks = 0
  do { run.tick(STEP); ticks++ } while (run.record.state.phase === 'running' && ticks < limit)
  return ticks
}

test('before the start input no step runs and no event exists', () => {
  const run = createRun(route)
  assert.equal(run.tick(1), 0)
  assert.equal(run.runNumber, 0)
  assert.deepEqual(run.log.events, [])
  assert.deepEqual(run.record, createRecord(route, T))
  assert.deepEqual(run.record, { state: run.record.state, timeScale: 1, freezeLeft: 0, slowLeft: 0, carry: 0, pendingPress: null, steer: 0, clock: 0 })
  assert.deepEqual(run.record, JSON.parse(JSON.stringify(run.record)), 'the run record is plain data')
})

test('the start input raises one run-started with the seed, in the next tick, and the runner moves in the next step', () => {
  const run = createRun(route)
  const seen = []
  run.subscribe((event) => seen.push(event))
  run.restart('Enter')
  assert.deepEqual(run.log.events, [], 'a restart is taken at the start of the next tick')
  assert.equal(run.tick(0), 0)
  assert.deepEqual(run.log.events, [{ run: 1, name: 'run-started', seed: route.seed, step: 0, time: 0 }])
  assert.deepEqual(seen, [{ name: 'run-started', seed: route.seed, step: 0, time: 0 }])
  assert.ok(Object.isFrozen(seen[0]))
  assert.equal(run.record.state.runner.distance, 0)
  assert.equal(run.tick(STEP), 1)
  assert.equal(run.record.state.runner.distance, T.runSpeed / STEPS_PER_SECOND)
})

test('a tick runs the whole steps that fit and carries the rest', () => {
  const { run } = started()
  assert.equal(run.tick(0.1), 6, 'the longest tick main.js hands in')
  assert.equal(run.tick(0.01), 0)
  assert.equal(run.tick(0.01), 1)
  let steps = 0
  for (let i = 0; i < 144; i++) steps += run.tick(1 / 144)
  assert.equal(steps, 60, 'a 144 Hz display runs 60 steps a second')
  assert.ok(Math.abs(run.record.clock - (0.12 + 1)) < 1e-9, 'the run clock counts tick time')
  for (const bad of [NaN, -1, Infinity, undefined, '0.016']) assert.throws(() => run.tick(bad), RangeError, String(bad))
})

test('input buffer: a press at most bufferWindow before a swing can start is held and starts it in the first step that allows one', () => {
  const first = 10 + SWING // the first step after the recovery of a swing started in step 10
  const held = started().pressAt(10, first - T.bufferWindow).to(first + 5)
  assert.deepEqual(names(held.run, 'swing-started').map((e) => e.step), [10, first])
  assert.equal(held.run.record.pendingPress, null, 'a press is used once')
  const early = started().pressAt(10, first - T.bufferWindow - 1).to(first + SWING)
  assert.deepEqual(names(early.run, 'swing-started').map((e) => e.step), [10], 'one step earlier the press has lapsed')
  assert.equal(early.run.record.pendingPress, null)
})

test('input buffer: one press is held and a later press replaces it', () => {
  const first = 10 + SWING
  const g = started().pressAt(10, first - T.bufferWindow - 1, first - 2).to(first + 2 * SWING)
  assert.deepEqual(names(g.run, 'swing-started').map((e) => e.step), [10, first], 'the later press is the one that counts, and it starts one swing')
  const two = started().to(20)
  two.run.press('Space')
  two.run.press('KeyJ')
  two.to(20 + 2 * SWING)
  assert.deepEqual(names(two.run, 'swing-started').map((e) => e.step), [21], 'Space and J in one tick are one swing')
})

test('a press after the end of the run starts nothing, and the run takes no more time', () => {
  const g = started(route).to(100000)
  assert.equal(g.run.record.state.phase, 'failed')
  const events = g.run.log.events.length
  g.run.press('Space')
  for (let i = 0; i < 60; i++) assert.equal(g.run.tick(STEP), 0)
  assert.equal(g.run.log.events.length, events)
  assert.equal(g.run.record.carry, 0)
})

test('freeze: a subscriber that freezes on every hit leaves the events by step unchanged, and the freeze ends in tick time', () => {
  const presses = demoPresses(route, T)
  const plain = createRun(route)
  plain.restart()
  const plainTicks = play(plain, presses)
  const frozen = createRun(route)
  frozen.subscribe((event) => { if (event.name === 'hit') frozen.freeze(0.06) })
  frozen.restart()
  const frozenTicks = play(frozen, presses)
  const hits = names(plain, 'hit').length
  assert.equal(hits, 12)
  assert.deepEqual(byStep(frozen.log.events), byStep(plain.log.events))
  // 0.06 s is 3.6 ticks of 1/60 s: the rest of the fourth tick still runs, so 12 freezes add 43 or 44 ticks.
  const more = (hits * 0.06) / STEP
  assert.ok(frozenTicks - plainTicks >= Math.floor(more) && frozenTicks - plainTicks <= Math.ceil(more), `${frozenTicks - plainTicks} more ticks`)
})

test('freeze: no step runs while it lasts, a press made in it starts a swing in the first step after it, and a restart ends it', () => {
  const g = started().to(50)
  g.run.freeze(0.5)
  assert.equal(g.run.timeScale, 0)
  let steps = 0
  for (let i = 0; i < 29; i++) steps += g.run.tick(STEP)
  assert.equal(steps, 0)
  assert.equal(g.run.record.state.step, 50)
  g.run.press('Space')
  for (let i = 0; i < 5; i++) g.run.tick(STEP)
  assert.equal(g.run.timeScale, 1)
  assert.deepEqual(names(g.run, 'swing-started').map((e) => e.step), [51])

  g.run.freeze(10)
  g.run.slow(0.25, 10)
  g.run.restart('KeyR')
  g.run.tick(STEP)
  assert.equal(g.run.timeScale, 1, 'the time scale is 1 after a restart during a freeze')
  assert.deepEqual([g.run.record.freezeLeft, g.run.record.slowLeft, g.run.record.timeScale, g.run.record.state.step], [0, 0, 1, 1])
})

test('slow: the steps run at the asked scale for the asked tick time, then at 1 again, and the events by step stay the same', () => {
  const g = started().pressAt(10).to(20)
  g.run.slow(0.25, 0.5)
  assert.equal(g.run.timeScale, 0.25)
  let steps = 0
  for (let i = 0; i < 30; i++) steps += g.run.tick(STEP)
  assert.equal(steps, 7, '30 ticks at a quarter are 7.5 steps')
  assert.equal(g.run.timeScale, 1)
  steps = 0
  for (let i = 0; i < 30; i++) steps += g.run.tick(STEP)
  assert.ok(steps === 30 || steps === 31)
  const plain = started().pressAt(10).to(g.run.record.state.step)
  assert.deepEqual(byStep(g.run.log.events), byStep(plain.run.log.events))
})

test('freeze and slow refuse a value that would never end', () => {
  const { run } = started()
  for (const bad of [NaN, -0.1, Infinity, undefined, '0.06']) {
    assert.throws(() => run.freeze(bad), RangeError, String(bad))
    assert.throws(() => run.slow(0.5, bad), RangeError, String(bad))
  }
  for (const bad of [NaN, -0.1, 1.1, undefined]) assert.throws(() => run.slow(bad, 1), RangeError, String(bad))
  assert.deepEqual([run.record.freezeLeft, run.record.slowLeft, run.record.timeScale], [0, 0, 1], 'a refused request leaves nothing behind')
  run.freeze(1)
  run.slow(0.5, 1)
  run.freeze(0)
  run.slow(1, 0)
  assert.equal(run.timeScale, 1, 'leaving stage 5 clears both')
})

test('restart: in mid-swing, with a press held, in a freeze, after a fail and after a win the run record equals a fresh one', () => {
  const fresh = JSON.stringify(createRecord(route, T))
  const again = (run, why) => {
    run.restart('KeyR')
    run.tick(0)
    assert.equal(JSON.stringify(run.record), fresh, why)
    assert.deepEqual(run.record, createRecord(route, T), why)
    assert.equal(run.log.events.at(-1).name, 'run-started', why)
  }
  const swinging = started(route).pressAt(30, 40).to(42)
  assert.ok(swinging.run.record.state.swing && swinging.run.record.pendingPress !== null && swinging.run.record.carry === 0)
  swinging.run.steer(1, 'KeyD')
  swinging.run.freeze(0.2)
  swinging.run.tick(0.004)
  assert.ok(swinging.run.record.freezeLeft > 0 && swinging.run.record.steer === 1 && swinging.run.record.clock > 0)
  again(swinging.run, 'in mid-swing, with a press held, in a freeze')

  const failed = started(route).to(100000)
  assert.equal(failed.run.log.events.at(-1).name, 'run-failed')
  again(failed.run, 'after a fail')

  const won = createRun(route)
  won.restart()
  play(won, demoPresses(route, T))
  assert.equal(won.log.events.at(-1).name, 'run-won')
  won.beforeStep = null
  again(won, 'after a win')
})

test('the same presses give the same events by step on run 1 and on run 4, and the logs run on through the restarts', () => {
  const presses = demoPresses(route, T)
  const run = createRun(route)
  for (let n = 1; n <= 4; n++) {
    run.restart('Enter')
    play(run, presses)
  }
  const ofRun = (n) => byStep(run.log.events.filter((e) => e.run === n))
  assert.equal(ofRun(1).length, 1 + 13 + 1 + 12 + 1)
  for (const n of [2, 3, 4]) assert.deepEqual(ofRun(n), ofRun(1), `run ${n}`)
  assert.deepEqual(names(run, 'run-started').map((e) => e.run), [1, 2, 3, 4])
  const restarts = run.log.presses.filter((p) => p.action === 'restart')
  assert.deepEqual(restarts, [1, 2, 3, 4].map((n) => ({ run: n, step: 0, action: 'restart', by: 'Enter' })), 'a restart is logged as a press of the run it starts')
  const given = (n) => run.log.presses.filter((p) => p.run === n && p.action !== 'restart').map(({ run: _, by, ...entry }) => entry)
  assert.deepEqual(given(4), presses, 'the press log by step is the demo list, swings and steer holds')
  assert.deepEqual(given(4), given(1))

  // The events of a step reach the readers before the next step runs, also when one tick holds six steps.
  const demo = createRun(route)
  const late = []
  demo.subscribe((event) => { if (event.step !== demo.record.state.step) late.push(event.name) })
  playList(demo, presses)
  demo.restart()
  do demo.tick(0.1); while (demo.record.state.phase === 'running')
  assert.deepEqual(byStep(demo.log.events), ofRun(1), 'and the length of a tick changes no event')
  assert.deepEqual(late, [])
})

test('steer: what is held moves the runner from the next step on, is never buffered, and is logged once for each change', () => {
  const across = T.steerSpeed / STEPS_PER_SECOND
  const g = started().to(10)
  g.run.steer(-1, 'ArrowLeft')
  g.run.steer(-1, 'KeyA')
  g.to(20)
  assert.equal(g.run.record.steer, -1)
  assert.ok(Math.abs(g.run.record.state.runner.offset + 10 * across) < 1e-9, 'ten steps to the left')
  g.run.steer(0, 'ArrowLeft')
  g.to(40)
  assert.ok(Math.abs(g.run.record.state.runner.offset + 10 * across) < 1e-9, 'let go: the runner stays where it is')
  g.run.steer(5, 'KeyD')
  g.to(41)
  assert.ok(Math.abs(g.run.record.state.runner.offset + 9 * across) < 1e-9, 'a value is taken as its sign')
  assert.deepEqual(g.run.log.presses.filter((p) => p.action === 'steer'), [
    { run: 1, step: 11, action: 'steer', value: -1, by: 'ArrowLeft' },
    { run: 1, step: 21, action: 'steer', value: 0, by: 'ArrowLeft' },
    { run: 1, step: 41, action: 'steer', value: 1, by: 'KeyD' },
  ])
  // A steer key held through a freeze moves nothing while no step runs.
  g.run.freeze(0.5)
  for (let i = 0; i < 20; i++) g.run.tick(STEP)
  assert.ok(Math.abs(g.run.record.state.runner.offset + 9 * across) < 1e-9)
})
