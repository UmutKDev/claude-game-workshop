#!/usr/bin/env node
// Finds what is technically wrong with a movement, without an engine.
// `clips` reads the clips of a .glb or .gltf: length, first key, whether a loop closes, how far the root travels and how
// fast the ground has to go by under the feet. `poses` reads a log of the running game: feet that slide, joints that jump
// in one step, a pose that stands still while the body moves on, figures that move as one, the weapon at the blow.
// `sheet` draws the frames of one clip side by side, with marks on the ground, as a PNG.
// The log and what each number means: skills/figure-motion/references/checking.md.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const USAGE = `usage: node motion-check.mjs clips <file.glb> [--body <figure.glb>] [--clip <name>] [--speed <m/s>] [--scale <in the game, 1>]
       node motion-check.mjs sheet <file.glb> <clip> <out.png> [--body <figure.glb>] [--speed <m/s>] [--scale <1>] [--frames <12>] [--from <s>] [--to <s>]
       node motion-check.mjs poses <log.jsonl> [--fps <steps a second, 60>] [--slide <allowed for one footfall in m, 0.05>] [--meant "<state> -> <state>"]
--body names the figure when the clips lie in a file of their own: joints are matched by name.
--meant names changes of state that are sudden on purpose, such as "windup -> strike", or states with a blow in them, with commas between.`
const TURN = 15 // degrees a joint may turn in one step before it is looked at, and
const TIMES = 3 // how many times what it turns in the steps before and after makes it a jump: a fast blow is fast for several steps
const FLASH = 30 // degrees there and back: one odd frame
const CLOSED = 5 // degrees between the last and the first pose of a loop. Real loops of one pack closed within 1; deaths, dodges and spawns stayed open by 64 or more
const FLAT = 0.1 // share of all steps in which a sole has to lie flat before the others are left out: walks of one pack have 26 to 30 percent, runs 2 to 3
const FAR = 45 // degrees in one step that no walk or idle has, whatever its speed
const LATE = 0.25 // seconds after a change of state in which a jump still belongs to the change: that is where a broken blend ends
const SOON = ', a moment later'
const NEAR = 0.015 // of the figure's height: a foot this near its lowest point is on the ground
const STILL = 0.01 // degrees: less than this is no movement
const LOOPS = /walk|run|jog|sprint|idle|loop|cycle|crawl|swim|fly/i
const FOOT = /foot|toe|ankle|paw|hoof/i
const HELPER = /ik|ctrl|control|pole|target/i // joints that steer the authoring rig and carry nothing
const LEFT = /left|(^|[^a-z])l([^a-z]|$)/i
const RIGHT = /right|(^|[^a-z])r([^a-z]|$)/i

const fail = (message, exitCode = 1) => Object.assign(new Error(message), { exitCode })
const deg = (r) => (r * 180) / Math.PI
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
const unit = (q) => { const l = Math.hypot(...q) || 1; return q.map((x) => x / l) }
export const turned = (a, b) => deg(2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))))
export function slerp(a, b, t) {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
  const to = d < 0 ? b.map((x) => -x) : b
  const angle = Math.acos(Math.min(1, Math.abs(d)))
  if (angle < 1e-4) return unit(lerp(a, to, t))
  return a.map((x, i) => (x * Math.sin((1 - t) * angle) + to[i] * Math.sin(t * angle)) / Math.sin(angle))
}

// ---- 4 by 4 matrices, column by column as glTF writes them
const compose = ([x, y, z], [i, j, k, w], [a, b, c]) => [
  (1 - 2 * (j * j + k * k)) * a, 2 * (i * j + k * w) * a, 2 * (i * k - j * w) * a, 0,
  2 * (i * j - k * w) * b, (1 - 2 * (i * i + k * k)) * b, 2 * (j * k + i * w) * b, 0,
  2 * (i * k + j * w) * c, 2 * (j * k - i * w) * c, (1 - 2 * (i * i + j * j)) * c, 0, x, y, z, 1]
const times = (a, b) => { const o = Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o }
const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]

// ---- The file
const ARRAYS = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 1], 5126: [Float32Array, 1] }
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }

// { json, bin } of a .glb, or of a .gltf with one buffer beside it or inside it.
export function readModel(path) {
  let file
  try { file = readFileSync(path) } catch { throw fail(`${path} cannot be read`) }
  let json, bin
  if (file.length > 20 && file.readUInt32LE(0) === 0x46546c67) {
    const size = file.readUInt32LE(12)
    json = JSON.parse(file.subarray(20, 20 + size).toString('utf8'))
    bin = file.subarray(20 + size + 8)
  } else {
    try { json = JSON.parse(file.toString('utf8')) } catch { throw fail(`${path} is no .glb and no .gltf file`) }
    if (json.buffers?.length !== 1) throw fail(`${path} has ${json.buffers?.length ?? 0} buffers, and this reads files with one`)
    const { uri = '' } = json.buffers[0]
    bin = uri.startsWith('data:') ? Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64') : readFileSync(join(dirname(path), decodeURIComponent(uri)))
  }
  const packed = (json.extensionsRequired ?? []).filter((name) => /meshopt|draco/i.test(name))
  if (packed.length) throw fail(`${path} is packed with ${packed.join(', ')}. Check the file from before the packing, or unpack a copy`)
  return { path, json, bin }
}

export function readAccessor({ json, bin, path }, index) {
  const a = json.accessors[index]
  if (a.sparse) throw fail(`${path} has sparse accessors, which this does not read`)
  const [Type, full] = ARRAYS[a.componentType], width = WIDTH[a.type], bytes = Type.BYTES_PER_ELEMENT
  const out = new Float64Array(a.count * width)
  const view = json.bufferViews[a.bufferView]
  if (!view) return out
  const start = bin.byteOffset + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = view.byteStride ?? width * bytes
  for (let i = 0; i < a.count; i++) {
    const at = start + i * stride
    const row = new Type(bin.buffer.slice(at, at + width * bytes))
    for (let k = 0; k < width; k++) out[i * width + k] = a.normalized && full > 1 ? Math.max(-1, row[k] / full) : row[k]
  }
  return out
}

// The figure: its nodes, parents before children, and the vertices that hang on joints.
export function figureOf(model) {
  const { nodes = [], skins = [], meshes = [] } = model.json
  const parent = Array(nodes.length).fill(-1)
  nodes.forEach((node, i) => node.children?.forEach((child) => { parent[child] = i }))
  const order = []
  const visit = (i) => { order.push(i); nodes[i].children?.forEach(visit) }
  nodes.forEach((_, i) => { if (parent[i] < 0) visit(i) })
  const rest = nodes.map((n) => ({ name: n.name ?? '', matrix: n.matrix, t: n.translation ?? [0, 0, 0], r: n.rotation ?? [0, 0, 0, 1], s: n.scale ?? [1, 1, 1] }))
  const points = [], triangles = []
  let extra = false
  for (const node of nodes) {
    if (node.mesh === undefined || node.skin === undefined) continue
    const { joints, inverseBindMatrices } = skins[node.skin]
    const inverse = inverseBindMatrices === undefined ? null : readAccessor(model, inverseBindMatrices)
    for (const { attributes: a, indices, mode = 4 } of meshes[node.mesh].primitives) {
      if (a.JOINTS_0 === undefined || mode !== 4) continue
      extra ||= a.JOINTS_1 !== undefined
      const [P, J, W] = [a.POSITION, a.JOINTS_0, a.WEIGHTS_0].map((i) => readAccessor(model, i)), base = points.length
      for (let v = 0; v < P.length / 3; v++) {
        const at = P.slice(v * 3, v * 3 + 3), sum = W[v * 4] + W[v * 4 + 1] + W[v * 4 + 2] + W[v * 4 + 3] || 1, on = []
        for (let k = 0; k < 4; k++) if (W[v * 4 + k] > 0) { const slot = J[v * 4 + k]; on.push({ joint: joints[slot], weight: W[v * 4 + k] / sum, p: inverse ? apply(inverse.subarray(slot * 16, slot * 16 + 16), at) : [...at] }) }
        points.push(on.sort((x, y) => y.weight - x.weight))
      }
      const list = indices === undefined ? points.slice(base).map((_, i) => i) : readAccessor(model, indices)
      for (let i = 0; i + 2 < list.length; i += 3) triangles.push([base + list[i], base + list[i + 1], base + list[i + 2]])
    }
  }
  const joints = new Set(skins.flatMap((skin) => skin.joints))
  return { rest, parent, order, points, triangles, joints, extra }
}

// name -> { name, first, last, keys, tracks: [{ node: its name, path, times, values, how }] }
export function clipsOf(model) {
  return (model.json.animations ?? []).map((animation, i) => {
    const tracks = animation.channels.filter(({ target }) => target.node !== undefined && target.path !== 'weights').map(({ sampler, target }) => {
      const s = animation.samplers[sampler]
      return { node: model.json.nodes[target.node].name ?? '', path: target.path, times: readAccessor(model, s.input), values: readAccessor(model, s.output), how: s.interpolation ?? 'LINEAR' }
    })
    const ends = tracks.flatMap(({ times }) => [times[0], times.at(-1)])
    return { name: animation.name ?? `clip ${i}`, tracks, first: ends.length ? Math.min(...ends) : 0, last: ends.length ? Math.max(...ends) : 0, keys: Math.max(0, ...tracks.map(({ times }) => times.length)) }
  })
}

function sample({ times: t, values, path, how }, time) {
  const width = path === 'rotation' ? 4 : 3, cubic = how === 'CUBICSPLINE'
  const at = (k, part = 1) => { const from = (cubic ? k * 3 + part : k) * width; return [...values.subarray(from, from + width)] }
  let [low, high] = [0, t.length]
  while (low < high) { const mid = (low + high) >> 1; if (t[mid] <= time) low = mid + 1; else high = mid }
  const clean = (v) => (width === 4 ? unit(v) : v)
  if (low === 0) return clean(at(0))
  if (low === t.length || how === 'STEP') return clean(at(low - 1))
  const span = t[low] - t[low - 1], f = (time - t[low - 1]) / span
  if (!cubic) return width === 4 ? slerp(clean(at(low - 1)), clean(at(low)), f) : lerp(at(low - 1), at(low), f)
  const [p0, m0, p1, m1] = [at(low - 1), at(low - 1, 2), at(low), at(low, 0)], [f2, f3] = [f * f, f * f * f]
  return clean(p0.map((x, i) => (2 * f3 - 3 * f2 + 1) * x + (f3 - 2 * f2 + f) * span * m0[i] + (3 * f2 - 2 * f3) * p1[i] + (f3 - f2) * span * m1[i]))
}

// { local, world } of every node while the clip plays, or at rest without one.
export function poseAt(figure, clip, time) {
  const local = figure.rest.map((n) => ({ ...n }))
  if (clip) {
    clip.byNode ??= new Map()
    if (clip.figure !== figure) { clip.figure = figure; clip.byNode = new Map(clip.tracks.map((track) => [track, figure.rest.findIndex(({ name }) => name === track.node)])) }
    for (const [track, node] of clip.byNode) if (node >= 0) { local[node][{ translation: 't', rotation: 'r', scale: 's' }[track.path]] = sample(track, time); local[node].matrix = undefined }
  }
  const world = []
  for (const i of figure.order) { const m = local[i].matrix ?? compose(local[i].t, local[i].r, local[i].s); world[i] = figure.parent[i] < 0 ? m : times(world[figure.parent[i]], m) }
  return { local, world }
}
// The skeleton of the figure, or an error that says what is missing: some packs keep clips apart from bodies.
function skeleton(clips, body) {
  const figure = figureOf(body)
  if (!figure.parent.some((p) => p >= 0)) throw fail(`${body.path} holds clips and no skeleton: name a figure with --body`)
  if (!clips.some(({ tracks }) => tracks.some(({ node }) => figure.rest.some(({ name }) => name === node)))) throw fail(`no clip moves a joint of ${body.path}`)
  return figure
}
const skinned = (on, world) => { const o = [0, 0, 0]; for (const { joint, weight, p } of on) { const q = apply(world[joint], p); for (let k = 0; k < 3; k++) o[k] += q[k] * weight } return o }
const height = (figure) => { const { world } = poseAt(figure); const ys = figure.points.length ? figure.points.map((on) => skinned(on, world)[1]) : [...(figure.joints.size ? figure.joints : figure.order)].map((i) => world[i][13]); return Math.max(...ys) - Math.min(...ys) || 1 }

// Each foot as the points that can touch the ground: the lowest fifth of what hangs on it, or its joints in a file without a body.
export function feetOf(figure) {
  const isFoot = (i) => i >= 0 && FOOT.test(figure.rest[i].name) && !HELPER.test(figure.rest[i].name)
  const under = (i, top) => { for (let k = i; k >= 0; k = figure.parent[k]) if (k === top) return true; return false }
  const inside = (i) => { for (let k = figure.parent[i]; k >= 0; k = figure.parent[k]) if (isFoot(k)) return true; return false }
  const { world } = poseAt(figure)
  return figure.order.filter((i) => isFoot(i) && !inside(i)).map((top) => {
    const own = figure.points.filter(([strongest]) => strongest && under(strongest.joint, top)).map((on) => ({ on, y: skinned(on, world)[1] }))
    const ys = own.map(({ y }) => y), limit = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * 0.2
    const sole = own.filter(({ y }) => y <= limit).map(({ on }) => (w) => skinned(on, w))
    const joints = figure.order.filter((i) => under(i, top) && !HELPER.test(figure.rest[i].name)).map((i) => (w) => [w[i][12], w[i][13], w[i][14]])
    // Which way it points: from the ankle to the middle of what hangs on it
    const all = (own.length ? own.map(({ on }) => skinned(on, world)) : joints.map((at) => at(world))), toe = [0, 2].map((k) => all.reduce((s, q) => s + q[k], 0) / all.length - world[top][12 + k])
    return { name: figure.rest[top].name, points: sole.length ? sole : joints, toe }
  })
}

// How fast the ground goes by under a clip, in metres a second, and which way the figure looks to go. null: this is no walk.
// what: why nothing could be measured.
export function groundSpeed(figure, clip, { size = height(figure) } = {}) {
  const feet = feetOf(figure), long = clip.last - clip.first
  if (feet.length < 2) return { what: 'no two joints are named foot, toe, ankle, paw or hoof' }
  const n = Math.min(480, Math.max(48, Math.round(long * 120))), step = long / n
  const frames = Array.from({ length: n + 1 }, (_, i) => { const { world } = poseAt(figure, clip, clip.first + i * step); return feet.map(({ points }) => points.map((p) => p(world))) })
  const near = size * NEAR, heights = (points) => points.map((p) => p[1]), slope = (points) => Math.max(...heights(points)) - Math.min(...heights(points))
  const all = frames.slice(0, n).flatMap((one, i) => one.map((a, f) => ({ i, f, a, b: frames[i + 1][f], lowest: Math.min(...heights(a)) })))
  const onGround = (steps) => { const ground = Math.min(...steps.map(({ lowest }) => lowest)); return steps.filter(({ lowest }) => lowest <= ground + near) }
  // The toe that pushes off dips under the ground and goes faster than the body. So the ground is where a whole sole lies, and
  // where a clip has enough of that only those steps are read: a walk has, a run touches with its toes.
  const { world } = poseAt(figure), level = Math.max(...feet.map(({ points }) => slope(points.map((p) => p(world))))) + size * 0.01
  const touching = onGround(all), flat = onGround(all.filter(({ a }) => slope(a) <= level))
  const down = (flat.length > all.length * FLAT ? flat : touching).map(({ i, a, b, lowest }) => {
    const under = a.map((_, k) => k).filter((k) => a[k][1] < lowest + near * 0.7)
    return { i, v: [0, 2].map((axis) => under.reduce((s, k) => s + b[k][axis] - a[k][axis], 0) / under.length / step) }
  })
  const share = feet.map((_, f) => touching.filter((one) => one.f === f).length)
  if (share.some((s) => s > n * 0.92 || s < n * 0.02)) return { what: 'a foot never leaves the ground, or never comes down' }
  const travel = rootTravel(figure, clip).map((x) => x / long), moving = down.map(({ i, v }) => ({ i, v: [travel[0] - v[0], travel[1] - v[1]] }))
  // Of the feet on the ground the one that goes back fastest carries the body: the other may be dragged. The way ahead is
  // the one in which the carrying foot is fastest, and it has to go back in nearly every step. Where the foot in the air
  // comes as low as the other one, the opposite way looks as good: the way the toes point is asked first.
  const toes = [0, 1].map((k) => feet.reduce((s, { toe }) => s + toe[k], 0)), ways = []
  for (let k = 0; k < 24; k++) {
    const ahead = [Math.sin((k * Math.PI) / 12), Math.cos((k * Math.PI) / 12)], byStep = new Map()
    for (const { i, v } of moving) byStep.set(i, Math.max(byStep.get(i) ?? -Infinity, v[0] * ahead[0] + v[1] * ahead[1]))
    const list = [...byStep.values()], speed = middle(list)
    ways.push({ speed, ahead, sure: list.filter((x) => x > speed * 0.2).length / list.length, front: ahead[0] * toes[0] + ahead[1] * toes[1] >= -1e-6 })
  }
  const most = Math.max(...ways.map(({ speed }) => speed))
  if (most < size * 0.15) return { what: 'the feet on the ground hardly move' }
  // Half of the largest: a way nearly across the walk is steady too, and its speed is only a rest of the true one
  const fastest = (list) => list.filter(({ speed, sure }) => speed >= Math.max(size * 0.15, most * 0.5) && sure >= 0.85).sort((x, y) => y.speed - x.speed)[0]
  const best = fastest(ways.filter(({ front }) => front)) ?? fastest(ways)
  if (!best) return { what: 'the feet on the ground do not go back evenly: one is dragged, they stop at every key, or this is no walk' }
  // A foot has to come back over its whole reach within the clip. A slower ground means that it touches only with the tip.
  const reach = Math.max(...feet.map((_, f) => { const way = frames.map((all, i) => [0, 2].reduce((s, axis, k) => s + (all[f].reduce((sum, q) => sum + q[axis], 0) / all[f].length - travel[k] * i * step) * best.ahead[k], 0)); return Math.max(...way) - Math.min(...way) }))
  if (best.speed < reach / long) return { what: 'the feet touch the ground only at the end of a step, slower than they swing: look at the soles' }
  // Degrees to the left of where the figure looks: a walk to the side has the same speed as one ahead, and another way
  const aside = (Math.atan2(best.ahead[0] * toes[1] - best.ahead[1] * toes[0], best.ahead[0] * toes[0] + best.ahead[1] * toes[1]) * 180) / Math.PI
  return { ...best, aside, steps: feet.length / long }
}

// Metres the figure travels in the clip, along x and z: read off the topmost joint that moves.
function rootTravel(figure, clip) {
  const [a, b] = [poseAt(figure, clip, clip.first).world, poseAt(figure, clip, clip.last).world]
  const moving = new Set(clip.tracks.filter(({ path }) => path === 'translation').map(({ node }) => node))
  const top = figure.order.find((i) => moving.has(figure.rest[i].name) && !HELPER.test(figure.rest[i].name) && Math.hypot(b[i][12] - a[i][12], b[i][14] - a[i][14]) > 1e-3)
  return top === undefined ? [0, 0] : [b[top][12] - a[top][12], b[top][14] - a[top][14]]
}

// What the file alone says about one clip. faults: what a player would see. notes: what somebody has to know.
export function checkClip(figure, clip, { scale = 1, speed = null, size = height(figure) } = {}) {
  const faults = [], notes = [], seconds = clip.last - clip.first
  const lost = [...new Set(clip.tracks.filter(({ node }) => !figure.rest.some(({ name }) => name === node)).map(({ node }) => node))]
  if (lost.length) faults.push(`${lost.length} joints of the clip are not in the figure: ${lost.slice(0, 4).join(', ')}${lost.length > 4 ? ', ...' : ''}`)
  const [first, last] = [poseAt(figure, clip, clip.first), poseAt(figure, clip, clip.last)]
  let seam = 0, joint = ''
  figure.rest.forEach(({ name }, i) => { const d = turned(first.local[i].r, last.local[i].r); if (d > seam) { seam = d; joint = name } })
  const still = clip.tracks.every(({ values, path, how }) => { const w = (path === 'rotation' ? 4 : 3) * (how === 'CUBICSPLINE' ? 3 : 1); return values.every((v, i) => Math.abs(v - values[i % w]) < 1e-4) })
  if (still) notes.push('nothing moves: a single pose, or keys that were lost on the way')
  if (clip.first > 1e-3) faults.push(`begins at ${clip.first.toFixed(3)} s and not at 0: a halt in every round`)
  if (!still && LOOPS.test(clip.name) && seam > CLOSED) faults.push(`does not close: ${joint} is ${seam.toFixed(0)} degrees off between the last and the first pose`)
  const travel = Math.hypot(...rootTravel(figure, clip)) * scale
  const walk = still || seam > CLOSED ? null : groundSpeed(figure, clip, { size })
  const pace = walk?.speed ? walk.speed * scale : null
  if (LOOPS.test(clip.name) && walk?.what && !/idle/i.test(clip.name)) notes.push(`its speed cannot be told: ${walk.what}`)
  if (pace && Math.abs(walk.aside) > 20) notes.push(`goes ${Math.abs(walk.aside) > 150 ? 'backwards' : `about ${Math.abs(walk.aside).toFixed(0)} degrees to the ${walk.aside > 0 ? 'left' : 'right'}`} of where the figure looks: for a body that moves that way`)
  const rate = pace && speed ? speed / pace : null
  return { name: clip.name, seconds, keysPerSecond: seconds ? (clip.keys - 1) / seconds : 0, seam, travel, pace, rate, stepsPerSecond: rate ? walk.steps * rate : pace ? walk.steps : null, faults, notes }
}

// ---- The log of a running game
const kindOf = ({ kind, who }) => kind ?? String(who).replace(/[-_ ]?\d+$/, '')

export function readLog(text) {
  const lines = text.split('\n').filter((line) => line.trim()).map((line, i) => { try { return JSON.parse(line) } catch { throw fail(`line ${i + 1} of the log is no JSON`) } })
  lines.forEach((line, i) => {
    if (!Number.isFinite(line?.step) || line.who === undefined || typeof line.joints !== 'object' || !line.joints) throw fail(`line ${i + 1} of the log needs "step", "who" and "joints"`)
    for (const [name, v] of Object.entries(line.joints)) if (!Array.isArray(v) || v.length !== 7 || !v.every(Number.isFinite)) throw fail(`line ${i + 1}: joint ${name} needs seven numbers, x y z in the world and the quaternion x y z w against its parent`)
  })
  return lines
}

export function checkLog(lines, { fps = 60, slide = 0.05, meant = [] } = {}) {
  const series = new Map()
  for (const line of lines) (series.get(line.who) ?? series.set(line.who, []).get(line.who)).push(line)
  for (const list of series.values()) list.sort((a, b) => a.step - b.step)
  const faults = [], notes = [], jumps = new Map(), flashes = new Map(), falls = new Map(), glides = new Map(), changes = new Map(), blows = []
  const at = (map, key, make) => map.get(key) ?? map.set(key, make()).get(key)
  for (const [who, list] of series) {
    const kind = kindOf(list[0]), names = Object.keys(list[0].joints)
    const turn = (a, b, j) => (a?.joints[j] && b?.joints[j] ? turned(a.joints[j].slice(3), b.joints[j].slice(3)) : 0)
    const next = (i, k) => (list[i + k]?.step === list[i].step + k ? list[i + k] : undefined)
    const ys = names.map((j) => list[0].joints[j][1]), tall = Math.max(...ys) - Math.min(...ys) || 1
    // Jumps and odd frames
    let change = '', since = Infinity
    for (let i = 1; i < list.length; i++) {
      const [before, here, after, was] = [next(i, -1), list[i], next(i, 1), next(i, -2)]
      if (!before) { since = Infinity; continue }
      since++
      if (before.state !== here.state) { change = `${before.state} -> ${here.state}`; since = 0; at(changes, `${kind}: ${change}`, () => ({ n: 0 })).n++ }
      let worst = { turn: 0 }, back = 0
      for (const j of names) {
        const now = turn(before, here, j)
        if (now < TURN) continue
        const around = Math.max(turn(was, before, j), turn(here, after, j))
        if (after && now >= FLASH && turn(here, after, j) >= FLASH && turn(before, after, j) < now * 0.4) back++
        if (now >= TIMES * around && now > worst.turn) worst = { turn: now, j }
      }
      // One arm that swings there and back is a fast blow. A pose that does not belong there moves many joints at once.
      if (back >= Math.max(3, names.length / 5)) at(flashes, kind, () => []).push(`${who} step ${here.step}`)
      else if (worst.turn) { const o = at(jumps, `${kind}\t${since === 0 ? change : since <= LATE * fps ? `${change}${SOON}` : `inside ${here.state}`}`, () => ({ n: 0, worst: 0 })); o.n++; if (worst.turn > o.worst) Object.assign(o, { worst: worst.turn, joint: worst.j, where: `${who} step ${here.step}` }) }
    }
    // A pose that stands still while the body goes on, or for long
    let run = 0, way = 0
    const ended = (i) => {
      const seconds = run / fps, end = list[i]
      if (run >= 6 && way / seconds > 0.3) faults.push(`${who} steps ${end.step - run} to ${end.step}: the pose stands still in "${end.state}" while the body moves ${way.toFixed(1)} m`)
      else if (seconds > 0.5) notes.push(`${who} stands like a statue for ${seconds.toFixed(1)} s in "${end.state}", up to step ${end.step}`)
      run = way = 0
    }
    for (let i = 1; i < list.length; i++) {
      const before = next(i, -1)
      if (before && names.every((j) => turn(before, list[i], j) < STILL)) { run++; const [a, b] = [before.joints[names[0]], list[i].joints[names[0]]]; way += Math.hypot(b[0] - a[0], b[2] - a[2]) } else ended(i - 1)
    }
    ended(list.length - 1)
    // Footfalls: from the step a toe comes near its lowest height to the step it leaves it
    const toes = names.filter((j) => /toe|ball/i.test(j) && !HELPER.test(j)), feet = toes.length ? toes : names.filter((j) => FOOT.test(j) && !HELPER.test(j))
    for (const j of feet) {
      const high = (line) => (line?.joints[j] ? line.joints[j][1] - (line.ground ?? 0) : Infinity), root = names[0]
      for (let from = 0; from < list.length;) { // one stay in one state
        let to = from + 1
        while (to < list.length && next(to, -1) && list[to].state === list[from].state) to++
        const stay = list.slice(from, to), lowest = Math.min(...stay.map(high)), body = Math.hypot(stay.at(-1).joints[root][0] - stay[0].joints[root][0], stay.at(-1).joints[root][2] - stay[0].joints[root][2])
        // Low for this moment and low for the state: a lean or a slope moves the lowest point, and a foot in the air has one too.
        const window = Math.round(fps * 0.6), down = stay.map((line, i) => high(line) < lowest + tall * 0.08 && high(line) < Math.min(...stay.slice(Math.max(0, i - window), i + window + 1).map(high)) + tall * NEAR)
        for (let i = 0, start = null; i <= stay.length; i++) {
          if (down[i]) { start ??= i; continue }
          if (start === null) continue
          const [a, b] = [stay[start], stay[i - 1]], long = (b.step - a.step) / fps, gone = Math.hypot(b.joints[root][0] - a.joints[root][0], b.joints[root][2] - a.joints[root][2])
          // Cut off by the change of state it is no whole footfall. Down for all of a long way, it is no walk at all.
          if (start > 0 && i < stay.length && long > 0) {
            // The middle speed over the contact, not the way from its first to its last step: there the foot is already lifting.
            const drift = [0, 2].map((axis) => middle(stay.slice(start + 1, i).map((line, k) => line.joints[j][axis] - stay[start + k].joints[j][axis])) * fps)
            if (gone / long > 0.3) at(falls, `${kind}\t${a.state}`, () => []).push(Math.hypot(...drift) * long)
          }
          else if (start === 0 && i === stay.length && body > tall) { const g = at(glides, `${kind}\t${a.state}`, () => ({ n: new Set(), far: 0 })); g.n.add(`${who} ${a.step}`); g.far = Math.max(g.far, body) }
          start = null
        }
        from = to
      }
    }
  }
  // The weapon in the step of the blow
  const byStep = new Map(lines.map((line) => [`${line.who}\t${line.step}`, line]))
  for (const { who, step, hit, weapon } of lines) {
    if (hit === undefined || !weapon) continue
    const far = (k) => { const [w, t] = [byStep.get(`${who}\t${step + k}`)?.weapon, byStep.get(`${hit}\t${step + k}`)]; return w && t ? Math.min(...Object.values(t.joints).map((p) => toLine(p, w))) : Infinity }
    const near = Array.from({ length: 25 }, (_, i) => i - 12).reduce((best, k) => (far(k) < far(best) ? k : best), 0)
    if (far(0) < Infinity) blows.push({ who, hit, step, now: far(0), best: far(near), later: near })
  }
  // Figures of one kind in the same pose at the same step
  const alike = new Map(), together = new Map()
  for (const line of lines) at(alike, `${line.step}\t${kindOf(line)}\t${line.state}\t${Object.values(line.joints).map((v) => { const s = Math.sign(v[6]) || 1; return v.slice(3).map((x) => Math.round(x * s * 100)).join() }).join()}`, () => []).push(line.who)
  for (const who of alike.values()) if (who.length > 1) at(together, who.sort().join(', '), () => ({ n: 0 })).n++
  for (const [who, { n }] of together) if (n > fps / 2) notes.push(`${who} move as one for ${(n / fps).toFixed(1)} s`)

  for (const [key, o] of [...jumps].sort((a, b) => b[1].worst - a[1].worst)) {
    const [kind, where] = key.split('\t'), text = `${kind}, ${where}: ${o.n} ${o.n === 1 ? 'jump' : 'jumps'}, the largest ${o.worst.toFixed(0)} degrees in one step (${o.joint}, ${o.where})`
    if (meant.includes(where.replace(SOON, '').replace('inside ', ''))) notes.push(`${text}. Meant, as --meant says`)
    else if (where.startsWith('inside') && o.worst >= FAR) faults.push(`${text}. No change of state: a knee that snaps, a clip that starts again, or a blow that is meant (--meant "${where.replace('inside ', '')}")`)
    else if (where.startsWith('inside')) notes.push(`${text}. No change of state, so it lies in the clip or its speed, or it is a blow that is meant`)
    else faults.push(where.endsWith(SOON) ? `${text}. A blend that ends too early looks like this; if the clip is that fast, name the change with --meant` : text)
  }
  for (const [kind, list] of flashes) faults.push(`${kind}: ${list.length} odd ${list.length === 1 ? 'frame' : 'frames'}, a pose for one step that fits neither side (${list.slice(0, 3).join(', ')}). The rest pose shining through looks like this`)
  for (const [key, { n, far }] of glides) { const [kind, state] = key.split('\t'); notes.push(`${kind}, ${state}: the feet stay on the ground while the body goes up to ${far.toFixed(1)} m (${n.size} times). Right for a body that is thrown, wrong for one that walks`) }
  const slides = [...falls].map(([key, list]) => { const [kind, state] = key.split('\t'); return { kind, state, footfalls: list.length, middle: middle(list), worst: Math.max(...list) } })
  for (const s of slides) if (s.middle > slide && s.footfalls > 2) faults.push(`${s.kind}, ${s.state}: a foot on the ground slides ${(s.middle * 100).toFixed(1)} cm in the middle of ${s.footfalls} footfalls${s.footfalls < 20 ? '. Few: the number may be another one in the next run' : ''}`)
  return { faults, notes, slides, blows, changes: [...changes].map(([name, { n }]) => [name, n]), figures: series.size, steps: new Set(lines.map(({ step }) => step)).size }
}
const toLine = (p, [a, b]) => { const d = b.map((x, i) => x - a[i]), l = d.reduce((s, x) => s + x * x, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, x, i) => s + (p[i] - a[i]) * x, 0) / l)); return Math.hypot(...a.map((x, i) => x + d[i] * t - p[i])) }

// ---- The sheet
const CELL = [320, 340], COLUMNS = 6
const DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'] // rows of three dots, as bits

export function drawSheet(figure, clip, { speed = 0, scale = 1, frames = 12, from = 0, to = clip.last - clip.first } = {}) {
  const size = height(figure) * scale, walk = groundSpeed(figure, clip), ahead = walk.ahead ?? [0, 1]
  const [across, down] = [Math.min(COLUMNS, frames) * CELL[0], Math.ceil(frames / COLUMNS) * CELL[1]]
  const pixels = Buffer.alloc(across * down * 3, 244), depth = new Float32Array(across * down)
  const put = (x, y, [r, g, b]) => { if (x < 0 || y < 0 || x >= across || y >= down) return; const i = (y * across + x) * 3; pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b }
  const box = (x, y, w, h, colour) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(x) + i, Math.round(y) + j, colour) }
  const metre = (CELL[1] * 0.62) / size, mark = [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5].find((m) => m > size / 9) ?? 5
  const colourOf = ([strongest]) => { const name = figure.rest[strongest.joint].name; return LEFT.test(name) ? [120, 150, 225] : RIGHT.test(name) ? [235, 150, 95] : [185, 185, 185] }
  const [begin] = [poseAt(figure, clip, clip.first + from).world], moved = rootTravel(figure, clip)
  const top = figure.order.find((i) => Math.hypot(...moved) > 1e-3 && clip.tracks.some(({ node, path }) => node === figure.rest[i].name && path === 'translation'))
  for (let f = 0; f < frames; f++) {
    const time = from + ((to - from) * f) / frames, { world } = poseAt(figure, clip, clip.first + time)
    const gone = top === undefined ? 0 : ((world[top][12] - begin[top][12]) * ahead[0] + (world[top][14] - begin[top][14]) * ahead[1]) * scale
    const [left, base] = [(f % COLUMNS) * CELL[0], Math.floor(f / COLUMNS) * CELL[1]], [cx, ground] = [left + CELL[0] / 2, base + CELL[1] - 62]
    // Seen from the figure's right, so that it goes to the right of the picture
    const seen = (p) => [cx + ((p[0] * ahead[0] + p[2] * ahead[1]) * scale - gone) * metre, ground - p[1] * scale * metre, p[2] * ahead[0] - p[0] * ahead[1]]
    const way = speed * (time - from) + gone
    for (let i = Math.floor((way - size) / mark); i * mark < way + size; i++) { const x = cx + (i * mark - way) * metre; if (x > left + 4 && x < left + CELL[0] - 4) box(x - (i % 4 ? 0 : 1), ground + 2, i % 4 ? 1 : 3, i % 4 ? 9 : 20, i % 4 ? [120, 120, 120] : [200, 30, 30]) }
    box(left + 3, ground, CELL[0] - 6, 2, [40, 40, 40])
    const clipTo = (x, y) => x >= left && x < left + CELL[0] && y >= base && y < base + CELL[1]
    depth.fill(-Infinity)
    let drawn = 0
    if (figure.triangles.length) {
      const at = figure.points.map((on) => (on.length ? seen(skinned(on, world)) : null))
      for (const [ia, ib, ic] of figure.triangles) {
        const [a, b, c] = [at[ia], at[ib], at[ic]]
        if (!a || !b || !c) continue
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if (Math.abs(area) < 1e-6) continue
        const [u, v] = [[b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * metre * scale], [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * metre * scale]]
        const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), side = n[2] < 0 ? -1 : 1
        const light = 0.45 + 0.55 * Math.max(0, side * (n[2] * 0.6 - n[1] * 0.7 + n[0] * 0.3)), colour = colourOf(figure.points[ia]).map((x) => Math.min(255, Math.round(x * light)))
        for (let y = Math.max(base, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.max(a[1], b[1], c[1]); y++) for (let x = Math.max(left, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.max(a[0], b[0], c[0]); x++) {
          const [px, py] = [x + 0.5, y + 0.5]
          const wb = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area, wc = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area
          if (wb < 0 || wc < 0 || wb + wc > 1 || !clipTo(x, y)) continue
          const z = a[2] + (b[2] - a[2]) * wb + (c[2] - a[2]) * wc, k = y * across + x
          if (z > depth[k]) { depth[k] = z; put(x, y, colour); drawn++ }
        }
      }
    }
    if (!drawn) for (const i of figure.order) { // no body, or one that is seen from its edge: the bones as thick lines
      const p = figure.parent[i]
      if (p < 0 || HELPER.test(figure.rest[i].name) || (figure.joints.size && !(figure.joints.has(i) && figure.joints.has(p)))) continue
      const [a, b] = [i, p].map((k) => seen([world[k][12], world[k][13], world[k][14]])), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1
      for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; if (clipTo(x, y)) box(x - 3, y - 3, 7, 7, colourOf([{ joint: i }]).map((c) => c * 0.8)) }
    }
    String(f + 1).split('').forEach((d, k) => [...DIGITS[d]].forEach((row, y) => [4, 2, 1].forEach((bit, x) => { if (row & bit) box(left + 12 + k * 16 + x * 4, base + 12 + y * 4, 4, 4, [40, 40, 40]) })))
  }
  return { png: png(across, down, pixels), apart: (to - from) / frames, mark, across, down }
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n })
function png(width, height, rgb) {
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(body.length + 8); let crc = -1; for (const byte of body) crc = CRC[(crc ^ byte) & 255] ^ (crc >>> 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeInt32BE(~crc, body.length + 4); return out }
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8)
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) rgb.copy(rows, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

// ---- The command line
function options(argv, known) {
  const files = [], given = {}
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { files.push(argv[i]); continue }
    if (!known.includes(argv[i])) throw fail(`unknown option ${argv[i]}\n${USAGE}`, 2)
    if (argv[i + 1] === undefined) throw fail(`${argv[i]} needs a value\n${USAGE}`, 2)
    given[argv[i]] = argv[++i]
  }
  const number = (name, fallback) => { if (given[name] === undefined) return fallback; const v = Number(given[name]); if (!Number.isFinite(v) || v < 0) throw fail(`${name} has to be a number of 0 or more, not ${given[name]}`, 2); return v }
  return { files, given, number }
}
const say = (faults, notes) => { for (const f of faults) console.log(`  fault: ${f}`); for (const n of notes) console.log(`  note: ${n}`) }

export function main([mode, ...rest]) {
  if (mode === 'clips') {
    const { files, given, number } = options(rest, ['--body', '--clip', '--speed', '--scale'])
    if (files.length !== 1) throw fail(USAGE, 2)
    const model = readModel(files[0])
    let clips = clipsOf(model)
    if (!clips.length) throw fail(`${files[0]} holds no clip`)
    const figure = skeleton(clips, given['--body'] ? readModel(given['--body']) : model), size = height(figure)
    if (given['--clip']) { clips = clips.filter(({ name }) => name === given['--clip']); if (!clips.length) throw fail(`no clip is named ${given['--clip']}. There are: ${clipsOf(model).map(({ name }) => name).join(', ')}`) }
    const used = new Set(figure.points.flat().map(({ joint }) => joint)), idle = [...figure.joints].filter((i) => !used.has(i)).length
    console.log(`${clips.length} clips, a figure of ${figure.rest.length} nodes, ${figure.joints.size} joints${figure.points.length ? `, ${(size * number('--scale', 1)).toFixed(2)} m tall` : ' and no body in this file'}`)
    if (figure.points.length && idle) console.log(`  note: no vertex hangs on ${idle} of the joints: they cost time and show nothing`)
    if (figure.extra) console.log('  note: more than four weights for a vertex. three.js and glTF viewers use the first four')
    let failed = false
    console.log(`${'clip'.padEnd(32)} seconds  keys/s  loop    root m  m/s under the feet${given['--speed'] ? `  rate for ${given['--speed']} m/s  steps/s` : ''}`)
    for (const clip of clips) {
      const c = checkClip(figure, clip, { scale: number('--scale', 1), speed: number('--speed', null), size })
      console.log(`${c.name.padEnd(32)} ${c.seconds.toFixed(2).padStart(7)} ${c.keysPerSecond.toFixed(0).padStart(7)}  ${c.seam > CLOSED ? 'open  ' : 'closes'}  ${c.travel.toFixed(2).padStart(6)}  ${(c.pace ? c.pace.toFixed(2) : '-').padStart(10)}${given['--speed'] ? `  ${(c.rate ? c.rate.toFixed(2) : '-').padStart(16)}  ${(c.rate ? c.stepsPerSecond.toFixed(1) : '-').padStart(14)}` : ''}`)
      say(c.faults, c.notes)
      failed ||= c.faults.length > 0
    }
    console.log('This read the file. How a movement looks, and whether it fits, is judged by a person.')
    return failed ? 1 : 0
  }
  if (mode === 'sheet') {
    const { files, given, number } = options(rest, ['--body', '--speed', '--scale', '--frames', '--from', '--to'])
    if (files.length !== 3) throw fail(USAGE, 2)
    const model = readModel(files[0]), clips = clipsOf(model), clip = clips.find(({ name }) => name === files[1])
    if (!clip) throw fail(`no clip is named ${files[1]}. There are: ${clips.map(({ name }) => name).join(', ')}`)
    const figure = skeleton([clip], given['--body'] ? readModel(given['--body']) : model)
    const frames = number('--frames', 12), from = number('--from', 0), to = number('--to', clip.last - clip.first)
    if (!Number.isInteger(frames) || frames < 1 || frames > 48) throw fail('--frames has to be a whole number from 1 to 48', 2)
    const { png: picture, apart, mark, across, down } = drawSheet(figure, clip, { speed: number('--speed', 0), scale: number('--scale', 1), frames, from, to })
    writeFileSync(files[2], picture)
    console.log(`${files[2]}: ${frames} frames of ${clip.name}, ${(apart * 1000).toFixed(0)} ms apart, ${across} by ${down} pixels. Read row by row.`)
    console.log(`The marks lie on the ground, ${mark * 100} cm apart, the long red ones ${mark * 4} m. ${given['--speed'] ? `The body goes ${given['--speed']} m/s.` : 'No --speed was given, so a clip that walks on the spot shows its feet against a ground that stands still.'} Left limbs are blue, right ones orange.`)
    return 0
  }
  if (mode === 'poses') {
    const { files, given, number } = options(rest, ['--fps', '--slide', '--meant'])
    if (files.length !== 1) throw fail(USAGE, 2)
    const asked = { fps: number('--fps', 60) || 60, slide: number('--slide', 0.05), meant: (given['--meant'] ?? '').split(',').map((change) => change.trim()) }
    let text
    try { text = readFileSync(files[0], 'utf8') } catch { throw fail(`${files[0]} cannot be read`) }
    const lines = readLog(text)
    if (!lines.length) throw fail(`${files[0]} is empty`)
    const r = checkLog(lines, asked)
    console.log(`${r.figures} figures over ${r.steps} steps`)
    if (r.slides.length) console.log('feet on the ground: who, state, footfalls, slide in cm in the middle and at worst')
    for (const s of r.slides) console.log(`  ${s.kind.padEnd(12)} ${String(s.state).padEnd(12)} ${String(s.footfalls).padStart(4)} ${(s.middle * 100).toFixed(1).padStart(7)} ${(s.worst * 100).toFixed(1).padStart(7)}`)
    if (r.blows.length) console.log('weapon to the nearest joint of the one who is hit')
    for (const b of r.blows) console.log(`  step ${b.step}, ${b.who} hits ${b.hit}: ${b.now.toFixed(2)} m, nearest ${b.best.toFixed(2)} m ${b.later ? `${Math.abs(b.later)} steps ${b.later > 0 ? 'later' : 'earlier'}` : 'in the same step'}`)
    if (r.changes.length) console.log(`changes of state seen: ${r.changes.map(([name, n]) => `${name} (${n})`).join(', ')}`)
    say(r.faults, r.notes)
    if (!r.faults.length) console.log('  no fault found by these numbers')
    console.log('A change of state that is not listed was not tried. How it looks is judged by a person.')
    return r.faults.length ? 1 : 0
  }
  throw fail(USAGE, 2)
}

// Node resolves symlinks for import.meta.url but not for argv[1]; comparing real paths keeps a linked folder working.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { process.exitCode = main(process.argv.slice(2)) } catch (error) { console.error(error.message); process.exitCode = error.exitCode ?? 1 }
}
