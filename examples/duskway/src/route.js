// The route: one road, fixed by a seed (design/levels.md). Pure data and pure functions: no
// three.js, no DOM, no clock. Lengths are metres. `distance` runs along the road from its start,
// `offset` across it with 0 on the centre line.

export const SEED = 7341
export const ROUTE_LENGTH = 270 // the gate line
export const KEEPER_POST = 24 // the keeper stands this far before the gate
export const MIN_GAP = 6 // the smallest gap between two enemies
// Enemies and blocks stand on three lines across the road: minus this, 0 and plus this. Untried.
export const LANE_OFFSET = 2
// Heading change of one bend, in radians. The seed picks a size in this range for each bend.
const BEND_MIN = 0.4
const BEND_MAX = 0.7
const SLOT_SHIFT = 2 // a slot moves as a whole by at most this much, either way

// The centre line as ranges of distance: [from, to, is a bend].
const RANGES = [[0, 35, false], [35, 65, true], [65, 95, false], [95, 125, true], [125, 150, false], [150, 180, true], [180, 205, true], [205, ROUTE_LENGTH, false]]
// Husk distances at step 0, slot by slot, before the seed shifts each slot: three lone husks, the
// pair, groups A to D and the last husk.
export const SLOTS = Object.freeze([[31], [52], [73], [92, 102], [120, 128, 136], [155, 161], [178, 185, 192, 199], [216, 222, 228], [238]])
// The line of each husk, slot by slot (design/gdd.md, "Lines at the start"): left, centre or right.
const [L, C, R] = [-1, 0, 1]
const LINES = [[C], [C], [R], [L, C], [R, C, L], [L, R], [C, L, R, C], [R, C, L], [C]]
// Stone blocks as [distance, line]. The seed shifts none; it draws the side of the one with no line.
const BLOCKS = [[70, C], [97, null], [126, R], [142, C]]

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
// of each bend in road order, one shift for each husk slot in road order, then the side of block 2.
// Nothing else is drawn.
export function createRoute(seed = SEED) {
  const rand = mulberry32(seed)
  let side = rand() < 0.5 ? -1 : 1
  let start = { x: 0, z: 0, heading: 0 }
  const centre = RANGES.map(([from, to, bend]) => {
    const range = { from, to, turn: bend ? side * (BEND_MIN + rand() * (BEND_MAX - BEND_MIN)) : 0, ...start }
    if (bend) side = -side // neighbouring bends turn opposite ways
    start = along(range, to)
    return range
  })
  let n = 0
  const enemies = SLOTS.flatMap((slot, s) => {
    const shift = Math.round((rand() * 2 - 1) * SLOT_SHIFT * 10) / 10
    return slot.map((distance, i) => ({ id: `husk-${++n}`, kind: 'husk', distance: distance + shift, offset: LINES[s][i] * LANE_OFFSET }))
  })
  enemies.push({ id: 'keeper', kind: 'keeper', distance: ROUTE_LENGTH - KEEPER_POST, offset: 0 })
  const blocks = BLOCKS.map(([distance, line], i) => ({ id: `block-${i + 1}`, distance, offset: (line ?? (rand() < 0.5 ? L : R)) * LANE_OFFSET }))
  return deepFreeze({ seed, length: ROUTE_LENGTH, keeperPost: KEEPER_POST, laneOffset: LANE_OFFSET, centre, enemies, blocks })
}
