import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { about, pieces, quads, readVox, rotation, toGlb } from '../../plugins/game-genres/scripts/voxels.mjs'

const script = fileURLToPath(new URL('../../plugins/game-genres/scripts/voxels.mjs', import.meta.url))

// A small writer that follows the published layout of the format, so that the reader is held against the layout and not against itself.
const int = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeInt32LE(v, i * 4)); return b }
const string = (s) => Buffer.concat([int(Buffer.byteLength(s)), Buffer.from(s)])
const dict = (d = {}) => Buffer.concat([int(Object.keys(d).length), ...Object.entries(d).flat().map((s) => string(String(s)))])
const chunk = (id, content) => Buffer.concat([Buffer.from(id, 'latin1'), int(content.length, 0), content])
const model = (size, cubes) => [chunk('SIZE', int(...size)), chunk('XYZI', Buffer.concat([int(cubes.length), Buffer.from(cubes.flat())]))]
const rgba = () => { const b = Buffer.alloc(1024, 255); b.set([200, 10, 20, 255, 30, 220, 40, 255], 0); return chunk('RGBA', b) }
const place = (id, child, about, frame, layer = -1) => chunk('nTRN', Buffer.concat([int(id), dict(about), int(child, -1, layer, 1), dict(frame)]))
const group = (id, ...children) => chunk('nGRP', Buffer.concat([int(id), dict(), int(children.length, ...children)]))
const shape = (id, ...shown) => chunk('nSHP', Buffer.concat([int(id), dict(), int(shown.length), ...shown.flatMap((m) => [int(m), dict()])]))
const layer = (id, d) => chunk('LAYR', Buffer.concat([int(id), dict(d), int(-1)]))
const file = (...chunks) => { const all = Buffer.concat(chunks.flat()); return Buffer.concat([Buffer.from('VOX '), int(150), Buffer.from('MAIN'), int(0, all.length), all]) }
const box = (w, d, h, colour = 1) => { const out = []; for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) for (let z = 0; z < h; z++) out.push([x, y, z, colour]); return out }
const grid = (size, cubes) => { const cells = new Uint8Array(size[0] * size[1] * size[2]); for (const [x, y, z, c] of cubes) cells[x + size[0] * (y + size[1] * z)] = c; return { size, cells } }

// Opens a .glb the way an engine does and returns every triangle in place, with its normal.
function openGlb(glb) {
  assert.equal(glb.toString('latin1', 0, 4), 'glTF')
  assert.equal(glb.readUInt32LE(8), glb.length)
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8', 20, 20 + n)), bin = glb.subarray(28 + n)
  assert.equal(glb.readUInt32LE(20 + n), bin.length)
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], width = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]
    assert.equal(v.byteOffset % 4, 0)
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: width }, (_, j) => (a.componentType === 5126 ? bin.readFloatLE(v.byteOffset + (k * width + j) * 4) : bin.readUInt32LE(v.byteOffset + (k * width + j) * 4))))
  }
  const parts = json.nodes.map((node) => {
    const p = json.meshes[node.mesh].primitives[0], local = read(p.attributes.POSITION), { min, max } = json.accessors[p.attributes.POSITION]
    assert.deepEqual([min, max], [Math.min, Math.max].map((pick) => [0, 1, 2].map((axis) => pick(...local.map((v) => v[axis])) + 0)), 'min and max are those of the points')
    const at = local.map((v) => v.map((c, i) => c + node.translation[i])), normal = read(p.attributes.NORMAL), uv = read(p.attributes.TEXCOORD_0), index = read(p.indices).flat()
    const triangles = []
    for (let i = 0; i < index.length; i += 3) triangles.push({ corners: index.slice(i, i + 3).map((k) => at[k]), normal: normal[index[i]], uv: uv[index[i]] })
    return { name: node.name, triangles }
  })
  const image = json.bufferViews[json.images[0].bufferView]
  return { json, parts, png: bin.subarray(image.byteOffset, image.byteOffset + image.byteLength) }
}
const minus = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const facing = ({ corners: [a, b, c], normal }) => dot(cross(minus(b, a), minus(c, a)), normal)
// Six times the volume a closed surface holds; negative when it is inside out.
const volume = (triangles) => triangles.reduce((s, { corners: [a, b, c] }) => s + dot(a, cross(b, c)), 0) / 6
const span = (triangles, axis) => { const all = triangles.flatMap((t) => t.corners.map((c) => c[axis])); return [Math.min(...all), Math.max(...all)].map((n) => +n.toFixed(4)) }

test('a bare model: size, cubes and colours', () => {
  const vox = readVox(file(model([2, 3, 4], [[0, 0, 0, 1], [1, 2, 3, 2]]), rgba()))
  assert.deepEqual(vox.models[0].size, [2, 3, 4])
  assert.equal(vox.models[0].cells[1 + 2 * (2 + 3 * 3)], 2)
  assert.deepEqual([...vox.palette.subarray(4, 12)], [200, 10, 20, 255, 30, 220, 40, 255], 'colour 1 is the first entry of the table')
  assert.equal(vox.parts.length, 1)
})

test('hidden faces go and equal neighbours merge', () => {
  const solid = grid([4, 4, 4], box(4, 4, 4))
  assert.equal(quads(solid, false).length, 96)
  assert.equal(quads(solid).length, 6)
  const half = grid([4, 4, 4], box(4, 4, 4).map(([x, y, z]) => [x, y, z, z < 2 ? 1 : 2]))
  assert.equal(quads(half).length, 10, 'a border between two colours stays')
  assert.equal(quads(grid([3, 3, 3], box(3, 3, 3).filter(([x, y, z]) => x !== 1 || y !== 1 || z !== 1))).length, 12, 'the walls of a hollow inside are drawn')
})

test('merged and single faces cover the same area', () => {
  const cubes = []
  for (let i = 0, r = 7; i < 9 * 8 * 7; i++) { r = (r * 1103515245 + 12345) % 2147483648; if (r % 5 > 1) cubes.push([i % 9, Math.floor(i / 9) % 8, Math.floor(i / 72), 1 + (r % 3)]) }
  const messy = grid([9, 8, 7], cubes), area = (list) => list.reduce((s, q) => s + q.w * q.h, 0)
  assert.equal(area(quads(messy)), quads(messy, false).length)
  assert.ok(quads(messy).length < quads(messy, false).length)
})

test('pieces that touch only by an edge are apart', () => {
  assert.deepEqual(pieces(grid([3, 3, 3], [[0, 0, 0, 1], [0, 0, 1, 1], [1, 1, 1, 1]])), [2, 1])
})

test('the packed rotation', () => {
  assert.deepEqual(rotation(0b0000100), [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
  // The example of the published description: rows (0 1 0), (0 0 -1), (-1 0 0).
  assert.deepEqual(rotation((1 << 0) | (2 << 2) | (0 << 4) | (1 << 5) | (1 << 6)), [[0, 1, 0], [0, 0, -1], [-1, 0, 0]])
})

// Body and arm as two objects in a group, the arm lying on its side; a third object on a hidden layer.
const figure = () => file(
  model([4, 2, 6], box(4, 2, 6)), model([2, 2, 4], box(2, 2, 4, 2)), model([1, 1, 1], box(1, 1, 1)),
  place(0, 1, {}, {}), group(1, 2, 4, 6),
  place(2, 3, { _name: 'body' }, { _t: '0 0 3' }), shape(3, 0),
  place(4, 5, { _name: 'arm' }, { _t: '4 0 5', _r: 2 | (1 << 2) | (1 << 6) }), shape(5, 1),
  place(6, 7, { _name: 'guide' }, {}, 1), shape(7, 2), layer(1, { _hidden: '1' }), rgba())

test('parts keep their names, places and turns, and hidden ones stay out', () => {
  const { parts } = readVox(figure())
  assert.deepEqual(parts.map((p) => [p.name, p.move, p.hidden]), [['body', [0, 0, 3], false], ['arm', [4, 0, 5], false], ['guide', [0, 0, 0], true]])
  const { json, parts: opened, png } = openGlb(toGlb(readVox(figure()), 0.5))
  assert.deepEqual(opened.map((p) => p.name), ['body', 'arm'])
  const [body, arm] = opened.map((p) => p.triangles)
  assert.deepEqual([span(body, 0), span(body, 1), span(body, 2)], [[-1, 1], [0, 3], [-0.5, 0.5]], 'z is up, half a metre a cube')
  assert.deepEqual([span(arm, 0), span(arm, 1)], [[1, 3], [2, 3]], 'the arm lies along x')
  for (const [name, triangles, cubes] of [['body', body, 48], ['arm', arm, 16]]) {
    assert.ok(triangles.every((t) => facing(t) > 0), `${name}: the winding agrees with the normal`)
    assert.ok(Math.abs(volume(triangles) - cubes / 8) < 1e-5, `${name}: closed, right side out, volume ${volume(triangles)}`)
  }
  assert.equal(Math.floor(arm[0].uv[0] * 256), 2, 'the colour is read from its own texel')
  const data = inflateSync(png.subarray(png.indexOf('IDAT') + 4, png.indexOf('IEND') - 8))
  assert.deepEqual([...data.subarray(1 + 4, 1 + 12)], [200, 10, 20, 255, 30, 220, 40, 255])
  assert.equal(json.samplers[0].magFilter, 9728, 'nearest, or neighbouring colours run into each other')
})

test('a hinge moves the turning point and not the part', () => {
  const plain = openGlb(toGlb(readVox(figure()), 0.5)), hinged = openGlb(toGlb(readVox(figure()), 0.5, { body: 'top', arm: 'bottom' }))
  for (const i of [0, 1]) for (const axis of [0, 1, 2]) assert.deepEqual(span(hinged.parts[i].triangles, axis), span(plain.parts[i].triangles, axis))
  assert.deepEqual(hinged.json.nodes.map((n) => n.translation[1]), [3, 2], 'the top of the body, the lower side of the lying arm')
  assert.throws(() => toGlb(readVox(figure()), 0.5, { tail: 'top' }), /no part is named tail/)
})

test('a turned part in a turned and moved group, with sides of odd length', () => {
  // By hand: (0.5 0.5 0.5) - (1 1 2), turned by the part, + (1 2 3), turned by the group, + (10 0 0) = (6.5 0.5 2.5).
  const vox = readVox(file(model([3, 2, 5], [[0, 0, 0, 1]]), place(0, 1, {}, { _t: '10 0 0', _r: 1 | (1 << 4) }), group(1, 2), place(2, 3, { _name: 'a' }, { _t: '1 2 3', _r: (2 << 2) | (1 << 5) }), shape(3, 0), rgba()))
  const [{ triangles }] = openGlb(toGlb(vox, 1)).parts
  assert.deepEqual([0, 1, 2].map((axis) => span(triangles, axis)), [[6, 7], [2, 3], [-1, 0]])
})

test('size and hinge follow the cubes and not the empty grid round them', () => {
  const vox = readVox(file(model([10, 10, 20], box(2, 2, 6).map(([x, y, z, c]) => [x + 4, y + 4, z + 4, c])), place(0, 1, { _name: 'arm_l' }, { _t: '0 0 10' }), shape(1, 0), rgba()))
  assert.match(about(vox).text, /arm_l: 2 x 2 x 6 cubes/)
  assert.equal(openGlb(toGlb(vox, 1, { arm_l: 'top' })).json.nodes[0].translation[1], 10)
})

test('one pose of what moves: frames without a scene part, and a resting pose beside the frames', () => {
  const old = readVox(file(chunk('PACK', int(2)), model([1, 1, 1], box(1, 1, 1)), model([1, 1, 1], box(1, 1, 1)), rgba()))
  assert.deepEqual(old.parts.map((p) => [p.model, p.frames]), [[0, 2]])
  const moving = readVox(file(model([1, 1, 1], box(1, 1, 1)), chunk('nTRN', Buffer.concat([int(0), dict({ _name: 'lift', _frm_t: '29 0 20' }), int(1, -1, -1, 2), dict({ _t: '-23 0 20', _f: '0' }), dict({ _t: '29 0 20', _f: '9' })])), shape(1, 0), rgba()))
  assert.deepEqual(moving.parts.map((p) => [p.move, p.frames]), [[[29, 0, 20], 2]])
})

test('a damaged file ends with a plain message, and soon', { timeout: 5000 }, () => {
  const one = model([1, 1, 1], box(1, 1, 1)), below = file(one, rgba())
  below.writeInt32LE(-12, 24)
  const bad = [below, file(chunk('SIZE', int(1, 1, 1)), chunk('XYZI', int(2147483647)), rgba()), file(chunk('XYZI', int(0))), file(model([2000, 2000, 2000], [[0, 0, 0, 1]])), file(one, chunk('nTRN', int(0, 2147483647, -4, -4))),
    file(one, place(0, 1, {}, {}), group(1, 2, 2), place(2, 1, {}, {})), file(one, place(0, 1, {}, { _t: 'left' }), shape(1, 0)), file(one, chunk('RGBA', Buffer.alloc(12)))]
  for (const data of bad) assert.throws(() => readVox(data), /the file is damaged|the format allows/)
  assert.equal(readVox(file(model([2, 2, 2], [[3, 0, 0, 1]]), rgba())).models[0].cells.some(Boolean), false, 'a cube outside the size is left out')
})

test('a mirrored part is not inside out', () => {
  const vox = readVox(file(model([2, 3, 4], box(2, 3, 4)), place(0, 1, { _name: 'left' }, { _r: (1 << 2) | (1 << 4) }), shape(1, 0), rgba()))
  const [{ triangles }] = openGlb(toGlb(vox, 1)).parts
  assert.ok(triangles.every((t) => facing(t) > 0))
  assert.ok(Math.abs(volume(triangles) - 24) < 1e-5)
})

test('the report names what will hurt later', () => {
  const vox = readVox(file(model([3, 1, 1], [[0, 0, 0, 1], [2, 0, 0, 2]]), model([2, 2, 2], box(2, 2, 2)), place(0, 1, {}, {}), group(1, 2, 4), place(2, 3, {}, {}), shape(3, 0), place(4, 5, {}, {}), shape(5, 1, 0), rgba()))
  const { text } = about(vox, 0.1)
  assert.match(text, /3 x 1 x 1 cubes .*0\.3 x 0\.1 x 0\.1 m, 2 filled, 2 colours/)
  assert.match(text, /2 pieces that do not touch/)
  assert.match(text, /2 animation frames; only one pose is read/)
  assert.match(text, /have no name or share one/)
  assert.match(text, /96 as single cubes, 48 visible faces only, 12 merged/)
})

test('command line: info, glb and plain errors', () => {
  const dir = mkdtempSync(join(tmpdir(), 'voxels-'))
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })
  try {
    const vox = join(dir, 'a.vox'), glb = join(dir, 'a.glb')
    writeFileSync(vox, figure())
    assert.match(run('info', vox).stdout, /3 model\(s\), 2 visible part\(s\), 1 hidden/)
    const made = run('glb', vox, glb, '--cube', '0.1')
    assert.equal(made.status, 0, made.stderr)
    openGlb(readFileSync(glb))
    assert.equal(run('glb', vox, glb, '--cube', '0.1', '--top', 'arm').status, 0)
    assert.equal(openGlb(readFileSync(glb)).json.nodes[1].translation[1].toFixed(2), '0.60')
    for (const args of [[], ['info'], ['glb', vox, glb], ['glb', vox, join(dir, 'a.obj'), '--cube', '1'], ['info', vox, '--cube', 'x'], ['glb', vox, glb, '--cube', '1', '--top', 'tail'], ['info', join(dir, 'none.vox')]]) {
      const r = run(...args)
      assert.equal(r.status, 1, args.join(' '))
      assert.match(r.stderr, /^voxels: /)
      assert.doesNotMatch(r.stderr, /\n\s+at /)
    }
    writeFileSync(vox, 'not one')
    assert.match(run('info', vox).stderr, /not a MagicaVoxel file/)
    writeFileSync(vox, figure().subarray(0, 200))
    assert.match(run('info', vox).stderr, /ends inside/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
