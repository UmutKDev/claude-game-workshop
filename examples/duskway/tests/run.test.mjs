// run.js: the one owner of the time scale, the freeze, the input buffer, restart and run-started.
// Synthetic: presses are calls, ticks are numbers handed in. No clock is read anywhere.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEP, STEPS_PER_SECOND, HEARTS, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun, createRecord, viewOf } from '../src/run.js'
import { EVENT_NAMES, demoExpected, demoPresses, playList } from '../src/demo.js'

const T = tuning
const SWING = T.swingWindup + T.swingActive + T.swingRecovery
const route = createRoute()
const emptyRoad = { seed: 5, length: 270, keeperPost: 24, laneOffset: 2, centre: [], enemies: [], blocks: [], checkpoints: [0] }
const names = (run, name) => run.log.events.filter((e) => e.name === name)
const byStep = (events) => events.map(({ run, ...event }) => JSON.stringify(event))

// Ticks until `done` says so. A run that never gets there fails the test instead of hanging it.
const LONG = 3 * Math.ceil((route.length * STEPS_PER_SECOND) / T.runSpeed) // three times the steps of the whole road
function until(run, done, length = STEP) {
  for (let ticks = 0; !done(); ticks++) { assert.ok(ticks < LONG, `run ${run.runNumber}, step ${run.record.state.step}: what the test waits for never came`); run.tick(length) }
}
const ended = (run) => run.record.state.phase !== 'running'

// A started run. to(n) ticks one step at a time until n steps have run; pressAt gives the press as the input of that step.
function started(road = emptyRoad, custom = T) {
  const run = createRun(road, custom)
  run.restart('test')
  run.tick(0)
  const game = {
    run,
    to(n) { until(run, () => run.record.state.step >= n || ended(run)); return game },
    pressAt(...steps) { for (const s of steps) { game.to(s - 1); run.press('test') } return game },
  }
  return game
}
// Plays a demo list through the buffer to the end of the run, one fixed tick at a time. Returns the ticks it took.
function play(run, list) {
  playList(run, list)
  let ticks = 0
  do { run.tick(STEP); ticks++ } while (!ended(run) && ticks < LONG)
  return ticks
}

test('before the start input no step runs and no event exists', () => {
  const run = createRun(route)
  assert.equal(run.tick(1), 0)
  assert.equal(run.runNumber, 0)
  assert.deepEqual(run.log.events, [])
  assert.deepEqual(run.record, createRecord(route, T))
  assert.deepEqual(run.record, { state: run.record.state, timeScale: 1, freezeLeft: 0, slowLeft: 0, carry: 0, pendingPress: null, steer: 0, clock: 0, before: null })
  assert.deepEqual(run.record, JSON.parse(JSON.stringify(run.record)), 'the run record is plain data')
})

test('the start input raises one run-started with the seed, in the next tick, and the runner moves in the next step', () => {
  const run = createRun(route)
  const seen = []
  run.subscribe((event) => seen.push(event))
  run.restart('Enter')
  assert.deepEqual(run.log.events, [], 'a restart is taken at the start of the next tick')
  assert.equal(run.tick(0), 0)
  assert.deepEqual(run.log.events, [{ run: 1, name: 'run-started', seed: route.seed, from: 0, fresh: true, step: 0, time: 0 }])
  assert.deepEqual(seen, [{ name: 'run-started', seed: route.seed, from: 0, fresh: true, step: 0, time: 0 }])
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
  assert.equal(hits, demoExpected(presses, route).hit)
  assert.deepEqual(byStep(frozen.log.events), byStep(plain.log.events))
  // 0.06 s is 3.6 ticks of 1/60 s: the rest of the fourth tick still runs, so the freezes add up to a whole tick more or less.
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
  assert.equal(run.timeScale, 1, 'leaving stage 7 clears both')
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
  assert.equal(ofRun(1).length, Object.values(demoExpected(presses, route)).reduce((a, b) => a + b))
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
  demo.tick(0.1)
  until(demo, () => ended(demo), 0.1)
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

// ---- Checkpoints: what a retry keeps (design/finished-game.md).

// A run that has played the demo list past checkpoint `index` and then, with nobody at the keys,
// been lost.
function lostAfter(index) {
  const run = createRun(route)
  playList(run, demoPresses(route, T))
  run.restart('Enter')
  until(run, () => run.checkpoint >= index)
  run.beforeStep = null
  run.steer(0, 'test')
  until(run, () => ended(run))
  assert.equal(run.record.state.phase, 'failed')
  return run
}
const retry = (run, options) => { run.restart('KeyR', options); run.tick(0); return run.log.events.at(-1) }

test('checkpoint: a retry starts at the last one passed, again and again, with a record equal to a fresh one from there', () => {
  for (const [index, from] of route.checkpoints.entries()) {
    const run = lostAfter(index)
    assert.deepEqual(names(run, 'checkpoint').map((e) => [e.index, e.distance]), route.checkpoints.slice(1, index + 1).map((at, i) => [i + 1, at]))
    for (let again = 0; again < 2; again++) { // the second time no checkpoint was passed in between
      const { name, from: startsAt } = retry(run)
      assert.deepEqual([name, startsAt, run.checkpoint], ['run-started', from, index])
      assert.equal(JSON.stringify(run.record), JSON.stringify(createRecord(route, T, from)))
      assert.equal(run.record.state.runner.distance, from)
      until(run, () => ended(run))
    }
  }
})

test('checkpoint: a fresh restart forgets it, and so does a won run', () => {
  const run = lostAfter(2)
  assert.equal(retry(run, { fresh: true }).from, 0)
  assert.equal(run.checkpoint, 0)
  assert.equal(JSON.stringify(run.record), JSON.stringify(createRecord(route, T)))
  until(run, () => ended(run))
  assert.equal(retry(run).from, 0, 'and it stays forgotten')

  const won = createRun(route)
  won.restart('Enter')
  play(won, demoPresses(route, T))
  assert.deepEqual([won.log.events.at(-1).name, won.checkpoint], ['run-won', 0])
  won.beforeStep = null
  assert.equal(retry(won).from, 0)
})

test('checkpoint: a subscriber finds it already set when the event arrives, and a run from one passes the later ones', () => {
  const run = lostAfter(1)
  const seen = []
  run.subscribe((event) => { if (event.name === 'checkpoint') seen.push([event.index, run.checkpoint]) })
  retry(run)
  // Nothing can touch or be run into here: only the distance counts.
  Object.assign(run.record.state, { enemies: [], route: { ...route, blocks: [] } })
  until(run, () => run.record.state.runner.distance >= route.length - 1)
  assert.deepEqual(seen, [...route.checkpoints.keys()].slice(2).map((index) => [index, index]))
})

test('a retry at a checkpoint: a first tick shorter than a step still runs step 1, so nobody near is drawn asleep', () => {
  const run = createRun(createRoute(), tuning)
  playList(run, demoPresses(createRoute(), tuning))
  run.restart('test')
  until(run, () => run.checkpoint >= 2)
  run.restart('test')
  run.tick(STEP / 2)
  const { state } = run.record
  assert.deepEqual([state.from, state.step], [route.checkpoints[2], 1])
  assert.ok(state.enemies.filter((e) => e.distance - state.runner.distance < tuning.wakeGap).every((e) => e.wokeAt !== 0))
  const { events } = run.log
  assert.equal(new Set(events.filter((e) => e.run === 2 && e.name === 'enemy-woke').map((e) => e.enemyId)).size, events.filter((e) => e.run === 2 && e.name === 'enemy-woke').length)
})

test('a key pressed after the restart and before its tick belongs to the new run', () => {
  const run = createRun(createRoute(), tuning)
  run.restart('Enter')
  run.steer(-1, 'ArrowLeft')
  run.press('Space')
  for (let i = 0; i < 10; i++) run.tick(STEP)
  assert.ok(run.record.state.runner.offset < 0 && run.record.state.swings === 1)
  run.restart('Enter')
  run.tick(STEP)
  assert.deepEqual([run.record.steer, run.record.state.swings], [0, 0], 'and what was held before the restart does not')
})

test('no field appears in play that a fresh record does not have: a restart has nothing left to clear', () => {
  const shape = ({ state, ...rest }) => JSON.stringify([rest, state, state.runner, ...state.enemies].map((part) => Object.keys(part)))
  const fresh = shape(createRecord(route, T))
  const seen = new Set()
  // The demo list; the same with every swing half an active window early, which the shield stops; its
  // steering with a swing key that is hammered all the way; and nobody at the keys.
  const demo = demoPresses(route, T)
  const hammered = [...demo.filter((entry) => entry.action === 'steer'), ...Array.from({ length: LONG }, (_, i) => ({ step: i + 1, action: 'swing' }))]
  const hasty = demo.map((entry) => (entry.action === 'swing' ? { ...entry, step: entry.step - T.swingWindup - T.swingActive / 2 } : entry))
  for (const list of [demo, hasty, hammered, []]) {
    const run = createRun(route)
    run.subscribe((event) => { seen.add(event.name); assert.equal(shape(run.record), fresh, `${event.name} in step ${event.step}`) })
    play(run, list)
    run.restart('KeyR')
    play(run, list)
  }
  assert.deepEqual([...seen].sort(), [...EVENT_NAMES].sort(), 'everything that can happen was part of it')
})

test('leave: the run is dropped, the road is as it was before the first one, and no step runs until the next start', () => {
  const run = lostAfter(2)
  assert.ok(run.started)
  retry(run)
  until(run, () => run.record.state.step === 50)
  run.press('Space')
  run.freeze(1)
  const { events } = run.log
  const count = events.length
  run.leave()
  assert.deepEqual([run.started, run.checkpoint, run.timeScale], [false, 0, 1])
  assert.deepEqual(run.record, createRecord(route, T))
  assert.equal(run.tick(1), 0)
  assert.equal(events.length, count, 'leaving is no event of the rules')
  assert.deepEqual([retry(run).from, run.started, run.runNumber], [0, true, 3], 'the next start is from the first metre')

  // A start that was asked for and has not come yet is dropped too.
  run.restart('Enter')
  run.leave()
  assert.equal(run.tick(1), 0)
  assert.deepEqual([run.started, run.runNumber], [false, 3])
})

test('started: false until the tick that takes the start input', () => {
  const run = createRun(route)
  assert.equal(run.started, false)
  run.restart('Enter')
  assert.equal(run.started, false)
  run.tick(0)
  assert.equal(run.started, true)
})

// ---- The view between two steps

// A husk to walk and leap, an archer to loose, both asleep at the start, and a list that steers and swings.
const quietRoad = { ...emptyRoad, enemies: [{ id: 'husk-1', kind: 'husk', distance: 48, offset: 0 }, { id: 'archer-1', kind: 'archer', distance: 62, offset: 0 }] }
const quietList = [{ step: 20, action: 'steer', value: -1 }, { step: 30, action: 'steer', value: 0 }, { step: 200, action: 'swing' }, { step: 230, action: 'steer', value: 1 }, { step: 236, action: 'steer', value: 0 }]
const DISPLAY = 1 / 144 // seconds between two frames of a display that does not draw 60 times a second

test('view: with whole steps it is the state itself', () => {
  const run = createRun(route)
  playList(run, demoPresses(route, T))
  run.restart('Enter')
  assert.equal(run.view, run.record.state)
  until(run, () => { assert.equal(run.view, run.record.state); return ended(run) })
  assert.equal(viewOf(run.record), run.record.state)
})

test('view: between two steps everything lies ahead of the state by that part of its last step, and the state stays as it is', () => {
  // The same run in whole steps: the state after each step.
  const whole = createRun(quietRoad)
  playList(whole, quietList)
  whole.restart('Enter')
  whole.tick(0)
  const after = [structuredClone(whole.record.state)]
  until(whole, () => { if (whole.record.state.step === after.length) after.push(structuredClone(whole.record.state)); return after.length > 330 })
  assert.ok(after.some((state) => state.bolts.length) && after.some((state) => state.swing) && after.some((state) => state.enemies[0].mode === 'lunge'))

  const run = createRun(quietRoad)
  playList(run, quietList)
  run.restart('Enter')
  run.tick(0)
  const near = (value, expected, what) => assert.ok(Math.abs(value - expected) < 1e-6, `${what}: ${value}, not ${expected}`)
  let between = 0
  for (let frame = 1; frame * DISPLAY * STEPS_PER_SECOND < after.length - 1; frame++) {
    run.tick(DISPLAY)
    const { view } = run
    const passed = frame * DISPLAY * STEPS_PER_SECOND
    const n = Math.floor(passed + 1e-6)
    const part = passed - n
    const what = `frame ${frame}, step ${passed}`
    assert.deepEqual(run.record.state, after[n], `${what}: the rules are where they are in whole steps`)
    if (n === 0) continue // no step has run: nothing to carry on from
    if (part > 1e-3) between++
    near(view.step, passed, what)
    near(view.runner.distance, passed * T.runSpeed * STEP, `${what}: the runner moves the same length in every frame`)
    if (after[n].swing) near(view.swing.age, after[n].swing.age + part, what)
    const [now, then] = [after[n], after[n - 1]]
    const pairs = [[view.runner, now.runner, then.runner], ...now.enemies.map((e, i) => [view.enemies[i], e, then.enemies[i]]), ...now.bolts.map((b, i) => [view.bolts[i], b, then.bolts.find((old) => old.id === b.id) ?? b])]
    for (const [drawn, a, b] of pairs) for (const axis of ['distance', 'offset']) near(drawn[axis], a[axis] + (a[axis] - b[axis]) * part, `${what}: ${a.id ?? 'runner'} ${axis}`)
    assert.equal(view.bolts.length, now.bolts.length)
  }
  assert.ok(between > 300)
})

test('view: it stands still in a freeze, creeps in slow motion and rests on the last step once the run is over', () => {
  const { run } = started().to(20)
  run.tick(STEP / 2)
  run.freeze(0.2)
  const { distance } = run.view.runner
  assert.ok(distance > run.record.state.runner.distance)
  for (let i = 0; i < 10; i++) { run.tick(STEP); assert.equal(run.view.runner.distance, distance) }
  until(run, () => run.timeScale === 1)
  run.slow(0.25, 1)
  for (let i = 0; i < 20; i++) {
    const before = run.view.runner.distance
    run.tick(STEP)
    assert.ok(Math.abs(run.view.runner.distance - before - (T.runSpeed * STEP) / 4) < 1e-6)
  }
  const lost = started(route)
  until(lost.run, () => ended(lost.run), DISPLAY)
  assert.equal(lost.run.view, lost.run.record.state)
})

test('view: from a checkpoint an enemy that is already up is drawn where it is', () => {
  for (const index of route.checkpoints.keys()) {
    const run = lostAfter(index)
    run.restart('KeyR')
    until(run, () => {
      const off = run.record.state.enemies.map((e, i) => [e.id, Math.abs(run.view.enemies[i].distance - e.distance)]).filter(([, metres]) => metres > T.stalkerSpeed * STEP)
      assert.deepEqual(off, [], `from ${run.record.state.from} m, step ${run.view.step}: metres between the picture and the rules`)
      return run.runNumber === 2 && run.record.state.step === 5
    }, DISPLAY)
  }
})

test('view: a runner put back onto the road is drawn no farther in than it stands', () => {
  const { run } = started()
  run.steer(1, 'test')
  let after = 0 // frames drawn since the edge
  until(run, () => {
    const { state } = run.record
    assert.ok(run.view.runner.offset >= state.runner.offset - 1e-9, `step ${run.view.step}: drawn at ${run.view.runner.offset}, stands at ${state.runner.offset}`)
    if (state.runner.hearts < HEARTS) after++
    return after === 5
  }, DISPLAY)
})
