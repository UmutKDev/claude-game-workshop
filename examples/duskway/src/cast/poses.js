// Which animation clips a character plays, at which time and how strongly, as a pure function of the
// run. Nothing here is remembered between ticks: a pose comes from step counts, so it stands still in
// a hit stop, slows with the slow motion, is the same in every recording and is right at once when
// the stage is switched on in the middle of a run. No three.js: src/stages/4-characters.js hands the
// result to the animation mixers.
//
// A play is { clip, time, loop, weight }: time in seconds of the clip, not wrapped. The weights of
// one list add up to 1, but for a list called `arms`: there the rest goes to the whole-body list.
import { STEPS_PER_SECOND } from '../state.js'

const play = (clip, time, { loop = false, weight = 1 } = {}) => ({ clip, time: Math.max(0, time), loop, weight })
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
// Two lists of plays, the second one coming in as t goes from 0 to 1.
const cross = (a, b, t) => {
  const w = ease(t)
  if (w <= 0) return a
  if (w >= 1) return b
  const out = a.map((p) => ({ ...p, weight: p.weight * (1 - w) }))
  for (const p of b) { // a clip that is in both lists stays one play: the mixer holds one action a clip
    const same = out.find((q) => q.clip === p.clip)
    if (same) Object.assign(same, { time: p.time, weight: same.weight + p.weight * w })
    else out.push({ ...p, weight: p.weight * w })
  }
  return out
}
// The value at `x` of a line through [x, y] points, held at both ends.
export function through(points, x) {
  const next = points.findIndex(([at]) => at > x)
  if (next === 0) return points[0][1]
  if (next < 0) return points.at(-1)[1]
  const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}

// Metres the warden covers in one cycle of the run clip, and seconds of that clip. The feet follow
// the road, not a clock: a stopped runner has stopped feet.
export const STRIDE = 4.2
const RUN_SECONDS = 0.8
// Where in one cycle of the run clip the left foot comes down, read off the height of the foot bones
// in Running_A; the right one comes down half a cycle later. The steps are heard and seen by it.
export const FOOT_DOWN = 0.16
// The strikes, taken in turn. Times in seconds of the clip: where the staff is drawn back, where it
// passes in front of the body (the first step that can strike), the end of the follow-through, and
// where the clip is left. The backhand is the slice played the other way.
export const STRIKES = Object.freeze([
  { clip: '2H_Melee_Attack_Slice', back: 0.24, front: 0.45, through: 0.62, leave: 0.9 },
  { clip: '2H_Melee_Attack_Slice', back: 0.68, front: 0.45, through: 0.3, leave: 0.1 },
  { clip: '2H_Melee_Attack_Chop', back: 0.56, front: 0.77, through: 0.95, leave: 1.45 },
].map(Object.freeze))
// The one for the keeper's last hit point: a full turn, which ends in the slow motion.
export const FINISH = Object.freeze({ clip: '2H_Melee_Attack_Spin', back: 0.5, front: 0.7, through: 1.0, leave: 2.1 })
const FADE_OUT = 9 // steps in which the arms go back to the run at the end of a swing
const FLINCH = 0.45 // seconds the arms are thrown up after a blow

// Is the swing in progress the one for the last hit point? Only one that began after the hit before it.
export function finishing(state, tuning) {
  const keeper = state.enemies.find((enemy) => enemy.kind === 'keeper')
  if (!state.swing || !keeper) return false
  const began = state.step - state.swing.age
  return keeper.hp === 1 ? began > keeper.thrownUntil - tuning.knockbackTime : keeper.hp === 0 && keeper.felledAt >= began
}
export const strikeOf = (state, tuning) => (finishing(state, tuning) ? FINISH : STRIKES[(state.swing.id - 1) % STRIKES.length])

// The warden: { all, arms, lean, hurt }. all: a list for the whole body. arms: while a swing or a
// flinch is on, a list that takes over the upper body alone, so the legs keep running. lean: -1 to
// 1, how far the body leans into its turn. hurt: 0 to 1, how brightly the last blow still shows.
// moment: { phase, seconds, scene } of main.js. state: ctx.view.
export function wardenPose({ phase, seconds, scene }, state, tuning) {
  if (phase === 'scene') {
    const { clip, time } = scene.warden(seconds)
    return { all: [play(clip, time, { loop: true })], lean: 0, hurt: 0 }
  }
  if (phase === 'title') return { all: [play('2H_Melee_Idle', seconds, { loop: true })], lean: 0, hurt: 0 }
  const { swing, runner } = state
  const at = (runner.distance / STRIDE) * RUN_SECONDS
  const { lean } = runner
  const run = cross([play('Running_A', at, { loop: true })], [play(lean > 0 ? 'Running_Strafe_Right' : 'Running_Strafe_Left', at, { loop: true })], Math.abs(lean) * 0.6)
  if (phase === 'failed') return { all: cross(run, [play('Death_A', seconds)], seconds / 0.08), lean: lean * Math.max(0, 1 - seconds / 0.3), hurt: Math.max(0, 1 - seconds / 0.5) }
  if (phase === 'won') return { all: cross(run, [play('Cheer', seconds - 0.25, { loop: true })], (seconds - 0.05) / 0.25), lean: 0, hurt: 0 }
  const all = state.from === 0 ? cross([play('2H_Melee_Idle', 0)], run, state.step / 12) : run // out of the stance of the title
  const struck = runner.safeUntil ? state.step - (runner.safeUntil - tuning.mercy) : Infinity // steps since the last blow
  const hurt = struck < tuning.mercy ? 0.5 * (1 - struck / tuning.mercy) * (1 + Math.cos(struck * 0.35)) : 0
  const pose = { all, lean, hurt }
  if (swing && swing.age < struck) {
    const { swingWindup: windup, swingActive: active, swingRecovery: recovery } = tuning
    const strike = strikeOf(state, tuning)
    const end = windup + active + recovery
    const drawn = strike.back + Math.sign(strike.front - strike.back) * 0.06
    const time = through([[0, strike.back], [windup - 1, drawn], [windup, strike.front], [windup + active, strike.through], [end, strike.leave]], swing.age)
    return { ...pose, arms: [play(strike.clip, time, { weight: Math.min(ease((swing.age + 1) / 2), ease((end - swing.age) / FADE_OUT)) })] }
  }
  const t = struck / STEPS_PER_SECOND
  return t < FLINCH ? { ...pose, arms: [play('Hit_A', t * 1.2, { weight: Math.min(ease((struck + 1) / 3), ease((FLINCH - t) / 0.15)) })] } : pose
}

// Two of every kind of dead: one lies on the road and gathers itself up, the other is under it and
// digs its way out. [clip, first and last second of it]
const RISES = [['Skeletons_Awaken_Floor', 0, 2.3], ['Spawn_Ground_Skeletons', 0.1, 3.5]]
const numberOf = (enemy) => Number(enemy.id.split('-')[1] ?? 0)
export const buried = (enemy) => enemy.kind === 'husk' && numberOf(enemy) % 2 === 0
const WALK = {
  husk: [{ clip: 'Walking_D_Skeletons', rate: 1.5 }, { clip: 'Walking_A', rate: 1.05 }],
  stalker: [{ clip: 'Running_C', rate: 1.25 }],
  archer: [{ clip: 'Idle_Combat', rate: 1 }],
  keeper: [{ clip: 'Walking_D_Skeletons', rate: 1.6 }],
}
const walkOf = (enemy) => WALK[enemy.kind][numberOf(enemy) % WALK[enemy.kind].length]
const GUARD = (seconds) => [play('Idle_Combat', seconds, { loop: true })]
// The blows: a clip, the second it lands in and the second it is over. Each is timed to land at the
// touch, so a hit reads as being faster and a loss as being struck.
export const BLOWS = Object.freeze({
  chop: { clip: '1H_Melee_Attack_Chop', lands: 0.58, ends: 1.0 },
  slash: { clip: '1H_Melee_Attack_Slice_Diagonal', lands: 0.43, ends: 0.9 },
  leap: { clip: '1H_Melee_Attack_Jump_Chop', lands: 0.76, ends: 1.25 },
})
const blowOf = (enemy) => (enemy.kind === 'husk' ? BLOWS.leap : enemy.kind === 'stalker' ? BLOWS.slash : enemy.kind === 'keeper' ? [BLOWS.chop, BLOWS.chop, BLOWS.chop, BLOWS.slash, BLOWS.leap][enemy.hp] : BLOWS.chop)
// How fast an enemy comes on, in metres a second, by what it is doing.
const speedOf = ({ mode }, t) => ({ walk: t.huskSpeed, lunge: t.huskLungeSpeed, run: t.stalkerSpeed, dodge: t.stalkerSpeed * 0.4, guard: t.keeperSpeed, open: t.keeperSpeed })[mode] ?? 0
const FALL_RATE = 1.5 // the bones come apart a little faster than the clip was drawn

// One enemy: { plays, arms, eyes, back, aside, hop, turn }. arms: a list for the upper body alone.
// eyes: do they glow. back, aside and hop: metres the body stands or is thrown away from the runner,
// to the right and up. turn: radians it looks to the right of the runner's way. That is for the eye
// alone: the rules left it where it was struck. A felled body goes towards its own side of the road,
// so that the runner does not run through the bones.
// ended: { seconds, struck } once the run is lost: struck is true for the enemy that ended it.
export function foePose(enemy, state, tuning, { clock, ended = null }) {
  const since = (step) => (state.step - step) / STEPS_PER_SECOND
  const { kind, mode } = enemy
  const big = kind === 'keeper'
  const still = { eyes: true, back: 0, aside: 0, hop: 0, turn: 0 }
  const walk = walkOf(enemy)
  const walking = (t) => [play(walk.clip, t * walk.rate, { loop: true })]
  if (enemy.felledAt) {
    const t = since(enemy.felledAt)
    const gone = 1 - Math.exp(-7 * t)
    const side = enemy.offset < -0.5 ? -1 : 1
    return {
      ...still, plays: cross([play(blowOf(enemy).clip, blowOf(enemy).lands - 0.17)], [play('Death_C_Skeletons', t * FALL_RATE)], t / 0.05), // the hit stop holds it in the middle of its blow
      eyes: t < 0.12, back: (big ? 0.8 : 1.8) * gone, aside: side * (big ? 2.3 : 1.5) * gone,
      hop: Math.max(0, Math.sin(Math.min(1, t / 0.35) * Math.PI)) * (big ? 0.1 : 0.35),
      turn: side * (0.3 + (numberOf(enemy) % 3) * 0.25) * gone,
    }
  }
  const [clip, first, last] = RISES[Number(buried(enemy))]
  if (!enemy.wokeAt) return big ? { ...still, plays: GUARD(clock) } : { ...still, plays: [buried(enemy) ? play(clip, first) : play('Skeletons_Inactive_Floor_Pose', 0)], eyes: false }

  const gap = enemy.distance - state.runner.distance
  const struck = ended?.struck && gap < 2 // an archer whose bolt ended the run stands guard with the others
  const t = since(enemy.since)
  const pose = { ...still }
  if (mode === 'rise') {
    const steps = state.step - enemy.since
    pose.plays = [play(clip, first + (last - first) * Math.min(1, steps / tuning[`${kind}Rise`]))]
    pose.eyes = steps > 12
  } else if (big) {
    const awake = since(enemy.wokeAt)
    if (mode === 'hold') pose.plays = awake < 2.4 ? cross(GUARD(clock), [play('Taunt_Longer', awake * 1.2)], awake / 0.15) : cross([play('Taunt_Longer', 2.88)], GUARD(clock), (awake - 2.4) / 0.25)
    else if (mode === 'thrown') {
      // Thrown back by a hit, or stepping back after a blow of its own, which it still carries through.
      const own = state.runner.safeUntil - tuning.mercy === enemy.since
      const blow = blowOf(enemy)
      pose.plays = own ? [play(blow.clip, blow.lands + t)] : [play('Hit_B', 0.06 + t * 1.3)]
    } else {
      pose.plays = cross([play('Hit_B', 0.45)], walking(t), t / 0.2)
      if (mode === 'guard') {
        const jarred = enemy.blockedAt ? since(enemy.blockedAt) : 1
        pose.arms = [jarred < 0.4 ? play('Block_Hit', jarred * 1.5) : play('Blocking', t, { loop: true, weight: ease(t / 0.15) })]
      }
    }
  } else if (mode === 'dodge') {
    const part = Math.min(1, (state.step - enemy.since) / tuning.dodgeSteps)
    pose.plays = cross(walking(since(enemy.wokeAt)), [play(enemy.dodged > 0 ? 'Dodge_Left' : 'Dodge_Right', part * 0.4)], part * 5) // its own left is the runner's right
    pose.hop = Math.sin(part * Math.PI) * 0.55
    pose.turn = enemy.dodged * 0.5 * Math.sin(part * Math.PI)
  } else if (kind === 'archer') {
    const aiming = [play('2H_Ranged_Aiming', mode === 'aim' ? 0.05 + t : 1.2)]
    if (mode === 'aim') pose.plays = cross(GUARD(clock), aiming, (t + 0.05) / 0.2)
    else if (mode === 'reload') {
      const whole = tuning.archerReload / STEPS_PER_SECOND
      pose.plays = cross([play('2H_Ranged_Shoot', 0.23 + t)], [play('2H_Ranged_Reload', ((t - 0.35) / (whole - 0.35)) * 1.55)], (t - 0.3) / 0.15)
    } else pose.plays = cross(aiming, GUARD(clock), t / 0.3)
    if (mode !== 'wait') pose.turn = Math.atan2(enemy.line - enemy.offset, Math.max(4, gap))
  } else {
    const up = enemy.since - enemy.wokeAt <= tuning[`${kind}Rise`] // the first thing it does since it got up
    const landed = [play(enemy.dodged > 0 ? 'Dodge_Left' : 'Dodge_Right', 0.4)]
    pose.plays = up ? cross([play(clip, last)], walking(t), t / 0.13) : enemy.dodged ? cross(landed, walking(since(enemy.wokeAt)), t / 0.12) : walking(since(enemy.wokeAt))
    pose.turn = Math.max(-0.5, Math.min(0.5, (state.runner.offset - enemy.offset) * 0.25)) // it looks where it is going
  }

  // The blow, by the time left until the touch: only at a runner it can reach, and never from behind
  // the shield, which is seen for as long as it stops a swing.
  if (mode !== 'rise' && mode !== 'thrown' && (mode !== 'guard' || ended)) {
    const blow = blowOf(enemy)
    const reaches = big || mode === 'lunge' || enemy.spent || Math.abs(enemy.offset - state.runner.offset) <= tuning.touchHalfWidth + 0.3
    const untilTouch = (gap - tuning.touchDistance) / (tuning.runSpeed + speedOf(enemy, tuning))
    const at = blow.lands + (struck ? ended.seconds : -untilTouch)
    if (struck || (gap > (enemy.spent || mode === 'lunge' ? -8 : 0) && reaches && at > 0)) {
      const begun = mode === 'lunge' || mode === 'open' ? Math.min(at / 0.14, t / 0.1) : at / 0.14 // a leap, or a shield that has just come down, starts in the middle of the clip
      pose.plays = cross(pose.plays, [play(blow.clip, at)], begun)
    }
    // A lost run: the one that struck finishes its blow, the others stop and stand guard.
    if (ended) { pose.arms = undefined; pose.plays = cross(pose.plays, GUARD(clock), struck ? (at - blow.ends) / 0.25 : ended.seconds / 0.3) }
  }
  if (big) pose.back = Math.max(0, 1.6 - gap) // the keeper's helmet stays out of the warden's hat
  return pose
}
