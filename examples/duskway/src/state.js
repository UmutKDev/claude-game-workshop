// The rules. No three.js, no DOM, no clock and no random number: the caller hands in the input of
// each step, so node runs the same rules the browser runs.
//
// One action (swing the staff), a second input (steer across the road), one goal (the keeper falls
// and the runner passes the gate). An enemy that reaches the runner costs a heart, and so do a bolt,
// a block on the road and the road edge. With the last heart the run is lost; a checkpoint gives all
// of them back. Fast retry: run.js makes a new state.
//
// Every enemy has a mind of its own kind (MINDS below): what it does next depends on where the runner
// is and on what the runner has just done. No mind draws a random number, so the same presses always
// meet the same answer, and a player can learn it.
//
// This file raises every event but run-started, which run.js raises. An event is frozen and carries
// `name`, `step` and `time`.

export const STEPS_PER_SECOND = 60 // one step is 1/60 s of simulation time
export const STEP = 1 / STEPS_PER_SECOND
export const HIT_POINTS = Object.freeze({ husk: 1, stalker: 1, archer: 1, keeper: 4 }) // a hit takes 1
export const HEARTS = 3

// Speeds are metres a second, lengths metres, and every time is a whole number of steps. Change one
// value at a time and replay the same route.
export const tuning = Object.freeze({
  runSpeed: 7.5,
  steerSpeed: 4.5, // while a steer key is held
  roadWidth: 6, // the runner has left the road when its middle is more than half of this from the centre line
  blockWidth: 2, // a block, across the road
  blockDepth: 1, // and along it
  runnerHalfWidth: 0.4, // how close to a block is too close

  swingReach: 3.4,
  swingHalfWidth: 1.2, // a swing strikes only what is this near the runner's own line
  swingWindup: 3, // steps between the press and the staff being able to strike
  swingActive: 8, // steps in which the swing can strike
  swingRecovery: 22, // steps before the next swing can start
  bufferWindow: 9, // steps a swing press is held: run.js owns the buffer

  mercy: 60, // steps after a blow in which nothing can hurt the runner: shorter than the keeper needs to come again
  touchDistance: 0.9,
  touchHalfWidth: 0.8, // an enemy touches only when its offset is this near the runner's
  wakeGap: 46, // an enemy sleeps until the runner is this near

  // The husk: shambles down its line, leans towards the runner's once it senses it, and throws itself
  // forward at the end. In the lunge it no longer turns: that is the moment to step aside or to strike.
  huskRise: 90,
  huskSpeed: 1.4,
  huskSense: 22,
  huskTurn: 0.45,
  huskLunge: 7,
  huskLungeSpeed: 3.2,

  // The stalker: runs down its own line, cuts in when near, and jumps to another line when the staff
  // is swung too early to reach it. It does that once.
  stalkerRise: 48,
  stalkerSpeed: 4,
  stalkerCut: 16,
  stalkerTurn: 1.8,
  dodgeNear: 5.8, // a swing begun with the stalker farther than this cannot reach it
  dodgeFar: 11,
  dodgeSteps: 14,
  dodgeWidth: 2.2,

  // The archer: stands still, follows the runner's line with its aim, holds the aim, and looses. A bolt
  // can be sidestepped or struck out of the air.
  archerRise: 40,
  archerAim: 58,
  archerLock: 20, // the last steps of the aim, in which it no longer follows
  archerReload: 62,
  archerNear: 13, // it looses no bolt at a runner nearer than this
  boltSpeed: 17,
  boltTurn: 9, // how fast it comes over to the line it was aimed along
  boltHalfWidth: 0.55,

  // The keeper: bars the whole road. Each hit throws it back and it comes again: from the side away
  // from the runner, then from the other side behind its shield, then down the middle.
  keeperSpeed: 2,
  keeperSide: 1.6,
  keeperOpen: 3, // the shield comes down when the runner is this near: a swing that lands before is blocked
  knockbackDistance: 10.5,
  knockbackTime: 18, // steps
})

const RISE = { husk: 'huskRise', stalker: 'stalkerRise', archer: 'archerRise' }
const UP = { husk: 'walk', stalker: 'run', archer: 'aim', keeper: 'hold' } // what each does once it is up
const EDGE = 0.5 // metres an enemy keeps between itself and the road edge

// Everything a run can change lives in the object this returns. A restart calls it again and throws
// the old object away, so there is no list of fields to remember to clear. `from` is where the run
// starts, 0 or a checkpoint: what is met before it is not part of the run.
export function createState(route, values = tuning, from = 0) {
  return {
    route, // read, never written to
    tuning: values,
    step: 0, // steps run so far; the step being run while step() is inside one
    phase: 'running', // running -> failed | won
    from,
    // steered: steps steered right less steps steered left. The offset is a product of it, as the
    // distance is of the step count, so out and back by the same steps ends exactly where it began.
    // lean: from -1 to 1, how far the runner leans into the turn: for the eye alone, no rule reads it.
    // safeUntil: the last step in which nothing can hurt the runner.
    runner: { distance: from, offset: 0, steered: 0, lean: 0, hearts: HEARTS, safeUntil: 0 },
    swing: null, // { id, age, struck } while a swing is in progress
    swings: 0, // swings started in this run: the next swingId minus one
    // mode and since: what the enemy is doing and the step it began. wokeAt: the step it woke in, 0
    // while it sleeps, below 0 when it woke before the run began. line: the offset it is making for.
    // dodged: the side it has jumped to, -1 or 1, or 0. spent: it has had its blow at the runner.
    // blockedAt: the step its shield last stopped a swing in.
    enemies: route.enemies.filter((e) => (e.meet ?? e.distance) > from).map((e) => ({ id: e.id, kind: e.kind, distance: e.distance, offset: e.offset, hp: HIT_POINTS[e.kind], mode: 'sleep', since: 0, wokeAt: 0, thrownUntil: 0, felledAt: 0, line: e.offset, dodged: 0, spent: false, blockedAt: 0 })),
    bolts: [], // { id, by, distance, offset, line } in the air
    loosed: 0, // bolts loosed in this run
  }
}

// The final blow, read from an event: the hit that takes the keeper's last hit point. Written once,
// here: the hit feel, the sound and the gate import it and derive it nowhere else.
export const isFinalBlow = (event) => event.name === 'hit' && event.targetKind === 'keeper' && event.felled

// A live enemy can be struck and can touch: it has not fallen and is not being thrown back.
const live = (state, enemy) => enemy.hp > 0 && state.step > enemy.thrownUntil
const gapOf = (state, thing) => thing.distance - state.runner.distance
const across = (state, thing) => Math.abs(thing.offset - state.runner.offset)
const become = (state, enemy, mode) => { enemy.mode = mode; enemy.since = state.step }
const clamp = (value, most) => Math.max(-most, Math.min(most, value))
const turn = (thing, to, rate) => { thing.offset += clamp(to - thing.offset, rate / STEPS_PER_SECOND) }
// Is the keeper behind its shield? Only in the last two exchanges, until the runner is near.
export const guarded = (state, enemy) => enemy.kind === 'keeper' && enemy.mode === 'guard'

// What each kind does in one step, once it is awake and up.
const MINDS = {
  husk(state, enemy, t) {
    const gap = gapOf(state, enemy)
    if (enemy.mode === 'walk' && gap > 0 && gap < t.huskLunge && across(state, enemy) <= t.swingHalfWidth) become(state, enemy, 'lunge')
    if (enemy.mode === 'lunge') { enemy.distance -= t.huskLungeSpeed / STEPS_PER_SECOND; return }
    enemy.distance -= t.huskSpeed / STEPS_PER_SECOND
    if (gap > 0 && gap < t.huskSense) turn(enemy, state.runner.offset, t.huskTurn)
  },
  stalker(state, enemy, t, raise) {
    const gap = gapOf(state, enemy)
    if (enemy.mode === 'dodge') {
      enemy.distance -= (t.stalkerSpeed * 0.4) / STEPS_PER_SECOND
      turn(enemy, enemy.line, (t.dodgeWidth * STEPS_PER_SECOND) / t.dodgeSteps)
      if (state.step - enemy.since >= t.dodgeSteps) become(state, enemy, 'run')
      return
    }
    enemy.distance -= t.stalkerSpeed / STEPS_PER_SECOND
    if (!enemy.dodged && state.swing?.age === 0 && gap > t.dodgeNear && gap < t.dodgeFar) {
      // To the side with more road, seen from where it is.
      enemy.dodged = enemy.offset > 0 ? -1 : 1
      enemy.line = enemy.offset + enemy.dodged * t.dodgeWidth
      become(state, enemy, 'dodge')
      raise('enemy-dodged', { enemyId: enemy.id })
    } else if (gap > 0 && gap < t.stalkerCut) turn(enemy, state.runner.offset, t.stalkerTurn)
  },
  archer(state, enemy, t, raise) {
    const steps = state.step - enemy.since
    if (enemy.mode === 'reload') { if (steps >= t.archerReload) become(state, enemy, 'aim'); return }
    if (enemy.mode !== 'aim') return
    if (steps <= t.archerAim - t.archerLock) enemy.line = state.runner.offset
    if (gapOf(state, enemy) < t.archerNear) return become(state, enemy, 'wait')
    if (steps < t.archerAim) return
    state.bolts.push({ id: `bolt-${++state.loosed}`, by: enemy.id, distance: enemy.distance - 0.6, offset: enemy.offset, line: enemy.line })
    raise('bolt-loosed', { boltId: `bolt-${state.loosed}`, enemyId: enemy.id, offset: enemy.line })
    become(state, enemy, 'reload')
  },
  keeper(state, enemy, t) {
    if (enemy.mode === 'hold') return // it stands at its post until first struck
    if (enemy.mode === 'thrown') {
      if (state.step <= enemy.thrownUntil) {
        enemy.distance += t.knockbackDistance / t.knockbackTime
        turn(enemy, enemy.line, (2 * t.keeperSide * STEPS_PER_SECOND) / t.knockbackTime)
        return
      }
      become(state, enemy, enemy.hp <= 2 ? 'guard' : 'open')
    }
    enemy.distance -= t.keeperSpeed / STEPS_PER_SECOND
    if (enemy.mode === 'guard' && gapOf(state, enemy) <= t.keeperOpen) become(state, enemy, 'open')
  },
}

// Moves one enemy by one step: asleep, getting up, or by its own mind.
function moveEnemy(state, enemy, raise) {
  const t = state.tuning
  if (enemy.hp === 0) return // a fallen enemy stops
  if (!enemy.wokeAt) {
    const gap = gapOf(state, enemy)
    if (gap > t.wakeGap) return
    // Nearer than wakeGap already, at the start of a run: it woke before the first step, as if the
    // runner had come down the road, so it is met at its own place from a checkpoint too.
    const early = Math.floor(((t.wakeGap - gap) * STEPS_PER_SECOND) / t.runSpeed)
    enemy.wokeAt = enemy.since = state.step - early || -1
    enemy.mode = 'rise'
    raise('enemy-woke', { enemyId: enemy.id, enemyKind: enemy.kind })
    if (early > (t[RISE[enemy.kind]] ?? 0)) {
      enemy.since = enemy.wokeAt + (t[RISE[enemy.kind]] ?? 0)
      enemy.mode = UP[enemy.kind]
      if (enemy.kind === 'husk' || enemy.kind === 'stalker') enemy.distance -= ((state.step - enemy.since) * (enemy.kind === 'husk' ? t.huskSpeed : t.stalkerSpeed)) / STEPS_PER_SECOND
    }
  }
  if (enemy.mode === 'rise') {
    if (state.step - enemy.since < (t[RISE[enemy.kind]] ?? 0)) return
    become(state, enemy, UP[enemy.kind])
  }
  const edge = t.roadWidth / 2 - EDGE
  MINDS[enemy.kind](state, enemy, t, raise)
  enemy.offset = clamp(enemy.offset, edge)
}

// How far short of its post an enemy meets a runner who keeps to its line and does not strike it:
// route.js places an enemy by where it is met, and adds this. Worked out by playing it.
export function walkOf(kind, t = tuning) {
  if (kind === 'archer' || kind === 'keeper') return 0
  const post = 1000
  const state = { ...createState({ enemies: [{ id: '', kind, distance: post, offset: 0 }] }, t), from: post - t.wakeGap - 1 }
  state.runner.distance = state.from
  const [enemy] = state.enemies
  while (enemy.distance > state.runner.distance) {
    state.step++
    state.runner.distance = state.from + (state.step * t.runSpeed) / STEPS_PER_SECOND
    moveEnemy(state, enemy, () => {})
  }
  return post - state.runner.distance
}

// What a hit test would strike now, or null: of the live enemies and the bolts within swingHalfWidth
// of the runner's line, the one with the smallest gap from 0 to swingReach. A block is never looked at.
export function strikeable(state) {
  const t = state.tuning
  let target = null
  const look = (thing) => {
    const gap = gapOf(state, thing)
    if (gap >= 0 && gap <= t.swingReach && across(state, thing) <= t.swingHalfWidth && (!target || gap < gapOf(state, target))) target = thing
  }
  for (const enemy of state.enemies) if (live(state, enemy)) look(enemy)
  state.bolts.forEach(look)
  return target
}

// Where the keeper goes after a hit: away from the runner's line, then to the other side, then to the middle.
const keeperLine = (state, enemy, t) => (enemy.hp === 3 ? (state.runner.offset > 0 ? -1 : 1) * t.keeperSide : enemy.hp === 2 ? -Math.sign(enemy.line || 1) * t.keeperSide : 0)

// Advances the run by one step and returns that step's events, in order. input: { swing, steer }:
// a swing press, and -1, 0 or 1 for the steer key held (left, none or both, right).
// The order inside a step: swing, movement, hit test, enemy touch, bolt, block, road edge, gate. At
// most one of the four hurts the runner in a step. The input buffer runs before it, in run.js.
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
  runner.distance = state.from + (state.step * t.runSpeed) / STEPS_PER_SECOND
  runner.steered += Math.sign(input.steer) || 0
  runner.offset = (runner.steered * t.steerSpeed) / STEPS_PER_SECOND
  runner.lean += clamp((Math.sign(input.steer) || 0) - runner.lean, 1 / 8)
  for (const bolt of state.bolts) {
    bolt.distance -= t.boltSpeed / STEPS_PER_SECOND
    turn(bolt, bolt.line, t.boltTurn)
  }
  state.bolts = state.bolts.filter((bolt) => gapOf(state, bolt) > -4)
  for (const enemy of state.enemies) moveEnemy(state, enemy, raise)
  // A checkpoint is passed once in a run, in the step the runner first stands on or beyond it.
  const index = state.route.checkpoints.findIndex((at) => at > state.from && runner.distance >= at && runner.distance - t.runSpeed / STEPS_PER_SECOND < at)
  if (index > 0) {
    runner.hearts = HEARTS
    raise('checkpoint', { index, distance: state.route.checkpoints[index] })
  }

  // Hit test: the only place a hit is made. One swing strikes one target at most once.
  const swing = state.swing
  const active = swing && swing.age >= t.swingWindup && swing.age < t.swingWindup + t.swingActive
  if (active && !swing.struck) {
    const target = strikeable(state)
    const point = target && Object.freeze({ distance: target.distance, offset: target.offset }) // the view adds the height
    if (target) swing.struck = true
    if (target?.by) {
      state.bolts = state.bolts.filter((bolt) => bolt !== target)
      raise('bolt-struck', { swingId: swing.id, boltId: target.id, point })
    } else if (target && guarded(state, target)) {
      target.blockedAt = state.step
      raise('blocked', { swingId: swing.id, targetId: target.id, point })
    }
    else if (target) {
      raise('hit', {
        swingId: swing.id, targetId: target.id, targetKind: target.kind, hpLeft: target.hp - 1, felled: target.hp === 1, point,
        direction: Object.freeze({ distance: 1, offset: 0 }), // along the road, away from the runner
      })
      // Damage and knockback read the hit event and nothing else.
      const hit = events.at(-1)
      target.hp = hit.hpLeft
      if (hit.felled) {
        target.felledAt = state.step
        become(state, target, 'felled')
      } else {
        target.thrownUntil = state.step + t.knockbackTime
        target.line = keeperLine(state, target, t)
        become(state, target, 'thrown')
      }
    } else if (swing.age === t.swingWindup + t.swingActive - 1) raise('swing-missed', { swingId: swing.id })
  }

  // What hurts, after the hit test: an enemy struck in this step does not touch in it. First an enemy
  // on the runner's line (the keeper bars the road: its touch takes no account of offset), then a
  // bolt, then a block, two boxes that meet, then the road edge, where the runner's middle counts.
  let toucher = null
  let bolt = null
  let block = null
  if (state.step > runner.safeUntil) {
    for (const enemy of state.enemies) {
      const gap = gapOf(state, enemy)
      const reaches = enemy.kind === 'keeper' ? gap <= t.touchDistance : Math.abs(gap) <= t.touchDistance && across(state, enemy) <= t.touchHalfWidth
      if (live(state, enemy) && !enemy.spent && reaches && (!toucher || Math.abs(gap) < Math.abs(gapOf(state, toucher)))) toucher = enemy
    }
    if (!toucher) bolt = state.bolts.find((b) => Math.abs(gapOf(state, b)) <= 0.45 && across(state, b) <= t.boltHalfWidth) ?? null
    if (!toucher && !bolt) block = state.route.blocks.find((b) => Math.abs(b.distance - runner.distance) < t.blockDepth / 2 + t.runnerHalfWidth && across(state, b) < t.blockWidth / 2 + t.runnerHalfWidth) ?? null
  }
  const over = Math.abs(runner.offset) > t.roadWidth / 2
  const cause = toucher ? toucher.kind : bolt ? 'bolt' : block ? 'block' : over ? 'edge' : null
  const safe = state.step <= runner.safeUntil
  if (over) { // held at the edge, and pushed well back onto the road by the step that costs a heart: steered is what the offset is made of
    const room = t.roadWidth / 2 - (safe ? 0 : EDGE)
    runner.steered = Math.sign(runner.offset) * Math.floor((room * STEPS_PER_SECOND) / t.steerSpeed)
    runner.offset = (runner.steered * t.steerSpeed) / STEPS_PER_SECOND
  }
  // The keeper bars the road to a runner nothing can hurt as well: it steps back, and comes again.
  const barring = safe && state.enemies.find((enemy) => enemy.kind === 'keeper' && live(state, enemy) && gapOf(state, enemy) <= t.touchDistance)
  if (barring) {
    barring.thrownUntil = state.step + t.knockbackTime
    become(state, barring, 'thrown')
  }
  if (cause && !safe) {
    const byId = toucher?.id ?? bolt?.by ?? block?.id ?? '' // empty for the edge
    runner.hearts--
    if (runner.hearts === 0) {
      state.phase = 'failed'
      raise('run-failed', { cause, byId, distance: runner.distance })
      return events
    }
    runner.safeUntil = state.step + t.mercy
    raise('hurt', { cause, byId, left: runner.hearts, distance: runner.distance })
    if (bolt) state.bolts = state.bolts.filter((b) => b !== bolt)
    if (toucher?.kind === 'keeper') { // it has struck, and steps back for the next exchange
      toucher.thrownUntil = state.step + t.knockbackTime
      become(state, toucher, 'thrown')
    } else if (toucher) toucher.spent = true
  }

  // Gate test: the gate line is the end of the route, and it counts once the keeper has fallen.
  if (runner.distance >= state.route.length && state.enemies.every((e) => e.kind !== 'keeper' || e.hp === 0)) {
    state.phase = 'won'
    raise('run-won', {})
  }
  return events
}
