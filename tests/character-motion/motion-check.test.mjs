import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
import { checkClip, checkLog, clipsOf, drawSheet, figureOf, groundSpeed, poseAt, readLog, readModel, slerp, turned } from '../../plugins/character-motion/scripts/motion-check.mjs'

const script = fileURLToPath(new URL('../../plugins/character-motion/scripts/motion-check.mjs', import.meta.url))
const page = fileURLToPath(new URL('../../plugins/character-motion/skills/figure-motion/references/checking.md', import.meta.url))
const duskway = (name) => fileURLToPath(new URL(`../../examples/duskway/assets/${name}.glb`, import.meta.url))
const has = (list, pattern) => assert.ok(list.some((one) => pattern.test(one)), `${pattern} not in ${JSON.stringify(list, null, 1)}`)
const about = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not within ${by} of ${b}`)
const folder = (t) => { const dir = mkdtempSync(join(tmpdir(), 'motion-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir }
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })

// ---- A figure of a hip and two feet, and clips made of numbers
const around = (axis, degrees) => { const h = (degrees * Math.PI) / 360, q = [0, 0, 0, Math.cos(h)]; q[axis] = Math.sin(h); return q }
function model(clips, { nodes } = {}) {
  const views = [], accessors = [], parts = []
  let size = 0
  const add = (values, type) => { const data = Buffer.from(Float32Array.from(values.flat()).buffer); views.push({ buffer: 0, byteOffset: size, byteLength: data.length }); parts.push(data); size += data.length; return accessors.push({ bufferView: views.length - 1, componentType: 5126, count: values.length, type }) - 1 }
  const list = nodes ?? [{ name: 'root', children: [1] }, { name: 'hips', translation: [0, 1, 0], children: [2, 3, 4] }, { name: 'foot_l', translation: [0.1, -1, 0] }, { name: 'foot_r', translation: [-0.1, -1, 0] }, { name: 'head', translation: [0, 0.8, 0] }]
  const animations = clips.map(({ name, tracks }) => {
    const samplers = [], channels = []
    for (const { node, path, times, values, how } of tracks) { samplers.push({ input: add(times.map((x) => [x]), 'SCALAR'), output: add(values, path === 'rotation' ? 'VEC4' : 'VEC3'), ...(how && { interpolation: how }) }); channels.push({ sampler: samplers.length - 1, target: { node: list.findIndex((n) => n.name === node), path } }) }
    return { name, samplers, channels }
  })
  const json = { asset: { version: '2.0' }, scenes: [{ nodes: [0] }], scene: 0, nodes: list, animations, accessors, bufferViews: views, buffers: [{ byteLength: size, uri: `data:application/octet-stream;base64,${Buffer.concat(parts).toString('base64')}` }] }
  return JSON.stringify(json)
}
const N = 40
const each = (f) => Array.from({ length: N + 1 }, (_, i) => f(i / N))
// One foot over a round: on the ground for the first half, going back evenly, then lifted and brought forward.
const step = (part, stride) => { const p = ((part % 1) + 1) % 1; return p < 0.5 ? [0, stride * (0.5 - 2 * p)] : [0.2 * Math.sin((p - 0.5) * 2 * Math.PI), stride * (2 * (p - 0.5) - 0.5)] }
const walk = ({ name = 'Walk', seconds = 1, stride = 0.6, start = 0, travel = 0, cut = 1 } = {}) => {
  const times = each((u) => start + u * seconds)
  const foot = (side, phase) => ({ node: `foot_${side}`, path: 'translation', times, values: each((u) => { const [up, z] = step(u * cut + phase, stride); return [side === 'l' ? 0.1 : -0.1, -1 + up, z] }) })
  return { name, tracks: [foot('l', 0), foot('r', 0.5), { node: 'hips', path: 'rotation', times, values: each((u) => around(1, 12 * Math.sin(u * cut * 2 * Math.PI))) }, ...(travel ? [{ node: 'root', path: 'translation', times, values: each((u) => [0, 0, u * travel]) }] : [])] }
}
const opened = (t, clips, more) => { const path = join(folder(t), 'figure.gltf'); writeFileSync(path, model(clips, more)); const m = readModel(path); return { path, figure: figureOf(m), clips: clipsOf(m) } }

test('a turn is measured the short way, and slerp runs along it', () => {
  about(turned(around(1, 10), around(1, 55)), 45, 1e-5)
  about(turned(around(1, 10), around(1, 10).map((x) => -x)), 0, 1e-5, 'q and -q are the same turn')
  about(turned(slerp(around(0, 0), around(0, 80), 0.25), around(0, 20)), 0, 1e-5)
})

test('the ground speed of a walk on the spot is the stride of a foot over the time it stands', (t) => {
  const { figure, clips: [clip] } = opened(t, [walk({ stride: 0.6, seconds: 1 })])
  const g = groundSpeed(figure, clip)
  about(g.speed, 1.2, 0.02, 'speed') // 0.6 m in half a second
  about(g.ahead[1], 1, 0.01, 'ahead')
  const c = checkClip(figure, clip, { speed: 2.4 })
  about(c.rate, 2, 0.04, 'rate'); about(c.stepsPerSecond, 4, 0.1, 'steps a second')
  assert.deepEqual(c.faults, [])
  about(checkClip(figure, clip, { scale: 0.5 }).pace, 0.6, 0.01, 'a figure at half the size covers half the ground')
})

test('a clip that carries the figure along has the same speed as one on the spot', (t) => {
  const { figure, clips: [clip] } = opened(t, [walk({ stride: 0.6, travel: 1.2 })])
  about(groundSpeed(figure, clip).speed, 1.2, 0.02)
  about(checkClip(figure, clip).travel, 1.2, 1e-6)
})

test('faults of a clip: it does not close, begins late, moves nothing, or belongs to another figure', (t) => {
  const still = { name: 'Run', tracks: [{ node: 'hips', path: 'rotation', times: [0, 1], values: [around(0, 5), around(0, 5)] }] }
  const wave = { name: 'Wave', tracks: [{ node: 'head', path: 'rotation', times: [0, 1], values: [around(0, 0), around(0, 40)] }] }
  const { figure, clips } = opened(t, [walk({ cut: 0.7 }), walk({ start: 1 / 24 }), still, wave])
  const [cut, late, single, once] = clips.map((clip) => checkClip(figure, clip))
  has(cut.faults, /does not close: hips/)
  has(late.faults, /begins at 0\.042 s/)
  has(single.notes, /nothing moves/)
  assert.deepEqual(once.faults, [], 'a clip that plays once may stay open')
  clips[0].tracks.push({ ...clips[0].tracks[0], node: 'mixamorig:Tail' })
  has(checkClip(figure, clips[0]).faults, /1 joints of the clip are not in the figure: mixamorig:Tail/)
})

test('no speed is claimed where none can be told', (t) => {
  const times = [0, 1], idle = { name: 'Idle', tracks: [{ node: 'head', path: 'rotation', times: [0, 0.5, 1], values: [around(0, 0), around(0, 4), around(0, 0)] }] }
  const { figure, clips } = opened(t, [idle])
  assert.match(groundSpeed(figure, clips[0]).what, /never leaves the ground/)
  const cones = opened(t, [{ name: 'Walk', tracks: [{ node: 'body', path: 'translation', times, values: [[0, 0, 0], [0, 0.1, 0]] }] }], { nodes: [{ name: 'body', children: [1] }, { name: 'hat' }] })
  assert.match(groundSpeed(cones.figure, cones.clips[0]).what, /no two joints/)
  has(checkClip(cones.figure, cones.clips[0]).notes, /its speed cannot be told/)
})

test('a foot that touches only with a creeping tip gives no speed, although it goes back evenly', (t) => {
  const tip = (part) => { const p = part % 1; return p < 0.3 ? [0, -0.2 - p / 3] : [0.2, p < 0.65 ? -0.3 + ((p - 0.3) / 0.35) * 0.6 : 0.3 - ((p - 0.65) / 0.35) * 0.5] }
  const creep = walk(); for (const [k, phase] of [[0, 0], [1, 0.5]]) creep.tracks[k].values = each((u) => { const [up, z] = tip(u + phase); return [k ? -0.1 : 0.1, -1 + up, z] })
  const { figure, clips: [clip] } = opened(t, [creep])
  assert.match(groundSpeed(figure, clip).what, /only at the end of a step/)
})

test('the speed is that of a sole that lies flat, not that of the toe that pushes off and dips under the ground', (t) => {
  // Half a round flat on the ground at 1.2 m/s, then a push off the toe at 2 m/s, 4 cm under the ground, then through the air
  const at = (part) => { const p = part % 1; return p < 0.5 ? [0.08, 0.3 - 1.2 * p, 0] : p < 0.6 ? [0.1, -0.3 - 2 * (p - 0.5), 30] : [0.3, -0.5 + 2 * (p - 0.6), 30 * (1 - (p - 0.6) / 0.4)] }
  const times = each((u) => u), foot = (side, phase) => [{ node: `foot_${side}`, path: 'translation', times, values: each((u) => { const [y, z] = at(u + phase); return [side === 'l' ? 0.1 : -0.1, y - 1, z] }) }, { node: `foot_${side}`, path: 'rotation', times, values: each((u) => around(0, at(u + phase)[2])) }]
  const nodes = [{ name: 'root', children: [1] }, { name: 'hips', translation: [0, 1, 0], children: [2, 3, 4] }, { name: 'foot_l', translation: [0.1, -0.92, 0], children: [5] }, { name: 'foot_r', translation: [-0.1, -0.92, 0], children: [6] }, { name: 'head', translation: [0, 0.8, 0] }, { name: 'toe_l', translation: [0, -0.08, 0.15] }, { name: 'toe_r', translation: [0, -0.08, 0.15] }]
  const { figure, clips: [clip] } = opened(t, [{ name: 'Walk', tracks: [...foot('l', 0), ...foot('r', 0.5)] }], { nodes })
  about(groundSpeed(figure, clip).speed, 1.2, 0.03, 'speed')
})

test('a walk to the side is named as one, with the speed of its feet', (t) => {
  const side = walk({ stride: 0.6 }); for (const k of [0, 1]) side.tracks[k].values = side.tracks[k].values.map(([x, y, z]) => [x + z, y, 0])
  const toes = [{ name: 'root', children: [1] }, { name: 'hips', translation: [0, 1, 0], children: [2, 3, 4] }, { name: 'foot_l', translation: [0.1, -1, 0], children: [5] }, { name: 'foot_r', translation: [-0.1, -1, 0], children: [6] }, { name: 'head', translation: [0, 0.8, 0] }, { name: 'toe_l', translation: [0, 0, 0.15] }, { name: 'toe_r', translation: [0, 0, 0.15] }]
  const { figure, clips: [clip] } = opened(t, [side], { nodes: toes }), c = checkClip(figure, clip)
  about(c.pace, 1.2, 0.05); has(c.notes, /goes about 90 degrees to the left/)
})

test('steps and curves between keys are read as the format says', (t) => {
  const { figure, clips } = opened(t, [
    { name: 'Step', tracks: [{ node: 'head', path: 'translation', times: [0, 1], values: [[0, 0, 0], [0, 1, 0]], how: 'STEP' }] },
    { name: 'Curve', tracks: [{ node: 'head', path: 'translation', times: [0, 2], values: [[0, 0, 0], [0, 0, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, 0]], how: 'CUBICSPLINE' }] },
  ])
  const high = (clip, time) => poseAt(figure, clip, time).local[4].t[1]
  assert.deepEqual([high(clips[0], 0.9), high(clips[0], 1)], [0, 1])
  // Hermite with span 2, start 0 leaving at 1 a second, end 1 arriving at 1 a second: at the middle 0.5 + (2 / 8) * (1 - 1)
  about(high(clips[1], 1), 0.5, 1e-6); about(high(clips[1], 0.5), 0.25 * 0.625 + 0.140625 * 2 - 0.046875 * 2, 1e-6)
})

test('a sheet is a PNG with one cell for each frame, and the marks run back at the speed of the body', (t) => {
  const { figure, clips: [clip] } = opened(t, [walk()])
  const { png, across, down, mark } = drawSheet(figure, clip, { speed: 1.2, frames: 8 })
  assert.deepEqual([across, down], [1920, 680])
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [across, down])
  const size = png.readUInt32BE(33), rows = inflateSync(png.subarray(41, 41 + size))
  assert.equal(rows.length, (across * 3 + 1) * down)
  const red = (cell) => { const y = 340 - 62 + 12, out = []; for (let x = cell * 320; x < (cell + 1) * 320; x++) { const i = y * (across * 3 + 1) + 1 + x * 3; if (rows[i] === 200 && rows[i + 1] === 30) out.push(x - cell * 320) } return out }
  const metre = (340 * 0.62) / 1.8, gap = red(0)[0] - red(1)[0] // 1.8 m from the feet to the head
  about(gap, 1.2 * (1 / 8) * metre, 1.5, 'the long mark moves by speed times time'); assert.ok(mark > 0)
})

test('a body that is seen from its edge is drawn by its bones, not left out', (t) => {
  const { figure, clips: [clip] } = opened(t, [walk()])
  const { png } = drawSheet({ ...figure, points: [[], [], []], triangles: [[0, 1, 2]] }, clip, { frames: 1 }) // a body, and nothing of it to be seen
  const rows = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33))), width = png.readUInt32BE(16) * 3 + 1
  let coloured = 0
  rows.forEach((v, i) => { const x = i % width; if (x && x % 3 === 1 && rows[i + 2] - v > 40) coloured++ })
  assert.ok(coloured > 200, `${coloured} blue points of a left limb`)
})

test('the packed characters of Duskway are read, and their clips get the speed that was measured on their soles', () => {
  const figure = figureOf(readModel(duskway('husk'))), clips = clipsOf(readModel(duskway('clips')))
  assert.equal(clips.length, 30)
  const one = (name) => checkClip(figure, clips.find((clip) => clip.name === name), { scale: 0.84, speed: 1.4 })
  // Drawn at these speeds a flat foot stays at its mark on the sheet. The runs touch with their toes alone.
  about(one('Walking_A').pace, 0.62, 0.03); about(one('Walking_A').rate, 2.25, 0.1)
  about(one('Walking_D_Skeletons').pace, 0.62, 0.03, 'a shamble, whose dragged foot is not read')
  about(one('Running_A').pace, 4.44, 0.1)
  for (const { faults } of clips.map((clip) => checkClip(figure, clip))) assert.deepEqual(faults, [])
})

// ---- The log. A figure of a hip, two toes and four more joints that walks along z at `speed`, its feet at `feet` metres a second.
const joints = ['hips', 'toe_l', 'toe_r', 'arm_l', 'arm_r', 'spine', 'head']
function log({ who = 'hero', steps = 240, speed = 1.2, feet = speed, state = () => 'walk', pose = (i) => 20 * Math.sin((i * 2 * Math.PI) / 60), extra = {} } = {}) {
  return Array.from({ length: steps }, (_, i) => {
    const z = (speed * i) / 60, foot = (phase) => { const [up, at] = step(i / 60 + phase, feet / 2); return [0, 0.02 + up, z + at] }
    const place = { hips: [0, 1, z], toe_l: foot(0), toe_r: foot(0.5), arm_l: [0, 1.4, z], arm_r: [0, 1.4, z], spine: [0, 1.2, z], head: [0, 1.7, z] }
    return { step: i, who, state: state(i), ...extra, joints: Object.fromEntries(joints.map((j) => [j, [...place[j], ...around(0, pose(i, j))]])) }
  })
}

test('a sound walk has no fault, and its feet hold the ground', () => {
  const { faults, slides } = checkLog(log())
  assert.deepEqual(faults, [])
  assert.ok(slides[0].footfalls >= 6 && slides[0].middle < 0.01, JSON.stringify(slides))
})

test('a body that is faster than its feet slides by the difference over one footfall', () => {
  const { faults, slides: [s] } = checkLog(log({ speed: 1.2, feet: 0.8 }))
  about(s.middle, 0.4 * 0.5, 0.03, 'slide') // 0.4 m/s for the half second the toe is down
  has(faults, /hero, walk: a foot on the ground slides/)
  assert.deepEqual(checkLog(log({ speed: 1.2, feet: 0.8 }), { slide: 0.3 }).faults, [])
})

test('a jump is told by its place: at a change of state and shortly after it a fault, inside a state a note unless it is large, and meant when it is named', () => {
  const state = (i) => (i < 100 ? 'walk' : 'attack'), jumpAt = (k, by = 60) => (i) => 5 * Math.sin((i * 2 * Math.PI) / 60) + (i >= k ? by : 0)
  has(checkLog(log({ state, pose: jumpAt(100) })).faults, /hero, walk -> attack: 1 jump, the largest (59|60|61) degrees/)
  has(checkLog(log({ state, pose: jumpAt(110, 30) })).faults, /hero, walk -> attack, a moment later: 1 jump, .*ends too early/)
  has(checkLog(log({ state, pose: jumpAt(150) })).faults, /inside attack: 1 jump.*--meant "attack"/)
  assert.deepEqual(checkLog(log({ state, pose: jumpAt(150) }), { meant: ['attack'] }).faults, [])
  const inside = checkLog(log({ state, pose: jumpAt(150, 30) }))
  assert.deepEqual(inside.faults, []); has(inside.notes, /inside attack: 1 jump/)
  const named = checkLog(log({ state, pose: jumpAt(100) }), { meant: ['walk -> attack'] })
  assert.deepEqual(named.faults, []); has(named.notes, /Meant/)
})

test('a fast blow over several steps is no jump', () => {
  const pose = (i) => (i < 100 ? 0 : Math.min(120, (i - 100) * 24))
  assert.deepEqual(checkLog(log({ speed: 0, pose })).faults, [])
})

test('one step in a foreign pose is an odd frame, and one arm that swings there and back is not', () => {
  has(checkLog(log({ pose: (i) => (i === 120 ? 80 : 0) })).faults, /1 odd frame, .*hero step 120/)
  assert.ok(!checkLog(log({ pose: (i, j) => (i === 120 && j === 'arm_l' ? 80 : 0) })).faults.some((f) => /odd/.test(f)))
})

test('a pose that stands still while the body goes on is a fault, a figure that stands is a note', () => {
  has(checkLog(log({ pose: (i) => (i < 100 ? 20 * Math.sin(i / 5) : 0) })).faults, /the pose stands still in "walk" while the body moves/)
  const standing = checkLog(log({ speed: 0, feet: 0, pose: () => 0 }))
  assert.deepEqual(standing.faults, []); has(standing.notes, /stands like a statue for 4\.0 s/)
})

test('a body that is thrown does not count as sliding feet', () => {
  const thrown = log({ steps: 40, speed: 9, state: () => 'thrown' }).map((line) => ({ ...line, joints: { ...line.joints, toe_l: [0, 0.02, line.joints.hips[2], 0, 0, 0, 1], toe_r: [0, 0.02, line.joints.hips[2], 0, 0, 0, 1] } }))
  const { faults, notes } = checkLog(thrown)
  assert.ok(!faults.some((f) => /slides/.test(f)), faults.join('\n')); has(notes, /feet stay on the ground while the body goes/)
})

test('figures of one kind that move as one are named, and a shift of the start ends it', () => {
  const late = (who, by) => log({ who, pose: (i) => 20 * Math.sin(((i + by) * 2 * Math.PI) / 60) })
  has(checkLog([...late('imp-1', 0), ...late('imp-2', 0)]).notes, /imp-1, imp-2 move as one for 4\.0 s/)
  assert.ok(!checkLog([...late('imp-1', 0), ...late('imp-2', 17)]).notes.some((n) => /as one/.test(n)))
})

test('the weapon is measured to the nearest joint of the one who is hit, in the step of the blow and round it', () => {
  const target = log({ who: 'imp-1', speed: 0, feet: 0 }), hero = log({ who: 'hero', speed: 0, feet: 0 }).map((line, i) => ({ ...line, weapon: [[2, 1, 0], [Math.max(0.1, 1 - (i - 100) * 0.3), 1, 0]], ...(i === 100 && { hit: 'imp-1' }) }))
  const { blows: [blow] } = checkLog([...hero, ...target])
  about(blow.now, 1, 0.01); about(blow.best, 0.1, 0.01); assert.equal(blow.later, 3)
})

test('the example log of the page is read as it stands there', () => {
  const example = /```json\n([\s\S]*?)```/.exec(readFileSync(page, 'utf8'))[1]
  assert.ok(readLog(example).length >= 1)
})

test('command line: exit codes and messages', (t) => {
  const dir = folder(t), file = join(dir, 'f.gltf'), poses = join(dir, 'log.jsonl')
  writeFileSync(file, model([walk(), walk({ name: 'Run', cut: 0.7 })]))
  const write = (lines) => writeFileSync(poses, lines.map((line) => JSON.stringify(line)).join('\n'))
  assert.equal(run('clips', file, '--clip', 'Walk', '--speed', '1.2').status, 0)
  const both = run('clips', file); assert.equal(both.status, 1); assert.match(both.stdout, /fault: does not close/)
  const drawn = run('sheet', file, 'Walk', join(dir, 'walk.png'), '--speed', '1.2'); assert.equal(drawn.status, 0, drawn.stderr); assert.match(drawn.stdout, /12 frames of Walk/)
  assert.match(run('sheet', file, 'Jump', join(dir, 'x.png')).stderr, /There are: Walk, Run/)
  write(log()); assert.equal(run('poses', poses).status, 0)
  write(log({ feet: 0.4 })); assert.equal(run('poses', poses).status, 1)
  writeFileSync(poses, '{"step":1,"who":"a","joints":{"hips":[0,0,0]}}'); assert.match(run('poses', poses).stderr, /joint hips needs seven numbers/)
  for (const args of [[], ['clips'], ['clips', file, '--foo', '1'], ['poses', poses, '--fps', 'x'], ['sheet', file, 'Walk']]) assert.equal(run(...args).status, 2, args.join(' '))
  assert.match(run('clips', join(dir, 'none.glb')).stderr, /cannot be read/)
  assert.match(run('clips', duskway('clips')).stderr, /clips and no skeleton: name a figure with --body/)
})
