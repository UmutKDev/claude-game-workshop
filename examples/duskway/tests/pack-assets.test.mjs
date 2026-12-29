// tools/pack-assets.mjs: its number work, and the files it left in assets/. The packs it reads are
// not in the repository, so packing itself is not run here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CHARACTERS, CLIPS, PROPS, byteWeights, invertAffine, multiply, packTrack, readAccessor, readModel } from '../tools/pack-assets.mjs'

const folder = fileURLToPath(new URL('../assets/', import.meta.url))
const loader = readFileSync(new URL('../src/assets.js', import.meta.url), 'utf8') // it imports three.js, so its names are read from its source
const KINDS = JSON.parse(/CHARACTERS = Object\.freeze\((\[.*?\])\)/.exec(loader)[1].replaceAll("'", '"'))
const model = Object.fromEntries([...KINDS, 'clips', 'world'].map((name) => [name, readModel(`${folder}${name}.glb`)]))

test('byteWeights: the four weights of a vertex add up to 255, whatever they were stored as', () => {
  const sums = (bytes) => Array.from({ length: bytes.length / 4 }, (_, v) => bytes.subarray(v * 4, v * 4 + 4).reduce((a, b) => a + b, 0))
  const thirds = Float32Array.from([1 / 3, 1 / 3, 1 / 3, 0, 0.25, 0.25, 0.25, 0.25, 0.9, 0.05, 0.03, 0.02, 0.2, 0.1, 0, 0])
  assert.deepEqual(sums(byteWeights(thirds)), [255, 255, 255, 255], 'also when they did not add up to 1')
  assert.deepEqual([...byteWeights(Float32Array.from([1, 0, 0, 0]))], [255, 0, 0, 0])
  assert.deepEqual([...byteWeights(Uint8Array.from([255, 0, 0, 0]))], [255, 0, 0, 0])
  assert.deepEqual(sums(byteWeights(Uint16Array.from([21845, 21845, 21845, 0]))), [255])
})

test('packTrack: a track that never moves keeps one key, and a rotation is stored as 16-bit numbers', () => {
  const times = Float32Array.from([0, 0.5, 1])
  const still = packTrack(times, Float32Array.from([1, 2, 3, 1, 2, 3, 1, 2, 3]), 'translation')
  assert.deepEqual([[...still.times], [...still.values]], [[0], [1, 2, 3]])
  const moving = Float32Array.from([1, 2, 3, 1, 2, 3.5, 1, 2, 3])
  assert.deepEqual(packTrack(times, moving, 'translation'), { times, values: moving })
  const turning = packTrack(Float32Array.from([0, 1]), Float32Array.from([0, 0, 0, 1, 0, Math.SQRT1_2, 0, Math.SQRT1_2]), 'rotation')
  assert.ok(turning.values instanceof Int16Array)
  assert.deepEqual([...turning.values], [0, 0, 0, 32767, 0, 23170, 0, 23170])
})

test('invertAffine: a matrix times its inverse is the identity, also for the bind matrices of the models', () => {
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  const close = (m, what) => m.forEach((v, i) => assert.ok(Math.abs(v - identity[i]) < 1e-5, `${what}: ${v} at ${i}`))
  const made = [0, 2, 0, 0, -1.5, 0, 0, 0, 0.3, 0, 1, 0, 4, -5, 6, 1] // turned, scaled, sheared and moved
  close(multiply(made, invertAffine(made)), 'made here')
  close(multiply(invertAffine(made), made), 'from the other side')
  for (const kind of KINDS) {
    const bind = readAccessor(model[kind], model[kind].json.skins[0].inverseBindMatrices)
    for (let j = 0; j < bind.length; j += 16) close(multiply([...bind.subarray(j, j + 16)], invertAffine([...bind.subarray(j, j + 16)])), `${kind}, joint ${j / 16}`)
  }
})

test('assets/ holds the files the game loads and nothing else, each a whole .glb under 1 MB', () => {
  assert.deepEqual(KINDS, Object.keys(CHARACTERS))
  assert.deepEqual(readdirSync(folder).filter((name) => !name.startsWith('.')).sort(), Object.keys(model).map((name) => `${name}.glb`).sort())
  for (const [name, { json, bin }] of Object.entries(model)) {
    const file = readFileSync(`${folder}${name}.glb`)
    assert.ok(file.length < 1_000_000, `${name}.glb is ${file.length} bytes`)
    assert.deepEqual([file.toString('latin1', 0, 4), file.readUInt32LE(4), file.readUInt32LE(8)], ['glTF', 2, file.length], `${name}.glb`)
    for (const view of json.bufferViews) assert.ok(view.byteOffset % 4 === 0 && view.byteOffset + view.byteLength <= bin.length, `${name}.glb: a view outside the file`)
  }
})

test('each character is one rig with one body and one pair of eyes, and every clip finds its joints in it', () => {
  const { json: rig } = model.clips
  const joints = [...new Set(rig.animations.flatMap((clip) => clip.channels.map((c) => rig.nodes[c.target.node].name)))]
  assert.ok(joints.length > 20)
  const bones = ({ json }) => json.skins[0].joints.map((n) => json.nodes[n].name)
  for (const kind of KINDS) {
    const { json } = model[kind]
    const names = json.meshes.map((mesh) => mesh.name)
    assert.ok(names.length <= 2 && names.every((name) => ['Body', 'Eyes'].includes(name)) && names.includes('Body'), `${kind}: ${names}`)
    if (kind !== 'warden') assert.ok(names.includes('Eyes'), `${kind} has eyes that can go out`)
    assert.equal(json.skins.length, 1)
    assert.deepEqual(bones(model[kind]), bones(model.warden), `${kind} has the joints of the warden, in their order`)
    assert.deepEqual(joints.filter((name) => !bones(model[kind]).includes(name)), [], kind)
    for (const { primitives } of json.meshes) {
      const [{ attributes: a, indices }] = primitives
      assert.equal(primitives.length, 1, `${kind}: one draw call a mesh`)
      const count = json.accessors[a.POSITION].count
      assert.ok(readAccessor(model[kind], indices).every((v) => v < count))
      assert.ok(readAccessor(model[kind], a.JOINTS_0).every((v) => v < json.skins[0].joints.length))
      const weights = readAccessor(model[kind], a.WEIGHTS_0)
      for (let v = 0; v < weights.length; v += 4) assert.equal(weights[v] + weights[v + 1] + weights[v + 2] + weights[v + 3], 255, `${kind}: vertex ${v / 4}`)
    }
  }
})

test('a cape hangs from the shoulders: its vertices say how freely, from 0 at the collar to 1 at the hem, and nothing else moves', () => {
  const swaying = KINDS.filter((kind) => model[kind].json.meshes.some((mesh) => mesh.primitives[0].attributes._SWAY !== undefined))
  assert.deepEqual(swaying, ['warden', 'stalker'], 'the archer has the model of the stalker without its cape')
  for (const kind of swaying) {
    const { json } = model[kind]
    const { attributes: a } = json.meshes.find((mesh) => mesh.name === 'Body').primitives[0]
    const sway = readAccessor(model[kind], a._SWAY)
    assert.equal(sway.length, json.accessors[a.POSITION].count, `${kind}: one value a vertex`)
    assert.ok(sway.every((v) => v >= 0 && v <= 1) && sway.includes(1))
    const heights = readAccessor(model[kind], a.POSITION).filter((_, i) => i % 3 === 1)
    const joints = readAccessor(model[kind], a.JOINTS_0)
    const cloth = [...sway.keys()].filter((v) => sway[v])
    assert.ok(cloth.length < sway.length / 10, `${kind}: the body itself is stiff`)
    assert.equal(new Set(cloth.map((v) => joints[v * 4])).size, 1, `${kind}: the cloth hangs on one joint`)
    cloth.sort((v, w) => heights[w] - heights[v])
    for (let i = 1; i < cloth.length; i++) assert.ok(sway[cloth[i]] >= sway[cloth[i - 1]] - 1e-6, `${kind}: the lower, the freer`)
  }
})

test('clips.glb has the clips of the list, and world.glb the pieces of the list and the bolt, each by its name', () => {
  assert.deepEqual(model.clips.json.animations.map((clip) => clip.name), CLIPS)
  const { nodes, scenes, meshes, materials, textures, images } = model.world.json
  const tops = scenes[0].nodes.map((n) => nodes[n])
  const BOLT = 'Skeleton_Arrow' // the name src/stages/4-characters.js asks for
  assert.deepEqual(tops.map((node) => node.name), [...PROPS, BOLT])
  // The pieces of the world share one texture. The bolt comes from another pack and brings its own.
  const imagesOf = (node) => [...(node.mesh === undefined ? [] : meshes[node.mesh].primitives.map((p) => images[textures[materials[p.material].pbrMetallicRoughness.baseColorTexture.index].source].name)), ...(node.children ?? []).flatMap((n) => imagesOf(nodes[n]))]
  const pieces = new Set(tops.slice(0, -1).flatMap(imagesOf))
  const bolt = new Set(imagesOf(tops.at(-1)))
  assert.deepEqual([pieces.size, bolt.size, images.length], [1, 1, 2])
  assert.notDeepEqual([...pieces], [...bolt])
})
