// Where everything of stage 5 stands: places made by hand at the bends and the borders, rows and
// walls worked out along the road, and trees, grass and stones scattered by a seed round them.
// Pure: no three.js. The layout is the same on every load.
//
// A piece is { prop, distance, offset, yaw, pitch, roll, scale: [x, y, z], base, tint, role }.
// `prop` is a model of assets/world.glb or one of the shapes 5-world.js makes itself: stone, tuft,
// leaves, rock, farpine. `base` is the world height of its foot. At yaw 0 its front looks back along the
// road, at the runner; a quarter turn looks to the right. `role` is 'scenery', or 'arch', 'lantern',
// 'block' and 'kerb' for what may stand where scenery may not.
import { FOLLOW_DISTANCE, FOLLOW_HEIGHT } from '../shot.js'
import { centreAt, regionAt } from '../route.js'
import { noise, regionWeights, smooth } from './ground.js'

export const SEED = 7360
export const CLEAR = 5.5 // metres from the centre line: nothing over 2 m high stands nearer
const ROAD_HEIGHT = 0.25 // as scene.js draws the slab
const START_GATE = -36 // the closed gate behind the start: the warden has come this way
export const GATE_SCALE = [2.25, 2.1, 2.2] // the opening of the arch model is 3 m wide, the road 6

// Metres at scale 1: how far a model reaches from its middle, and its height. For the ones the
// scatter has to keep apart; tests/world.test.mjs holds them against the models.
export const SIZE = Object.freeze({
  tree_pine_orange_large: [2.4, 6.9], tree_pine_yellow_large: [2.4, 6.9], tree_pine_orange_medium: [1.8, 5.4], tree_pine_yellow_medium: [1.8, 5.4],
  tree_pine_orange_small: [1.25, 3.7], tree_pine_yellow_small: [1.25, 3.7], tree_dead_large: [1.35, 4.8], tree_dead_medium: [1.35, 3.9], tree_dead_small: [1.25, 2.7],
})
// Where a flame burns on a model, in its own axes: `lamp` gives light through its own glass, every
// other point is a wick and carries a small flame of its own.
export const FLAMES = Object.freeze({
  post_lantern: { lamp: [0, 2.15, 1] }, lantern_standing: { lamp: [0, 0.45, 0], small: true }, pumpkin_orange_jackolantern: { lamp: [0, 0.5, 0.3], small: true },
  candle: { wicks: [[0, 0.79, 0]] }, candle_melted: { wicks: [[0, 0.63, 0]] }, candle_triple: { wicks: [[0.21, 0.79, -0.04], [0, 0.63, 0], [0.18, 0.57, 0.12]] },
  plaque_candles: { wicks: [[0.35, 1.13, 0.11], [0.13, 0.98, 0.15], [-0.29, 1.03, -0.13], [-0.81, 0.86, 0.21]] },
  shrine_candles: { wicks: [[0.02, 1.79, -0.1], [-0.06, 1.68, 0.03], [0.1, 1.64, -0.01], [-0.1, 1.19, 0.32]] },
  skull_candle: { wicks: [[0.1, 1.24, -0.23], [-0.08, 1.1, -0.02], [0.14, 1.04, -0.01]] },
})

const PALE = [0xd9c8aa, 0xb8c1c9, 0xd2b9a2] // kerb stones by region: the palest thing on the ground
const ROCK = [0x8a7f74, 0x7b8488, 0x85787a]
const WALL = 0x808c92 // the gray of the models' own stone
const GRASS = [[0xa08a3e, 0x86803c, 0xc0903e], [0x86987a, 0x6f8468, 0xa0a886], [0x9a7f62, 0x7a6354, 0xac8a68]]
const FALLEN = [0xd9772e, 0xc0522a, 0xe0a03a, 0x9a4a2c]
const FAR = [[0xb5562c, 0xc98a35, 0x94452c, 0xa86a30], [0x4d5f5c, 0x59665f, 0x6b6a52], [0x5f3c40, 0x6e4238, 0x4d363f]]
const QUARTER = Math.PI / 2

// Would a thing this wide and high at this place come between the follow camera and the road? It
// draws the lines from the camera to both edges and the middle of the road, to 32 m ahead of the
// runner, for each place of the runner from which the thing is ahead.
export function hides(route, { distance, offset }, radius, top) {
  const at = centreAt(route, distance)
  const [x, z] = [at.x + Math.cos(at.heading) * offset, at.z - Math.sin(at.heading) * offset]
  const eyeHeight = FOLLOW_HEIGHT + ROAD_HEIGHT
  if (top <= ROAD_HEIGHT) return false
  for (let runner = distance - 34; runner <= distance + FOLLOW_DISTANCE; runner += 3) {
    const eye = centreAt(route, runner - FOLLOW_DISTANCE)
    for (let ahead = 0; ahead <= 32; ahead += 4) {
      const road = centreAt(route, runner + ahead)
      for (const edge of [-3, 0, 3]) {
        const [dx, dz] = [road.x + Math.cos(road.heading) * edge - eye.x, road.z - Math.sin(road.heading) * edge - eye.z]
        const t = ((x - eye.x) * dx + (z - eye.z) * dz) / (dx * dx + dz * dz)
        if (t <= 0 || t >= 1) continue
        if (Math.hypot(eye.x + dx * t - x, eye.z + dz * t - z) < radius && eyeHeight + (ROAD_HEIGHT - eyeHeight) * t < top) return true
      }
    }
  }
  return false
}

export function createLayout(field, seeded) {
  const { route } = field
  const rand = seeded(SEED)
  const pieces = []
  const taken = [] // circles no scattered thing may stand in
  const between = (low, high) => low + (high - low) * rand()
  const pick = (list) => list[Math.floor(rand() * list.length)]
  const regionOf = (distance) => route.regions.indexOf(regionAt(distance))
  const world = (distance, offset) => { const c = centreAt(route, distance); return [c.x + Math.cos(c.heading) * offset, c.z - Math.sin(c.heading) * offset] }

  function put(prop, distance, offset, { yaw = 0, pitch = 0, roll = 0, scale = 1, lift = 0, base = field.heightAt(distance, offset), tint = null, role = 'scenery' } = {}) {
    const piece = { prop, distance, offset, yaw, pitch, roll, scale: Array.isArray(scale) ? scale : [scale, scale, scale], base: base + lift, tint, role }
    pieces.push(piece)
    return piece
  }
  const keepFree = (distance, offset, radius) => { const [x, z] = world(distance, offset); taken.push({ x, z, radius }) }
  const isFree = (x, z, radius) => taken.every((c) => Math.hypot(c.x - x, c.z - z) > c.radius + radius)
  // A place made by hand: pieces by their own x (right) and z (towards the one who looks at it)
  // round a middle that is turned as a whole.
  function place(distance, offset, yaw, radius, build) {
    keepFree(distance, offset, radius)
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    const where = (x, z) => [distance - (z * c - x * s), offset + x * c + z * s]
    const at = (prop, x, z, options = {}) => put(prop, ...where(x, z), { ...options, yaw: yaw + (options.yaw ?? 0) })
    at.ground = (x, z) => field.heightAt(...where(x, z))
    build(at)
  }

  // ---- what the places are made of

  const lantern = (distance, side, offset = 4.8) => { put('post_lantern', distance, side * offset, { yaw: -side * QUARTER, scale: 1.12, role: 'lantern' }); keepFree(distance, side * offset, 1.4) }
  // A broken wall of loose stones, `length` across and `courses` high at its best end.
  function wall(at, x, z, yaw, length, courses, base = at.ground(x, z)) {
    const count = Math.round(length / 1.15)
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    const lean = rand() < 0.5
    for (let i = 0; i < count; i++) {
      const along = lean ? i / count : 1 - i / count
      const high = Math.max(1, Math.round(courses * (0.45 + 0.55 * along) - rand() * 1.8))
      for (let course = 0; course < high; course++) {
        const u = (i + (course % 2 ? 0.5 : 0) - (count - 1) / 2) * 1.15
        at('stone', x + u * c, z - u * s, { yaw: yaw + between(-0.05, 0.05), scale: [1.12, 0.66, 0.85 - course * 0.03], tint: shade(WALL), base, lift: course * 0.62 - 0.35 })
      }
    }
  }
  const shade = (hex) => { const light = between(0.84, 1.06); return [16, 8, 0].reduce((sum, shift) => sum | (Math.min(255, Math.round(((hex >> shift) & 255) * light)) << shift), 0) }
  const rubble = (distance, offset, count, spread) => { for (let i = 0; i < count; i++) { const size = between(0.25, 0.7); put('stone', distance + between(-spread, spread), offset + between(-spread, spread) * 0.8, { yaw: between(0, 3), roll: between(-0.3, 0.3), scale: [size * 1.3, size * 0.8, size], lift: -0.08, tint: shade(ROCK[regionOf(distance)]) }) } }

  // Flat stones from the edge of the road to a place, for the eye to follow.
  function path(distance, offset, toDistance, toOffset) {
    const steps = Math.round(Math.hypot(toDistance - distance, toOffset - offset) / 1.75)
    for (let i = 0; i < steps; i++) {
      const [d, o] = [distance + ((toDistance - distance) * i) / steps, offset + ((toOffset - offset) * i) / steps]
      const [x, z] = [field.heightAt(d, o + 0.5) - field.heightAt(d, o - 0.5), field.heightAt(d - 0.5, o) - field.heightAt(d + 0.5, o)]
      put(pick(['path_A', 'path_B', 'path_C']), d, o, { roll: Math.atan(x), pitch: -Math.atan(z), scale: [0.95, 0.9, 0.95] })
      keepFree(d, o, 1.3)
    }
  }

  const shrine = (at) => {
    at('shrine_candles', 0, 0, { scale: 1.7, lift: -0.05 })
    at('pumpkin_orange_jackolantern', 1.9, 0.9, { yaw: 0.25, scale: 0.95 })
    at('pumpkin_orange', -1.7, 0.7, { yaw: 1, scale: 1.1 })
    at('pumpkin_yellow_small', -1.2, 1.7, { scale: 1.1 })
    at('candle_triple', 1, 1.7, { scale: 1.1 })
    at('candle', -0.6, 1.6)
    at('candle_melted', 0.3, 2.1)
    at('post_lantern', -3.3, 0.6, { yaw: 0.35, scale: 1.15 })
    at('bench', 3.9, 2.2, { yaw: -0.75 })
  }
  const pumpkins = (at) => {
    at('pumpkin_orange_jackolantern', 0, 0, { scale: 1.6 })
    for (const [prop, x, z, scale] of [['pumpkin_orange', -2, 0.6, 1.25], ['pumpkin_yellow', 1.9, 0.9, 1.15], ['pumpkin_orange_small', -1, 1.7, 1.2], ['pumpkin_yellow_small', 0.9, 1.9, 1.2], ['pumpkin_orange', 3.3, -0.6, 1], ['pumpkin_yellow', -3.4, -0.7, 1.1], ['pumpkin_orange_small', 2.9, 1.9, 1], ['pumpkin_orange_jackolantern', -3, 2, 0.8]]) at(prop, x, z, { scale, yaw: between(-0.5, 0.5) })
    at('fence_broken', -1.5, -2.6, { yaw: 0.08 })
    at('fence_pillar_broken', 1.8, -2.5, {})
    at('lantern_standing', 1.8, -2.5, { lift: 1.45, scale: 0.9 })
  }
  // An old camp where the wood turns bad: the graves begin before the wall does.
  const camp = (at) => {
    at('tree_dead_large', 0, -1.5, { scale: 1.5, yaw: 0.6 })
    at('coffin', -2.6, 0.8, { yaw: 1.1, scale: 0.75 })
    at('skull_candle', 0.6, 0.8, { scale: 0.8 })
    at('gravemarker_A', 2.1, 0.3, { roll: 0.12, scale: 1.2 })
    at('gravemarker_B', 3.4, -0.5, { roll: -0.1, scale: 1.2 })
    at('ribcage', 1.6, 2, { lift: 0.4 })
    at('lantern_standing', -1, 1.7)
  }
  const crypt = (at, scale = 1.05) => {
    at('crypt', 0, 0, { scale, lift: -0.35 })
    const front = 4 * scale
    at('plaque_candles', 0, front + 1.6, { scale: 1.1 })
    for (const side of [-1, 1]) {
      at('lantern_standing', side * 1.9, front + 0.7, { scale: 1.1 })
      at('fence_pillar', side * 4.4, front + 1, { scale: 1.1 })
      at('fence', side * 6.9, front + 1, { scale: 1.1 })
      at('post_skull', side * 3.2, front + 3.4, { scale: 1.05, yaw: side * -0.3 })
    }
    at('skull_candle', 1.9, front + 2.6, { yaw: -0.4, scale: 0.8 })
    at('coffin', -3.4, front - 0.3, { yaw: 0.5, scale: 0.8 })
  }
  const deadTreeHill = (at) => {
    at('tree_dead_large', 0, 0, { scale: 2.1, yaw: 0.4, lift: -0.2 })
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.55; at(i % 2 ? 'gravemarker_A' : 'gravemarker_B', Math.sin(a) * (3.2 + (i % 3)), Math.cos(a) * (3 + (i % 3)), { yaw: between(-0.3, 0.3), roll: between(-0.18, 0.18), scale: 1.25 }) }
    at('candle_triple', 0.8, 1.6, { scale: 1.2 })
    at('coffin', -2.4, 1.3, { yaw: 0.7, scale: 0.8 })
    at('coffin', 2.9, 0.6, { yaw: -0.9, scale: 0.8 })
    at('skull', 1.2, 2.7, { yaw: 0.4, scale: 0.7 })
    at('ribcage', -0.7, 2.9, { lift: 0.4, yaw: 0.5 })
  }
  // The end wall of a chapel that is gone, with its window arch still standing.
  const chapel = (at) => {
    at('arch', 0, -2, { scale: [1.75, 1.75, 1.4], lift: -0.4 })
    wall(at, -6.6, -2, 0.1, 5.6, 8)
    wall(at, 6.6, -2, -0.1, 5.6, 7)
    wall(at, -9.4, 1.7, 1.35, 5, 5)
    wall(at, 9.4, 1.7, -1.35, 5, 4)
    at('shrine', 0, -0.6, { scale: 1.5 })
    at('skull_candle', 0, 0.9, { scale: 1.1 })
    for (const side of [-1, 1]) {
      at('pillar', side * 5, 2.8, { scale: 1.15 })
      at('plaque_candles', side * 2.6, 0.6, { yaw: side * -0.4 })
    }
    at('fence_pillar_broken', -2.3, 4.6, { scale: 1.7, yaw: 0.3 })
  }
  const arcade = (at) => {
    for (const i of [-1, 0, 1]) at('arch', i * 7.4, -1, { scale: [1.75, 1.7, 1.5], lift: -0.4 })
    for (const i of [-1.5, -0.5, 0.5, 1.5]) at('pillar', i * 7.4, 1.4, { scale: [1.3, 1.45, 1.3], lift: -0.3 })
    at('crypt', 0, -10, { scale: 1.5, lift: -0.3 })
    wall(at, -14, -1, 0.15, 5, 6)
    wall(at, 14, -1, -0.15, 5, 7)
    at('lantern_standing', -7.4, 0.4, { scale: 1.3 })
    at('lantern_standing', 7.4, 0.4, { scale: 1.3 })
    at('skull', 2.2, 2.6, { yaw: 0.5, scale: 1.1 })
    at('ribcage', -2.4, 2.7, { lift: 0.45, scale: 1.2 })
  }

  // ---- the ends of the road and the borders

  // A wall across the valley: fences of the graveyard, or stone. It starts beyond the arch.
  function acrossTheValley(distance, make) {
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) make(side, side * (7.75 + i * 4.4), i)
    for (let offset = -34; offset <= 34; offset += 4) keepFree(distance, offset, 2)
  }
  const arch = (distance, prop = 'arch') => { put(prop, distance, 0, { scale: GATE_SCALE, base: 0, role: 'arch' }); for (const side of [-1, 1]) put('post_lantern', distance - 0.6, side * 5.25, { scale: 1.3, role: 'lantern' }) }
  const fenceAcross = (distance) => acrossTheValley(distance, (side, offset, i) => put(i === 3 && side > 0 ? 'fence_broken' : 'fence', distance, offset, { scale: [1.1, 1.25, 1.1], lift: -0.15 }))
  const stoneAcross = (distance, courses) => acrossTheValley(distance, (side, inner, i) => {
    const offset = inner + side * 0.75
    const base = field.heightAt(distance, offset)
    wall((prop, x, z, options) => put(prop, distance - z, offset + x, options), 0, 0, 0, 4.4, courses - (i > 2 ? 2 : 0), base)
    if (i % 2 === 0) put('pillar', distance - 0.9, offset + side * 2.2, { scale: [1.15, 1.2, 1.15], lift: -0.3 })
  })

  arch(START_GATE, 'arch_gate')
  fenceAcross(START_GATE)
  const [graves, court] = [route.regions[1].from, route.regions[2].from]
  arch(graves)
  fenceAcross(graves)
  arch(court)
  stoneAcross(court, 6)
  stoneAcross(route.length, 7)
  for (const side of [-1, 1]) put('post_lantern', route.length - 0.6, side * 5.25, { scale: 1.3, role: 'lantern' }) // the arch and its doors move: 5-world.js makes them
  // Beyond the gate an avenue leads to the great crypt, which closes the road.
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) put(i % 3 === 2 ? 'fence_pillar_broken' : 'pillar', route.length + 9 + i * 11, side * 7.2, { scale: i % 3 === 2 ? 2.2 : 1.35, lift: -0.2 })
  place(route.length + 90, 0, 0, 16, (at) => {
    at('crypt', 0, 0, { scale: [2.4, 2.1, 1.8], base: 0 })
    for (const side of [-1, 1]) {
      at('pillar', side * 9.5, 5, { scale: 1.8 })
      at('plaque_candles', side * 5.4, 9, { scale: 1.6 })
    }
  })

  // ---- the forest, bend by bend

  place(-15.5, -12, 2.5, 6, shrine) // the title shot looks at this one from the front
  place(-25, 9.5, -0.6, 4.5, pumpkins)
  put('bench', -4, -6.4, { yaw: 1.4 })
  put('fence_broken', 12, 8.6, { yaw: -1.35 })
  put('pumpkin_orange', 10.5, 7, { yaw: 1 })
  place(56, -12.5, 0.45, 6, pumpkins)
  put('tree_dead_large', 76, -9.5, { pitch: -1.5, yaw: 1.9, scale: 1.5, lift: 0.35 }) // it fell beside the road
  keepFree(76, -11, 4)
  place(110, 13, -0.5, 6.5, shrine)
  path(106, 4.4, 108.4, 10)
  put('fence_broken', 124, -7.4, { yaw: 1.5 })
  put('fence', 128.3, -7.6, { yaw: 1.62 })
  put('fence_broken', 132.6, -8, { yaw: 1.66 })
  place(160, -13.5, 0.5, 6, camp)
  put('gravestone', 171, 8.5, { yaw: -0.5, roll: 0.08 })
  put('gravestone', 174, -8.8, { yaw: 0.5, roll: -0.06, scale: 0.9 })

  // ---- the graveyard

  for (const [from, to, side] of [[185, 199, -1], [185, 199, 1], [234, 248, -1], [284, 299, 1], [334, 352, -1], [336, 350, 1]]) {
    for (let d = from + 2.1; d < to; d += 4.2) { put(rand() < 0.2 ? 'fence_broken' : 'fence', d, side * 6.6, { yaw: QUARTER, scale: [1.05, 0.8, 1], lift: -0.1 }); keepFree(d, side * 6.6, 1.6) }
  }
  place(226, 17, -0.6, 10, crypt)
  path(217, 4.4, 220.8, 12.6)
  place(243, -19, 0.7, 9, (at) => crypt(at, 0.85))
  place(276, -15.5, 0.5, 8, deadTreeHill)
  place(320, 18, -0.55, 10, crypt)
  path(311, 4.4, 314.6, 13.4)
  place(338, 21, -0.7, 8, (at) => crypt(at, 0.8))
  // The graveyard is walled: a fence on both sides behind the last graves, with a tree here and there.
  for (let d = graves + 2.4; d < court; d += 4.7) {
    for (const side of [-1, 1]) {
      const offset = side * (27 + 2 * Math.sin(d / 14))
      const [x, z] = world(d, offset)
      if (rand() < 0.08 || !isFree(x, z, 1)) continue
      put(rand() < 0.22 ? 'fence_broken' : 'fence', d, offset, { yaw: QUARTER, scale: [1.18, 1.05, 1], lift: -0.25 })
      keepFree(d, offset, 1.8)
    }
  }
  for (const [distance, offset, prop, scale] of [[190, -20, 'tree_pine_yellow_large', 1.25], [209, -13, 'tree_dead_large', 1.6], [212, 24, 'tree_pine_orange_large', 1.3], [236, 13, 'tree_dead_medium', 1.6], [252, 23, 'tree_pine_yellow_medium', 1.4], [259, -23, 'tree_pine_orange_large', 1.15], [288, -14, 'tree_dead_large', 1.7], [296, 22, 'tree_pine_orange_medium', 1.5], [306, -22, 'tree_pine_yellow_large', 1.2], [333, -13, 'tree_dead_medium', 1.7], [346, 24, 'tree_pine_orange_large', 1.1], [351, -21, 'tree_pine_yellow_medium', 1.5]]) {
    put(prop, distance, offset, { scale, yaw: rand() * 6, lift: -0.1 })
    keepFree(distance, offset, 2)
  }
  // Rows of graves, square to the road, with paths left between them.
  for (let d = 186; d < 354; d += 4.6) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 5; row++) {
        const [at, offset] = [d + between(-0.35, 0.35), side * (9.4 + row * 3.6 + between(-0.3, 0.3))]
        const [x, z] = world(at, offset)
        if (rand() < 0.2 + row * 0.07 || !isFree(x, z, 1.3)) continue
        const stone = pick(['grave_A', 'grave_A', 'grave_B', 'grave_B', 'gravestone', 'grave_A_destroyed', 'gravemarker_A', 'gravemarker_B'])
        const small = stone.startsWith('gravemarker') ? 1.2 : 0.82
        put(stone, at, offset, { yaw: between(-0.14, 0.14) + side * -0.18, roll: between(-0.05, 0.05), scale: small * between(0.92, 1.08), lift: -0.06 })
        if (rand() < 0.2) put(pick(['candle_triple', 'candle_melted', 'candle', 'skull_candle']), at - 1, offset + between(-0.5, 0.5), { scale: between(0.8, 1) })
        keepFree(at, offset, 1.2)
      }
    }
  }
  for (const [distance, offset] of [[203, -8], [214, 9], [254, 8.4], [262, -8.6], [291, -8.2], [305, -8], [329, 8.6]]) { put('post_skull', distance, offset, { yaw: Math.sign(-offset) * 0.8, scale: 1, tint: 0xd8ccc0 }); keepFree(distance, offset, 1.2) }

  // ---- the court

  for (const [from, to, sides] of [[367, 380, [-1, 1]], [413, 432, [-1, 1]], ]) {
    for (let d = from; d <= to; d += 6.4) {
      for (const side of sides) {
        const [offset, fate] = [side * 7.4, rand()]
        if (fate < 0.55) put('pillar', d, offset, { scale: [1.25, 1.25, 1.25], lift: -0.1, yaw: between(-0.1, 0.1) })
        else if (fate < 0.8) { put('fence_pillar_broken', d, offset, { scale: 2.3, lift: -0.1, yaw: between(-0.3, 0.3) }); rubble(d, side * 8.8, 4, 1.6) } else { // it lies where it fell, away from the road
          put('fence_pillar_broken', d, offset, { scale: [2.3, 1, 2.3], lift: -0.1 })
          put('pillar', d + 0.6, side * 9, { scale: 1.2, pitch: QUARTER, yaw: side * QUARTER + between(-0.3, 0.3), lift: 0.55 })
        }
        keepFree(d, offset, 2)
      }
    }
  }
  // What is left of the outer wall, high in places and gone in others, and two rows of arches on
  // the last straight.
  for (let d = court + 6; d < route.length - 3; d += 5.2) {
    for (const side of [-1, 1]) {
      const offset = side * (27 + 3 * Math.sin(d / 11 + side))
      const high = noise(d / 13 + side * 7, 3.5)
      if (high < 0.22) continue
      wall((prop, x, z, options) => put(prop, d - z, offset + x, options), 0, 0, QUARTER, 5.2, Math.round(3 + high * 9), field.heightAt(d, offset))
      if (high > 0.62 && rand() < 0.6) put('pillar', d + 2.6, offset - side, { scale: [1.5, 1.7, 1.5], lift: -0.4 })
      keepFree(d, offset, 3.4)
    }
  }
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      const d = 468 + i * 6.6
      // The feet of two arches share one pillar, so the whole row stands at one height.
      if ((i + side) % 4 !== 2) put('arch', d, side * 11.6, { yaw: QUARTER, scale: [1.6, 1.5, 1.4], base: field.heightAt(481, side * 11.6), lift: -0.5 })
      else rubble(d, side * 11.6, 9, 2.4)
      keepFree(d, side * 11.6, 3)
    }
  }
  place(400, -17, 0.55, 12, chapel)
  path(393, -4.4, 396.4, -11.4)
  place(452, 19, -0.5, 14, arcade)
  // What stands about in the open: low on the inside of a bend, where it could hide the road.
  for (const [distance, offset, prop, scale] of [[388, 9, 'fence_pillar_broken', 1.3], [396, 10.5, 'shrine', 0.8], [406, 8.4, 'fence_pillar_broken', 1.35], [386, -8.6, 'fence_pillar_broken', 2.2], [410, -8, 'pillar', 1.2], [437, -8.8, 'fence_pillar_broken', 1.35], [445, -10.5, 'shrine', 0.8], [453, -9, 'fence_pillar_broken', 1.3], [440, 9, 'pillar', 1.25], [461, 8.2, 'fence_pillar_broken', 2.2]]) {
    put(prop, distance, offset, { scale, yaw: between(-0.4, 0.4), lift: -0.12 })
    keepFree(distance, offset, 1.4)
    rubble(distance - 1.2, offset * 1.12, 5, 1.8)
  }
  // The keeper's ground: skulls on posts and fires on both sides, open in the middle.
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      const d = 504 + i * 7
      if (i % 2) { // a fire on a broken post
        put('fence_pillar_broken', d, side * 6, { scale: [1.7, 1.15, 1.7], lift: -0.1 })
        put('lantern_standing', d, side * 6, { scale: 1.35, lift: 1.55 })
      } else put('post_skull', d, side * 7, { yaw: side * -0.75, scale: 1.15, tint: 0xd8ccc0 })
      keepFree(d, side * 6.6, 1.8)
    }
  }
  for (const side of [-1, 1]) {
    place(520, side * 14, side * -0.9, 5, (at) => { wall(at, 0, -1.5, 0, 8, 6); at('crypt', 0, -8, { scale: 1.1, lift: -0.3 }); at('plaque_candles', 0, 0.8, { scale: 1.2 }); at('ribcage', 2.4, 0.8, { lift: 0.4 }); at('skull', -2.2, 0.9, { yaw: 0.4 }) })
    rubble(533, side * 9, 7, 2.5)
  }
  for (const [distance, offset, yaw] of [[372, -13, 0.6], [386, 11, -0.2], [420, 14, -0.4], [428, -15, 0.3], [481, 19, -0.3], [492, -19, 0.4]]) {
    place(distance, offset, yaw, 4.5, (at) => { wall(at, 0, 0, 0, 6.5, 6); wall(at, 3.6, 2, 1.5, 3.6, 4) })
    rubble(distance - 2.5, offset, 6, 2.6)
  }

  // ---- the stone blocks of the rules, each filling its box: 2 m across, 1 m along

  route.blocks.forEach(({ distance, offset }, i) => {
    const on = (prop, x, z, options) => put(prop, distance - z, offset + x, { role: 'block', ...options, base: ROAD_HEIGHT + (options.lift ?? 0), lift: 0 })
    const region = regionOf(distance)
    if (region === 0) {
      if (i % 2) { on('bench', 0, 0, { scale: [1, 1.1, 1.2] }); on('pumpkin_orange', -0.5, 0, { lift: 0.55, scale: 0.95, yaw: 0.4 }); on('pumpkin_yellow_small', 0.35, 0.05, { lift: 0.55, scale: 1.1 }) } else {
        on('pumpkin_orange', -0.5, 0, { scale: [1.02, 1.05, 1] })
        on('pumpkin_yellow', 0.5, 0, { scale: [1.02, 0.95, 1], yaw: 0.5 })
        on('pumpkin_orange_small', 0.02, 0.05, { lift: 0.6, scale: 1.35, yaw: 0.8 })
      }
    } else if (region === 1) {
      // Not a broken grave: it has the colour of the flagstones it would lie on.
      on('coffin', 0, 0, { yaw: QUARTER, scale: [0.5, 0.85, 0.667] })
      on('skull', 0.2, 0.05, { lift: 1.1, scale: 0.3, yaw: 0.3 })
    } else {
      on('pillar', -1, 0, { pitch: QUARTER, yaw: QUARTER, scale: [0.95, 0.455, 0.95], lift: 0.48 }) // a drum of a fallen pillar
      on('stone', -0.45, 0.1, { scale: [0.6, 0.38, 0.5], lift: 0.93, yaw: 0.3, tint: WALL })
    }
  })

  // ---- lanterns along the road, closer together among the graves

  let side = 1
  for (let d = 20; d < route.length - 4; ) {
    const region = regionOf(d)
    if ([graves, court, route.length].every((border) => Math.abs(d - border) > 7)) { lantern(d, side); side = -side }
    d += [23, 13, 19][region]
  }
  for (const [d, s] of [[-7, -1], [-22, 1], [route.length + 14, -1], [route.length + 14, 1], [route.length + 36, -1], [route.length + 36, 1], [route.length + 58, -1], [route.length + 58, 1]]) lantern(d, s)

  // ---- the edge of the road: pale stones, no two alike, with no gap wide enough to miss

  for (const edge of [-1, 1]) {
    for (let d = -40; d < route.length + 80; ) {
      const long = between(0.6, 1.25)
      const region = regionWeights(route.regions, d + long / 2, 2).findIndex((w) => w >= 0.5)
      put('stone', d + long / 2, edge * (3.02 + between(-0.05, 0.06)), { yaw: between(-0.09, 0.09), roll: between(-0.07, 0.07), scale: [between(0.36, 0.5), between(0.34, 0.5), long - 0.07], base: 0, tint: shade(PALE[region]), role: 'kerb' })
      d += long + between(0, 0.1)
    }
  }

  // ---- trees: a jittered grid thinned by noise, so that they stand in clumps with clearings

  const { x: endX, z: endZ } = centreAt(route, route.length + 110)
  const trees = [
    ['tree_pine_orange_large', 'tree_pine_orange_large', 'tree_pine_yellow_large', 'tree_pine_orange_small', 'tree_pine_yellow_small'],
    ['tree_dead_large', 'tree_dead_medium', 'tree_dead_small'],
    ['tree_dead_large', 'tree_dead_medium'],
  ]
  const STEP = 4.1
  for (let z = -75; z < endZ; z += STEP) {
    for (let x = -60; x < endX + 60; x += STEP) {
      const [px, pz] = [x + between(-1.5, 1.5), z + between(-1.5, 1.5)]
      const [chance, size, kind, turn, light] = [rand(), rand(), rand(), rand(), rand()]
      const at = field.nearest(px, pz)
      const out = Math.abs(at.offset)
      if (out < CLEAR || out > 46) continue
      const by = regionWeights(route.regions, at.distance, 9)
      const region = kind < by[0] ? 0 : kind < by[0] + by[1] ? 1 : 2
      const clump = noise(px / 11 + 20, pz / 11)
      if (region === 0 ? chance > smooth(0.3, 0.62, clump + (out - 12) / 90) : chance > smooth(0.4, 0.9, clump) * 0.24) continue
      // Two kinds are enough behind the first rows, and each kind is one more draw call.
      const prop = trees[region][Math.floor(size * (out > 14 && !region ? 3 : trees[region].length))]
      const scale = 0.85 + 0.55 * light + (region ? 0.35 : smooth(12, 26, out) * 0.3)
      const [radius, height] = SIZE[prop].map((v) => v * scale)
      const base = field.height(px, pz, at)
      if (out - radius < CLEAR + (region ? 0.5 : 0) || !isFree(px, pz, radius * 0.7) || (out < 18 && hides(route, at, radius, base + height))) continue
      taken.push({ x: px, z: pz, radius: radius * 0.45 })
      put(prop, at.distance, at.offset, { yaw: turn * Math.PI * 2, scale, base: base - 0.05, tint: region ? 0xffffff : [0xffffff, 0xffe9d8, 0xe9d6cf, 0xffd9c0][Math.floor(light * 4)] })
    }
  }
  // The woods on the hills: a few faces each, for the skyline.
  for (let z = -120; z < endZ + 40; z += 6.4) {
    for (let x = -170; x < endX + 150; x += 6.4) {
      const [px, pz, chance, size, light] = [x + between(-2.6, 2.6), z + between(-2.6, 2.6), rand(), rand(), rand()]
      const at = field.nearest(px, pz)
      const out = Math.abs(at.offset)
      const beyondEnd = at.distance < -46 || at.distance > route.length + 104
      if (beyondEnd ? out > 150 : out < 44 || out > 150) continue
      const by = regionWeights(route.regions, at.distance, 25)
      if (chance > smooth(0.3, 0.7, noise(px / 26, pz / 26 + 70)) * (by[0] * 0.95 + by[1] * 0.42 + by[2] * 0.36)) continue
      const list = FAR[by.indexOf(Math.max(...by))]
      const scale = 5.5 + size * 5
      put('farpine', at.distance, at.offset, { yaw: size * 9, scale: [scale * 0.62, scale, scale * 0.62], base: field.height(px, pz, at) - 0.3, tint: shade(list[Math.floor(light * list.length)]) })
    }
  }

  // ---- what covers the ground beside the road

  for (let d = -44; d < route.length + 84; d += 0.55) {
    const region = regionOf(d + between(-6, 6))
    const offset = (rand() < 0.5 ? -1 : 1) * between(5.2, 26)
    const [x, z] = world(d, offset)
    const clump = noise(x / 8 + 60, z / 8)
    const [kind, size] = [rand(), between(0.45, 1)]
    if (kind > 0.9 * smooth(0.3, 0.55, clump) + 0.08 || !isFree(x, z, 0.7)) continue
    if (kind < [0.16, 0.1, 0.16][region]) put('rock', d, offset, { yaw: rand() * 6, scale: [size, size * 1.1, size * 0.8], lift: -0.12, tint: shade(ROCK[region]) })
    else if (region === 0) put(pick(['tree_pine_orange_small', 'tree_pine_yellow_small']), d, offset, { yaw: rand() * 6, scale: 0.2 + size * 0.3, lift: -0.03 }) // saplings
    else for (let i = 0; i < 4; i++) put('tuft', d + between(-0.5, 0.5), offset + between(-0.5, 0.5), { yaw: rand() * 6, scale: 1.5 + size * between(0.6, 1.4), lift: -0.05, tint: shade(pick(GRASS[region])) })
  }

  for (let d = -42; d < route.length + 84; d += 0.09) {
    const edge = rand() < 0.5 ? -1 : 1
    const offset = edge * (3.45 + 14 * rand() ** 1.9)
    const [x, z] = world(d, offset)
    const by = regionWeights(route.regions, d)
    const region = by.indexOf(Math.max(...by))
    const lush = noise(x / 4.5, z / 4.5 + 33)
    const kind = rand()
    if (region === 0 && kind < 0.42) put('leaves', d, offset, { yaw: between(0, 6), scale: between(0.8, 1.5), lift: 0.03, tint: shade(pick(FALLEN)) })
    else if (lush > [0.42, 0.34, 0.6][region]) put('tuft', d, offset, { yaw: between(0, 6), scale: between(0.9, 1.2) * (0.7 + lush), lift: -0.03, tint: shade(pick(GRASS[region])) })
    else if (kind > [0.985, 0.98, 0.93][region] && Math.abs(offset) > 4.2) { const size = between(0.15, 0.42); put('rock', d, offset, { yaw: between(0, 3), scale: [size * 1.2, size, size], lift: -0.05, tint: shade(ROCK[region]) }) }
  }
  // Stray bones and pumpkins, a few to a region.
  for (let d = -30; d < route.length + 60; d += 3.4) {
    const offset = (rand() < 0.5 ? -1 : 1) * between(4.6, 11)
    const [x, z] = world(d, offset)
    if (rand() < 0.45 || !isFree(x, z, 0.8)) continue
    const prop = pick([['pumpkin_orange', 'pumpkin_yellow', 'pumpkin_orange_small', 'pumpkin_yellow_small', 'pumpkin_orange_small'], ['bone_A', 'bone_C', 'skull', 'bone_B'], ['skull', 'bone_C', 'ribcage', 'bone_A']][regionOf(d)])
    put(prop, d, offset, { yaw: between(0, 6), scale: prop === 'skull' ? 0.6 : between(0.85, 1.15), lift: prop === 'ribcage' ? 0.38 : prop.startsWith('bone') ? 0.1 : -0.04 })
  }

  return { pieces, flames: flamesOf(pieces) }
}

// The light of each piece that burns, as { distance, offset, height, small }: height is above the
// road surface, as scene.js counts it. A group of candles is one light.
function flamesOf(pieces) {
  return pieces.filter(({ prop }) => prop in FLAMES).map(({ prop, distance, offset, yaw, scale, base }) => {
    const { lamp, wicks, small } = FLAMES[prop]
    const [x, y, z] = (lamp ?? wicks[0]).map((v, i) => v * scale[i])
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    return { distance: distance - (z * c - x * s), offset: offset + x * c + z * s, height: base + y - ROAD_HEIGHT, ...((small || wicks) && { small: true }) }
  })
}
