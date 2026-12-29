// The route: one road, fixed by a seed (design/levels.md). Pure data and pure functions: no
// three.js, no DOM, no clock. Lengths are metres. `distance` runs along the road from its start,
// `offset` across it with 0 on the centre line.
import { tuning as startValues, walkOf } from './state.js'

export const SEED = 7341
export const ROUTE_LENGTH = 540 // the gate line
export const KEEPER_POST = 56 // the keeper stands this far before the gate: four hits and two blows taken need the room
export const MIN_GAP = 6 // the smallest distance between the places two enemies are met at
// Enemies and blocks stand on three lines across the road: minus this, 0 and plus this. Untried.
export const LANE_OFFSET = 2
// Heading change of one bend, in radians. The seed picks a size in this range for each bend.
const BEND_MIN = 0.4
const BEND_MAX = 0.7

// The three regions, one after the other. The first metre of each is a checkpoint, on a straight:
// an arch stands there (stage 5).
export const REGIONS = Object.freeze([
  { id: 'forest', title: 'The Ember Wood', from: 0, to: 180 },
  { id: 'graveyard', title: 'The Quiet Rows', from: 180, to: 360 },
  { id: 'court', title: 'The Broken Court', from: 360, to: ROUTE_LENGTH },
].map(Object.freeze))
export const regionAt = (distance) => REGIONS.findLast((region) => distance >= region.from) ?? REGIONS[0]
// Where a retry can start, with what the screen calls it: each region, and the last stretch before the keeper.
export const STOPS = Object.freeze([...REGIONS.map(({ from, title }) => ({ at: from, title })), { at: 446, title: 'The Keeper' }].map(Object.freeze))

// The centre line as ranges of distance: [from, to, is a bend].
const RANGES = [[0, 30, false], [30, 62, true], [62, 85, false], [85, 117, true], [117, 140, false], [140, 165, true], [165, 200, false], [200, 232, true], [232, 250, false], [250, 282, true], [282, 300, false], [300, 332, true], [332, 380, false], [380, 412, true], [412, 432, false], [432, 464, true], [464, ROUTE_LENGTH, false]]

// Who is met where, group by group: [the distance at which it reaches a runner who keeps to its line
// and does not strike it, line, kind]. The post it sleeps at is worked out from that (state.js,
// walkOf). A lone one teaches, a group tests what was taught, and a gap of 12 m or more between
// groups is a rest.
const [L, C, R] = [-1, 0, 1]
const [H, S, A] = ['husk', 'stalker', 'archer']
export const GROUPS = Object.freeze([
  // The Ember Wood: one husk, one more, a block to steer round, a group, then the first stalker.
  [[31, C, H]], [[52, C, H]], [[80, R, H]], [[94, L, H], [102, C, H]], [[122, R, H], [130, C, H], [138, L, H]], [[160, C, S]],
  // The Quiet Rows: the first archer stands alone, then archers shoot over the heads of the others.
  [[198, L, H], [206, R, H]], [[234, C, A]], [[250, C, H], [258, L, H], [266, R, H]], [[290, L, S], [300, C, S]], [[320, C, H], [338, R, A]], [[350, C, S]],
  // The Broken Court: all three together, no lone enemy, then the walk to the keeper.
  [[376, C, S], [386, L, H], [394, C, H], [402, R, H]], [[424, R, S], [434, C, A]],
])
// Stone blocks as [distance, line]. The seed draws the side of one with no line.
const BLOCKS = [[66, C], [111, null], [147, C], [219, L], [278, R], [324, null], [412, C], [458, null]]

// Small seeded generator, so "the same seed" means the same numbers on every machine. The view makes
// its own instances for effects and textures; this file's instance is used for the route alone.
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A point of one range. x grows to the right of the start direction, z along it; heading is the
// angle from the start direction, positive to the right. A bend is an arc of a circle.
function along(range, distance) {
  const d = distance - range.from
  const curve = range.turn / (range.to - range.from)
  const heading = range.heading + curve * d
  if (!curve) return { x: range.x + Math.sin(heading) * d, z: range.z + Math.cos(heading) * d, heading }
  return { x: range.x + (Math.cos(range.heading) - Math.cos(heading)) / curve, z: range.z + (Math.sin(heading) - Math.sin(range.heading)) / curve, heading }
}

// The centre line as a function of distance. The first and the last straight run on, so the view can
// place a camera behind the start and a road beyond the gate.
export function centreAt(route, distance) {
  return along(route.centre.find((range) => distance < range.to) ?? route.centre.at(-1), distance)
}

const deepFreeze = (value) => {
  if (typeof value === 'object' && value !== null) Object.values(value).forEach(deepFreeze)
  return Object.freeze(value)
}

// The route is made once and never written to. The draw order is fixed: the side of bend 1, the size
// of each bend in road order, then the side of each block that has no line. Nothing else is drawn:
// where the enemies are met is the level design, and no seed moves it.
export function createRoute(seed = SEED, tuning = startValues) {
  const rand = mulberry32(seed)
  let side = rand() < 0.5 ? -1 : 1
  let start = { x: 0, z: 0, heading: 0 }
  const centre = RANGES.map(([from, to, bend]) => {
    const range = { from, to, turn: bend ? side * (BEND_MIN + rand() * (BEND_MAX - BEND_MIN)) : 0, ...start }
    if (bend) side = -side // neighbouring bends turn opposite ways
    start = along(range, to)
    return range
  })
  const counts = { husk: 0, stalker: 0, archer: 0 }
  const enemies = GROUPS.flat().map(([meet, line, kind]) => ({ id: `${kind}-${++counts[kind]}`, kind, meet, distance: Math.round((meet + walkOf(kind, tuning)) * 10) / 10, offset: line * LANE_OFFSET }))
  enemies.push({ id: 'keeper', kind: 'keeper', meet: ROUTE_LENGTH - KEEPER_POST, distance: ROUTE_LENGTH - KEEPER_POST, offset: 0 })
  const blocks = BLOCKS.map(([distance, line], i) => ({ id: `block-${i + 1}`, distance, offset: (line ?? (rand() < 0.5 ? L : R)) * LANE_OFFSET }))
  return deepFreeze({ seed, length: ROUTE_LENGTH, keeperPost: KEEPER_POST, laneOffset: LANE_OFFSET, centre, enemies, blocks, regions: REGIONS, stops: STOPS, checkpoints: STOPS.map((stop) => stop.at) })
}
