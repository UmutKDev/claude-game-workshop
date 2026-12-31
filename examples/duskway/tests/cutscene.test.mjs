// src/cutscene.js on the plan it plays (cutscenes/opening.json): that the plan names what the project has,
// that the scene changes nothing, and that the run goes on from its last picture. How the player leaves it
// is in menu.test.mjs. Whether it is worth its seconds is judged by a person who watches it with sound.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { STEP, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { createCutscene } from '../src/cutscene.js'
import { FIELD_OF_VIEW, followShot, shotFor } from '../src/shot.js'
import { foePose, wardenPose } from '../src/cast/poses.js'
import { readModel } from '../tools/pack-assets.mjs'

const plan = JSON.parse(readFileSync(new URL('../cutscenes/opening.json', import.meta.url), 'utf8'))
const route = createRoute()
const asset = (name) => readModel(fileURLToPath(new URL(`../assets/${name}.glb`, import.meta.url))).json
const make = (leave = () => {}) => createCutscene(plan, { route, tuning, leave })
const ends = (entry) => entry.start + entry.seconds
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-3, `${what}: ${a} and ${b}`)

test('the plan names clips and figures the project has, lasts 6 to 8 seconds, and has one camera at every moment and one line', () => {
  const clips = asset('clips').animations.map((clip) => clip.name)
  const known = ['warden', ...route.enemies.map((enemy) => enemy.id), ...asset('world').nodes.map((node) => node.name)]
  for (const { id, clip } of plan.cues) if (clip) assert.ok(clips.includes(clip), `${id}: no clip named ${clip}`)
  for (const name of [...plan.cast, ...plan.shots.map((shot) => shot.subject)]) assert.ok(known.includes(name), name)
  assert.ok(plan.seconds >= 6 && plan.seconds <= 8)
  plan.shots.forEach((shot, i) => near(shot.start, i ? ends(plan.shots[i - 1]) : 0, shot.id))
  near(ends(plan.shots.at(-1)), plan.seconds, 'the last shot')
  assert.equal(plan.lines.length, 1)
  assert.ok(ends(plan.lines[0]) < plan.seconds)
})

test('the scene moves on by the ticks it is handed, names each sound once, and asks for the run once, at its end', () => {
  for (const tick of [STEP, 1 / 144, 0.1]) {
    let asked = 0
    const scene = make(() => asked++)
    assert.deepEqual([scene.on, scene.seconds], [false, null])
    scene.leave()
    assert.equal(asked, 0, 'there is nothing to leave')
    scene.start()
    const heard = []
    let ticks = 0
    while (!asked && ticks < 2000) { heard.push(...scene.tick(tick)); ticks++ }
    assert.equal(ticks, Math.ceil(plan.seconds / tick - 1e-6))
    assert.deepEqual(heard, plan.cues.filter((cue) => cue.sound).sort((a, b) => a.start - b.start).map((cue) => cue.sound))
    assert.deepEqual(scene.tick(tick), [], 'no sound begins after it has been left')
    scene.leave()
    assert.equal(asked, 1)
    scene.stop()
    assert.equal(scene.on, false)
    scene.start()
    assert.deepEqual([scene.on, scene.seconds], [true, 0], 'from the title it plays again, from its start')
    scene.tick(STEP)
    assert.ok(scene.seconds > 0, 'and it moves')
  }
})

test('the scene shows a copy: the state a run begins with is as it was, and only its cast differs', () => {
  const { state } = createRun(route).record
  const before = JSON.stringify(state)
  const scene = make()
  for (let at = 0; at <= plan.seconds; at += 0.1) {
    const seen = scene.view(at, state)
    assert.deepEqual(seen.enemies.filter((enemy, i) => enemy !== state.enemies[i]).map((enemy) => enemy.id), at > 2.2 ? ['husk-1'] : [])
    assert.deepEqual({ ...seen, runner: state.runner, enemies: state.enemies }, state)
  }
  assert.equal(JSON.stringify(state), before)
})

test('the warden does what each cue says, and the husk gets up over the whole of its cue', () => {
  const scene = make()
  const { state } = createRun(route).record
  for (const cue of plan.cues.filter((one) => one.who === 'warden')) {
    const at = cue.start + cue.seconds / 2
    const { clip, time } = scene.warden(at)
    assert.equal(clip, cue.clip, cue.id)
    near(time, cue.seconds / 2, cue.id)
    assert.equal(wardenPose({ phase: 'scene', seconds: at, scene }, scene.view(at, state), tuning).all[0].clip, cue.clip)
  }
  const rise = plan.cues.find((cue) => cue.who === 'husk-1')
  const up = (part) => { const seen = scene.view(rise.start + rise.seconds * part, state); return seen.step - seen.enemies[0].since }
  near(up(0.5), up(1) / 2, 'half of the way at half of the time')
  assert.ok(up(1) > 0)
})

test('a file that is no plan fails when it is read, not in the middle of the scene', () => {
  for (const file of [{}, { ...plan, cues: undefined }, { ...plan, lines: undefined }, { ...plan, shots: [] }, { ...plan, seconds: undefined }]) assert.throws(() => createCutscene(file, { route, tuning, leave() {} }))
})

test('a frame held upright gets a wider angle', () => {
  const scene = make()
  const angle = (aspect) => shotFor({ runner: { distance: 0, offset: 0 }, phase: 'scene', seconds: 0.1, scene, aspect }).fov
  assert.ok(angle(0.46) > angle(16 / 9) + 10)
  near(angle(16 / 9), plan.shots[0].fov, 'the angle of the plan')
})

test('the run goes on from the last picture: the camera, the warden and the husk stand as the first step finds them', () => {
  const scene = make()
  const run = createRun(route)
  const last = scene.view(plan.seconds, run.view)
  assert.deepEqual(last.runner, run.view.runner)
  const { eye, aim, fov } = shotFor({ runner: last.runner, phase: 'scene', seconds: plan.seconds, scene })
  const follow = followShot(last.runner)
  for (const key of ['distance', 'offset', 'height']) { near(eye[key], follow.eye[key], `eye ${key}`); near(aim[key], follow.aim[key], `aim ${key}`) }
  assert.equal(fov, undefined, 'the angle of the run')

  const husk = (state) => foePose(state.enemies.find((enemy) => enemy.id === 'husk-1'), state, tuning, { clock: 0 }).plays[0]
  const stands = husk(last)
  const { clip, time } = wardenPose({ phase: 'scene', seconds: plan.seconds, scene }, last, tuning).all[0]
  run.restart('test')
  run.tick(STEP)
  assert.equal(run.record.state.step, 1)
  assert.equal(husk(run.view).clip, stands.clip)
  near(husk(run.view).time, stands.time, 'the husk')
  const [idle] = wardenPose({ phase: 'running', seconds: 0 }, run.view, tuning).all
  assert.equal(clip, idle.clip)
  const clips = asset('clips')
  const whole = Math.max(...clips.animations.find((one) => one.name === clip).samplers.map((sampler) => clips.accessors[sampler.input].max[0]))
  near(Math.abs(time / whole - Math.round(time / whole)), 0, 'whole rounds of the clip')
})

// Where a point is in the frame, from -1 to 1 each way: as in shot.test.mjs, with the angle of the shot. The
// first husk stands a few metres into a bend, where this is off by centimetres.
function inFrame({ eye, aim, fov = FIELD_OF_VIEW }, point, aspect) {
  const [ahead, right, up] = ['distance', 'offset', 'height'].map((key) => aim[key] - eye[key])
  const [a, r, u] = ['distance', 'offset', 'height'].map((key) => point[key] - eye[key])
  const flat = Math.hypot(ahead, right)
  const whole = Math.hypot(flat, up)
  const forward = (a * ahead + r * right) / flat
  const depth = (forward * flat + u * up) / whole
  const half = Math.tan((fov * Math.PI) / 360)
  return { depth, x: (r * ahead - a * right) / flat / depth / half / aspect, y: (u * flat - forward * up) / whole / depth / half }
}

test('each shot shows its subject between the two bars, in a wide frame and in a phone held upright', () => {
  const scene = make()
  const { state } = createRun(route).record
  for (const shot of plan.shots) {
    for (const seconds of [shot.start + 0.001, shot.start + shot.seconds / 2, ends(shot) - 0.001]) {
      const seen = scene.view(seconds, state)
      const at = { arch_gate: { distance: -36, offset: 0 }, warden: seen.runner, 'husk-1': seen.enemies[0] }[shot.subject]
      for (const aspect of [16 / 9, 4 / 3, 0.46]) {
        const { x, y, depth } = inFrame(shotFor({ runner: seen.runner, phase: 'scene', seconds, scene, aspect }), { distance: at.distance, offset: at.offset, height: 1.2 }, aspect)
        assert.ok(depth > 2 && Math.abs(x) < 1 && Math.abs(y) < 0.8, `${shot.id} at ${seconds.toFixed(2)} s, ${aspect.toFixed(2)}: ${x.toFixed(2)}, ${y.toFixed(2)}`)
      }
    }
  }
})

test('for a player who asked for less motion each shot stands still', () => {
  const scene = make()
  const shot = (seconds) => shotFor({ runner: { distance: 0, offset: 0 }, phase: 'scene', seconds, scene, calm: true })
  for (const one of plan.shots) assert.deepEqual(shot(one.start + 0.001), shot(ends(one) - 0.001), one.id)
})
