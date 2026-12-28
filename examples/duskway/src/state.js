// The rules of design/gdd.md. No three.js, no DOM, no clock and no random number: the caller hands
// in the input of each step, so node runs the same rules the browser runs.
//
// The slice: one action (swing the staff), one goal (the keeper falls and the runner passes the
// gate), one fail condition (an enemy touches the runner), fast retry (run.js makes a new state).
// Milestone 2 adds steering across the road and two more ways to lose: a stone block and the road
// edge. A run with no steer input, every offset at 0 and no block plays as the slice does.
//
// This file raises five of the six events: swing-started, hit, swing-missed, run-failed, run-won.
// run.js raises run-started. Every event is frozen and carries `name`, `step` and `time`.

export const STEPS_PER_SECOND = 60 // one step is 1/60 s of simulation time
export const STEP = 1 / STEPS_PER_SECOND
// Not tunable: the owner's hit points. A hit takes 1.
export const HIT_POINTS = Object.freeze({ husk: 1, keeper: 3 })

// Start values, all untried. Speeds are metres a second, lengths metres, and every time is a whole
// number of steps. Change one value at a time and replay the same route.
export const tuning = Object.freeze({
  runSpeed: 6,
  huskSpeed: 1,
  keeperSpeed: 1, // after a knockback
  swingReach: 3,
  swingWindup: 3, // steps between the press and the staff being able to strike
  swingActive: 7, // steps in which the swing can strike
  swingRecovery: 24, // steps before the next swing can start
  touchDistance: 0.9,
  knockbackDistance: 7,
  knockbackTime: 15, // steps
  bufferWindow: 9, // steps a swing press is held: run.js owns the buffer
  // Milestone 2, across the road. A limit each tried value must keep is a test in tests/state.test.mjs.
  roadWidth: 6, // the runner has left the road when its middle is more than half of this from the centre line
  steerSpeed: 3, // while a steer key is held
  blockWidth: 2, // a stone block, across the road
  blockDepth: 1, // and along it
  runnerHalfWidth: 0.4, // how close to a block is too close
  touchHalfWidth: 0.8, // a husk touches only when its offset is this near the runner's
  swingHalfWidth: 1.2, // a swing strikes only an enemy whose offset is this near the runner's
})

// Everything a run can change lives in the object this returns. A restart calls it again and throws
// the old object away, so there is no list of fields to remember to clear.
export function createState(route, values = tuning) {
  return {
    route, // read, never written to
    tuning: values,
    step: 0, // steps run so far; the step being run while step() is inside one
    phase: 'running', // running -> failed | won
    // steered: steps steered right less steps steered left. The offset is a product of it, as the
    // distance is of the step count, so out and back by the same steps ends exactly where it began.
    runner: { distance: 0, offset: 0, steered: 0 },
    swing: null, // { id, age, struck } while a swing is in progress
    swings: 0, // swings started in this run: the next swingId minus one
    // thrownUntil: the last step of an enemy's knockback, 0 when it was never thrown.
    enemies: route.enemies.map((e) => ({ id: e.id, kind: e.kind, distance: e.distance, offset: e.offset, hp: HIT_POINTS[e.kind], thrownUntil: 0 })),
  }
}

// The final blow, read from an event: the hit that takes the keeper's last hit point. It is the
// gate test's own condition (the keeper has fallen) as a reader of events meets it. The damage is
// applied when the event leaves step(), a fallen enemy is never struck again and the route places
// one keeper (tests/route.test.mjs), so it is true for one hit of a run at most. Written once, here:
// the hit feel and the sound import it and derive it nowhere else.
export const isFinalBlow = (event) => event.name === 'hit' && event.targetKind === 'keeper' && event.felled

// A live enemy can be struck and can touch: it has not fallen and is not being thrown back.
const live = (state, enemy) => enemy.hp > 0 && state.step > enemy.thrownUntil
const gapOf = (state, enemy) => enemy.distance - state.runner.distance

const across = (state, thing) => Math.abs(thing.offset - state.runner.offset)

// The enemy a hit test would strike now, or null: of the live ones whose offset is within
// swingHalfWidth of the runner's, the one with the smallest gap from 0 to swingReach. Of two at the
// same gap the earlier in the list wins, which is the lower id. A block is never looked at.
export function strikeable(state) {
  const t = state.tuning
  let target = null
  for (const enemy of state.enemies) {
    const gap = gapOf(state, enemy)
    if (live(state, enemy) && gap >= 0 && gap <= t.swingReach && across(state, enemy) <= t.swingHalfWidth && (!target || gap < gapOf(state, target))) target = enemy
  }
  return target
}

// Advances the run by one step and returns that step's events, in order. input: { swing, steer }:
// a swing press, and -1, 0 or 1 for the steer key held (left, none or both, right).
// The order inside a step is the GDD's: swing, movement, hit test, enemy touch, block touch, road
// edge, gate test. The first test that ends the run raises its event and the later ones do not run.
// The input buffer runs before it, in run.js.
export function step(state, input) {
  if (state.phase !== 'running') return []
  const t = state.tuning
  state.step++
  const events = []
  const raise = (name, fields) => { events.push(Object.freeze({ name, ...fields, step: state.step, time: state.step / STEPS_PER_SECOND })) }

  // Swing. A swing that ends in this step leaves room for a new one in the same step.
  if (state.swing && ++state.swing.age >= t.swingWindup + t.swingActive + t.swingRecovery) state.swing = null
  if (!state.swing && input.swing) {
    state.swing = { id: ++state.swings, age: 0, struck: false }
    raise('swing-started', { swingId: state.swing.id, windupSteps: t.swingWindup, activeSteps: t.swingActive, recoverySteps: t.swingRecovery })
  }

  // Movement. The runner's distance is a product, not a sum, so it meets the gate line exactly.
  // Steering has no acceleration and no return to the centre: with no key held the offset stays.
  const runner = state.runner
  runner.distance = (state.step * t.runSpeed) / STEPS_PER_SECOND
  runner.steered += Math.sign(input.steer) || 0
  runner.offset = (runner.steered * t.steerSpeed) / STEPS_PER_SECOND
  for (const enemy of state.enemies) {
    if (enemy.hp === 0) continue // a fallen enemy stops
    if (state.step <= enemy.thrownUntil) enemy.distance += t.knockbackDistance / t.knockbackTime
    else if (enemy.kind === 'husk') enemy.distance -= t.huskSpeed / STEPS_PER_SECOND
    else if (enemy.hp < HIT_POINTS[enemy.kind]) enemy.distance -= t.keeperSpeed / STEPS_PER_SECOND // the keeper stands at its post until first struck
  }

  // Hit test: the only place a hit is made. One swing strikes one target at most once.
  const swing = state.swing
  const active = swing && swing.age >= t.swingWindup && swing.age < t.swingWindup + t.swingActive
  if (active && !swing.struck) {
    const target = strikeable(state)
    if (target) {
      swing.struck = true
      raise('hit', {
        swingId: swing.id, targetId: target.id, targetKind: target.kind, hpLeft: target.hp - 1, felled: target.hp === 1,
        point: Object.freeze({ distance: target.distance, offset: target.offset }), // the view adds the height
        direction: Object.freeze({ distance: 1, offset: 0 }), // along the road, away from the runner
      })
      // Damage and knockback read the hit event and nothing else.
      const hit = events.at(-1)
      target.hp = hit.hpLeft
      if (!hit.felled) target.thrownUntil = state.step + t.knockbackTime
    } else if (swing.age === t.swingWindup + t.swingActive - 1) raise('swing-missed', { swingId: swing.id })
  }

  // Enemy touch, after the hit test: an enemy struck in this step does not touch in it. A husk
  // touches only on the runner's line, so one on another line passes by, and one that has gone by
  // is out of touch. The keeper bars the road: its touch takes no account of offset.
  let toucher = null
  for (const enemy of state.enemies) {
    const gap = gapOf(state, enemy)
    const reaches = enemy.kind === 'keeper' ? gap <= t.touchDistance : Math.abs(gap) <= t.touchDistance && across(state, enemy) <= t.touchHalfWidth
    if (live(state, enemy) && reaches && (!toucher || Math.abs(gap) < Math.abs(gapOf(state, toucher)))) toucher = enemy
  }
  // Block touch: two boxes that meet. Then the road edge: the runner's middle counts, not its side.
  const ender = toucher ?? state.route.blocks.find((block) => Math.abs(block.distance - runner.distance) < t.blockDepth / 2 + t.runnerHalfWidth && across(state, block) < t.blockWidth / 2 + t.runnerHalfWidth)
  const cause = toucher ? toucher.kind : ender ? 'block' : Math.abs(runner.offset) > t.roadWidth / 2 ? 'edge' : null
  if (cause) {
    state.phase = 'failed'
    raise('run-failed', { cause, byId: ender?.id ?? '', distance: runner.distance }) // byId is empty for the edge
    return events
  }

  // Gate test: the gate line is the end of the route, and it counts once the keeper has fallen.
  if (runner.distance >= state.route.length && state.enemies.every((e) => e.kind !== 'keeper' || e.hp === 0)) {
    state.phase = 'won'
    raise('run-won', {})
  }
  return events
}
