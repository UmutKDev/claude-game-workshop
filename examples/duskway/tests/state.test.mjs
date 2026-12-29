// The rules, run in node against the same state.js the browser loads. Synthetic: a passing test says
// the rules hold in node, nothing about a key, the page or the picture.
// Expected values are worked out from `tuning` and the route, never typed in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEPS_PER_SECOND, HIT_POINTS, HEARTS, tuning, createState, step, strikeable, guarded } from '../src/state.js'
import { LANE_OFFSET, createRoute } from '../src/route.js'

const T = tuning
const SWING = T.swingWindup + T.swingActive + T.swingRecovery
const ACROSS = T.steerSpeed / STEPS_PER_SECOND // how far a held steer key moves the runner in one step
const NEAR = 1e-6
const POST = 60.05 // a keeper's post in the test routes, off a step boundary
const NEVER = 1e9 // a safeUntil that no run reaches
const runnerAt = (steps) => (steps * T.runSpeed) / STEPS_PER_SECOND
const closing = (speed) => (T.runSpeed + speed) / STEPS_PER_SECOND // how much the gap to an enemy of this speed shrinks in one step

const enemy = (kind) => (n, distance, offset = 0) => ({ id: `${kind}-${n}`, kind, distance, offset })
const [husk, stalker, archer] = ['husk', 'stalker', 'archer'].map(enemy)
const keeper = (distance) => ({ id: 'keeper', kind: 'keeper', distance, offset: 0 })
const block = (n, distance, offset = 0) => ({ id: `block-${n}`, distance, offset })
const testRoute = (enemies, length = 270, blocks = [], checkpoints = [0]) => ({ seed: 0, length, keeperPost: 24, laneOffset: LANE_OFFSET, centre: [], enemies, blocks, checkpoints })

// A state and the events it has raised. presses: the steps whose input holds a swing press.
// steer: the steer value of a step, by its number and the state before it: -1 left, 1 right, 0 no key.
// Every enemy raises one enemy-woke by itself, so those are kept apart, in `woke`: `events` holds
// what the runner did and what came of it.
function play(route, { presses = [], steer = () => 0, steps, custom = T, from = 0, state = createState(route, custom, from) } = {}) {
  const [events, woke] = [[], []]
  const wanted = new Set(presses)
  const run = (count) => { for (let i = 0; i < count; i++) for (const event of step(state, { swing: wanted.has(state.step + 1), steer: steer(state.step + 1, state) })) (event.name === 'enemy-woke' ? woke : events).push(event); return game }
  // Runs until `done` says so. A run that never gets there fails the test instead of hanging it.
  const until = (done, limit = 3000) => {
    for (let n = 0; !done(game); n++) { assert.ok(n < limit && state.phase === 'running', `step ${state.step}, ${state.phase}: what the test waits for never came`); run(1) }
    return game
  }
  const game = { state, events, woke, run, until, press(...at) { at.forEach((s) => wanted.add(s)); return game }, named: (name) => events.filter((e) => e.name === name), enemy: (id) => state.enemies.find((e) => e.id === id) }
  return steps ? run(steps) : game
}
const gap = (game, id) => game.enemy(id).distance - game.state.runner.distance
const brief = (events) => events.map((e) => [e.name, e.cause, e.byId, e.step])

const hold = (value, from, count) => (n) => (n >= from && n < from + count ? value : 0)
// The steps a steer key is held to move the runner at least this far across the road.
const stepsAcross = (metres) => Math.ceil(metres / ACROSS - NEAR)
const towards = (line, state) => (Math.abs(line - state.runner.offset) > ACROSS / 2 + NEAR ? Math.sign(line - state.runner.offset) : 0)

// The rule of a sleeper, written a second time: it wakes in the first step in which the runner is
// wakeGap away and gets up for its rise. A husk then walks, and on the runner's line it leaps once
// the runner is nearer than huskLunge.
const wakeStep = (distance) => Math.ceil(((distance - T.wakeGap) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
function huskAt(post, n) {
  let at = post
  let leaps = false
  for (let s = wakeStep(post) + T.huskRise; s <= n; s++) {
    leaps ||= at - runnerAt(s) < T.huskLunge
    at -= (leaps ? T.huskLungeSpeed : T.huskSpeed) / STEPS_PER_SECOND
  }
  return at
}
// The first step in which a husk placed at `post` on the runner's line is within `reach` of the runner.
function firstStepWithin(post, reach) {
  for (let n = 1; n < 5000; n++) if (huskAt(post, n) - runnerAt(n) <= reach + NEAR) return n
  throw new Error(`no husk from ${post} comes within ${reach}`)
}
const BLOCK_REACH = T.blockDepth / 2 + T.runnerHalfWidth // along the road
// The first step in which the runner and a block at `distance` differ by less than BLOCK_REACH along the road.
const firstStepAtBlock = (distance) => Math.floor(((distance - BLOCK_REACH) * STEPS_PER_SECOND) / T.runSpeed + NEAR) + 1
const EDGE = Math.floor(T.roadWidth / 2 / ACROSS + NEAR) + 1 // the first step of a held key in which the offset is above roadWidth / 2

test('tuning: times are whole steps, and the hit points and hearts are the owner\'s', () => {
  for (const name of ['swingWindup', 'swingActive', 'swingRecovery', 'knockbackTime', 'bufferWindow', 'mercy', 'huskRise', 'stalkerRise', 'dodgeSteps', 'archerRise', 'archerAim', 'archerLock', 'archerReload']) assert.ok(Number.isInteger(T[name]) && T[name] > 0, name)
  assert.equal(STEPS_PER_SECOND, 60)
  assert.deepEqual(HIT_POINTS, { husk: 1, stalker: 1, archer: 1, keeper: 4 })
  assert.equal(HEARTS, 3)
  assert.ok(Object.isFrozen(T))
})

test('tuning: the values keep the limits the rules need', () => {
  for (const [name, value] of Object.entries(T)) assert.ok(value > 0, name)
  assert.ok(T.swingHalfWidth >= T.touchHalfWidth, 'an enemy that can touch can be struck')
  assert.ok(LANE_OFFSET + T.blockWidth / 2 <= T.roadWidth / 2, 'a block on an outer line lies on the road')
  assert.ok(LANE_OFFSET >= T.blockWidth / 2 + T.runnerHalfWidth, 'a runner on one line clears a block on the next')
  assert.ok(LANE_OFFSET > T.swingHalfWidth, 'a line is a choice')
  assert.ok(T.touchDistance < T.keeperOpen && T.keeperOpen < T.swingReach, 'the shield opens after the staff could reach and before the blow')
  assert.ok((T.keeperOpen - T.touchDistance) / closing(T.keeperSpeed) > T.swingWindup, 'a press as the shield opens strikes before the blow')
  assert.ok(T.archerLock < T.archerAim && T.archerLock * ACROSS > T.boltHalfWidth, 'the held aim leaves time to step out of the line')
  assert.ok(T.dodgeNear < T.dodgeFar)
})

test('a fresh state is plain data with the runner at the start and every enemy asleep where it is placed', () => {
  const route = testRoute([husk(1, 30, LANE_OFFSET), keeper(246)])
  const state = createState(route, T)
  assert.deepEqual(state, JSON.parse(JSON.stringify(state)))
  const asleep = { mode: 'sleep', since: 0, wokeAt: 0, thrownUntil: 0, felledAt: 0, dodged: 0, spent: false, blockedAt: 0 }
  // Every field is named: one that is new has to be looked at here.
  assert.deepEqual(state, {
    route, tuning: T, step: 0, phase: 'running', from: 0,
    runner: { distance: 0, offset: 0, steered: 0, lean: 0, hearts: HEARTS, safeUntil: 0 },
    swing: null, swings: 0, bolts: [], loosed: 0,
    enemies: [
      { id: 'husk-1', kind: 'husk', distance: 30, offset: LANE_OFFSET, line: LANE_OFFSET, hp: HIT_POINTS.husk, ...asleep },
      { id: 'keeper', kind: 'keeper', distance: 246, offset: 0, line: 0, hp: HIT_POINTS.keeper, ...asleep },
    ],
  })
  assert.deepEqual(createState(route, T), state)
})

test('auto-run: the runner covers runSpeed metres a second and no input changes it', () => {
  const quiet = play(testRoute([]), { steps: 5 * STEPS_PER_SECOND })
  assert.ok(Math.abs(quiet.state.runner.distance - 5 * T.runSpeed) < NEAR)
  const busy = play(testRoute([]))
  for (let i = 1; i <= 5 * STEPS_PER_SECOND; i++) {
    step(busy.state, { swing: i % 7 === 0, steer: i % 2 ? 1 : -1 })
    assert.ok(Math.abs(busy.state.runner.distance - runnerAt(i)) < NEAR)
  }
})

// ---- The swing

test('swing: one press raises one swing-started, and no second swing starts before windup, active window and recovery have passed', () => {
  const one = play(testRoute([]), { presses: [10], steps: 200 })
  assert.deepEqual(one.named('swing-started'), [{ name: 'swing-started', swingId: 1, windupSteps: T.swingWindup, activeSteps: T.swingActive, recoverySteps: T.swingRecovery, step: 10, time: 10 / STEPS_PER_SECOND }])
  const everyStep = Array.from({ length: SWING * 3 }, (_, i) => i + 1)
  const mash = play(testRoute([]), { presses: everyStep, steps: SWING * 3 })
  assert.deepEqual(mash.named('swing-started').map((e) => [e.swingId, e.step]), [[1, 1], [2, 1 + SWING], [3, 1 + 2 * SWING]])
})

test('a miss: an active window with no target raises one swing-missed in its last step, and no hit', () => {
  const g = play(testRoute([husk(1, 200)]), { presses: [10], steps: 100 })
  const last = 10 + T.swingWindup + T.swingActive - 1
  assert.deepEqual(g.named('swing-missed'), [{ name: 'swing-missed', swingId: 1, step: last, time: last / STEPS_PER_SECOND }])
  assert.equal(g.named('hit').length, 0)
  assert.equal(g.enemy('husk-1').hp, 1)
})

test('hit test and damage: a husk in reach falls to one hit, which carries the fields the readers need', () => {
  const at = firstStepWithin(40.05, T.swingReach)
  const g = play(testRoute([husk(1, 40.05)]), { presses: [at - T.swingWindup], steps: at + 100 })
  const [hit] = g.named('hit')
  assert.deepEqual({ ...hit, point: null }, { name: 'hit', swingId: 1, targetId: 'husk-1', targetKind: 'husk', hpLeft: 0, felled: true, point: null, direction: { distance: 1, offset: 0 }, step: at, time: at / STEPS_PER_SECOND })
  assert.ok(Math.abs(hit.point.distance - huskAt(40.05, at)) < NEAR && hit.point.offset === 0, 'the contact is where the target stood')
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'hit'], 'a fallen husk cannot touch')
  assert.deepEqual([g.enemy('husk-1').hp, g.enemy('husk-1').mode, g.enemy('husk-1').felledAt], [0, 'felled', at], 'the step it fell in is kept, for the view')
  assert.ok(Math.abs(g.enemy('husk-1').distance - hit.point.distance) < NEAR, 'a fallen enemy stops where it fell')
})

test('one swing, one hit: with two husks in reach at once the hit names the nearer and the other keeps its hit point', () => {
  const at = firstStepWithin(41.05, T.swingReach) // the farther one is in reach
  const g = play(testRoute([husk(1, 40.05), husk(2, 41.05)]), { presses: [at - T.swingWindup] }).run(at + T.swingActive)
  assert.deepEqual(g.named('hit').map((e) => e.targetId), ['husk-1'])
  assert.deepEqual([g.enemy('husk-1').hp, g.enemy('husk-2').hp], [0, 1])
  assert.ok(gap(g, 'husk-2') >= 0 && gap(g, 'husk-2') <= T.swingReach, 'the other husk stood in reach while the window was still open')
})

test('last-moment swing: an active window that opens in the step of the touch strikes first; one step later the touch has cost a heart', () => {
  const touch = firstStepWithin(31.03, T.touchDistance)
  const inTime = play(testRoute([husk(1, 31.03)]), { presses: [touch - T.swingWindup], steps: touch + 5 })
  assert.deepEqual(inTime.events.map((e) => [e.name, e.step]), [['swing-started', touch - T.swingWindup], ['hit', touch]])
  const late = play(testRoute([husk(1, 31.03)]), { presses: [touch - T.swingWindup + 1], steps: touch })
  assert.deepEqual(late.events.map((e) => [e.name, e.step]), [['swing-started', touch - T.swingWindup + 1], ['hurt', touch]])
})

test('a fallen enemy is run over: a swing there misses and nothing hurts the runner', () => {
  const at = firstStepWithin(40.05, T.swingReach)
  const g = play(testRoute([husk(1, 40.05)]), { presses: [at - T.swingWindup, at + SWING], steps: at + 3 * SWING })
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'hit', 'swing-started', 'swing-missed'])
  assert.ok(gap(g, 'husk-1') < 0, 'the runner is past it')
})

// A husk that keeps its own line, for the tests of the two widths.
const STRAIGHT = Object.freeze({ ...T, huskTurn: 0 })

test('width of the swing: a husk on another line is not struck until the runner is within swingHalfWidth of it', () => {
  const at = firstStepWithin(40.05, T.swingReach)
  const route = testRoute([husk(1, 40.05, LANE_OFFSET)])
  const over = stepsAcross(LANE_OFFSET - T.swingHalfWidth)
  const lined = play(route, { custom: STRAIGHT, presses: [at - T.swingWindup], steer: hold(1, 1, over), steps: at })
  const [hit] = lined.named('hit')
  assert.deepEqual([hit.targetId, hit.step, hit.point.offset], ['husk-1', at, LANE_OFFSET], 'the point carries the target\'s own offset')

  for (const steps of [0, over - 1]) {
    const wide = play(route, { custom: STRAIGHT, steer: hold(1, 1, steps) }).until((g) => gap(g, 'husk-1') <= T.swingReach)
    wide.press(wide.state.step + 1).run(T.swingWindup + T.swingActive)
    assert.deepEqual(wide.events.map((e) => e.name), ['swing-started', 'swing-missed'], `steered ${steps} steps`)
    assert.ok(gap(wide, 'husk-1') >= 0, 'it stood in reach for the whole active window')
  }

  // Ahead of the runner only: a husk beside the runner's line that has just gone by is not struck.
  const past = play(route, { custom: STRAIGHT, steer: hold(1, 1, over) })
  past.press(firstStepWithin(40.05, 0) + 1 - T.swingWindup).until((g) => g.state.swing?.age === T.swingWindup)
  assert.ok(gap(past, 'husk-1') < 0 && gap(past, 'husk-1') > -T.touchDistance)
  assert.deepEqual(past.run(T.swingActive).events.map((e) => e.name), ['swing-started', 'swing-missed'])
})

test('width of the swing: of two husks in reach the hit names the one inside the width, though the other is nearer; at the same gap, the first in the list', () => {
  const at = firstStepWithin(41.05, T.swingReach)
  const g = play(testRoute([husk(1, 40.05, LANE_OFFSET), husk(2, 41.05)]), { custom: STRAIGHT, presses: [at - T.swingWindup], steps: at })
  assert.deepEqual(g.named('hit').map((e) => e.targetId), ['husk-2'])
  assert.ok(gap(g, 'husk-1') >= 0 && gap(g, 'husk-1') < gap(g, 'husk-2'), 'the husk on the other line was nearer')
  assert.equal(g.enemy('husk-1').hp, 1)

  const tie = play(testRoute([husk(1, 40.05, -0.5), husk(2, 40.05, 0.5)]), { presses: [at - T.swingWindup], steps: at })
  assert.deepEqual(tie.named('hit').map((e) => e.targetId), ['husk-1'])
  assert.equal(tie.enemy('husk-2').hp, 1)
})

// ---- Steering

test('steering: a held key moves the runner steerSpeed metres a second across the road, and it stays where it is let go', () => {
  const g = play(testRoute([]), { steer: hold(1, 1, 30), steps: 30 })
  assert.ok(Math.abs(g.state.runner.offset - 30 * ACROSS) < NEAR)
  assert.ok(Math.abs(g.state.runner.distance - runnerAt(30)) < NEAR, 'distance grows as it does with no steer input')
  g.run(120)
  assert.ok(Math.abs(g.state.runner.offset - 30 * ACROSS) < NEAR, 'no return to the centre and no drift with no key held')
  assert.deepEqual(g.events, [], 'steering raises no event')
  const left = play(testRoute([]), { steer: hold(-1, 5, 30), steps: 60 })
  assert.ok(Math.abs(left.state.runner.offset + 30 * ACROSS) < NEAR)
  const back = play(testRoute([]), { steer: (n) => (n <= 30 ? -1 : n <= 60 ? 1 : 0), steps: 100 })
  assert.equal(back.state.runner.offset, 0, 'out and back by the same steps ends exactly where it began')
})

test('the lean follows the key, stays between -1 and 1, and goes back to nothing when the key is let go', () => {
  const g = play(testRoute([]), { steer: (n) => (n <= 20 ? 1 : n <= 40 ? -1 : 0) })
  const leans = Array.from({ length: 60 }, () => g.run(1).state.runner.lean)
  assert.ok(leans[0] > 0 && leans.every((lean) => Math.abs(lean) <= 1))
  assert.deepEqual([leans[19], leans[39], leans[59]], [1, -1, 0])
})

test('steering and swinging: a swing starts and strikes while a steer key is held', () => {
  const at = firstStepWithin(40.05, T.swingReach)
  const g = play(testRoute([husk(1, 40.05)]), { presses: [at - T.swingWindup], steer: hold(1, at - T.swingWindup - 5, 10), steps: at })
  assert.deepEqual(g.named('hit').map((e) => [e.targetId, e.step]), [['husk-1', at]])
  assert.ok(g.state.runner.offset > 0 && g.state.runner.offset <= T.swingHalfWidth)
})

// ---- Hearts

test('hearts: each blow costs one, the last one ends the run, and the run then stands still', () => {
  const g = play(testRoute([], 270, [block(1, 30.03), block(2, 60.03), block(3, 90.03)]), { steps: 1000 })
  const at = [30.03, 60.03, 90.03].map(firstStepAtBlock)
  const event = (name, i, left) => ({ name, cause: 'block', byId: `block-${i + 1}`, ...left, distance: runnerAt(at[i]), step: at[i], time: at[i] / STEPS_PER_SECOND })
  assert.deepEqual(g.events, [event('hurt', 0, { left: HEARTS - 1 }), event('hurt', 1, { left: HEARTS - 2 }), event('run-failed', 2)])
  assert.deepEqual([g.state.phase, g.state.runner.hearts, g.state.step], ['failed', 0, at[2]], 'no step runs after the end')
  const after = JSON.stringify(g.state)
  g.press(g.state.step + 1).run(60)
  assert.equal(g.events.length, 3, 'input after the end starts no swing')
  assert.equal(JSON.stringify(g.state), after)
})

test('mercy: for that many steps after a blow nothing hurts the runner, and in the next step it does', () => {
  const first = firstStepAtBlock(30.03)
  const halfStep = runnerAt(1) / 2
  const reachedAt = (n) => runnerAt(n) + BLOCK_REACH - halfStep // where a block stands that the runner first meets in step n
  const inside = block(2, reachedAt(first + T.mercy / 2)) // met and left behind in the mercy
  const after = block(3, reachedAt(first + T.mercy - 2)) // met in it, and still there when it is over
  const g = play(testRoute([], 270, [block(1, 30.03), inside, after]), { steps: 1000 })
  assert.deepEqual(brief(g.events), [['hurt', 'block', 'block-1', first], ['hurt', 'block', 'block-3', first + T.mercy + 1]])

  // It covers everything that hurts. The runner drifts to the edge and is put back again and again.
  const all = play(testRoute([husk(1, 40.05), stalker(1, 60.05), archer(1, 80.05), keeper(120)], 270, [block(1, 30.03, LANE_OFFSET)]), { steer: () => 1 })
  all.state.runner.safeUntil = NEVER
  all.run(1000)
  assert.ok(all.named('bolt-loosed').length > 0)
  assert.deepEqual([...all.named('hurt'), ...all.named('run-failed')], [])
  assert.equal(all.state.runner.hearts, HEARTS)
})

test('a checkpoint gives every heart back', () => {
  const g = play(testRoute([], 270, [block(1, 15.03), block(2, 30.03), block(3, 60.03)], [0, 40.05]), { steps: 900 })
  assert.deepEqual(g.events.map((e) => [e.name, e.left]), [['hurt', HEARTS - 1], ['hurt', HEARTS - 2], ['checkpoint', undefined], ['hurt', HEARTS - 1]])
  const passing = play(testRoute([], 270, [block(1, 15.03)], [0, 40.05])).until((game) => game.named('checkpoint').length)
  assert.equal(passing.state.runner.hearts, HEARTS, 'in the step it is passed in')
})

test('road edge: a middle more than half the road width from the centre line costs a heart and is put back onto the road, on either side', () => {
  for (const side of [1, -1]) {
    const g = play(testRoute([]), { steer: () => side, steps: EDGE - 1 })
    assert.deepEqual(g.events, [], 'not before')
    assert.ok(Math.abs(g.state.runner.offset) <= T.roadWidth / 2)
    g.run(1)
    assert.deepEqual(g.events, [{ name: 'hurt', cause: 'edge', byId: '', left: HEARTS - 1, distance: runnerAt(EDGE), step: EDGE, time: EDGE / STEPS_PER_SECOND }])
    const { offset, steered } = g.state.runner
    assert.ok(Math.sign(offset) === side && Math.abs(offset) < T.roadWidth / 2 && Math.abs(offset) > LANE_OFFSET, `put back at ${offset}, on the side it left by`)
    assert.ok(Math.abs(offset - steered * ACROSS) < NEAR, 'the offset is still made of whole steer steps')

    // The key is still held: the runner stays at the edge, without a jerk, and is hurt again in the first step after the mercy.
    for (let i = 0; i < 2 * T.mercy && g.state.phase === 'running'; i++) {
      const before = g.state.runner.offset
      g.run(1)
      assert.ok(Math.abs(g.state.runner.offset) <= T.roadWidth / 2 + NEAR, `step ${g.state.step}`)
      if (g.state.step <= EDGE + T.mercy) assert.ok(Math.abs(g.state.runner.offset - before) <= ACROSS + NEAR, `no jump in step ${g.state.step}`)
    }
    assert.deepEqual(g.named('hurt').map((e) => e.step), [EDGE, EDGE + T.mercy + 1])
  }
})

test('an enemy takes one heart: a husk that is still beside the runner when the mercy is over does not take another', () => {
  const g = play(testRoute([husk(1, 31.03)]), { custom: Object.freeze({ ...T, mercy: 1 }), steps: 600 })
  assert.deepEqual(brief(g.events), [['hurt', 'husk', 'husk-1', firstStepWithin(31.03, T.touchDistance)]])
})

test('order inside a step: an enemy, then a bolt, then a block, then the edge, and at most one of them hurts', () => {
  // All four meet the runner in step `at`: the key is held so that this is the step it leaves the road in.
  const at = Math.ceil(((30.03 - T.touchDistance) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const still = Object.freeze({ ...T, huskSpeed: 0, huskLungeSpeed: 0, huskTurn: 0 })
  const kerb = EDGE * ACROSS
  const causes = ['husk', 'bolt', 'block', 'edge']
  for (const [i, cause] of causes.entries()) {
    const there = (name) => causes.indexOf(name) >= i
    const route = testRoute(there('husk') ? [husk(1, 30.03, T.roadWidth / 2 - 0.5)] : [], 270, there('block') ? [block(1, runnerAt(at) + BLOCK_REACH - runnerAt(1) / 2, LANE_OFFSET)] : [])
    const g = play(route, { custom: still, steer: hold(1, at - EDGE + 1, EDGE), steps: at - 1 })
    if (there('bolt')) g.state.bolts.push({ id: 'bolt-1', by: 'archer-1', distance: runnerAt(at) + T.boltSpeed / STEPS_PER_SECOND, offset: kerb, line: kerb })
    assert.deepEqual(g.events, [])
    g.run(1)
    assert.deepEqual(g.events.map((e) => [e.name, e.cause, e.left, e.step]), [['hurt', cause, HEARTS - 1, at]])
    assert.ok(g.state.runner.offset < T.roadWidth / 2, 'and the edge puts the runner back whatever it was')
  }
})

// ---- Stone blocks

test('stone block: with no steer input a block on the runner\'s line costs a heart, and a swing at it strikes nothing', () => {
  const at = firstStepAtBlock(30.03)
  const gapAfter = (steps) => 30.03 - runnerAt(steps)
  const g = play(testRoute([], 270, [block(1, 30.03)]), { presses: [at - T.swingWindup - T.swingActive], steps: at - 1 })
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'swing-missed'])
  assert.ok(gapAfter(at - T.swingActive) <= T.swingReach && gapAfter(at - 1) >= 0, 'the block stood in reach for the whole active window')
  g.run(600)
  assert.deepEqual(brief(g.events.slice(2)), [['hurt', 'block', 'block-1', at]], 'one block, one heart: the mercy carries the runner past it')
})

test('stone block: steered clear by the two half widths the runner passes; one step short it does not', () => {
  const clear = stepsAcross(T.blockWidth / 2 + T.runnerHalfWidth)
  const route = testRoute([], 270, [block(1, 30.03)])
  for (const side of [1, -1]) {
    assert.deepEqual(play(route, { steer: hold(side, 1, clear), steps: 600 }).events, [], `clear on side ${side}`)
    const short = play(route, { steer: hold(side, 1, clear - 1), steps: 600 })
    assert.deepEqual(brief(short.events), [['hurt', 'block', 'block-1', firstStepAtBlock(30.03)]])
  }
})

test('a block is no target and shields no enemy: the hit names the husk beyond it, and the block still costs a heart', () => {
  const at = firstStepWithin(37.05, T.swingReach)
  const g = play(testRoute([husk(1, 37.05)], 270, [block(1, 30.03)]), { presses: [at - T.swingWindup], steps: 600 })
  const [hit] = g.named('hit')
  assert.deepEqual([hit.targetId, hit.step], ['husk-1', at])
  assert.ok(hit.point.distance > 30.03 && 30.03 > runnerAt(at), 'the block stood between the runner and the husk')
  assert.deepEqual(g.events.map((e) => [e.name, e.cause]), [['swing-started', undefined], ['hit', undefined], ['hurt', 'block']])
})

// ---- Sleepers

test('a sleeper: it lies at its post until the runner is wakeGap away, wakes once, takes its rise to get up and then does what its kind does', () => {
  for (const [kind, made, rise, speed, up] of [['husk', husk, T.huskRise, T.huskSpeed, 'walk'], ['stalker', stalker, T.stalkerRise, T.stalkerSpeed, 'run'], ['archer', archer, T.archerRise, 0, 'aim']]) {
    const id = `${kind}-1`
    const wakes = wakeStep(90.05)
    const g = play(testRoute([made(1, 90.05, LANE_OFFSET)]), { steps: wakes - 1 })
    assert.deepEqual([g.woke, g.enemy(id).wokeAt, g.enemy(id).mode, g.enemy(id).distance], [[], 0, 'sleep', 90.05], `${kind}: asleep one step before`)
    assert.ok(gap(g, id) > T.wakeGap)
    g.run(1)
    assert.ok(gap(g, id) <= T.wakeGap)
    assert.deepEqual(g.woke, [{ name: 'enemy-woke', enemyId: id, enemyKind: kind, step: wakes, time: wakes / STEPS_PER_SECOND }])
    g.run(rise - 1)
    assert.deepEqual([g.enemy(id).mode, g.enemy(id).distance, g.enemy(id).offset], ['rise', 90.05, LANE_OFFSET], `${kind}: it gets up where it lay`)
    g.run(1)
    assert.equal(g.enemy(id).mode, up)
    assert.ok(Math.abs(90.05 - g.enemy(id).distance - speed / STEPS_PER_SECOND) < NEAR, `${kind}: then it moves at its own speed`)
    g.run(120)
    assert.equal(g.woke.length, 1, `${kind}: once`)
  }
  // The keeper wakes too, for the view and the sound, and stands where it stood.
  const k = play(testRoute([keeper(POST)]), { steps: wakeStep(POST) + 200 })
  assert.deepEqual(k.woke.map((e) => [e.enemyId, e.step]), [['keeper', wakeStep(POST)]])
  assert.deepEqual([k.enemy('keeper').mode, k.enemy('keeper').distance], ['hold', POST])
})

// ---- The husk

test('husk: with no input its touch costs one heart, in the first step it is within touchDistance', () => {
  const g = play(testRoute([husk(1, 31.03)]), { steps: 600 })
  const touch = firstStepWithin(31.03, T.touchDistance)
  assert.deepEqual(g.events, [{ name: 'hurt', cause: 'husk', byId: 'husk-1', left: HEARTS - 1, distance: runnerAt(touch), step: touch, time: touch / STEPS_PER_SECOND }])
})

test('husk: it walks down its line, leans towards the runner\'s once within huskSense, and never faster than huskTurn', () => {
  const g = play(testRoute([husk(1, 90.05, LANE_OFFSET)])).until((game) => game.enemy('husk-1').mode === 'walk')
  const h = g.enemy('husk-1')
  let leaned = 0
  for (let n = 0; h.mode === 'walk' && n < 1000; n++) {
    const [seen, before] = [h.distance - runnerAt(g.state.step + 1), h.offset]
    g.run(1)
    if (h.mode !== 'walk') break
    const lean = before - h.offset
    if (seen >= T.huskSense) assert.equal(lean, 0, `${seen} m away it keeps its line`)
    else { assert.ok(lean > 0 && lean <= T.huskTurn / STEPS_PER_SECOND + NEAR, `it leans ${lean} in a step`); leaned++ }
  }
  assert.ok(leaned > 0)
  assert.equal(h.mode, 'lunge', 'it comes near enough to the runner\'s line to leap')
  g.run(300)
  assert.deepEqual(g.events, [], 'and still goes by a runner who stays on the next line')
})

test('husk: it leaps huskLunge away, does not turn while it does, and a runner who steps aside then is not touched', () => {
  const g = play(testRoute([husk(1, 40.05)]), { steer: (n, state) => (state.enemies[0].mode === 'lunge' ? towards(LANE_OFFSET, state) : 0) })
  g.until((game) => game.enemy('husk-1').mode === 'lunge')
  const h = g.enemy('husk-1')
  assert.ok(gap(g, 'husk-1') < T.huskLunge && gap(g, 'husk-1') > T.huskLunge - 2 * closing(T.huskLungeSpeed), 'in the first step it is that near')
  for (let n = 0; gap(g, 'husk-1') > -2; n++) {
    assert.ok(n < 200)
    const before = h.distance
    g.run(1)
    assert.ok(Math.abs(before - h.distance - T.huskLungeSpeed / STEPS_PER_SECOND) < NEAR)
    assert.deepEqual([h.mode, h.offset], ['lunge', 0], 'it throws itself straight on')
  }
  assert.deepEqual(g.events, [])

  const far = play(testRoute([husk(1, 40.05, LANE_OFFSET)]), { steer: hold(-1, 1, stepsAcross(LANE_OFFSET)) })
  far.until((game) => gap(game, 'husk-1') < 0)
  assert.equal(far.enemy('husk-1').mode, 'walk', 'two lines away it does not leap')
})

test('offsets of enemies: a husk touches a runner steered to within touchHalfWidth of it, and of two the nearer', () => {
  const route = testRoute([husk(1, 31.03, LANE_OFFSET)])
  const touch = firstStepWithin(31.03, T.touchDistance)
  const over = stepsAcross(LANE_OFFSET - T.touchHalfWidth)
  const met = play(route, { custom: STRAIGHT, steer: hold(1, 1, over), steps: 600 })
  assert.deepEqual(brief(met.events), [['hurt', 'husk', 'husk-1', touch]])
  assert.deepEqual(play(route, { custom: STRAIGHT, steer: hold(1, 1, over - 1), steps: 600 }).events, [], 'one step short of touchHalfWidth it passes')

  // Behind the runner by less than touchDistance it still touches: the last steer step comes when it has just gone by.
  const behind = firstStepWithin(31.03, 0) + 1
  const caught = play(route, { custom: STRAIGHT, steer: (n) => (n < over || n === behind ? 1 : 0), steps: behind })
  assert.deepEqual(brief(caught.events), [['hurt', 'husk', 'husk-1', behind]])
  assert.ok(gap(caught, 'husk-1') < 0)

  // Of two that touch in one step the nearer is named, wherever it stands in the list.
  for (const [first, second, nearer] of [[31.01, 31.05, 'husk-1'], [31.05, 31.01, 'husk-2']]) {
    const both = play(testRoute([husk(1, first), husk(2, second)])).until((g) => g.events.length)
    assert.ok(gap(both, 'husk-1') <= T.touchDistance && gap(both, 'husk-2') <= T.touchDistance, 'both touch in that step')
    assert.deepEqual(both.events.map((e) => [e.name, e.byId]), [['hurt', nearer]])
  }

  // The runner steers onto the husk's line only after the husk is more than touchDistance behind it.
  const late = play(route, { custom: STRAIGHT, steer: (n, state) => (state.enemies[0].distance - state.runner.distance < -T.touchDistance ? towards(LANE_OFFSET, state) : 0), steps: 600 })
  assert.deepEqual(late.events, [], 'a husk that has gone by does not touch')
  assert.ok(Math.abs(late.state.runner.offset - LANE_OFFSET) <= ACROSS)
})

// ---- The stalker

test('stalker: it runs down its own line, cuts in once within stalkerCut, never past the runner\'s line, and stops turning once it has gone by', () => {
  const turn = T.stalkerTurn / STEPS_PER_SECOND
  const g = play(testRoute([stalker(1, 60.05, LANE_OFFSET)])).until((game) => game.enemy('stalker-1').mode === 'run')
  const s = g.enemy('stalker-1')
  for (let n = 0; g.events.length === 0; n++) {
    assert.ok(n < 1000)
    const [seen, before] = [s.distance - runnerAt(g.state.step + 1), s.offset]
    g.run(1)
    if (seen >= T.stalkerCut) assert.equal(s.offset, before, `${seen} m away it keeps its line`)
    else assert.ok(s.offset >= -NEAR && s.offset <= before && before - s.offset <= turn + NEAR, `from ${before} to ${s.offset}`)
  }
  assert.deepEqual(brief(g.events), [['hurt', 'stalker', 'stalker-1', g.state.step]], 'to stay on the next line is not enough')

  // One that turns too slowly to reach the runner goes by, and then keeps its line though the runner steers.
  const by = play(testRoute([stalker(1, 40.05, LANE_OFFSET)]), { custom: Object.freeze({ ...T, stalkerTurn: 0.1 }) }).until((game) => gap(game, 'stalker-1') <= 0)
  const { offset, distance } = by.enemy('stalker-1')
  assert.ok(offset < LANE_OFFSET && offset > T.touchHalfWidth)
  by.run(60)
  assert.equal(by.enemy('stalker-1').offset, offset)
  assert.ok(by.enemy('stalker-1').distance < distance, 'it runs on')
  assert.deepEqual(by.events, [])
})

// Every step in which a stalker at 40.05 m is up and still ahead, with the gap it sees in that step.
function stalkerSees(offset = 0) {
  const g = play(testRoute([stalker(1, 40.05, offset)])).until((game) => game.enemy('stalker-1').mode === 'run')
  const seen = []
  for (let n = 0; gap(g, 'stalker-1') > 0 && n < 1000; n++) {
    seen.push([g.state.step + 1, g.enemy('stalker-1').distance - runnerAt(g.state.step + 1)])
    g.run(1)
  }
  return seen
}

test('stalker: it dodges a swing begun while it is between dodgeNear and dodgeFar, and no other', () => {
  const tried = { early: 0, dodged: 0, close: 0 }
  for (const [at, seen] of stalkerSees()) {
    const g = play(testRoute([stalker(1, 40.05)]), { presses: [at], steps: at + T.swingWindup + T.swingActive })
    const dodges = seen > T.dodgeNear && seen < T.dodgeFar
    assert.deepEqual(g.named('enemy-dodged'), dodges ? [{ name: 'enemy-dodged', enemyId: 'stalker-1', step: at, time: at / STEPS_PER_SECOND }] : [], `a swing begun with ${seen} m between them`)
    tried[dodges ? 'dodged' : seen >= T.dodgeFar ? 'early' : 'close']++
    // One that has had its dodge: the swing it would have dodged could not have reached it.
    if (seen <= T.dodgeNear) continue
    const plain = play(testRoute([stalker(1, 40.05)]), { presses: [at] })
    plain.enemy('stalker-1').dodged = 1
    assert.deepEqual(plain.run(at + T.swingWindup + T.swingActive).named('hit'), [], `begun with ${seen} m between them`)
  }
  assert.ok(tried.early > 0 && tried.dodged > 0 && tried.close > 0, JSON.stringify(tried))
})

test('stalker: the dodge takes it dodgeWidth to the side with more road in dodgeSteps, and it does that once', () => {
  for (const [offset, side] of [[0, 1], [LANE_OFFSET, -1], [-LANE_OFFSET, 1]]) {
    const [at] = stalkerSees(offset).find(([, seen]) => seen < T.dodgeFar)
    const g = play(testRoute([stalker(1, 40.05, offset)]), { presses: [at], steps: at })
    const s = g.enemy('stalker-1')
    const from = s.offset
    assert.deepEqual([s.mode, s.dodged], ['dodge', side])
    g.run(T.dodgeSteps)
    assert.ok(Math.abs(s.offset - (from + side * T.dodgeWidth)) < NEAR, `from ${from} to ${s.offset}`)
    assert.equal(s.mode, 'run', 'then it comes again')
  }
  // Seen from far enough for two swings, both begun in the range.
  const custom = Object.freeze({ ...T, dodgeFar: T.wakeGap })
  const g = play(testRoute([stalker(1, 60.05)]), { custom }).until((game) => game.enemy('stalker-1').mode === 'run')
  const at = g.state.step + 1
  g.press(at, at + SWING).run(SWING + 1)
  assert.ok(gap(g, 'stalker-1') > T.dodgeNear)
  assert.deepEqual(g.named('swing-started').map((e) => e.step), [at, at + SWING])
  assert.deepEqual(g.named('enemy-dodged').map((e) => e.step), [at])
})

test('stalker: it falls to one hit, on its first way in and after its dodge', () => {
  const [dodge] = stalkerSees().find(([, seen]) => seen < T.dodgeFar)
  for (const presses of [[], [dodge]]) {
    const g = play(testRoute([stalker(1, 40.05)]), { presses, steer: (n, state) => (state.enemies[0].dodged ? towards(state.enemies[0].offset, state) : 0) })
    g.until((game) => gap(game, 'stalker-1') < T.dodgeNear - 1 && !game.state.swing)
    g.press(g.state.step + 1).run(SWING)
    assert.equal(g.named('enemy-dodged').length, presses.length)
    assert.deepEqual(g.named('hit').map((e) => [e.targetId, e.targetKind, e.hpLeft, e.felled]), [['stalker-1', 'stalker', 0, true]])
    assert.deepEqual(g.named('hurt'), [])
  }
})

// ---- The archer and its bolts

test('archer: it follows the runner\'s line, holds its aim for the last archerLock steps, looses, reloads, and stops when the runner is near', () => {
  const sway = (n) => (Math.floor(n / 20) % 2 ? 1 : -1)
  const g = play(testRoute([archer(1, 90.05, LANE_OFFSET)]), { steer: sway }).until((game) => game.enemy('archer-1').mode === 'aim')
  g.state.runner.safeUntil = NEVER
  const a = g.enemy('archer-1')
  let aimed = 0
  for (let n = 0; a.mode !== 'wait'; n++) {
    assert.ok(n < 1000)
    const [mode, line, seen] = [a.mode, a.line, g.named('bolt-loosed').length]
    g.run(1)
    const steps = g.state.step - a.since
    if (a.mode === 'wait' || (a.mode === 'aim' && steps === 0)) continue // the step between two modes
    if (a.mode === 'aim' && steps <= T.archerAim - T.archerLock) assert.equal(a.line, g.state.runner.offset, `step ${steps} of the aim`)
    else assert.equal(a.line, line, `${mode}, step ${steps}: the line is held`)
    if (g.named('bolt-loosed').length > seen) { aimed++; assert.ok(gap(g, 'archer-1') >= T.archerNear) }
    assert.deepEqual([a.distance, a.offset], [90.05, LANE_OFFSET], 'it stands where it stood')
  }
  assert.ok(gap(g, 'archer-1') < T.archerNear)
  const first = wakeStep(90.05) + T.archerRise + T.archerAim
  const last = Math.floor(((90.05 - T.archerNear) * STEPS_PER_SECOND) / T.runSpeed)
  const steps = []
  for (let at = first; at <= last; at += T.archerReload + T.archerAim) steps.push(at)
  assert.ok(steps.length > 1 && aimed === steps.length)
  assert.deepEqual(g.named('bolt-loosed').map(({ offset, ...e }) => e), steps.map((at, i) => ({ name: 'bolt-loosed', boltId: `bolt-${i + 1}`, enemyId: 'archer-1', step: at, time: at / STEPS_PER_SECOND })))
  g.run(100)
  assert.equal(g.named('bolt-loosed').length, steps.length, 'no bolt at a runner who is near')
})

test('bolt: it comes over to the line it was aimed along and costs a heart there; it is gone then', () => {
  const g = play(testRoute([archer(1, 60.05, LANE_OFFSET)])).until((game) => game.named('hurt').length)
  assert.deepEqual(g.events.map((e) => [e.name, e.cause, e.byId, e.left]), [['bolt-loosed', undefined, undefined, undefined], ['hurt', 'bolt', 'archer-1', HEARTS - 1]])
  assert.equal(g.named('bolt-loosed')[0].offset, 0, 'aimed along the runner\'s line, not the archer\'s')
  assert.deepEqual(g.state.bolts, [])
})

test('bolt: a step aside while the archer holds its aim is enough; one steer step less, or a step aside while it still follows, is not', () => {
  const enough = Math.floor(T.boltHalfWidth / ACROSS + NEAR) + 1
  const holds = wakeStep(60.05) + T.archerRise + T.archerAim - T.archerLock + 1 // the first step in which the line stays
  const shot = (steer) => play(testRoute([archer(1, 60.05)]), { steer }).until((g) => g.named('bolt-loosed').length).until((g) => !g.state.bolts.length)
  const aside = shot(hold(1, holds, enough))
  assert.deepEqual(aside.named('hurt'), [], 'the bolt has gone by and is out of the run')
  assert.deepEqual(shot(hold(1, holds, enough - 1)).named('hurt').map((e) => e.cause), ['bolt'])
  assert.deepEqual(shot(hold(1, holds - enough, enough)).named('hurt').map((e) => e.cause), ['bolt'], 'the aim came along')
})

test('bolt: a swing strikes it out of the air, which is no hit and leaves the archer standing', () => {
  const g = play(testRoute([archer(1, 60.05)])).until((game) => strikeable(game.state)?.by === 'archer-1')
  const at = g.state.step + 1 + T.swingWindup
  g.press(g.state.step + 1).run(T.swingWindup)
  const { distance, offset, id } = g.state.bolts[0]
  g.run(1)
  const [struck] = g.named('bolt-struck')
  assert.deepEqual({ ...struck, point: null }, { name: 'bolt-struck', swingId: 1, boltId: id, point: null, step: at, time: at / STEPS_PER_SECOND })
  assert.ok(Object.isFrozen(struck.point) && Math.abs(struck.point.distance - (distance - T.boltSpeed / STEPS_PER_SECOND)) < NEAR && struck.point.offset === offset)
  assert.deepEqual(g.state.bolts, [])
  g.run(SWING)
  assert.deepEqual(g.events.map((e) => e.name), ['bolt-loosed', 'swing-started', 'bolt-struck'], 'one swing strikes one thing, and nothing hurts the runner')
  assert.equal(g.enemy('archer-1').hp, 1)
})

test('archer: it falls to one hit, and one that is left standing on the runner\'s line costs a heart', () => {
  const route = testRoute([archer(1, 12.05)]) // awake, and too near to loose
  const left = play(route, { steps: 200 })
  assert.deepEqual(left.events.map((e) => [e.name, e.cause]), [['hurt', 'archer']])
  const at = Math.ceil(((12.05 - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const struck = play(route, { presses: [at - T.swingWindup], steps: 200 })
  assert.deepEqual(struck.events.map((e) => [e.name, e.targetKind, e.felled]), [['swing-started', undefined, undefined], ['hit', 'archer', true]])
})

// ---- The keeper

const STRUCK = Math.ceil(((POST - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed - NEAR) // the first step in which it can be struck at its post
// On the keeper's line, once it has left its post.
const follow = (n, state) => { const k = state.enemies.find((e) => e.kind === 'keeper'); return ['sleep', 'rise', 'hold'].includes(k.mode) ? 0 : towards(k.line, state) }

// Fights the keeper until `done`, or to the end of the run. blows: the exchanges, counted from 0, in
// which the runner lets it come. A swing lands in the first step it counts, or, with `late`, in the
// last one before the blow. Returns the events of the hits and the blows.
function fight(g, { blows = [], late = false, done = () => false } = {}) {
  const k = g.enemy('keeper')
  const exchanges = []
  for (let n = 0; g.state.phase === 'running' && !done(k); n++) {
    assert.ok(n < 5000, 'a fight comes to an end')
    const lands = gap(g, 'keeper') - (T.swingWindup + 1) * closing(k.mode === 'hold' ? 0 : T.keeperSpeed) // the gap a swing pressed now strikes at
    const wanted = late ? T.touchDistance : guarded(g.state, k) ? T.keeperOpen : T.swingReach
    if (k.hp > 0 && k.mode !== 'thrown' && !g.state.swing && !blows.includes(exchanges.length) && lands <= wanted) g.press(g.state.step + 1)
    const before = g.events.length
    g.run(1)
    for (const e of g.events.slice(before)) if (e.name === 'hit' || e.cause === 'keeper') exchanges.push(e)
  }
  return exchanges
}

test('one swing held inside the target: the keeper in reach for a whole active window takes one hit', () => {
  const g = play(testRoute([keeper(POST)]), { presses: [STRUCK - T.swingWindup] }).run(STRUCK)
  assert.deepEqual(g.named('hit').map((e) => [e.targetId, e.hpLeft, e.felled]), [['keeper', HIT_POINTS.keeper - 1, false]])
  for (let i = 0; i < T.swingActive + T.swingRecovery; i++) assert.equal(g.run(1).enemy('keeper').hp, HIT_POINTS.keeper - 1, 'no hit point changes in a step without a hit')
  assert.equal(g.named('hit').length, 1)
})

test('keeper: it stands at its post until struck; a hit throws it back knockbackDistance and over to its next line, and then it comes', () => {
  const g = play(testRoute([keeper(POST)]), { presses: [STRUCK - T.swingWindup] }).run(STRUCK - 1)
  const k = g.enemy('keeper')
  assert.deepEqual([k.mode, k.distance], ['hold', POST])
  g.run(1)
  assert.equal(k.mode, 'thrown')
  let before = gap(g, 'keeper')
  for (let i = 0; i < T.knockbackTime; i++) { g.run(1); assert.ok(gap(g, 'keeper') > before, 'the gap grows through the knockback'); before = gap(g, 'keeper') }
  assert.ok(Math.abs(k.distance - POST - T.knockbackDistance) < NEAR)
  assert.ok(Math.abs(Math.abs(k.offset) - T.keeperSide) < NEAR && k.offset === k.line)
  g.run(1)
  assert.equal(k.mode, 'open')
  assert.ok(Math.abs(POST + T.knockbackDistance - k.distance - T.keeperSpeed / STEPS_PER_SECOND) < NEAR, 'then it walks at the runner')
})

test('while it is thrown back the keeper can neither be struck nor touch', () => {
  // A knockback that carries the keeper straight along with the runner, so it stays inside reach and
  // inside touch distance until a second swing's active window has closed.
  const knockbackTime = SWING + T.swingActive + 2
  const custom = Object.freeze({ ...T, keeperSide: 1e-9, knockbackTime, knockbackDistance: runnerAt(knockbackTime), touchDistance: T.swingReach - 0.01 })
  const g = play(testRoute([keeper(POST)]), { presses: [STRUCK - T.swingWindup, STRUCK - T.swingWindup + SWING], custom }).run(STRUCK + knockbackTime)
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'hit', 'swing-started', 'swing-missed'])
  assert.ok(gap(g, 'keeper') >= 0 && gap(g, 'keeper') < custom.touchDistance)
  g.run(1)
  assert.deepEqual(g.named('hurt').map((e) => e.cause), ['keeper'], 'the touch counts again once the knockback is over')
})

test('four exchanges fell the keeper: at its post, on the side away from the runner, on the other side, in the middle; the run is then won at the gate with no further input', () => {
  const length = 130
  for (const side of [1, -1]) {
    const g = play(testRoute([keeper(POST)], length), { steer: (n, state) => (n <= 5 ? side : follow(n, state)) })
    const hits = fight(g)
    assert.deepEqual(hits.map((e) => [e.name, e.swingId, e.hpLeft, e.felled]), [['hit', 1, 3, false], ['hit', 2, 2, false], ['hit', 3, 1, false], ['hit', 4, 0, true]])
    for (const [i, line] of [0, -side * T.keeperSide, side * T.keeperSide, 0].entries()) assert.ok(Math.abs(hits[i].point.offset - line) < NEAR, `exchange ${i + 1} at ${hits[i].point.offset}, not at ${line}`)
    const at = (length * STEPS_PER_SECOND) / T.runSpeed
    assert.deepEqual(g.events.at(-1), { name: 'run-won', step: at, time: at / STEPS_PER_SECOND })
    assert.deepEqual([g.named('hurt'), g.named('blocked')], [[], []])
    assert.equal(g.state.phase, 'won')
    const [after, count] = [JSON.stringify(g.state), g.events.length]
    g.press(g.state.step + 5).run(60)
    assert.deepEqual([JSON.stringify(g.state), g.events.length], [after, count], 'then nothing is raised and nothing changes')
  }
})

test('width of the swing: the keeper is met on its own line, not from the side of the road', () => {
  const g = play(testRoute([keeper(POST)]), { presses: [STRUCK - T.swingWindup], steer: hold(-1, 1, stepsAcross(T.swingHalfWidth) + 1), steps: STRUCK + T.swingActive })
  assert.deepEqual(g.events.map((e) => e.name), ['swing-started', 'swing-missed'])
  assert.equal(g.enemy('keeper').hp, HIT_POINTS.keeper)
})

test('the shield: up in the last two exchanges, down once the runner is keeperOpen away; a swing that lands before is blocked', () => {
  for (const hp of [2, 1]) {
    const start = play(testRoute([keeper(POST)]), { steer: follow })
    fight(start, { done: (k) => k.hp === hp })
    start.until((g) => !g.state.swing && g.enemy('keeper').mode !== 'thrown')
    assert.equal(guarded(start.state, start.enemy('keeper')), true)
    const outcome = { blocked: 0, hit: 0 }
    const wait = Math.ceil((gap(start, 'keeper') - T.touchDistance) / closing(T.keeperSpeed)) - T.swingWindup
    for (let after = 1; after < wait; after++) {
      const g = play(start.state.route, { state: structuredClone(start.state), steer: follow })
      g.press(g.state.step + after).until((game) => ['blocked', 'hit', 'swing-missed'].includes(game.events.at(-1)?.name))
      const e = g.events.at(-1)
      if (e.name === 'swing-missed') continue // begun too far away
      const k = g.enemy('keeper')
      const open = gap(g, 'keeper') <= T.keeperOpen
      assert.equal(e.name, open ? 'hit' : 'blocked', `a swing landing with ${gap(g, 'keeper')} m between them`)
      outcome[e.name]++
      if (open) continue
      assert.deepEqual(e, { name: 'blocked', swingId: g.state.swing.id, targetId: 'keeper', point: { distance: k.distance, offset: k.offset }, step: g.state.step, time: g.state.step / STEPS_PER_SECOND })
      assert.deepEqual([k.hp, k.blockedAt, g.state.swing.struck], [hp, g.state.step, true], 'the swing is spent and the keeper has lost nothing')
      g.until((game) => game.named('hurt').length + game.named('hit').length)
      assert.equal(g.events.at(-1).cause, 'keeper', 'the staff does not come round again before the blow')
      assert.equal(g.run(T.knockbackTime + 1).enemy('keeper').mode, 'guard', 'after its blow it comes behind the shield again')
    }
    assert.ok(outcome.blocked > 0 && outcome.hit > 0, JSON.stringify(outcome))
  }
  const early = play(testRoute([keeper(POST)]), { steer: follow })
  fight(early, { done: (k) => { assert.equal(k.hp > 2 && k.mode === 'guard', false, 'no shield in the first two'); return k.hp === 2 } })
})

test('the keeper bars the road: its blow takes no account of offset, it steps back after it, and the mercy is over before it is there again', () => {
  const g = play(testRoute([keeper(POST)]), { steer: hold(1, 1, EDGE - 1) }) // to the kerb, as far as the runner's middle may go
  const k = g.enemy('keeper')
  g.until(() => g.named('hurt').length === 1)
  assert.deepEqual(brief(g.events), [['hurt', 'keeper', 'keeper', Math.ceil(((POST - T.touchDistance) * STEPS_PER_SECOND) / T.runSpeed - NEAR)]])
  assert.ok(g.state.runner.offset > T.swingHalfWidth && g.state.runner.offset > T.touchHalfWidth)
  g.run(T.knockbackTime)
  assert.ok(Math.abs(k.distance - POST - T.knockbackDistance) < NEAR && k.offset === 0, 'it steps back along the road')

  // Each later blow comes in the first step it is within touchDistance: the mercy did not hold it off.
  g.until(() => g.state.phase === 'failed' || g.named('hurt').length === 2)
  assert.ok(gap(g, 'keeper') > T.touchDistance - 2 * closing(T.keeperSpeed) && gap(g, 'keeper') <= T.touchDistance + T.knockbackDistance / T.knockbackTime)
  g.until(() => g.state.phase === 'failed')
  const steps = g.events.map((e) => e.step)
  assert.deepEqual(g.events.map((e) => [e.name, e.left]), [['hurt', 2], ['hurt', 1], ['run-failed', undefined]])
  for (const i of [1, 2]) assert.ok(steps[i] - steps[i - 1] > T.mercy + 1, `${steps[i] - steps[i - 1]} steps between two blows`)
})

test('the keeper bars the road in the mercy too: the runner is never past it while it stands', () => {
  // The runner leaves the road at the kerb `early` steps before it reaches the keeper, and does not swing.
  const meets = Math.ceil(((POST - T.touchDistance) * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const passed = []
  for (let early = 0; early <= T.mercy; early += 5) {
    const g = play(testRoute([keeper(POST)]), { steer: hold(1, meets - early - EDGE, EDGE) })
    for (let n = 0; n < meets + 3 * T.mercy && g.state.phase === 'running'; n++) if (gap(g.run(1), 'keeper') < 0) { passed.push(early); break }
  }
  assert.deepEqual(passed, [], 'an edge that many steps before the keeper lets the runner through')
})

test('the longest fight, four hits and every blow the hearts allow, is over before the gate, whichever exchanges the blows fall in', () => {
  const route = createRoute()
  const exchanges = HIT_POINTS.keeper + HEARTS - 1
  for (const late of [false, true]) {
    for (let a = 0; a < exchanges - 1; a++) {
      for (let b = a + 1; b < exchanges - 1; b++) { // the last exchange is the final hit
        const g = play(route, { from: route.checkpoints.at(-1), steer: follow })
        const all = fight(g, { blows: [a, b], late })
        assert.deepEqual(all.map((e) => e.name), Array.from({ length: exchanges }, (_, i) => (i === a || i === b ? 'hurt' : 'hit')))
        assert.equal(g.named('hurt').length, HEARTS - 1, 'only the keeper hurts the runner here')
        assert.ok(all.at(-1).point.distance < route.length, `blows ${a} and ${b}: the keeper falls at ${all.at(-1).point.distance} m`)
        assert.equal(g.events.at(-1).name, 'run-won')
      }
    }
  }
})

test('gate with the keeper standing: three blows end the run, and there is no win', () => {
  const g = play(testRoute([keeper(60)], 100), { steps: 2000 })
  assert.deepEqual(g.events.map((e) => [e.name, e.cause]), [['hurt', 'keeper'], ['hurt', 'keeper'], ['run-failed', 'keeper']])

  // A keeper that stands just beyond the gate line: the runner reaches the line before the touch, and that is no win.
  const beyond = play(testRoute([keeper(101 + T.touchDistance)], 100), { steps: (100 * STEPS_PER_SECOND) / T.runSpeed })
  assert.deepEqual([beyond.state.runner.distance, beyond.state.phase, beyond.events], [100, 'running', []])
})

// ---- The run as a whole

test('events are frozen, and the same input gives the same events and the same state', () => {
  const route = testRoute([husk(1, 31.03), stalker(1, 52), archer(1, 100), keeper(150)], 200)
  const before = JSON.stringify(route)
  const input = { presses: Array.from({ length: 40 }, (_, i) => 20 + i * 37), steer: (n) => (Math.floor(n / 15) % 2 ? 1 : -1), steps: 1500 }
  const a = play(route, input)
  const b = play(route, input)
  assert.ok(a.events.length >= 6)
  assert.equal(a.woke.length, 4)
  for (const e of [...a.events, ...a.woke]) assert.ok(Object.isFrozen(e) && (!e.point || Object.isFrozen(e.point)) && (!e.direction || Object.isFrozen(e.direction)), e.name)
  assert.deepEqual([a.events, a.woke], [b.events, b.woke])
  assert.deepEqual(a.state, b.state)
  assert.equal(JSON.stringify(route), before, 'a run never writes to the route')
})

test('checkpoint: raised once for each one passed, in the step the runner first stands on or beyond it, and never for the start', () => {
  const route = testRoute([], 270, [], [0, 20, 40.05])
  const at = (distance) => Math.ceil((distance * STEPS_PER_SECOND) / T.runSpeed - NEAR)
  const event = (index, distance, step) => ({ name: 'checkpoint', index, distance, step, time: step / STEPS_PER_SECOND })
  assert.deepEqual(play(route, { steps: 1000 }).events, [event(1, 20, at(20)), event(2, 40.05, at(40.05))])
  // From the second one on: the one the run starts at is not passed again.
  assert.deepEqual(play(route, { steps: 1000, from: 20 }).events, [event(2, 40.05, at(40.05 - 20))])
})

test('a run from a checkpoint is a run with the runner moved on: what stands before it is no part of it', () => {
  const route = testRoute([husk(1, 30, LANE_OFFSET), husk(2, 130, LANE_OFFSET), keeper(246)], 270, [block(1, 50), block(2, 150)], [0, 90])
  const g = play(route, { from: 90 })
  assert.deepEqual([g.state.from, g.state.runner.distance, g.state.step], [90, 90, 0])
  assert.deepEqual(g.state.enemies.map((e) => e.id), ['husk-2', 'keeper'])
  g.run(60)
  assert.ok(Math.abs(g.state.runner.distance - 90 - T.runSpeed) < NEAR)
  g.until(() => g.events.length)
  assert.deepEqual(brief(g.events), [['hurt', 'block', 'block-2', firstStepAtBlock(150 - 90)]])
})
