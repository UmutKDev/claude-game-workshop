// The pure parts of stage 5: the ground, the layout and the drawn surfaces. Sizes come from the
// packed models themselves, so a layout that would put a crypt on the road fails here. The picture
// is judged on captured frames, not here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createRoute, mulberry32, regionAt } from '../src/route.js'
import { tuning } from '../src/state.js'
import { createField, groundArrays, regionWeights } from '../src/world/ground.js'
import { CLEAR, FLAMES, SIZE, createLayout, hides } from '../src/world/layout.js'
import * as surfaces from '../src/world/surfaces.js'
import { readModel } from '../tools/pack-assets.mjs'

const ROAD = 0.25 // ROAD_HEIGHT of src/scene.js, which node cannot load
const route = createRoute()
const field = createField(route)
const { pieces, flames } = createLayout(field, mulberry32)

// The box of each model over all its nodes: [half the width, height, half the depth].
const { json } = readModel(fileURLToPath(new URL('../assets/world.glb', import.meta.url)))
const box = { stone: [0.5, 1, 0.5], tuft: [0.3, 0.5, 0.3], leaves: [0.5, 0.1, 0.5], rock: [1.2, 1.1, 1.2], farpine: [0.35, 1, 0.35] }
for (const index of json.scenes[0].nodes) {
  const top = json.nodes[index]
  const size = [0, 0, 0]
  const visit = (node, at) => {
    const from = at.map((v, i) => v + (node === top ? 0 : (node.translation?.[i] ?? 0)))
    for (const { attributes } of node.mesh === undefined ? [] : json.meshes[node.mesh].primitives) {
      const { min, max } = json.accessors[attributes.POSITION]
      for (const i of [0, 2]) size[i] = Math.max(size[i], Math.abs(from[i] + min[i]), Math.abs(from[i] + max[i]))
      size[1] = Math.max(size[1], from[1] + max[1])
    }
    for (const child of node.children ?? []) visit(json.nodes[child], from)
  }
  visit(top, [0, 0, 0])
  box[top.name] = size
}
// What a placed piece takes up across the road, as offsets, and where its top is above the surface.
function extent({ prop, offset, scale, yaw, pitch, base }) {
  const [x, y, z] = box[prop].map((v, i) => v * scale[i])
  if (Math.abs(pitch) > 1) { // it lies: from its foot to where its top came down
    const tip = offset + Math.sign(pitch) * y * Math.sin(yaw)
    return { left: Math.min(offset, tip) - x * Math.abs(Math.cos(yaw)), right: Math.max(offset, tip) + x * Math.abs(Math.cos(yaw)), top: base + z - ROAD }
  }
  const round = /^(pumpkin|tree|rock)/.test(prop) // a turn changes nothing
  const side = round ? Math.max(x, z) : x * Math.abs(Math.cos(yaw)) + z * Math.abs(Math.sin(yaw))
  return { left: offset - side, right: offset + side, top: base + y - ROAD }
}
// Metres from the centre line to the nearest part of a piece.
const inner = (piece) => { const { left, right } = extent(piece); return left < 0 && right > 0 ? 0 : Math.min(Math.abs(left), Math.abs(right)) }
const END = route.length + 82 // the road has ended: the great crypt closes it
const scenery = pieces.filter(({ role }) => role === 'scenery')
const where = ({ prop, distance, offset }) => `${prop} at ${distance.toFixed(1)}, ${offset.toFixed(1)}`
const lies = /^(leaves|tuft|path|bone)/ // flat or soft: nobody would steer round it

test('the same seed gives the same layout and the same ground', () => {
  assert.deepEqual(createLayout(createField(createRoute()), mulberry32).pieces, pieces)
  assert.deepEqual(groundArrays(createField(createRoute())).positions, groundArrays(field).positions)
})

test('every piece is a model of the pack or a shape the stage makes', () => {
  for (const { prop } of pieces) assert.ok(prop in box, prop)
  for (const prop of [...Object.keys(SIZE), ...Object.keys(FLAMES)]) assert.ok(prop in box, prop)
  for (const [prop, [radius, height]] of Object.entries(SIZE)) assert.ok(Math.abs(Math.max(box[prop][0], box[prop][2]) - radius) < 0.1 && Math.abs(box[prop][1] - height) < 0.1, prop)
})

test('nothing solid stands on the road but the blocks of the rules', () => {
  const half = tuning.roadWidth / 2
  for (const piece of pieces) {
    if (lies.test(piece.prop) || piece.role === 'kerb' || piece.role === 'block' || piece.distance < -40 || piece.distance > END) continue
    // The opening of the arch model is 3 m wide; its feet stand outside that.
    const nearest = piece.role === 'arch' ? 1.5 * piece.scale[0] : inner(piece)
    assert.ok(nearest > half, `${where(piece)} comes to ${nearest.toFixed(2)} m from the middle`)
  }
})

test('nothing over 2 m stands near the road but arches and lantern posts', () => {
  for (const piece of scenery) {
    const { top } = extent(piece)
    if (top > 2 && piece.distance > -40 && piece.distance < END) assert.ok(inner(piece) >= CLEAR - 0.05, `${where(piece)}, ${top.toFixed(1)} m high, ${inner(piece).toFixed(2)} m from the middle`)
  }
})

test('nothing tall comes between the follow camera and the road', () => {
  for (const piece of scenery) {
    if (Math.abs(piece.offset) > 24 || piece.distance < 8 || piece.distance > route.length || piece.prop === 'stone') continue
    const { left, right, top } = extent(piece)
    if (top > 2) assert.ok(!hides(route, piece, (right - left) / 2, top + ROAD), where(piece))
  }
})

test('the kerb stones mark both edges with no gap a player could miss', () => {
  for (const edge of [-1, 1]) {
    const stones = pieces.filter((piece) => piece.role === 'kerb' && Math.sign(piece.offset) === edge)
    assert.ok(stones[0].distance < -38 && stones.at(-1).distance > route.length + 78)
    stones.slice(1).forEach((stone, i) => {
      const gap = stone.distance - stones[i].distance - (stone.scale[2] + stones[i].scale[2]) / 2
      assert.ok(gap < 0.3, `a gap of ${gap.toFixed(2)} m at ${stone.distance.toFixed(1)}`)
    })
    for (const { base, scale } of stones) assert.ok(base + scale[1] > ROAD + 0.05, 'it stands above the road')
  }
})

test('every region has its own things, and both ends of the road are dressed', () => {
  const inside = (from, to) => new Set(scenery.filter(({ distance }) => distance >= from && distance < to).map(({ prop }) => prop))
  const [forest, graveyard, court] = route.regions.map(({ from, to }) => inside(from + 12, to - 12))
  for (const prop of ['tree_pine_yellow_small', 'shrine_candles', 'bench', 'pumpkin_orange_jackolantern']) assert.ok(forest.has(prop) && !graveyard.has(prop) && !court.has(prop), prop)
  for (const prop of ['grave_A', 'grave_B', 'fence_pillar']) assert.ok(graveyard.has(prop) && !forest.has(prop) && !court.has(prop), prop)
  for (const prop of ['pillar', 'arch', 'shrine']) assert.ok(court.has(prop) && !forest.has(prop) && !graveyard.has(prop), prop)
  assert.ok(inside(-40, 0).size > 6, 'behind the start')
  assert.ok(inside(route.length, route.length + 100).has('crypt'), 'beyond the gate')
  // An arch stands where a region begins. The last checkpoint is inside a region and on a bend: it has none.
  assert.deepEqual(pieces.filter(({ prop, role }) => prop === 'arch' && role === 'arch').map(({ distance }) => distance), route.regions.slice(1).map(({ from }) => from))
  for (const { from } of route.regions) assert.ok(route.checkpoints.includes(from), `a checkpoint at ${from}`)
})

test('each block of the rules has models that fill its box and stay under 1.4 m', () => {
  for (const block of route.blocks) {
    const parts = pieces.filter(({ role, distance }) => role === 'block' && Math.abs(distance - block.distance) < 1)
    assert.ok(parts.length > 0, block.id)
    const [left, right] = [Math.min(...parts.map((piece) => extent(piece).left)) - block.offset, Math.max(...parts.map((piece) => extent(piece).right)) - block.offset]
    assert.ok(Math.abs(left + tuning.blockWidth / 2) < 0.15 && Math.abs(right - tuning.blockWidth / 2) < 0.15, `${block.id}: ${left.toFixed(2)} to ${right.toFixed(2)}`)
    const top = Math.max(...parts.map((piece) => extent(piece).top))
    assert.ok(top > 0.6 && top <= 1.4, `${block.id} is ${top.toFixed(2)} m high`)
  }
})

test('every flame of the layout is listed where its model stands', () => {
  assert.equal(flames.length, pieces.filter(({ prop }) => prop in FLAMES).length)
  const lanterns = flames.filter(({ small }) => !small)
  for (const { distance, offset, height } of flames) assert.ok([distance, offset, height].every(Number.isFinite) && height > 0.2)
  const near = (id) => { const { from, to } = route.regions.find((r) => r.id === id); return lanterns.filter(({ distance }) => distance > from && distance < to).length }
  assert.ok(near('graveyard') > near('forest'), 'more lanterns among the graves')
  for (const { offset, height } of lanterns) assert.ok(Math.abs(offset) > 3 && height > 1.5 && height < 3.5)
})

test('the ground is level at the road, lower than its surface, and rises to hills', () => {
  for (let d = -40; d <= route.length + 80; d += 5) {
    for (const side of [-1, 1]) {
      assert.ok(field.heightAt(d, side * 3) < ROAD - 0.05)
      assert.ok(field.heightAt(d, side * 6) < 0.8)
      assert.ok(field.heightAt(d, side * 90) > 4, `${d}: ${field.heightAt(d, side * 90)}`)
    }
  }
  const { positions, colours, uvs, index } = groundArrays(field)
  assert.ok([...positions, ...colours, ...uvs].every(Number.isFinite))
  assert.equal(positions.length / 3, colours.length / 4)
  assert.ok(Math.max(...index.slice(0, 1000)) < positions.length / 3 && index.length / 3 < 40000)
})

test('the nearest point of the road is found again from a place beside it', () => {
  for (let d = -30; d <= route.length + 60; d += 7) {
    for (const offset of [-20, -5, 0, 5, 20]) {
      const piece = { distance: d, offset }
      const c = field.line.reduce((a, b) => (Math.abs(b.d - d) < Math.abs(a.d - d) ? b : a))
      const at = field.nearest(c.x + Math.cos(c.heading) * offset, c.z - Math.sin(c.heading) * offset)
      assert.ok(Math.abs(at.offset - piece.offset) < 0.1 && Math.abs(at.distance - c.d) < 0.6, JSON.stringify([d, offset, at]))
    }
  }
})

test('the shares of the regions add up to 1 and change over at the borders', () => {
  for (let d = -40; d < route.length + 80; d += 3) assert.ok(Math.abs(regionWeights(route.regions, d).reduce((a, b) => a + b) - 1) < 1e-9)
  for (const { from, to, id } of route.regions) assert.equal(route.regions[regionWeights(route.regions, (from + to) / 2).indexOf(1)].id, regionAt((from + to) / 2).id, id)
})

test('each surface is drawn from its seed, tiles and has relief', () => {
  for (const draw of ['leafLitter', 'coldTurf', 'brokenFloor', 'cobbles', 'flagstones', 'greatSlabs']) {
    const { width, height, data } = surfaces[draw](mulberry32(5))
    assert.deepEqual(surfaces[draw](mulberry32(5)).data, data, draw)
    assert.equal(data.length, width * height * 4)
    const spread = (channel) => { let [low, high] = [255, 0]; for (let i = channel; i < data.length; i += 4) { low = Math.min(low, data[i]); high = Math.max(high, data[i]) } return high - low }
    for (const channel of [0, 1, 2, 3]) assert.ok(spread(channel) > 60, `${draw}, channel ${channel}: ${spread(channel)}`)
    // The step over the seam is no larger than the steps inside the picture.
    const step = (a, b) => { let sum = 0; for (let y = 0; y < height; y++) sum += Math.abs(data[(y * width + a) * 4 + 2] - data[(y * width + b) * 4 + 2]); return sum / height }
    let most = 0
    for (let x = 0; x < width - 1; x++) most = Math.max(most, step(x, x + 1))
    assert.ok(step(width - 1, 0) <= most * 1.2 + 1, draw)
  }
})
