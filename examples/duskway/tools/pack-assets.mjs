// Packs the parts the game uses out of the three KayKit packs into assets/*.glb. The packs hold
// about 19 MB, most of it 76 to 95 animation clips a character; the game uses a handful.
//
// Usage: node tools/pack-assets.mjs <folder with adventurers/, skeletons/ and halloween/> [out folder]
// It reads and writes files and nothing else: it downloads nothing. game-records/asset-ledger.json
// says where each source file came from.
//
// The five characters share one rig: the same 41 joints in the same order with the same bind pose.
// So the clips are stored once, in clips.glb, and play on all of them.
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }

// Joints that only steer the authoring rig: no vertex hangs on them, so their tracks are dropped.
const CONTROL_BONE = /IK|^control-/

// The clips of the game, all from Skeleton_Warrior.glb, whose list holds every other pack's clips.
export const CLIPS = [
  '2H_Melee_Idle', 'Running_A', 'Running_Strafe_Left', 'Running_Strafe_Right', 'Hit_A', 'Death_A', 'Cheer', // the warden
  '2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Spin', // and the three strikes
  'Skeletons_Inactive_Floor_Pose', 'Skeletons_Awaken_Floor', 'Spawn_Ground_Skeletons', 'Death_C_Skeletons', // the dead: asleep, two ways up, and down
  'Walking_D_Skeletons', 'Walking_A', '1H_Melee_Attack_Jump_Chop', // the husk
  'Running_C', 'Dodge_Left', 'Dodge_Right', '1H_Melee_Attack_Slice_Diagonal', // the stalker
  '2H_Ranged_Aiming', '2H_Ranged_Shoot', '2H_Ranged_Reload', // the archer
  'Idle_Combat', 'Taunt_Longer', 'Blocking', 'Block_Hit', 'Hit_B', '1H_Melee_Attack_Chop', // the keeper
]
// Each character: its file, the meshes it keeps, and what hangs on it, by joint: a file, or a file
// and where it sits on the joint.
export const CHARACTERS = {
  warden: { file: 'adventurers/Mage.glb', drop: /Spellbook|Wand/, hold: {} },
  husk: { file: 'skeletons/Skeleton_Minion.glb', drop: /^$/, hold: { 'handslot.r': 'skeletons/Skeleton_Axe.gltf' } },
  stalker: { file: 'skeletons/Skeleton_Rogue.glb', drop: /^$/, hold: { 'handslot.r': 'skeletons/Skeleton_Blade.gltf' } },
  archer: {
    file: 'skeletons/Skeleton_Rogue.glb', drop: /Cape/,
    hold: { 'handslot.r': 'skeletons/Skeleton_Crossbow.gltf', chest: ['skeletons/Skeleton_Quiver.gltf', { translation: [0.1, 0.05, -0.44], rotation: [0, 0, 0.26, 0.966], scale: [1.15, 1.15, 1.15] }] },
  },
  keeper: { file: 'skeletons/Skeleton_Warrior.glb', drop: /^$/, hold: { 'handslot.r': 'skeletons/Skeleton_Axe.gltf', 'handslot.l': 'skeletons/Skeleton_Shield_Large_A.gltf' } },
}
// The cloth that hangs from the shoulders. Its vertices say how freely they hang, from 0 at the
// collar to 1 at the hem, in the attribute _SWAY: the shader of stage 4 moves them in the wind.
const CLOTH = /_Cape$/
// What an archer looses: a piece of its own, from skeletons/.
const BOLT = 'skeletons/Skeleton_Arrow.gltf'
// The pieces of the world, all from halloween/. They share one texture.
export const PROPS = [
  'arch', 'arch_gate', 'bench', 'bone_A', 'bone_B', 'bone_C', 'candle', 'candle_melted', 'candle_triple', 'coffin', 'crypt',
  'fence', 'fence_broken', 'fence_pillar', 'fence_pillar_broken', 'floor_dirt_grave', 'grave_A', 'grave_A_destroyed', 'grave_B',
  'gravemarker_A', 'gravemarker_B', 'gravestone', 'lantern_standing', 'path_A', 'path_B', 'path_C', 'path_D', 'pillar', 'plaque_candles',
  'post_lantern', 'post_skull', 'pumpkin_orange', 'pumpkin_orange_jackolantern', 'pumpkin_orange_small', 'pumpkin_yellow',
  'pumpkin_yellow_small', 'ribcage', 'shrine', 'shrine_candles', 'skull', 'skull_candle', 'tree_dead_large', 'tree_dead_medium',
  'tree_dead_small', 'tree_pine_orange_large', 'tree_pine_orange_medium', 'tree_pine_orange_small', 'tree_pine_yellow_large',
  'tree_pine_yellow_medium', 'tree_pine_yellow_small',
]

// { json, bin } of a .glb, or of a .gltf with its .bin beside it.
export function readModel(path) {
  const file = readFileSync(path)
  if (!path.endsWith('.glb')) {
    const json = JSON.parse(file.toString('utf8'))
    if (json.buffers.length !== 1) throw new Error(`${path}: expected one buffer`)
    return { json, bin: readFileSync(join(dirname(path), decodeURIComponent(json.buffers[0].uri))), dir: dirname(path) }
  }
  if (file.readUInt32LE(0) !== 0x46546c67) throw new Error(`${path} is not a .glb file`)
  const length = file.readUInt32LE(12)
  return { json: JSON.parse(file.subarray(20, 20 + length).toString('utf8')), bin: file.subarray(20 + length + 8), dir: dirname(path) }
}

// The numbers of one accessor, as a tight typed array.
export function readAccessor({ json, bin }, index) {
  const accessor = json.accessors[index]
  const view = json.bufferViews[accessor.bufferView]
  const Type = ARRAYS[accessor.componentType]
  const width = WIDTH[accessor.type]
  const stride = view.byteStride ?? width * Type.BYTES_PER_ELEMENT
  const out = new Type(accessor.count * width)
  const at = bin.byteOffset + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  for (let i = 0; i < accessor.count; i++) {
    const start = at + i * stride
    out.set(new Type(bin.buffer.slice(start, start + width * Type.BYTES_PER_ELEMENT)), i * width)
  }
  return out
}

// Collects a new file. Equal arrays are stored once.
function createWriter() {
  const json = { asset: { version: '2.0', generator: 'duskway tools/pack-assets.mjs' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] }
  const parts = []
  let size = 0
  const stored = new Map()
  const list = (key) => (json[key] ??= [])
  const store = (bytes, target) => {
    const key = `${target ?? ''} ${Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64')}`
    if (stored.has(key)) return stored.get(key)
    const pad = (4 - (size % 4)) % 4
    parts.push(Buffer.alloc(pad), Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    json.bufferViews.push({ buffer: 0, byteOffset: size + pad, byteLength: bytes.byteLength, ...(target && { target }) })
    size += pad + bytes.byteLength
    stored.set(key, json.bufferViews.length - 1)
    return json.bufferViews.length - 1
  }
  const writer = {
    json, list,
    push: (key, value) => list(key).push(value) - 1,
    accessor(array, type, { target, bounds = false, normalized = false } = {}) {
      const width = WIDTH[type]
      const entry = { bufferView: store(array, target), componentType: Number(Object.keys(ARRAYS).find((k) => array instanceof ARRAYS[k])), count: array.length / width, type }
      if (normalized) entry.normalized = true
      if (bounds) {
        entry.min = Array(width).fill(Infinity)
        entry.max = Array(width).fill(-Infinity)
        array.forEach((v, i) => { entry.min[i % width] = Math.min(entry.min[i % width], v); entry.max[i % width] = Math.max(entry.max[i % width], v) })
      }
      const same = json.accessors.findIndex((a) => JSON.stringify(a) === JSON.stringify(entry))
      return same >= 0 ? same : json.accessors.push(entry) - 1
    },
    image: (name, bytes) => writer.push('images', { name, mimeType: 'image/png', bufferView: store(bytes) }),
    bytes() {
      json.buffers[0].byteLength = size
      const text = Buffer.from(JSON.stringify(json))
      const body = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)])
      const bin = Buffer.concat([...parts, Buffer.alloc((4 - (size % 4)) % 4)])
      const head = Buffer.alloc(20)
      head.writeUInt32LE(0x46546c67, 0)
      head.writeUInt32LE(2, 4)
      head.writeUInt32LE(28 + body.length + bin.length, 8)
      head.writeUInt32LE(body.length, 12)
      head.writeUInt32LE(0x4e4f534a, 16)
      const binHead = Buffer.alloc(8)
      binHead.writeUInt32LE(bin.length, 0)
      binHead.writeUInt32LE(0x004e4942, 4)
      return Buffer.concat([head, body, binHead, bin])
    },
  }
  return writer
}

// Copies materials and their texture once each, by name.
function materialCopier(writer) {
  const made = new Map()
  return (model, index) => {
    const source = model.json.materials[index]
    if (made.has(source.name)) return made.get(source.name)
    const copy = { ...structuredClone(source), doubleSided: source.doubleSided ?? false }
    const slot = copy.pbrMetallicRoughness?.baseColorTexture
    if (slot) {
      const image = model.json.images[model.json.textures[slot.index].source]
      const bytes = image.uri ? readFileSync(join(model.dir, decodeURIComponent(image.uri))) : (() => { const v = model.json.bufferViews[image.bufferView]; return model.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) })()
      const name = image.name ?? basename(image.uri, '.png')
      let texture = writer.list('images').findIndex((i) => i.name === name)
      if (texture < 0) texture = writer.push('textures', { source: writer.image(name, bytes) })
      copy.pbrMetallicRoughness.baseColorTexture = { index: texture }
    }
    made.set(source.name, writer.push('materials', copy))
    return made.get(source.name)
  }
}

// Copies one mesh of the world: positions, normals and uv.
function copyMesh(writer, model, index, material) {
  const mesh = model.json.meshes[index]
  return writer.push('meshes', {
    name: mesh.name,
    primitives: mesh.primitives.map(({ attributes: a, indices, material: m }) => {
      const attributes = {}
      for (const [name, type] of [['POSITION', 'VEC3'], ['NORMAL', 'VEC3'], ['TEXCOORD_0', 'VEC2']]) {
        if (a[name] !== undefined) attributes[name] = writer.accessor(readAccessor(model, a[name]), type, { target: 34962, bounds: name === 'POSITION' })
      }
      return { attributes, indices: writer.accessor(readAccessor(model, indices), 'SCALAR', { target: 34963 }), material: material(model, m) }
    }),
  })
}

// Four weights a vertex as bytes that add up to 255 exactly, so no vertex drifts off its bones.
export function byteWeights(weights) {
  const out = new Uint8Array(weights.length)
  for (let v = 0; v < weights.length; v += 4) {
    const four = [...weights.slice(v, v + 4)] // in any unit: only their shares count
    const sum = four.reduce((a, b) => a + b, 0) || 1
    const bytes = four.map((w) => Math.round((w / sum) * 255))
    bytes[bytes.indexOf(Math.max(...bytes))] += 255 - bytes.reduce((a, b) => a + b, 0)
    out.set(bytes, v)
  }
  return out
}

// One animation track as small as it can be without a visible change: a value that never moves
// becomes one key, and a rotation is stored as four 16-bit numbers.
export function packTrack(times, values, path) {
  const width = path === 'rotation' ? 4 : 3
  const still = values.every((v, i) => Math.abs(v - values[i % width]) < 1e-5)
  const keep = still ? values.slice(0, width) : values
  return { times: still ? times.slice(0, 1) : times, values: path === 'rotation' ? Int16Array.from(keep, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)) : keep }
}

// 4 by 4 matrices as glTF writes them: 16 numbers, column by column.
export function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (i % 4)] * b[(i - (i % 4)) + k], 0))
}
function localMatrix({ translation: [x, y, z] = [0, 0, 0], rotation: [i, j, k, w] = [0, 0, 0, 1], scale: [a, b, c] = [1, 1, 1] }) {
  return [
    (1 - 2 * (j * j + k * k)) * a, 2 * (i * j + k * w) * a, 2 * (i * k - j * w) * a, 0,
    2 * (i * j - k * w) * b, (1 - 2 * (i * i + k * k)) * b, 2 * (j * k + i * w) * b, 0,
    2 * (i * k + j * w) * c, 2 * (j * k - i * w) * c, (1 - 2 * (i * i + j * j)) * c, 0,
    x, y, z, 1,
  ]
}
// The inverse of a matrix whose last row is 0 0 0 1, which every bind matrix has.
export function invertAffine(m) {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m
  const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e)
  const r = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map((v) => v / det)
  return [r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, -(r[0] * x + r[3] * y + r[6] * z), -(r[1] * x + r[4] * y + r[7] * z), -(r[2] * x + r[5] * y + r[8] * z), 1]
}
const transform = ([x, y, z], m, w) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] * w)

// One character as two skinned meshes, one for each material: the body, and the eyes that glow. A
// part that hangs on a joint without a skin (a hat, a cape, a weapon) becomes part of the body with
// its whole weight on that joint. Nine or ten draw calls a character become two.
function packCharacter(folder, { file, drop, hold }) {
  const model = readModel(join(folder, file))
  const writer = createWriter()
  const material = materialCopier(writer)
  const { nodes, skins: [skin], scenes } = model.json
  const bind = readAccessor(model, skin.inverseBindMatrices)
  const jointOf = new Map(skin.joints.map((node, i) => [node, i]))
  const parts = new Map() // material index -> the vertices and triangles that use it
  const add = (from, meshIndex, joint, local, cloth = false) => {
    const place = joint === null ? null : multiply(invertAffine([...bind.subarray(joint * 16, joint * 16 + 16)]), local)
    for (const { attributes: a, indices, material: m } of from.json.meshes[meshIndex].primitives) {
      const key = material(from, m)
      if (!parts.has(key)) parts.set(key, { position: [], normal: [], uv: [], joints: [], weights: [], sway: [], index: [] })
      const part = parts.get(key)
      const base = part.position.length / 3
      const [position, normal] = [readAccessor(from, a.POSITION), readAccessor(from, a.NORMAL)]
      const heights = position.filter((_, i) => i % 3 === 1)
      const [low, high] = [Math.min(...heights), Math.max(...heights)]
      for (const y of heights) part.sway.push(cloth ? ((high - y) / (high - low)) ** 1.5 : 0)
      for (let i = 0; i < position.length; i += 3) {
        const [at, facing] = [[...position.subarray(i, i + 3)], [...normal.subarray(i, i + 3)]]
        part.position.push(...(place ? transform(at, place, 1) : at))
        const turned = place ? transform(facing, place, 0) : facing
        const length = Math.hypot(...turned) || 1
        part.normal.push(...turned.map((v) => v / length))
        if (place) { part.joints.push(joint, 0, 0, 0); part.weights.push(255, 0, 0, 0) }
      }
      part.uv.push(...readAccessor(from, a.TEXCOORD_0))
      if (!place) { part.joints.push(...readAccessor(from, a.JOINTS_0)); part.weights.push(...byteWeights(readAccessor(from, a.WEIGHTS_0))) }
      for (const v of readAccessor(from, indices)) part.index.push(base + v)
    }
  }
  const newIndex = new Map()
  const visit = (index) => {
    const { name, translation, rotation, scale, mesh, children = [] } = nodes[index]
    if (mesh !== undefined) return null // drawn through the merged meshes below
    const copy = { name, ...(translation && { translation }), ...(rotation && { rotation }), ...(scale && { scale }) }
    const at = writer.push('nodes', copy)
    newIndex.set(index, at)
    const kept = children.map(visit).filter((c) => c !== null)
    if (kept.length) copy.children = kept
    return at
  }
  const [root] = scenes[0].nodes
  writer.json.scenes[0].nodes = [visit(root)]
  nodes.forEach((node, index) => {
    if (node.mesh === undefined || drop.test(node.name)) return
    if (node.skin !== undefined) return add(model, node.mesh, null)
    const parent = nodes.findIndex((n) => n.children?.includes(index))
    add(model, node.mesh, jointOf.get(parent), localMatrix(node), CLOTH.test(node.name))
  })
  for (const [slot, held] of Object.entries(hold)) {
    const [file, place] = [held].flat()
    const item = readModel(join(folder, file))
    const top = item.json.nodes[item.json.scenes[0].nodes[0]]
    add(item, top.mesh, jointOf.get(nodes.findIndex((n) => n.name === slot)), localMatrix(place ?? top))
  }
  writer.push('skins', { joints: skin.joints.map((j) => newIndex.get(j)), inverseBindMatrices: writer.accessor(bind, 'MAT4') })
  for (const [key, part] of parts) {
    const name = writer.json.materials[key].name === 'Glow' ? 'Eyes' : 'Body'
    const attributes = {
      POSITION: writer.accessor(Float32Array.from(part.position), 'VEC3', { target: 34962, bounds: true }),
      NORMAL: writer.accessor(Float32Array.from(part.normal), 'VEC3', { target: 34962 }),
      TEXCOORD_0: writer.accessor(Float32Array.from(part.uv), 'VEC2', { target: 34962 }),
      JOINTS_0: writer.accessor(Uint8Array.from(part.joints), 'VEC4', { target: 34962 }),
      WEIGHTS_0: writer.accessor(Uint8Array.from(part.weights), 'VEC4', { target: 34962, normalized: true }),
    }
    if (part.sway.some(Boolean)) attributes._SWAY = writer.accessor(Float32Array.from(part.sway), 'SCALAR', { target: 34962 })
    const mesh = writer.push('meshes', { name, primitives: [{ attributes, indices: writer.accessor(Uint16Array.from(part.index), 'SCALAR', { target: 34963 }), material: key }] })
    writer.json.nodes[newIndex.get(root)].children.push(writer.push('nodes', { name, mesh, skin: 0 }))
  }
  return writer.bytes()
}

function packClips(folder) {
  const model = readModel(join(folder, CHARACTERS.keeper.file))
  const { json } = model
  const writer = createWriter()
  const joints = json.skins[0].joints.map((j) => json.nodes[j]).filter((n) => !CONTROL_BONE.test(n.name))
  const at = new Map(joints.map((n) => [n.name, writer.push('nodes', { name: n.name })])) // bare nodes: a clip needs a name to point at
  writer.json.scenes[0].nodes = [...at.values()]
  for (const name of CLIPS) {
    const clip = json.animations.find((a) => a.name === name)
    if (!clip) throw new Error(`no clip named ${name}`)
    const samplers = []
    const channels = []
    for (const { sampler, target } of clip.channels) {
      const bone = json.nodes[target.node].name
      if (!at.has(bone)) continue
      const from = clip.samplers[sampler]
      const values = readAccessor(model, from.output)
      if (target.path === 'scale' && values.every((v) => Math.abs(v - 1) < 1e-4)) continue
      const track = packTrack(readAccessor(model, from.input), values, target.path)
      const turn = target.path === 'rotation'
      samplers.push({ input: writer.accessor(track.times, 'SCALAR', { bounds: true }), output: writer.accessor(track.values, turn ? 'VEC4' : 'VEC3', { normalized: turn }), interpolation: from.interpolation ?? 'LINEAR' })
      channels.push({ sampler: samplers.length - 1, target: { node: at.get(bone), path: target.path } })
    }
    writer.push('animations', { name, samplers, channels })
  }
  return writer.bytes()
}

function packWorld(folder) {
  const writer = createWriter()
  const material = materialCopier(writer)
  for (const file of [...PROPS.map((name) => `halloween/${name}.gltf`), BOLT]) {
    const model = readModel(join(folder, file))
    const visit = (index) => {
      const node = model.json.nodes[index]
      const copy = { name: node.name }
      for (const key of ['translation', 'rotation', 'scale']) if (node[key]) copy[key] = node[key]
      if (node.mesh !== undefined) copy.mesh = copyMesh(writer, model, node.mesh, material)
      const children = (node.children ?? []).map(visit)
      if (children.length) copy.children = children
      return writer.push('nodes', copy)
    }
    writer.json.scenes[0].nodes.push(...model.json.scenes[0].nodes.map(visit))
  }
  return writer.bytes()
}

export function packAll(folder, out) {
  mkdirSync(out, { recursive: true })
  const made = { ...Object.fromEntries(Object.entries(CHARACTERS).map(([name, character]) => [name, packCharacter(folder, character)])), clips: packClips(folder), world: packWorld(folder) }
  for (const [name, bytes] of Object.entries(made)) writeFileSync(join(out, `${name}.glb`), bytes)
  return Object.fromEntries(Object.entries(made).map(([name, bytes]) => [`${name}.glb`, bytes.length]))
}

const startedDirectly = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false } }
if (startedDirectly()) {
  const [folder, out = fileURLToPath(new URL('../assets', import.meta.url))] = process.argv.slice(2)
  if (!folder) { console.error('Usage: node tools/pack-assets.mjs <folder with adventurers/, skeletons/ and halloween/> [out folder]'); process.exit(2) }
  readdirSync(folder)
  for (const [name, bytes] of Object.entries(packAll(folder, out))) console.log(`${name.padEnd(14)} ${(bytes / 1024).toFixed(0).padStart(6)} KB`)
}
