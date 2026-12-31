// src/cast/poses.js: which clips a character plays, when and how strongly. Checked on whole runs of
// the real rules and against the packed clips. It says nothing about how a movement looks: that is
// judged on a captured frame.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { STEP, STEPS_PER_SECOND, HIT_POINTS, tuning, createState, guarded } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'
import { BLOWS, FINISH, FOOT_DOWN, LIFT, STRIDE, STRIKES, buried, finishing, foePose, softKnee, strikeOf, through, wardenPose } from '../src/cast/poses.js'
import { CLIPS, readAccessor, readModel } from '../tools/pack-assets.mjs'

const route = createRoute()
const asset = (name) => readModel(fileURLToPath(new URL(`../assets/${name}.glb`, import.meta.url)))
const clips = asset('clips')
const secondsOf = new Map(clips.json.animations.map((clip) => [clip.name, Math.max(...clip.samplers.map((s) => clips.json.accessors[s.input].max[0]))]))

// A list the mixer can play: every clip is in the pack and named once, the times are times and the
// weights add up to 1.
function assertList(plays, what) {
  assert.ok(plays.length > 0, what)
  assert.equal(new Set(plays.map((p) => p.clip)).size, plays.length, `${what}: one clip twice in a list, and the mixer holds one action a clip`)
  for (const { clip, time, loop, weight } of plays) {
    assert.ok(secondsOf.has(clip), `${what}: no clip named ${clip} in assets/clips.glb`)
    assert.ok(Number.isFinite(time) && time >= 0 && typeof loop === 'boolean' && weight > 0 && weight <= 1, `${what}: ${clip} at ${time} with ${weight}`)
  }
  const sum = plays.reduce((total, p) => total + p.weight, 0)
  assert.ok(Math.abs(sum - 1) < 1e-9, `${what}: the weights add up to ${sum}`)
}

// The upper body as showWarden and showFoes of src/stages/4-characters.js hand it to the mixer: the
// list for the arms takes its weight from the list for the whole body. A play of no weight is not seen.
const upper = (all, [over]) => [...all.map((p) => ({ ...p, weight: p.weight * (1 - over.weight) })), over].filter((p) => p.weight)

// Calls visit(state, clock, run) after every tick of a run that plays `list`, and returns the run.
// With ticks shorter than a step it is handed the state between two steps too, as a fast display is.
function follow(list, visit = () => {}, tick = STEP) {
  const run = createRun(route, tuning)
  playList(run, list)
  run.restart('test')
  const limit = ((route.length / tuning.runSpeed) * 1.1) / tick
  for (let n = 0; n < limit && (n === 0 || run.record.state.phase === 'running'); n++) { run.tick(tick); visit(run.view, run.record.clock, run) }
  assert.notEqual(run.record.state.phase, 'running', 'the run ends in its time')
  return run
}

const demo = demoPresses(route, tuning)
const demoHits = follow(demo).log.events.filter((e) => e.name === 'hit')
const pressAt = (hit) => demo.find((e) => e.action === 'swing' && e.step === hit.step - tuning.swingWindup)
const pressFor = (id) => pressAt(demoHits.find((e) => e.targetId === id))
const keeperPresses = demoHits.filter((e) => e.targetId === 'keeper').map(pressAt)
const without = (list, ...entries) => list.filter((e) => !entries.includes(e))
const withSwings = (list, ...steps) => [...list, ...steps.map((step) => ({ step, action: 'swing' }))].sort((a, b) => a.step - b.step)
// The run of a player who gets everything wrong once: a husk, a stalker and an archer are let through,
// a stalker on each side is swung at half a second too early, and so is the keeper behind its shield.
// The keeper's next blows end it.
const clumsy = withSwings(
  without(demo, ...['husk-1', 'stalker-1', 'archer-1'].map(pressFor), keeperPresses[2]),
  ...['stalker-3', 'stalker-6'].map((id) => pressFor(id).step - STEPS_PER_SECOND / 2), keeperPresses[2].step - 5,
)

test('the clumsy run of this file does everything the demo run does not: blows, dodges to both sides, a blocked swing, a loss', () => {
  const { events } = follow(clumsy).log
  const count = (name) => events.filter((e) => e.name === name).length
  assert.deepEqual([...new Set(events.filter((e) => e.name === 'hurt').map((e) => e.cause))].sort(), ['archer', 'husk', 'keeper', 'stalker'])
  assert.equal(count('enemy-dodged'), 2)
  assert.equal(count('blocked'), 1)
  assert.deepEqual([events.at(-1).name, events.at(-1).cause], ['run-failed', 'keeper'])
})

// What each kind of enemy can be doing: the modes of src/state.js.
const MODES = {
  husk: ['sleep', 'rise', 'walk', 'lunge', 'felled'],
  stalker: ['sleep', 'rise', 'run', 'dodge', 'felled'],
  archer: ['sleep', 'rise', 'aim', 'reload', 'wait', 'felled'],
  keeper: ['sleep', 'hold', 'thrown', 'guard', 'open', 'felled'],
}

test('every list of a whole run can be played, in every mode of every enemy: weights that add up to 1, one action a clip, and the clips of the pack, all of them', () => {
  const named = new Set() // every clip a pose names
  const check = (plays, what) => { assertList(plays, what); for (const { clip } of plays) named.add(clip) }
  const checkBoth = (all, arms, what) => {
    check(all, what)
    if (!arms) return
    assert.equal(arms.length, 1, what)
    assert.ok(arms[0].weight >= 0 && arms[0].weight <= 1, what)
    named.add(arms[0].clip)
    assertList(upper(all, arms), `${what}, the arms`)
  }
  const seenModes = new Set()
  const visit = (state, clock) => {
    const { all, arms } = wardenPose({ phase: 'running', seconds: clock }, state, tuning)
    checkBoth(all, arms, `warden at step ${state.step}`)
    for (const enemy of state.enemies) {
      seenModes.add(`${enemy.kind} ${enemy.mode}`)
      const pose = foePose(enemy, state, tuning, { clock })
      checkBoth(pose.plays, pose.arms, `${enemy.id} at step ${state.step}`)
      assert.ok([pose.back, pose.aside, pose.hop, pose.turn].every(Number.isFinite) && pose.back >= 0 && pose.hop >= 0, `${enemy.id} at step ${state.step}`)
    }
  }
  follow(demo, visit)
  const lost = follow(clumsy, visit, 1 / 144).record.state // a display that draws between the steps
  assert.deepEqual([...seenModes].sort(), Object.entries(MODES).flatMap(([kind, modes]) => modes.map((mode) => `${kind} ${mode}`)).sort())
  // The moments outside a run, and every enemy after a lost one, the one that ended it too.
  for (let seconds = 0; seconds < 4; seconds += STEP) {
    for (const phase of ['title', 'failed', 'won']) check(wardenPose({ phase, seconds }, lost, tuning).all, `${phase} at ${seconds}`)
    for (const enemy of lost.enemies) {
      for (const struck of [true, false]) {
        const pose = foePose(enemy, lost, tuning, { clock: 5 + seconds, ended: { seconds, struck } })
        checkBoth(pose.plays, pose.arms, `${enemy.id}, ${seconds} s after a lost run`)
      }
    }
  }
  assert.deepEqual([...named].sort(), [...CLIPS].sort(), 'a clip no pose names is dead weight in the pack')
})

test('the arms leave the run for a swing and for a blow, and for nothing else', () => {
  const visit = (state, clock) => {
    const { arms } = wardenPose({ phase: 'running', seconds: clock }, state, tuning)
    const struck = state.runner.safeUntil ? state.step - (state.runner.safeUntil - tuning.mercy) : Infinity
    if (state.swing && state.swing.age < struck) assert.equal(arms[0].clip, strikeOf(state, tuning).clip, `step ${state.step}`)
    else {
      if (struck < 5) assert.ok(arms, 'a blow breaks a swing off')
      if (arms) assert.ok(arms[0].clip === 'Hit_A' && struck < STEPS_PER_SECOND / 2, `step ${state.step}`)
    }
  }
  follow(demo, visit)
  follow(clumsy, visit)
})

test('the warden shows a blow: it glows, flickers and is itself again when nothing guards it any more', () => {
  const state = createState(route)
  const hurtAt = (steps) => { state.step = 500 + steps; return wardenPose({ phase: 'running', seconds: 9 }, state, tuning).hurt }
  assert.equal(hurtAt(0), 0, 'no blow, no glow')
  state.runner.safeUntil = 500 + tuning.mercy
  const glow = Array.from({ length: tuning.mercy + 1 }, (_, steps) => hurtAt(steps))
  assert.ok(glow[0] === 1 && glow.every((v) => v >= 0 && v <= 1) && glow.at(-1) === 0)
  assert.ok(Math.max(...glow.slice(-15)) < 0.3, 'it dies away')
  // The end of a run too: the last blow shows, a won run does not.
  assert.ok(wardenPose({ phase: 'failed', seconds: 0 }, state, tuning).hurt === 1 && wardenPose({ phase: 'failed', seconds: 1 }, state, tuning).hurt === 0)
  assert.equal(wardenPose({ phase: 'won', seconds: 0 }, state, tuning).hurt, 0)
})

test('the same state gives the same pose, and a pose changes nothing', () => {
  const samples = []
  for (const list of [demo, clumsy]) follow(list, (state, clock) => { if (Math.floor(state.step) % 41 === 0) samples.push([JSON.stringify(state), clock]) })
  for (const [text, clock] of samples) {
    const [a, b] = [JSON.parse(text), JSON.parse(text)]
    const pose = (state) => [wardenPose({ phase: 'running', seconds: clock }, state, tuning), state.enemies.map((e) => foePose(e, state, tuning, { clock }))]
    assert.deepEqual(pose(a), pose(b))
    assert.deepEqual(pose(a), pose(a), 'nothing is remembered between two calls')
    assert.equal(JSON.stringify(a), text)
  }
  assert.ok(samples.length > 150)
})

test('eyes: a sleeper has none, an enemy that is up has them, and they go out when it falls and stay out', () => {
  const lit = new Map() // id -> [step, are they lit, the enemy] at each change
  follow(demo, (state, clock) => {
    for (const enemy of state.enemies) {
      const { eyes } = foePose(enemy, state, tuning, { clock })
      if (!enemy.wokeAt && enemy.kind !== 'keeper') assert.equal(eyes, false, `${enemy.id} sleeps`)
      const changes = lit.get(enemy.id) ?? lit.set(enemy.id, []).get(enemy.id)
      if (changes.at(-1)?.[1] !== eyes) changes.push([state.step, eyes, { ...enemy }])
    }
  })
  const fell = new Set()
  for (const [id, changes] of lit) {
    const { kind, felledAt } = changes.at(-1)[2]
    if (!changes[0][1]) { // it was asleep, or just up, when it was first seen
      changes.shift()
      const [step, , { wokeAt }] = changes[0]
      assert.ok(step > wokeAt && step - wokeAt < tuning[`${kind}Rise`], `${id}: they light up while it gets up`)
    } else assert.ok(kind === 'keeper' || changes[0][2].wokeAt < 0, `${id}: only the keeper and one that woke before the run have eyes from the start`)
    assert.deepEqual(changes.map((c) => c[1]), felledAt ? [true, false] : [true], id)
    if (felledAt) { fell.add(kind); assert.ok(changes.at(-1)[0] - felledAt <= STEPS_PER_SECOND / 4, `${id}: out within a quarter of a second`) }
  }
  assert.equal(fell.size, Object.keys(MODES).length, 'one of every kind fell')
})

test('a fallen body is thrown away from the runner and comes down again', () => {
  const state = createState(route)
  for (const enemy of [state.enemies[0], state.enemies.at(-1)]) {
    Object.assign(enemy, { hp: 0, wokeAt: 1, felledAt: 100 })
    let before = { back: 0 }
    for (state.step = 100; state.step < 280; state.step++) {
      const pose = foePose(enemy, state, tuning, { clock: 0 })
      assert.ok(pose.back >= before.back && pose.hop >= 0 && Number.isFinite(pose.aside), `${enemy.id} at step ${state.step}`)
      before = pose
    }
    assert.ok(before.hop < 1e-9, 'it lies on the road')
  }
})

test('the feet follow the road: one cycle of the run clip every STRIDE metres, whatever the clock says', () => {
  const state = createState(route)
  state.step = 100
  const cycle = secondsOf.get('Running_A')
  const at = (distance, seconds) => { state.runner.distance = distance; const { all: [run] } = wardenPose({ phase: 'running', seconds }, state, tuning); assert.equal(run.clip, 'Running_A'); return run.time }
  assert.equal(at(50, 1), at(50, 9), 'a runner in a hit stop has still feet')
  assert.ok(Math.abs(at(50 + STRIDE, 1) - at(50, 1) - cycle) < 0.02, `one stride is ${at(50 + STRIDE, 1) - at(50, 1)} s of a clip of ${cycle} s`)
})

// The clip of an enemy that is only coming on, and how far through its round it is.
const walkAt = (enemy, state) => { const { plays: [{ clip, time }] } = foePose(enemy, state, tuning, { clock: 0 }); return { clip, part: time / secondsOf.get(clip) } }

test('the feet of an enemy follow the road too: as far as it comes, so far its clip goes on, and two of a kind are not in step', () => {
  for (const [id, mode, least, most] of [['husk-1', 'walk', 0.6, 0.85], ['husk-2', 'walk', 0.95, 1.05], ['stalker-1', 'run', 2.8, 3.8], ['keeper', 'open', 1.1, 1.5]]) { // husk-2 shambles: its clip covers 0.99 m
    const [enemy, state] = enemyAt(id, 300, { mode, wokeAt: 1, since: 200 })
    const before = walkAt(enemy, state)
    state.step += 60
    assert.deepEqual(walkAt(enemy, state), before, `${id}: one that is held up has still feet`)
    enemy.distance -= 1
    const metres = 1 / (walkAt(enemy, state).part - before.part)
    assert.ok(metres > least && metres <= most, `${id}: ${metres.toFixed(2)} m a round`)
  }
  const [one, three] = ['husk-1', 'husk-3'].map((id) => walkAt(...enemyAt(id, 300, { mode: 'walk', wokeAt: 1, since: 200 })))
  assert.equal(one.clip, three.clip)
  assert.ok(Math.abs(((three.part - one.part) % 1) - 0.5) < 0.4, 'at least a tenth of a round apart')
})

test('a pose never changes at once under one name: what the actor cannot fade has to be given another `move`', () => {
  const sudden = []
  for (const list of [demo, clumsy]) {
    const last = new Map()
    follow(list, (state, clock) => {
      const poses = [['warden', wardenPose({ phase: 'running', seconds: clock }, state, tuning)], ...state.enemies.map((e) => [e.id, foePose(e, state, tuning, { clock })])]
      for (const [id, { all, plays = all, arms = [], move, over }] of poses) {
        assert.ok(typeof move === 'string' && Number.isFinite(over) && over >= 0 && over <= 0.3, `${id} at step ${state.step}`)
        const weights = new Map([...plays, ...arms].map((p) => [p.clip, p.weight]))
        const before = last.get(id)
        if (before?.move === move) for (const clip of new Set([...weights.keys(), ...before.weights.keys()])) if (Math.abs((weights.get(clip) ?? 0) - (before.weights.get(clip) ?? 0)) > 0.25) sudden.push(`${id}, ${clip} at step ${state.step} in "${move}"`)
        last.set(id, { move, weights })
      }
    })
  }
  assert.deepEqual(sudden.slice(0, 3), [])
})

test('the staff is wholly drawn back before it can strike: the way into a swing is shorter than its wind-up', () => {
  const { over, legs } = wardenPose({ phase: 'running', seconds: 1 }, swingAt(1, 0), tuning)
  assert.ok(over > 0 && over * STEPS_PER_SECOND < windup)
  assert.equal(legs, wardenPose({ phase: 'running', seconds: 1 }, createState(route), tuning).legs, 'and the legs run on through it')
})

// How far a knee is bent in a clip, in radians, at each of its frames: it turns about one axis in all of them.
const kneeOf = (name, side) => {
  const clip = clips.json.animations.find((a) => a.name === name)
  const { sampler } = clip.channels.find(({ target }) => clips.json.nodes[target.node].name === `lowerleg.${side}` && target.path === 'rotation')
  const q = readAccessor(clips, clip.samplers[sampler].output)
  return Array.from({ length: q.length / 4 }, (_, i) => 2 * Math.atan2(q[i * 4], q[i * 4 + 3]))
}
const degrees = (radians) => (radians * 180) / Math.PI
const LEG = [0.2271, 0.1494] // thigh and shin of the rig, in its own units

test('no knee snaps: the clips fold a stretched leg by up to 60 degrees in one frame, and a figure does not', () => {
  const fastest = (bends) => Math.max(...bends.slice(1).map((b, i) => Math.abs(degrees(b - bends[i]))))
  for (const side of ['l', 'r']) {
    const walk = kneeOf('Walking_A', side)
    assert.ok(fastest(walk) > 40, `the clip itself: ${fastest(walk).toFixed(0)}`)
    assert.ok(fastest(walk.map((b) => softKnee(b, LEG).knee)) < 35, `softened: ${fastest(walk.map((b) => softKnee(b, LEG).knee)).toFixed(0)}`)
  }
})

test('a soft knee leaves the foot where it was, but for a hand\'s breadth: same way from the hip, same angle of the sole, and a bent leg is not touched', () => {
  const ankle = (thigh, knee) => [LEG[0] * Math.cos(thigh) + LEG[1] * Math.cos(thigh + knee), LEG[0] * Math.sin(thigh) + LEG[1] * Math.sin(thigh + knee)]
  let last = -1
  for (let bend = 0; bend < 2.6; bend += 0.02) {
    const { thigh, knee, foot } = softKnee(bend, LEG), [a, b] = [ankle(0, bend), ankle(thigh, knee)]
    assert.ok(Math.abs(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])) < 1e-9, 'the way from the hip')
    assert.ok(Math.abs(thigh + knee + foot - bend) < 1e-9, 'the sole')
    const shorter = 1 - Math.hypot(...b) / Math.hypot(...a)
    assert.ok(shorter > -1e-9 && shorter < 0.04, `${(shorter * 100).toFixed(1)}% shorter at ${degrees(bend).toFixed(0)} degrees`)
    if (degrees(bend) > 50) assert.ok(Math.abs(knee - bend) < 1e-9, 'a bent leg')
    assert.ok(knee > last, 'more bend stays more bend'); last = knee
  }
})

test('a leaping enemy walks on until its feet leave the ground: no gliding in a crouch', () => {
  let [on, off] = [0, 0]
  follow(demo, (state, clock) => {
    for (const enemy of state.enemies) {
      if (enemy.kind !== 'husk' || enemy.felledAt) continue
      const { plays: [{ clip, time }], stride, legs } = foePose(enemy, state, tuning, { clock })
      if (clip !== BLOWS.leap.clip) continue
      if (time < LIFT) { on++; assert.ok(stride?.length && legs === 'walk', `${enemy.id} at ${time.toFixed(2)} s of its leap`) } else { off++; assert.equal(stride, undefined) }
    }
  })
  assert.ok(on > 50 && off > 50, `${on} steps on the ground, ${off} in the air`)
})

test('through: a line through points, held at both ends', () => {
  const points = [[0, 1], [2, 5], [6, 3]]
  assert.deepEqual([-1, 0, 1, 2, 4, 6, 9].map((x) => through(points, x)), [1, 1, 3, 5, 4, 3, 3])
})

// ---- On the real skeleton

// Where a point of a joint of the warden is while a clip plays, in the model's space: +Z ahead of
// it, +X to its left. Each joint takes the last key at or before the time.
const warden = asset('warden')
const rotate = ([i, j, k, w], [x, y, z]) => { const [a, b, c] = [2 * (j * z - k * y), 2 * (k * x - i * z), 2 * (i * y - j * x)]; return [x + w * a + j * c - k * b, y + w * b + k * a - i * c, z + w * c + i * b - j * a] }
const numbers = new Map() // the accessors read so far
const read = (index) => numbers.get(index) ?? numbers.set(index, readAccessor(clips, index)).get(index)
function keyOf(clip, joint, path, time) {
  const channel = clip.channels.find(({ target }) => target.path === path && clips.json.nodes[target.node].name === joint)
  if (!channel) return null
  const { input, output } = clip.samplers[channel.sampler]
  const width = path === 'rotation' ? 4 : 3
  const key = Math.max(0, read(input).findLastIndex((t) => t <= time + 1e-4))
  return [...read(output).subarray(key * width, (key + 1) * width)].map((v) => (width === 4 ? v / 32767 : v))
}
function pointOf(clipName, joint, point, time) {
  const clip = clips.json.animations.find(({ name }) => name === clipName)
  const { nodes } = warden.json
  for (let n = nodes.findIndex((node) => node.name === joint); n >= 0; n = nodes.findIndex((node) => node.children?.includes(n))) {
    const { name, translation = [0, 0, 0], rotation = [0, 0, 0, 1], scale = [1, 1, 1] } = nodes[n]
    const move = keyOf(clip, name, 'translation', time) ?? translation
    point = rotate(keyOf(clip, name, 'rotation', time) ?? rotation, point.map((v, i) => v * scale[i])).map((v, i) => v + move[i])
  }
  return point
}

test('the foot that is heard is the foot that comes down: the left one at FOOT_DOWN of the cycle, the right one half a cycle later', () => {
  const height = (side, part) => pointOf('Running_A', `toes.${side}`, [0, 0, 0], (part % 1) * secondsOf.get('Running_A'))[1]
  for (const [side, part] of [['l', FOOT_DOWN], ['r', FOOT_DOWN + 0.5]]) {
    const lowest = Math.min(...Array.from({ length: 40 }, (_, i) => height(side, i / 40)))
    assert.ok(height(side, part - 0.1) - lowest > 0.1, `${side}: still in the air a tenth of a cycle before`)
    assert.ok(height(side, part + 0.05) - lowest < 0.02, `${side}: on the road right after it`)
  }
})

// A state in which swing number `id` is `age` steps old. The finishing one meets the keeper with one hit point left.
const { swingWindup: windup, swingActive: active, swingRecovery: recovery } = tuning
function swingAt(id, age, last = false) {
  const state = createState(route)
  const keeper = state.enemies.find((e) => e.kind === 'keeper')
  state.step = 100 + age
  state.swing = { id, age, struck: false }
  if (last) {
    Object.assign(keeper, { hp: 1, mode: 'open', wokeAt: 1, thrownUntil: 50 })
    state.runner.distance = keeper.distance - tuning.swingReach
  }
  return state
}
const armsOf = (state) => wardenPose({ phase: 'running', seconds: 1 }, state, tuning).arms[0]

test('the strikes take turns by the number of the swing, and the backhand is the slice the other way', () => {
  const taken = Array.from({ length: 2 * STRIKES.length }, (_, i) => strikeOf(swingAt(i + 1, 0), tuning))
  assert.deepEqual(taken, [...STRIKES, ...STRIKES], 'each in its turn, then the first again')
  const way = ({ back, through }) => Math.sign(through - back)
  const [slice, backhand] = STRIKES
  assert.equal(slice.clip, backhand.clip)
  assert.deepEqual([way(slice), way(backhand)], [1, -1])
  assert.ok(!STRIKES.includes(FINISH) && !STRIKES.some((s) => s.clip === FINISH.clip), 'the last one is like no other')
})

for (const strike of [...STRIKES, FINISH]) {
  const last = strike === FINISH
  const id = last ? 1 : STRIKES.indexOf(strike) + 1
  test(`strike ${last ? 'at the last hit point' : id} (${strike.clip}): drawn back on one side, it passes in front of the body while the swing can strike`, () => {
    const plays = Array.from({ length: windup + active + recovery }, (_, age) => armsOf(swingAt(id, age, last)))
    assert.ok(plays.every((p) => p.clip === strike.clip && p.time <= secondsOf.get(strike.clip)))
    const way = Math.sign(strike.leave - strike.back)
    for (let age = 1; age < plays.length; age++) assert.ok((plays[age].time - plays[age - 1].time) * way > 0, `the clip goes on, one way, at age ${age}`)
    const canStrike = (age) => age >= windup && age < windup + active
    assert.ok(Math.abs(plays[windup].time - strike.front) < 1e-9, 'the front of the strike is the first step that can strike')
    assert.ok(plays.every((p, age) => !canStrike(age) || p.weight === 1), 'and the arms are wholly in it')
    assert.ok(plays[0].weight > 0 && plays.at(-1).weight < 0.1, 'it goes back to the run at its end')

    // The staff lies along the hand joint's +Y and its tip is 1.3 units out (STAFF in src/stages/4-characters.js).
    const tips = plays.slice(0, windup + active).map((p) => pointOf(p.clip, 'handslot.r', [0, 1.3, 0], p.time))
    const side = Math.sign(tips[0][0])
    assert.ok(tips.slice(0, windup).every(([left]) => left * side > 0.5), 'the windup keeps it on one side')
    const crossing = tips.findIndex(([left]) => left * side <= 0)
    assert.ok(canStrike(crossing), `the tip comes over to the other side at age ${crossing}`)
    assert.ok(Math.max(tips[crossing][2], tips[crossing - 1][2]) > 1.4, `and ${tips[crossing][2].toFixed(2)} units ahead of the warden`)
  })
}

test('the finish belongs to the swing that begins after the third hit, for the whole of that swing, and to no other', () => {
  const finishes = new Map() // swing id -> how many of its steps were the finish
  const { events } = follow(demo, (state) => { if (state.swing) finishes.set(state.swing.id, (finishes.get(state.swing.id) ?? 0) + Number(finishing(state, tuning))) }).log
  const { swingId } = events.findLast((e) => e.name === 'hit')
  for (const [id, steps] of finishes) assert.equal(steps, id === swingId ? windup + active + recovery : 0, `swing ${id}`)

  // The swing that made the third hit is still on while the keeper has one hit point left.
  const state = swingAt(1, windup + 4, true)
  const keeper = state.enemies.find((e) => e.kind === 'keeper')
  const thrownAt = (step) => { keeper.thrownUntil = step + tuning.knockbackTime; return finishing(state, tuning) }
  const began = state.step - state.swing.age
  assert.deepEqual([thrownAt(began - 1), thrownAt(began), thrownAt(began + windup)], [true, false, false])
  assert.equal(finishing({ ...state, swing: null }, tuning), false)
  Object.assign(keeper, { hp: 0, felledAt: began + windup })
  assert.equal(finishing(state, tuning), true, 'and it stays the finish once the keeper has fallen')
  keeper.felledAt = began - 1
  assert.equal(finishing(state, tuning), false, 'a swing after that is a strike again')
})

test('a swing keeps its strike from its first step to its last', () => {
  // The third hit as early as the shield lets it through, and the next press as soon as the staff is free.
  const early = keeperPresses[2].step - 4
  const list = withSwings(without(demo, ...keeperPresses.slice(2)), early, early + windup + active + recovery)
  const taken = new Map()
  const { events } = follow(list, (state) => { if (state.swing) taken.set(state.swing.id, (taken.get(state.swing.id) ?? new Set()).add(strikeOf(state, tuning).clip)) }).log
  assert.equal(events.filter((e) => e.name === 'hit' && e.targetId === 'keeper').length, 3)
  assert.deepEqual([...taken].filter(([, strikes]) => strikes.size > 1).map(([id, strikes]) => `swing ${id}: ${[...strikes].join(', then ')}`), [])
})

// ---- The enemies

test('a blow lands at the touch, and runs up to it at the speed of the clip', () => {
  const landed = new Set()
  const times = new Map() // id -> the time of its blow after each step, null while there is none
  follow(clumsy, (state, clock, run) => {
    for (const enemy of state.enemies) {
      const names = Object.values(BLOWS).map((blow) => blow.clip)
      const play = foePose(enemy, state, tuning, { clock }).plays.find((p) => names.includes(p.clip))
      times.set(enemy.id, [...(times.get(enemy.id) ?? []), play ?? null])
    }
    const blow = run.log.events.at(-1)
    if (blow.step !== state.step || !['hurt', 'run-failed'].includes(blow.name)) return
    const last = times.get(blow.byId).slice(-11)
    const { lands } = Object.values(BLOWS).find(({ clip }) => clip === last.at(-1).clip)
    assert.ok(Math.abs(last.at(-1).time - lands) <= 2 * STEP, `${blow.byId}: the clip is at ${last.at(-1).time.toFixed(3)} s and lands at ${lands} s`)
    assert.ok(last.at(-1).weight === 1)
    for (let i = 1; i < last.length - 1; i++) assert.ok(Math.abs(last[i].time - last[i - 1].time - STEP) < STEP / 4, `${blow.byId}: ${last[i - 1].time.toFixed(3)} s, then ${last[i].time.toFixed(3)} s`)
    landed.add(blow.cause)
  })
  assert.deepEqual([...landed].sort(), Object.keys(MODES).sort(), 'one of every kind')
  for (const { clip, lands, ends } of Object.values(BLOWS)) assert.ok(lands < ends && ends <= secondsOf.get(clip), clip)
})

// The clip that a viewer sees: the one with the most weight.
const seen = (plays) => plays.reduce((a, b) => (b.weight > a.weight ? b : a)).clip
// One enemy as createState makes it, 30 m ahead of a runner who stands at the start, in a mode since a step.
const enemyAt = (id, step, change = {}) => {
  const state = { ...createState(route, tuning), step }
  const [kind] = id.split('-')
  return [{ ...state.enemies[0], id, kind, distance: 30, offset: 0, line: 0, hp: HIT_POINTS[kind], ...change }, state, tuning]
}
const foe = (id, step, change, ended = null) => foePose(...enemyAt(id, step, change), { clock: step / STEPS_PER_SECOND, ended })

test('each moment shows its own clip: asleep, getting up, walking, a taunt, a stagger, a blow, a fall, a cheer', () => {
  // Husks with an even number lie under the road, the others on it.
  assert.deepEqual(['husk-1', 'husk-2', 'stalker-2', 'archer-2'].map((id) => buried(enemyAt(id, 1)[0])), [false, true, false, false])
  assert.equal(seen(foe('husk-1', 100).plays), 'Skeletons_Inactive_Floor_Pose')
  assert.equal(seen(foe('husk-2', 100).plays), 'Spawn_Ground_Skeletons')
  for (const [id, clip] of [['husk-1', 'Skeletons_Awaken_Floor'], ['husk-2', 'Spawn_Ground_Skeletons'], ['stalker-1', 'Skeletons_Awaken_Floor'], ['archer-1', 'Skeletons_Awaken_Floor']]) {
    const rise = tuning[`${id.split('-')[0]}Rise`]
    const rising = [0.25, 0.75].map((part) => foe(id, 100 + rise * part, { mode: 'rise', wokeAt: 100, since: 100 }).plays)
    assert.deepEqual(rising.map(seen), [clip, clip])
    assert.ok(rising[1][0].time > rising[0][0].time, `${id} gets up as the steps go by`)
  }
  const doing = (id, mode, steps, change) => foe(id, 300, { mode, wokeAt: 100, since: 300 - steps, ...change })
  assert.equal(seen(doing('husk-1', 'walk', 20).plays), 'Walking_A')
  assert.equal(seen(doing('husk-2', 'walk', 20).plays), 'Walking_D_Skeletons')
  assert.equal(seen(doing('stalker-1', 'run', 20).plays), 'Running_C')
  // A jump: its own left is the runner's right.
  assert.equal(seen(doing('stalker-1', 'dodge', tuning.dodgeSteps / 2, { dodged: 1 }).plays), 'Dodge_Left')
  assert.equal(seen(doing('stalker-1', 'dodge', tuning.dodgeSteps / 2, { dodged: -1 }).plays), 'Dodge_Right')
  assert.ok(doing('stalker-1', 'dodge', tuning.dodgeSteps / 2, { dodged: 1 }).hop > 0.5 && doing('stalker-1', 'dodge', tuning.dodgeSteps, { dodged: 1 }).hop < 1e-9, 'off the road and down again')
  // The archer aims, looses, loads again, and turns to the line it aims along.
  assert.equal(seen(doing('archer-1', 'aim', 30).plays), '2H_Ranged_Aiming')
  assert.equal(seen(doing('archer-1', 'reload', 5).plays), '2H_Ranged_Shoot')
  assert.equal(seen(doing('archer-1', 'reload', 40).plays), '2H_Ranged_Reload')
  assert.equal(seen(doing('archer-1', 'wait', 40).plays), 'Idle_Combat')
  assert.deepEqual([-2, 0, 2].map((line) => Math.sign(doing('archer-1', 'aim', 30, { line }).turn)), [-1, 0, 1])
  // The keeper taunts and waits, staggers at a hit, and comes back behind its shield.
  assert.equal(seen(doing('keeper', 'hold', 30, { wokeAt: 270 }).plays), 'Taunt_Longer')
  assert.equal(seen(doing('keeper', 'hold', 200).plays), 'Idle_Combat')
  assert.equal(seen(doing('keeper', 'thrown', 5, { hp: 3 }).plays), 'Hit_B')
  assert.deepEqual(doing('keeper', 'guard', 20, { hp: 2 }).arms.map((p) => [p.clip, p.weight]), [['Blocking', 1]])
  assert.equal(doing('keeper', 'open', 20, { hp: 2 }).arms, undefined)
  assert.equal(seen(foe('husk-1', 300, { mode: 'felled', hp: 0, wokeAt: 100, felledAt: 280 }).plays), 'Death_C_Skeletons')
  // The blow comes only at a runner it can reach.
  const near = { distance: tuning.touchDistance + 1 }
  assert.equal(seen(doing('husk-1', 'lunge', 9, near).plays), BLOWS.leap.clip)
  assert.equal(seen(doing('stalker-1', 'run', 90, near).plays), BLOWS.slash.clip)
  assert.equal(seen(doing('stalker-1', 'run', 90, { ...near, offset: 2 }).plays), 'Running_C')
  // After a loss: the one that struck ends its blow and stands guard, the others stop at once.
  const after = (seconds, struck) => seen(foe('husk-1', 300, { mode: 'lunge', wokeAt: 100, since: 290, ...near }, { seconds, struck }).plays)
  assert.equal(after(0.1, true), BLOWS.leap.clip)
  assert.deepEqual([after(2, true), after(2, false)], ['Idle_Combat', 'Idle_Combat'])
  const { state } = follow(clumsy).record
  assert.equal(seen(wardenPose({ phase: 'failed', seconds: 0.5 }, state, tuning).all), 'Death_A')
  assert.equal(seen(wardenPose({ phase: 'won', seconds: 1 }, state, tuning).all), 'Cheer')
})

test('the keeper\'s shield is seen for as long as the rules hold it up, and is jarred by a swing it stops', () => {
  const unseen = []
  for (const list of [demo, clumsy]) {
    follow(list, (state, clock) => {
      const keeper = state.enemies.find((e) => e.kind === 'keeper')
      if (!guarded(state, keeper) || state.step - keeper.since < STEPS_PER_SECOND / 5) return // it takes a moment to come up
      const [{ clip, weight }] = foePose(keeper, state, tuning, { clock }).arms
      if (weight < 0.5) unseen.push(`${clip} with weight ${weight.toFixed(2)} at ${(keeper.distance - state.runner.distance).toFixed(1)} m with ${keeper.hp} hit points left`)
    })
  }
  assert.deepEqual(unseen.slice(0, 1), [])
})

test('an archer whose bolt ended the run does not strike with its hands', () => {
  const bolts = demo.filter((e) => e.action === 'swing' && e.step > pressFor('husk-10').step && e.step < pressFor('archer-1').step)
  // The runner comes to the archer with one heart left.
  const run = follow(without(demo, ...bolts), (state, clock, { record }) => { if (record.state.step === pressFor('husk-10').step) record.state.runner.hearts = 1 })
  const { cause, byId } = run.log.events.at(-1)
  const { state } = run.record
  const archer = state.enemies.find((e) => e.id === byId)
  assert.deepEqual([cause, archer.kind], ['bolt', 'archer'])
  assert.ok(archer.distance - state.runner.distance > tuning.archerNear)
  for (const seconds of [0, 0.1, 0.2]) assert.ok(!foePose(archer, state, tuning, { clock: 5, ended: { seconds, struck: true } }).plays.some((p) => p.clip === BLOWS.chop.clip), `${seconds} s after the loss`)
})

test('a felled body is thrown towards its own side of the road', () => {
  for (const [offset, side] of [[-2, -1], [0, 1], [2, 1]]) assert.equal(Math.sign(foe('husk-1', 300, { mode: 'felled', hp: 0, wokeAt: 1, felledAt: 280, offset }).aside), side)
})
