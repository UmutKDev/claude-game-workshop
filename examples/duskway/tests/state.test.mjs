// The rules of design/gdd.md, run in node against the same state.js the browser loads. Synthetic:
// a passing test says the rules hold in node, nothing about a key, the page or the picture.
// Expected values are worked out from `tuning` and the route, never typed in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEPS_PER_SECOND, HIT_POINTS, tuning, createState, step } from '../src/state.js'
import { LANE_OFFSET, KEEPER_POST } from '../src/route.js'

const T = tuning
const SWING = T.swingWindup + T.swingActive + T.swingRecovery
const CLOSING = (T.runSpeed + T.huskSpeed) / STEPS_PER_SECOND // how much a husk's gap shrinks in one step
const ACROSS = T.steerSpeed / STEPS_PER_SECOND // how far a held steer key moves the runner in one step
const NEAR = 1e-6
const POST = 60.05 // a keeper's post in the test routes, off a step boundary

const husk = (n, distance, offset = 0) => ({ id: `husk-${n}`, kind: 'husk', distance, offset })
const keeper = (distance) => ({ id: 'keeper', kind: 'keeper', distance, offset: 0 })
const block = (n, distance, offset = 0) => ({ id: `block-${n}`, distance, offset })
const testRoute = (enemies, length = 270, blocks = []) => ({ seed: 0, length, keeperPost: 24, laneOffset: LANE_OFFSET, centre: [], enemies, blocks })

// A state and the events it has raised. presses: the steps whose input holds a swing press.
// steer: the steer value of a step, by its number: -1 left, 1 right, 0 no key.
function play(route, { presses = [], steer = () => 0, steps, custom = T } = {}) {
  const state = createState(route, custom)
  const events = []
  const wanted = new Set(presses)
  const run = (count) => { for (let i = 0; i < count; i++) events.push(...step(state, { swing: wanted.has(state.step + 1), steer: steer(state.step + 1) })); return game }
  const game = { state, events, run, press(...at) { at.forEach((s) => wanted.add(s)); return game }, named: (name) => events.filter((e) => e.name === name), enemy: (id) => state.enemies.find((e) => e.id === id) }
  return steps ? run(steps) : game
}
const gap = (game, id) => game.enemy(id).distance - game.state.runner.distance
// The first step in which a husk placed at `distance` is within `reach` of the runner, with no knockback.
const firstStepWithin = (distance, reach) => Math.ceil((distance - reach) / CLOSING - NEAR)

test('tuning: times are whole steps, and the hit points are the owner\'s', () => {
  for (const name of ['swingWindup', 'swingActive', 'swingRecovery', 'knockbackTime', 'bufferWindow']) assert.ok(Number.isInteger(T[name]) && T[name] > 0, name)
  assert.equal(STEPS_PER_SECOND, 60)
  assert.deepEqual(HIT_POINTS, { husk: 1, keeper: 3 })
  assert.ok(Object.isFrozen(T))
  assert.equal('keeperTouchEndsRun' in T, false, 'the keeper\'s touch ends the run: the switch is gone')
})

test('tuning: the milestone 2 values keep the limits the design sets', () => {
  for (const name of ['roadWidth', 'steerSpeed', 'blockWidth', 'blockDepth', 'runnerHalfWidth', 'touchHalfWidth', 'swingHalfWidth']) assert.ok(T[name] > 0, name)
  assert.ok(T.swingHalfWidth >= T.touchHalfWidth, 'a husk that can touch can be struck')
  assert.ok(LANE_OFFSET + T.blockWidth / 2 <= T.roadWidth / 2, 'a block on an outer line lies on the road')
  assert.ok(LANE_OFFSET >= T.blockWidth / 2 + T.runnerHalfWidth, 'a runner on one line clears a block on the next')
  assert.ok(LANE_OFFSET > T.swingHalfWidth, 'a line is a choice')
  assert.ok(KEEPER_POST > 2 * T.knockbackDistance, 'the keeper never reaches the gate line')
})

test('a fresh state is plain data with the runner at the start and every enemy as placed', () => {
  const route = testRoute([husk(1, 30), keeper(246)])
  const state = createState(route, T)
  assert.deepEqual(state, JSON.parse(JSON.stringify(state)))
  assert.equal(state.step, 0)
  assert.equal(state.phase, 'running')
  assert.deepEqual(state.runner, { distance: 0, offset: 0, steered: 0 })
  assert.equal(state.swing, null)
  assert.deepEqual(state.enemies.map((e) => [e.id, e.distance, e.offset, e.hp]), [['husk-1', 30, 0, 1], ['keeper', 246, 0, 3]])
  assert.deepEqual(createState(route, T), state)
})

test('auto-run: the runner covers runSpeed metres a second and no input changes it', () => {
  const quiet = play(testRoute([]), { steps: 5 * STEPS_PER_SECOND })
  assert.ok(Math.abs(quiet.state.runner.distance - 5 * T.runSpeed) < NEAR)
  const busy = play(testRoute([]), { presses: [1, 50, 120, 200] })
  for (let i = 1; i <= 5 * STEPS_PER_SECOND; i++) {
    step(busy.state, { swing: i % 7 === 0, steer: i % 2 ? 1 : -1 })
    assert.ok(Math.abs(busy.state.runner.distance - (i * T.runSpeed) / STEPS_PER_SECOND) < NEAR)
  }
})

test('swing: one press raises one swing-started, and no second swing starts before windup, active window and recovery have passed', () => {
  const one = play(testRoute([]), { presses: [10], steps: 200 })
  assert.deepEqual(one.named('swing-started'), [{ name: 'swing-started', swingId: 1, windupSteps: T.swingWindup, activeSteps: T.swingActive, recoverySteps: T.swingRecovery, step: 10, time: 10 / STEPS_PER_SECOND }])
  const everyStep = Array.from({ length: SWING * 3 }, (_, i) => i + 1)
  const mash = play(testRoute([]), { presses: everyStep, steps: SWING * 3 })
  assert.deepEqual(mash.named('swing-started').map((e) => [e.swingId, e.step]), [[1, 1], [2, 1 + SWING], [3, 1 + 2 * SWING]])
})

test('a miss: an active window with no target raises one swing-missed in its last step, and no hit', () => {
  const g = play(testRoute([husk(1, 200)]), { presses: [10], steps: 100 })
  assert.deepEqual(g.named('swing-missed'), [{ name: 'swing-missed', swingId: 1, step: 10 + T.swingWindup + T.swingActive - 1, time: (10 + T.swingWindup + T.swingActive - 1) / STEPS_PER_SECOND }])
  assert.equal(g.named('hit').length, 0)
  assert.equal(g.enemy('husk-1').hp, 1)
})

test('hit test and damage: a husk in reach falls to one hit, which carries the fields the readers need', () => {
  const at = firstStepWithin(40, T.swingReach)
  const g = play(testRoute([husk(1, 40)]), { presses: [at - T.swingWindup], steps: at + 100 })
  const [hit] = g.named('hit')
  assert.equal(g.named('hit').length, 1)
  assert.deepEqual({ ...hit, point: null }, { name: 'hit', swingId: 1, targetId: 'husk-1', targetKind: 'husk', hpLeft: 0, felled: true, point: null, direction: { distance: 1, offset: 0 }, step: at, time: at / STEPS_PER_SECOND })
  assert.ok(Math.abs(hit.point.distance - (40 - (at * T.huskSpeed) / STEPS_PER_SECOND)) < NEAR && hit.point.offset === 0, 'the contact is where the target stood')
  assert.equal(g.named('swing-missed').length, 0)
  assert.equal(g.named('run-failed').length, 0, 'a fallen husk cannot touch')
  assert.equal(g.enemy('husk-1').hp, 0)
  assert.ok(Math.abs(g.enemy('husk-1').distance - hit.point.distance) < NEAR, 'a fallen enemy stops where it fell')
})

test('one swing, one hit: with two husks in reach at once the hit names the nearer and the other keeps its hit point', () => {
  const at = firstStepWithin(41, T.swingReach) // the farther one is in reach
  const g = play(testRoute([husk(1, 40), husk(2, 41)]), { presses: [at - T.swingWindup] }).run(at + T.swingActive)
  assert.deepEqual(g.named('hit').map((e) => e.targetId), ['husk-1'])
  assert.deepEqual([g.enemy('husk-1').hp, g.enemy('husk-2').hp], [0, 1])
  assert.ok(gap(g, 'husk-2') >= 0 && gap(g, 'husk-2') <= T.swingReach, 'the other husk stood in reach while the window was still open')
})

test('one swing held inside the target: the keeper in reach for a whole active window takes one hit', () => {
  const at = Math.ceil(((POST - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const g = play(testRoute([keeper(POST)]), { presses: [at - T.swingWindup] }).run(at)
  assert.deepEqual(g.named('hit').map((e) => [e.targetId, e.hpLeft, e.felled]), [['keeper', HIT_POINTS.keeper - 1, false]])
  const hps = []
  for (let i = 0; i < T.swingActive + T.swingRecovery; i++) { g.run(1); hps.push(g.enemy('keeper').hp) }
  assert.ok(hps.every((hp) => hp === HIT_POINTS.keeper - 1), 'no hit point changes in a step without a hit')
  assert.equal(g.named('hit').length, 1)
})

test('keeper: it waits at its post until struck; a hit that leaves hit points throws it back, then it comes on and its touch ends the run', () => {
  const at = Math.ceil(((POST - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const g = play(testRoute([keeper(POST)]), { presses: [at - T.swingWindup] }).run(at - 1)
  assert.equal(g.enemy('keeper').distance, POST, 'it stands until first struck')
  g.run(1)
  const struckAt = g.enemy('keeper').distance
  const gaps = [gap(g, 'keeper')]
  for (let i = 0; i < T.knockbackTime; i++) { g.run(1); gaps.push(gap(g, 'keeper')) }
  for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] > gaps[i - 1], 'the gap grows through the knockback')
  assert.ok(Math.abs(g.enemy('keeper').distance - struckAt - T.knockbackDistance) < NEAR, 'thrown knockbackDistance along the road')
  g.run(1)
  assert.ok(gap(g, 'keeper') < gaps.at(-1), 'then it walks at the runner')
  g.run(600)
  const [failed] = g.named('run-failed')
  assert.deepEqual([failed.cause, failed.byId], ['keeper', 'keeper'])
  assert.ok(gap(g, 'keeper') <= T.touchDistance && gap(g, 'keeper') > T.touchDistance - 2 * CLOSING)
  assert.equal(g.named('hit').length, 1)
})

test('while it is thrown back the keeper can neither be struck nor touch', () => {
  const at = Math.ceil(((POST - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  // A knockback that carries the keeper along with the runner, so it stays inside reach and inside
  // touch distance until a second swing's active window has closed.
  const knockbackTime = SWING + T.swingActive + 2
  const custom = Object.freeze({ ...T, knockbackTime, knockbackDistance: (knockbackTime * T.runSpeed) / STEPS_PER_SECOND, touchDistance: T.swingReach - 0.01 })
  const g = play(testRoute([keeper(POST)]), { presses: [at - T.swingWindup, at - T.swingWindup + SWING], custom }).run(at + custom.knockbackTime)
  assert.equal(g.named('hit').length, 1)
  assert.equal(g.named('swing-missed').length, 1, 'the second swing found nothing to strike')
  assert.equal(g.named('run-failed').length, 0)
  assert.ok(gap(g, 'keeper') >= 0 && gap(g, 'keeper') < custom.touchDistance)
  g.run(1)
  assert.equal(g.named('run-failed').length, 1, 'the touch counts again once the knockback is over')
})

test('three timed swings fell the keeper with hpLeft 2, 1, 0, and the run is won at the gate line with no further input', () => {
  const g = play(testRoute([keeper(60)], 100))
  for (let i = 0; i < 100 * STEPS_PER_SECOND && g.state.phase === 'running'; i++) {
    const k = g.enemy('keeper')
    if (k.hp > 0 && !g.state.swing && gap(g, 'keeper') <= T.swingReach) g.press(g.state.step + 1)
    g.run(1)
  }
  assert.deepEqual(g.named('hit').map((e) => [e.swingId, e.hpLeft, e.felled]), [[1, 2, false], [2, 1, false], [3, 0, true]])
  const won = g.named('run-won')
  assert.deepEqual(won, [{ name: 'run-won', step: (100 * STEPS_PER_SECOND) / T.runSpeed, time: 100 / T.runSpeed }])
  assert.equal(g.events.at(-1), won[0])
  assert.ok(won[0].step > g.named('hit').at(-1).step, 'never before the keeper has fallen')
  assert.ok(g.enemy('keeper').distance < 100, 'the keeper never reaches the gate line')
  assert.equal(g.state.phase, 'won')
  const after = JSON.stringify(g.state)
  assert.deepEqual(g.press(g.state.step + 5).run(60).events.at(-1), won[0], 'then nothing is raised')
  assert.equal(JSON.stringify(g.state), after, 'and nothing changes')
})

test('husk and fail condition: with no input a husk ends the run when it reaches touch distance, and the run then stands still', () => {
  const g = play(testRoute([husk(1, 31), husk(2, 52)]), { steps: 2000 })
  const expected = ((31 - T.touchDistance) / (T.runSpeed + T.huskSpeed)) * STEPS_PER_SECOND
  const [failed] = g.named('run-failed')
  assert.equal(g.events.length, 1)
  assert.deepEqual({ ...failed, step: 0, time: 0, distance: 0 }, { name: 'run-failed', cause: 'husk', byId: 'husk-1', distance: 0, step: 0, time: 0 })
  assert.ok(Math.abs(failed.step - expected) <= 1, `step ${failed.step}, expected within one of ${expected}`)
  assert.ok(Math.abs(failed.distance - (failed.step * T.runSpeed) / STEPS_PER_SECOND) < NEAR)
  assert.equal(g.state.step, failed.step, 'no step runs after the end')
  const after = JSON.stringify(g.state)
  g.press(g.state.step + 1).run(60)
  assert.equal(g.events.length, 1, 'input after the end starts no swing')
  assert.equal(JSON.stringify(g.state), after)
})

test('last-moment swing: an active window that opens in the step of the touch strikes first; one step later the run is lost', () => {
  const touch = firstStepWithin(31.03, T.touchDistance)
  const inTime = play(testRoute([husk(1, 31.03)]), { presses: [touch - T.swingWindup], steps: touch + 5 })
  assert.deepEqual(inTime.events.map((e) => [e.name, e.step]), [['swing-started', touch - T.swingWindup], ['hit', touch]])
  const late = play(testRoute([husk(1, 31.03)]), { presses: [touch - T.swingWindup + 1], steps: touch + 5 })
  assert.deepEqual(late.events.map((e) => [e.name, e.step]), [['swing-started', touch - T.swingWindup + 1], ['run-failed', touch]])
})

test('a fallen enemy is run over: a swing there misses and nothing ends the run', () => {
  const at = firstStepWithin(40, T.swingReach)
  const g = play(testRoute([husk(1, 40)]), { presses: [at - T.swingWindup, at + SWING], steps: at + 3 * SWING })
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'hit', 'swing-started', 'swing-missed'])
  assert.ok(gap(g, 'husk-1') < 0, 'the runner is past it')
  assert.equal(g.state.phase, 'running')
})

test('gate with the keeper standing: its touch ends the run, and there is no win', () => {
  const g = play(testRoute([keeper(60)], 100), { steps: 100 * STEPS_PER_SECOND })
  assert.deepEqual(g.events.map((e) => [e.name, e.cause, e.byId]), [['run-failed', 'keeper', 'keeper']])

  // A keeper that stands just beyond the gate line: the runner reaches the line before the touch, and that is no win.
  const beyond = play(testRoute([keeper(101 + T.touchDistance)], 100), { steps: (100 * STEPS_PER_SECOND) / T.runSpeed })
  assert.deepEqual([beyond.state.runner.distance, beyond.state.phase, beyond.events], [100, 'running', []])
})

test('events are frozen, and the same presses give the same events and the same state', () => {
  const route = testRoute([husk(1, 31), husk(2, 52), keeper(120)], 150)
  const before = JSON.stringify(route)
  const presses = [20, firstStepWithin(31, T.swingReach), firstStepWithin(52, T.swingReach)]
  const a = play(route, { presses, steps: 1500 })
  const b = play(route, { presses, steps: 1500 })
  assert.ok(a.events.length >= 6)
  for (const e of a.events) assert.ok(Object.isFrozen(e) && (!e.point || (Object.isFrozen(e.point) && Object.isFrozen(e.direction))), e.name)
  assert.deepEqual(a.events, b.events)
  assert.deepEqual(a.state, b.state)
  assert.equal(JSON.stringify(route), before, 'a run never writes to the route')
})

// ---- Milestone 2: steering, the road edge, stone blocks, offsets of enemies, the width of the swing.
// A route with no steer input, every offset at 0 and no block plays as the slice does: the tests above.

const hold = (value, from, count) => (n) => (n >= from && n < from + count ? value : 0)
// The steps a steer key is held to move the runner at least this far across the road.
const stepsAcross = (metres) => Math.ceil(metres / ACROSS - NEAR)
const runnerAt = (steps) => (steps * T.runSpeed) / STEPS_PER_SECOND
const BLOCK_REACH = T.blockDepth / 2 + T.runnerHalfWidth // along the road
// The first step in which the runner and a block at `distance` differ by less than BLOCK_REACH along the road.
const firstStepAtBlock = (distance) => Math.floor(((distance - BLOCK_REACH) * STEPS_PER_SECOND) / T.runSpeed + NEAR) + 1
const EDGE = Math.floor(T.roadWidth / 2 / ACROSS + NEAR) + 1 // the first step of a held key in which the offset is above roadWidth / 2

test('steering: a held key moves the runner steerSpeed metres a second across the road, and it stays where it is let go', () => {
  const g = play(testRoute([]), { steer: hold(1, 1, 30), steps: 30 })
  assert.ok(Math.abs(g.state.runner.offset - 30 * ACROSS) < NEAR)
  assert.ok(Math.abs(g.state.runner.distance - runnerAt(30)) < NEAR, 'distance grows as it does with no steer input')
  g.run(120)
  assert.ok(Math.abs(g.state.runner.offset - 30 * ACROSS) < NEAR, 'no return to the centre and no drift with no key held')
  assert.deepEqual(g.events, [], 'steering raises no event')
  const left = play(testRoute([]), { steer: hold(-1, 5, 30), steps: 60 })
  assert.ok(Math.abs(left.state.runner.offset + 30 * ACROSS) < NEAR)
  const back = play(testRoute([]), { steer: (n) => (n <= 40 ? -1 : n <= 80 ? 1 : 0), steps: 100 })
  assert.equal(back.state.runner.offset, 0, 'out and back by the same steps ends exactly where it began')
})

test('steering and swinging: a swing starts and strikes while a steer key is held', () => {
  const at = firstStepWithin(40, T.swingReach)
  const g = play(testRoute([husk(1, 40)]), { presses: [at - T.swingWindup], steer: hold(1, at - T.swingWindup - 5, 10), steps: at })
  assert.deepEqual(g.named('hit').map((e) => [e.targetId, e.step]), [['husk-1', at]])
  assert.ok(g.state.runner.offset > 0 && g.state.runner.offset <= T.swingHalfWidth)
})

test('road edge: the run ends in the first step in which the runner\'s middle is more than half the road width from the centre line, on either side', () => {
  for (const side of [1, -1]) {
    const g = play(testRoute([]), { steer: () => side, steps: EDGE - 1 })
    assert.deepEqual(g.events, [], 'not before')
    assert.ok(Math.abs(g.state.runner.offset) <= T.roadWidth / 2)
    g.run(60)
    assert.deepEqual(g.events, [{ name: 'run-failed', cause: 'edge', byId: '', distance: runnerAt(EDGE), step: EDGE, time: EDGE / STEPS_PER_SECOND }])
    assert.ok(Math.abs(g.state.runner.offset) > T.roadWidth / 2 && Math.sign(g.state.runner.offset) === side)
    assert.equal(g.state.phase, 'failed')
    assert.equal(g.state.step, EDGE, 'nothing runs and nothing steers after the run has ended')
  }
})

test('stone block: with no steer input a block on the runner\'s line ends the run, and a swing at it strikes nothing', () => {
  const at = firstStepAtBlock(30.03)
  const gapAfter = (steps) => 30.03 - runnerAt(steps)
  const g = play(testRoute([], 270, [block(1, 30.03)]), { presses: [at - T.swingWindup - T.swingActive], steps: at - 1 })
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'swing-missed'])
  assert.ok(gapAfter(at - T.swingActive) <= T.swingReach && gapAfter(at - 1) >= 0, 'the block stood in reach for the whole active window')
  g.run(60)
  assert.deepEqual(g.events.at(-1), { name: 'run-failed', cause: 'block', byId: 'block-1', distance: runnerAt(at), step: at, time: at / STEPS_PER_SECOND })
  assert.equal(g.named('hit').length, 0)
  assert.equal(g.state.step, at)
})

test('stone block: steered clear by the two half widths the runner passes; one step short it does not', () => {
  const clear = stepsAcross(T.blockWidth / 2 + T.runnerHalfWidth)
  const route = testRoute([], 270, [block(1, 30.03)])
  for (const side of [1, -1]) {
    assert.deepEqual(play(route, { steer: hold(side, 1, clear), steps: 600 }).events, [], `clear on side ${side}`)
    const short = play(route, { steer: hold(side, 1, clear - 1), steps: 600 })
    assert.deepEqual(short.events.map((e) => [e.name, e.cause, e.byId, e.step]), [['run-failed', 'block', 'block-1', firstStepAtBlock(30.03)]])
  }
})

test('a block is no target and shields no enemy: the hit names the husk beyond it, and the block still ends the run', () => {
  const at = firstStepWithin(36.1, T.swingReach)
  const g = play(testRoute([husk(1, 36.1)], 270, [block(1, 30.03)]), { presses: [at - T.swingWindup], steps: 600 })
  const [hit] = g.named('hit')
  assert.deepEqual([hit.targetId, hit.step], ['husk-1', at])
  assert.ok(hit.point.distance > 30.03 && 30.03 > runnerAt(at), 'the block stood between the runner and the husk')
  assert.deepEqual(g.events.map((e) => [e.name, e.cause ?? '']), [['swing-started', ''], ['hit', ''], ['run-failed', 'block']])
})

test('offsets of enemies: a husk on another line passes by, and it touches a runner steered to within touchHalfWidth of it', () => {
  const route = testRoute([husk(1, 31.03, LANE_OFFSET)])
  const touch = firstStepWithin(31.03, T.touchDistance)
  const by = play(route, { steps: 600 })
  assert.deepEqual(by.events, [], 'no run-failed from a husk on an outer line')
  assert.equal(by.enemy('husk-1').offset, LANE_OFFSET, 'it keeps its offset')
  assert.ok(gap(by, 'husk-1') < -T.touchDistance, 'it has gone by')

  const over = stepsAcross(LANE_OFFSET - T.touchHalfWidth)
  const met = play(route, { steer: hold(1, 1, over), steps: 600 })
  assert.deepEqual(met.events.map((e) => [e.name, e.cause, e.byId, e.step]), [['run-failed', 'husk', 'husk-1', touch]])
  assert.deepEqual(play(route, { steer: hold(1, 1, over - 1), steps: 600 }).events, [], 'one step short of touchHalfWidth it still passes')

  // Behind the runner by less than touchDistance it still touches: the last steer step comes when it has just gone by.
  const behind = touch + Math.ceil(T.touchDistance / CLOSING) + 1
  const caught = play(route, { steer: (n) => (n < over || n === behind ? 1 : 0), steps: 600 })
  assert.deepEqual(caught.events.map((e) => [e.name, e.byId, e.step]), [['run-failed', 'husk-1', behind]])
  assert.ok(gap(caught, 'husk-1') < 0)

  // Of two that touch in one step the nearer is named, wherever it stands in the list.
  for (const [first, second, nearer] of [[31.01, 31.05, 'husk-1'], [31.05, 31.01, 'husk-2']]) {
    const both = play(testRoute([husk(1, first), husk(2, second)]), { steps: 600 })
    assert.ok(gap(both, 'husk-1') <= T.touchDistance && gap(both, 'husk-2') <= T.touchDistance, 'both touch in that step')
    assert.deepEqual(both.events.map((e) => [e.name, e.byId]), [['run-failed', nearer]])
  }

  // The runner steers onto the husk's line only after the husk is more than touchDistance behind it.
  const gone = touch + Math.ceil((2 * T.touchDistance) / CLOSING) + 1
  const late = play(route, { steer: hold(1, gone, stepsAcross(LANE_OFFSET)), steps: 600 })
  assert.deepEqual(late.events, [], 'a husk that has gone by does not touch')
  assert.equal(late.state.runner.offset, LANE_OFFSET)
})

test('the keeper bars the road: its touch takes no account of offset, and a knockback moves it along the road only', () => {
  const at = Math.ceil(((POST - T.touchDistance) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const g = play(testRoute([keeper(POST)]), { steer: hold(1, 1, EDGE - 1), steps: 1000 }) // to the kerb, as far as the runner's middle may go
  assert.deepEqual(g.events.map((e) => [e.name, e.cause, e.byId, e.step]), [['run-failed', 'keeper', 'keeper', at]])
  assert.ok(g.state.runner.offset > T.swingHalfWidth && g.state.runner.offset > T.touchHalfWidth)

  const struck = Math.ceil(((POST - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const thrown = play(testRoute([keeper(POST)]), { presses: [struck - T.swingWindup], steps: struck + T.knockbackTime })
  assert.equal(thrown.named('hit').length, 1)
  assert.equal(thrown.enemy('keeper').offset, 0)
})

test('width of the swing: a husk on another line is not struck until the runner is within swingHalfWidth of it', () => {
  const at = firstStepWithin(40, T.swingReach)
  const route = testRoute([husk(1, 40, LANE_OFFSET)])
  const wide = play(route, { presses: [at - T.swingWindup], steps: at + T.swingActive })
  assert.deepEqual(wide.events.map((e) => e.name), ['swing-started', 'swing-missed'])
  assert.equal(wide.enemy('husk-1').hp, 1)

  const over = stepsAcross(LANE_OFFSET - T.swingHalfWidth)
  const lined = play(route, { presses: [at - T.swingWindup], steer: hold(1, 1, over), steps: at })
  const [hit] = lined.named('hit')
  assert.deepEqual([hit.targetId, hit.step, hit.point.offset], ['husk-1', at, LANE_OFFSET], 'the point carries the target\'s own offset')
  const short = play(route, { presses: [at - T.swingWindup], steer: hold(1, 1, over - 1), steps: at + T.swingActive })
  assert.deepEqual(short.events.map((e) => e.name), ['swing-started', 'swing-missed'], 'one step short of swingHalfWidth')

  // Ahead of the runner only: a husk beside the runner's line that has just gone by is not struck.
  const gone = Math.ceil(40 / CLOSING) + 1
  const past = play(route, { presses: [gone - T.swingWindup], steer: hold(1, 1, over), steps: gone })
  assert.ok(gap(past, 'husk-1') < 0 && gap(past, 'husk-1') > -T.touchDistance)
  assert.deepEqual(past.run(T.swingActive).events.map((e) => e.name), ['swing-started', 'swing-missed'])
})

test('width of the swing: of two husks in reach the hit names the one inside the width, though the other is nearer; at the same gap, the lower id', () => {
  const at = firstStepWithin(41, T.swingReach)
  const g = play(testRoute([husk(1, 40, LANE_OFFSET), husk(2, 41)]), { presses: [at - T.swingWindup], steps: at })
  assert.deepEqual(g.named('hit').map((e) => e.targetId), ['husk-2'])
  assert.ok(gap(g, 'husk-1') >= 0 && gap(g, 'husk-1') < gap(g, 'husk-2'), 'the husk on the other line was nearer')
  assert.equal(g.enemy('husk-1').hp, 1)

  const tie = play(testRoute([husk(1, 40, -0.5), husk(2, 40, 0.5)]), { presses: [at - T.swingWindup], steps: at })
  assert.deepEqual(tie.named('hit').map((e) => e.targetId), ['husk-1'])
  assert.equal(tie.enemy('husk-2').hp, 1)
})

test('width of the swing: the keeper is met near the middle of the road', () => {
  const at = Math.ceil(((POST - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const g = play(testRoute([keeper(POST)]), { presses: [at - T.swingWindup], steer: hold(-1, 1, stepsAcross(T.swingHalfWidth) + 1), steps: at + T.swingActive })
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'swing-missed'])
  assert.equal(g.enemy('keeper').hp, HIT_POINTS.keeper)
})

test('order inside a step: an enemy\'s touch comes before a block\'s, a block\'s before the road edge, and one event ends the run', () => {
  // A block the runner reaches in the very step a husk touches, and one it reaches in the step it leaves the road.
  const halfStep = T.runSpeed / STEPS_PER_SECOND / 2
  const touch = firstStepWithin(31.03, T.touchDistance)
  const beside = [block(1, runnerAt(touch) + BLOCK_REACH - halfStep)]
  assert.deepEqual(play(testRoute([], 270, beside), { steps: 600 }).events.map((e) => [e.cause, e.step]), [['block', touch]], 'the block alone ends the run in that step')
  assert.deepEqual(play(testRoute([husk(1, 31.03)], 270, beside), { steps: 600 }).events.map((e) => [e.name, e.cause, e.byId, e.step]), [['run-failed', 'husk', 'husk-1', touch]])

  const atKerb = [block(1, runnerAt(EDGE) + BLOCK_REACH - halfStep, LANE_OFFSET)]
  assert.deepEqual(play(testRoute([]), { steer: () => 1, steps: 600 }).events.map((e) => [e.cause, e.step]), [['edge', EDGE]], 'the edge alone ends the run in that step')
  assert.deepEqual(play(testRoute([], 270, atKerb), { steer: () => 1, steps: 600 }).events.map((e) => [e.name, e.cause, e.byId, e.step]), [['run-failed', 'block', 'block-1', EDGE]])
})
