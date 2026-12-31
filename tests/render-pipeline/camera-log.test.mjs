import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apart, compare, cornerOf, judge, project, read, remarks, report, seen } from '../../plugins/render-pipeline/scripts/camera-log.mjs'

const script = fileURLToPath(new URL('../../plugins/render-pipeline/scripts/camera-log.mjs', import.meta.url))
const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`)

// A hero runs 5 m/s along -z, the camera 5 m behind and 2.5 m up, for `seconds`. `bend` may change each frame.
const run = ({ rate = 60, seconds = 6, speed = 5, things = () => [], bend = (f) => f } = {}) => Array.from({ length: seconds * rate }, (_, i) => {
  const t = i / rate
  const z = -speed * t
  return bend({ t, eye: [0, 2.5, z + 5], aim: [0, 1.2, z], fov: 60, aspect: 16 / 9, hero: { at: [0, 0, z], size: [0.7, 1.8, 0.7], yaw: 0 }, things: things(t, z) }, i, t)
})
const box = (id, at, size, more) => ({ id, at, size, yaw: 0, ...more })
const far = [box('hill', [60, 0, -200], [20, 9, 20])] // something to look at, or the run counts as not checked
const said = (frames) => remarks(judge(frames)).join(' | ')

test('a point is placed where the angle says: 45 degrees to the side is the edge of a 90 degree picture', () => {
  const f = { eye: [0, 0, 0], aim: [0, 0, -1], fov: 90, aspect: 1 }
  const p = project(f, [3, 0, -3])
  near(p.x, 1); near(p.y, 0); near(p.depth, 3)
  near(project(f, [0, -2, -4]).y, -0.5)
})

test('height in the picture follows height / (2 x distance x tan(half angle))', () => {
  const frames = run({ bend: (f) => ({ ...f, eye: [0, 0.9, f.hero.at[2] + 4], aim: [0, 0.9, f.hero.at[2]], hero: { ...f.hero, size: [0.01, 1.8, 0.01] } }) })
  near(judge(frames).hero.height[1], 1.8 / (2 * 4 * Math.tan(Math.PI / 6)), 0.002)
})

test('the near corner is further away than the near plane: 0.155 at 0.1, 60 degrees and 16:9', () => near(cornerOf({ near: 0.1, fov: 60, aspect: 16 / 9 }), 0.1545, 0.0005))

test('a steady camera on open ground gets no remark, at any rate', () => {
  for (const rate of [30, 60, 75, 144]) assert.equal(said(run({ rate, things: () => far })), '')
})

test('a hero behind a wall is hidden, for the time the wall is there', () => {
  const frames = run({ things: (t, z) => (t >= 2 && t < 3 ? [box('wall', [0, 0, z + 2.5], [6, 5, 0.3])] : []) })
  assert.equal(seen(frames[150], frames[150].hero, frames[150].things), 0)
  assert.match(said(frames), /out of sight for 1\.00 s from 2\.00 s/)
})

test('a turned box hides what it covers and nothing beside it', () => {
  const [f] = run()
  const plank = (yaw) => box('plank', [0, 0, 2.5], [6, 5, 0.2], { yaw })
  assert.equal(seen(f, f.hero, [plank(0)]), 0)
  assert.equal(seen(f, f.hero, [{ ...plank(Math.PI / 2), at: [2, 0, 2.5] }]), 1)
})

test('the share the engine counted wins over the boxes', () => {
  assert.match(said(run({ bend: (f, i) => ({ ...f, seen: i > 100 && i < 200 ? 0 : 1 }) })), /out of sight for 1\.6/)
})

test('a log that names nothing around the hero says that sight was not checked, empty lists included', () => {
  assert.match(said(run()), /NOT CHECKED/)
  assert.match(said(run({ bend: (f) => ({ ...f, seen: null }) })), /NOT CHECKED/)
  const text = run().map(({ things, ...f }) => JSON.stringify(f)).join('\n')
  const j = judge(read(text))
  assert.equal(j.looked, false)
  assert.match(remarks(j).join(), /NOT CHECKED/)
  assert.match(report([{ name: 'a', frames: read(text), result: j }]), /hero in sight: not checked/)
})

test('one step out of line is a jump, a marked cut and a fast even turn are none', () => {
  const back = (frames) => judge(frames).jumps.map((j) => j.kind)
  assert.deepEqual(back(run({ bend: (f, i) => (i > 100 ? { ...f, eye: [0, 2.5, f.eye[2] + 2] } : f) })), ['out'])
  assert.deepEqual(back(run({ bend: (f, i) => (i > 100 ? { ...f, eye: [0, 2.5, f.eye[2] - 2] } : f) })), ['in'])
  assert.deepEqual(back(run({ bend: (f, i) => (i > 100 ? { ...f, eye: [0, 2.5, f.eye[2] + 2], cut: i === 101 } : f) })), [])
  const round = (f, i) => { const a = i * 0.12; return { ...f, eye: [5 * Math.sin(a), 2.5, f.hero.at[2] + 5 * Math.cos(a)] } }
  assert.deepEqual(back(run({ bend: round })), [])
})

test('moving in at a wall is counted and not remarked', () => {
  const frames = run({ things: () => far, bend: (f, i) => (i > 100 ? { ...f, eye: [0, 2.5, f.eye[2] - 2] } : f) })
  assert.equal(said(frames), '')
  assert.match(report([{ name: 'a', frames, result: judge(frames) }]), /1 of them towards the hero/)
})

test('a camera on the physics step trembles at 75 and 144 frames a second and is steady at 60', () => {
  const stepped = (f, i, t) => { const late = 5 * (t - Math.floor(t * 60 + 1e-6) / 60); return { ...f, eye: [0, 2.5, f.eye[2] + late], aim: [0, 1.2, f.aim[2] + late] } }
  assert.equal(said(run({ rate: 60, bend: stepped, things: () => far })), '')
  for (const rate of [75, 144]) assert.match(said(run({ rate, bend: stepped })), /trembles/)
  // Two seconds of it in a run of a minute are not averaged away.
  assert.match(said(run({ rate: 144, seconds: 60, bend: (f, i, t) => (t > 30 && t < 32 ? stepped(f, i, t) : f) })), /trembles .* second from 30/)
})

test('a view that turns while the hero stands is named, unless a hand turns it', () => {
  const drift = (look) => run({ speed: 0, things: () => far, bend: (f, i, t) => ({ ...f, look, eye: [5 * Math.sin(t / 5), 2.5, 5 * Math.cos(t / 5)] }) })
  assert.match(said(drift(false)), /turns .* while the hero stands/)
  assert.equal(said(drift(true)), '')
})

test('a camera closer to a wall than its near corner is inside it', () => {
  const at = (gap) => run({ things: (t, z) => [box('house', [-2 - gap, 0, z + 5], [4, 5, 4])] })
  assert.match(said(at(0.1)), /inside house in 360 frames/)
  assert.doesNotMatch(said(at(0.3)), /inside/)
  assert.match(said(run({ bend: (f, i) => ({ ...f, inside: i === 9 }) })), /inside reported by the game in 1 frames/)
})

test('sight of an obstacle ends when the hero is there; one that is never met does not count', () => {
  // A wall with a gap opens the view on the obstacle 0.6 s before the hero reaches it.
  const things = (t, z) => [box('rock', [1.2, 0, -20], [1, 1, 1], { must: true }), box('far', [40, 0, -20], [1, 1, 1], { must: true }), ...(t < 3.4 ? [box('bush', [0, 0, z - 1], [30, 9, 0.2])] : [])]
  const { leads } = judge(run({ things }))
  assert.deepEqual(leads.map((l) => l.id), ['rock'])
  near(leads[0].seconds, 0.6, 0.05)
  assert.match(said(run({ things })), /rock is in sight for only 0\.6/)
})

test('a near thing that fills the picture is named with its share and time', () => {
  const frames = run({ things: (t, z) => (t > 1 && t < 3 ? [box('rival', [1, 0, z + 3], [2.6, 2.4, 1])] : []) })
  assert.match(said(frames), /one near thing covers over 35% of the picture for 1\.9/)
  assert.equal(judge(frames).cover.most.id, 'rival')
})

test('a wall beside the way covers what it covers, not the rectangle round it', () => {
  const j = judge(run({ things: () => [box('wall', [-3, 0, -20], [0.3, 6, 100])] }))
  assert.ok(j.cover.most.part > 0.1 && j.cover.most.part < 0.35, `${j.cover.most.part}`)
})

test('the first frame counts by itself: a hero behind a trunk at the start', () => {
  assert.match(said(run({ things: (t) => (t < 0.1 ? [box('trunk', [0, 0, 3], [2, 6, 1])] : []) })), /first frame does not show the hero/)
})

test('the horizon leaves the picture when the camera looks down by more than half its angle', () => {
  const pitch = (down) => judge(run({ bend: (f) => ({ ...f, aim: [f.eye[0], f.eye[1] - Math.tan((down * Math.PI) / 180), f.eye[2] - 1] }) })).horizon
  assert.equal(pitch(29).inPicture, 1)
  assert.equal(pitch(31).inPicture, 0)
  near(pitch(10).middle, 0.653, 0.001)
})

test('two rates of a smoothed camera agree when the smoothing knows the time, and part when it does not', () => {
  const follow = (share) => (rate) => { let z = 0; return run({ rate, bend: (f, i, t) => { z += (f.hero.at[2] - z) * share(1 / rate); return { ...f, eye: [0, 2.5, z + 5], aim: [0, 1.2, z] } } }) }
  const [timed, blind] = [follow((dt) => 1 - Math.exp(-10 * dt)), follow(() => 0.1)]
  const [good, bad] = [compare(timed(144), timed(30)), compare(blind(144), blind(30))]
  assert.ok(good.hero < 1e-6 && good.eye < 0.1 && apart(good) === null, JSON.stringify(good))
  assert.ok(bad.eye > 1, JSON.stringify(bad))
  const runs = [blind(144), blind(30)].map((frames, i) => ({ name: `r${i}`, frames, result: judge(frames) }))
  assert.match(report(runs), /camera depends on the frame rate/)
  assert.doesNotMatch(report([timed(144), timed(30)].map((frames, i) => ({ name: `r${i}`, frames, result: judge(frames) }))), /LOOK: the camera/)
})

test('our own cure is no jump: in at once and out softly, at any rate and after any wall', () => {
  for (const rate of [30, 60, 75, 144]) for (const left of [0.8, 1.5, 3]) {
    let arm = 5
    const frames = run({ rate, things: () => far, bend: (f, i, t) => { const free = t > 2 && t < 4 ? left : 5; arm = free < arm ? free : arm + (free - arm) * (1 - Math.exp(-6 / rate)); return { ...f, eye: [0, 1.2 + arm * 0.26, f.hero.at[2] + arm * 0.966], aim: [0, 1.2, f.hero.at[2]] } } })
    assert.deepEqual(judge(frames).jumps.map((j) => j.kind), ['in'], `${rate} a second, ${left} m left`)
    assert.equal(said(frames), '')
  }
})

test('a leap over several frames is one jump at every rate', () => {
  for (const rate of [30, 60, 144]) {
    const frames = run({ rate, bend: (f, i, t) => ({ ...f, eye: [0, 2.5, f.eye[2] + 3 * Math.min(1, Math.max(0, (t - 2) / 0.08))] }) })
    assert.deepEqual(judge(frames).jumps.map((j) => j.kind), ['out'], `${rate}`)
  }
})

test('a flick of the hand is no jump, a wall during it is', () => {
  const flick = (arm) => run({ things: () => far, bend: (f, i, t) => { const a = Math.min(1, Math.max(0, (t - 2) / 0.1)); return { ...f, look: t > 1.9 && t < 2.3, eye: [arm(t) * Math.sin(a), 1.5, f.hero.at[2] + arm(t) * Math.cos(a)] } } })
  assert.deepEqual(judge(flick(() => 5)).jumps, [])
  assert.deepEqual(judge(flick((t) => (t > 2.05 ? 2 : 5))).jumps.map((j) => j.kind), ['in'])
})

test('a row of posts that push the camera is named although every way out is soft', () => {
  let arm = 5
  const frames = run({ things: () => far, bend: (f, i, t) => { const free = t % 1 < 0.05 ? 2 : 5; arm = free < arm ? free : arm + (free - arm) * (1 - Math.exp(-6 / 60)); return { ...f, eye: [0, 1.5, f.hero.at[2] + arm] } } })
  assert.match(said(frames), /leaps towards the hero \d+ times in 10 s/)
})

test('leaves may hold the camera, a wall may not', () => {
  const at = (more) => said(run({ things: (t, z) => [box('bush', [0, 0, z + 5], [3, 4, 3], more)] }))
  assert.doesNotMatch(at({ soft: true }), /inside/)
  assert.match(at(), /inside bush/)
})

test('an obstacle seen once long ago has to be seen again', () => {
  const things = (t, z) => [box('rock', [1.2, 0, -42], [1, 1, 1], { must: true }), ...((t > 0.5 && t < 8) ? [box('bush', [0, 0, z - 1], [30, 9, 0.2])] : [])]
  near(judge(run({ things, seconds: 10 })).leads[0].seconds, 0.4, 0.05)
})

test('a camera pushed in along a steep look moves in and not sideways', () => {
  const at = (arm, z) => [0, 1.5 + arm * 0.6, z + arm * 0.8]
  const frames = run({ things: () => far, bend: (f, i, t) => ({ ...f, eye: at(t > 2 ? 1.5 : 5, f.hero.at[2]), aim: [0, 1.5, f.hero.at[2]] }) })
  assert.deepEqual(judge(frames).jumps.map((j) => j.kind), ['in'])
})

test('a camera that settles after the hero has stopped does not turn by itself', () => {
  let z = 0
  const frames = run({ things: () => far, seconds: 5, bend: (f, i, t) => { const hero = -5 * Math.min(t, 2); z += (hero - z) * (1 - Math.exp(-8 / 60)); return { ...f, hero: { ...f.hero, at: [0, 0, hero] }, eye: [0, 2.5, z + 5], aim: [0, 1.2, hero] } } })
  assert.equal(said(frames), '')
})

test('a quarter of an hour at 144 frames a second is read', () => {
  const f = run()[0]
  assert.equal(judge(Array.from({ length: 130000 }, (_, i) => ({ ...f, t: i / 144 }))).frames, 130000)
})

test('a hero who runs another way at another rate is named before the camera', () => {
  const runs = [run({ rate: 144 }), run({ rate: 30, speed: 4.5 })].map((frames, i) => ({ name: `r${i}`, frames, result: judge(frames) }))
  assert.match(report(runs), /repair the game step before the camera/)
})

test('a log in centimetres with z up reads like one in metres with y up', () => {
  const plain = run({ things: (t, z) => [box('plank', [1, 0, z + 2.5], [3, 5, 0.2], { yaw: 0.5 })] }).map((f) => ({ ...f, near: 0.1 }))
  const swap = ([x, y, z]) => [x * 100, z * 100, y * 100]
  const other = plain.map((f) => ({ ...f, near: 10, eye: swap(f.eye), aim: swap(f.aim), hero: { ...f.hero, at: swap(f.hero.at), size: swap(f.hero.size) }, things: f.things.map((b) => ({ ...b, at: swap(b.at), size: swap(b.size), yaw: -b.yaw })) }))
  const frames = read([{ up: 'z', metres: 0.01 }, ...other].map((l) => JSON.stringify(l)).join('\n'))
  const [a, b] = [judge(plain), judge(frames)]
  near(a.hero.height[1], b.hero.height[1])
  near(a.cover.most.part, b.cover.most.part)
  assert.equal(a.seen.share, b.seen.share)
  assert.equal(a.inside.length, b.inside.length)
})

test('a broken log is refused with the line and the name', () => {
  const [a, b] = run().map((f) => JSON.stringify(f))
  assert.throws(() => read(`${a}\nno`), /line 2 is not JSON/)
  assert.throws(() => read(`${a}\n${a}`), /line 2: the time does not go on/)
  assert.throws(() => read(`${a}\n${b.replace('"fov":60', '"fov":0')}`), /line 2: "fov"/)
  assert.throws(() => read(`${a}\n${b.replace('"size":[0.7,1.8,0.7]', '"size":[0.7,1.8]')}`), /line 2: "hero"/)
  assert.throws(() => read('{"up":"x"}'), /"up"/)
  assert.throws(() => judge([]), /three frames/)
})

test('the command line prints the report, or JSON, and refuses a wrong call with one line', () => {
  const dir = mkdtempSync(join(tmpdir(), 'camera-log-'))
  try {
    const file = join(dir, 'run-60.jsonl')
    writeFileSync(file, run({ things: () => far }).map((f) => JSON.stringify(f)).join('\n'))
    const start = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })
    const plain = start(file)
    assert.equal(plain.status, 0, plain.stderr)
    assert.match(plain.stdout, /360 frames, 5\.98 s, about 60 a second/)
    assert.match(plain.stdout, /no remark/)
    assert.match(plain.stdout, /Only one frame rate was given/)
    assert.equal(JSON.parse(start(file, '--json').stdout)[0].frames, 360)
    const slow = join(dir, 'slow.jsonl')
    let z = 0
    writeFileSync(slow, run({ rate: 30, bend: (f) => { z += (f.hero.at[2] - z) * 0.1; return { ...f, eye: [0, 2.5, z + 5], aim: [0, 1.2, z] } } }).map((f) => JSON.stringify(f)).join('\n'))
    const second = JSON.parse(start(file, slow, '--json').stdout)[1]
    assert.ok(second.against.eye > 1)
    assert.match(second.remarks.join(), /depends on the frame rate/)
    for (const [args, status] of [[[], 2], [['--what'], 2], [[join(dir, 'none.jsonl')], 1]]) {
      const bad = start(...args)
      assert.equal(bad.status, status)
      assert.equal(bad.stderr.trim().split('\n').length, 1)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
