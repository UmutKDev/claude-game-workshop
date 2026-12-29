// The mood of each region: the colours of its air, sky and light, and what drifts in it. Pure: no
// three.js and no DOM. src/stages/6-atmosphere.js asks for the mood where the runner is and gets a
// blend near a border, so the evening changes while the player runs through the arch.
//
// Colours are [r, g, b] from 0 to 1 in sRGB, as an artist would pick them.
const hex = (value) => [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((byte) => byte / 255)

export const MOODS = Object.freeze({
  // Late gold: the last warm light through the wood.
  forest: Object.freeze({
    fog: hex(0x94697a), near: 26, far: 170,
    skyLow: hex(0xf5a862), skyMiddle: hex(0x9a5573), skyTop: hex(0x2a2350), cloud: hex(0xffc58a), moon: hex(0xffe9c8),
    key: hex(0xffc27e), keyStrength: 2.7, fillAbove: hex(0xcdb3dc), fillBelow: hex(0x8d6f6a), fillStrength: 1.75,
  }),
  // The blue hour: cold air over the graves, so that every flame counts.
  graveyard: Object.freeze({
    fog: hex(0x5c6b88), near: 18, far: 120,
    skyLow: hex(0xc98a8c), skyMiddle: hex(0x4f4a7c), skyTop: hex(0x141a3c), cloud: hex(0x9a86b4), moon: hex(0xe8f0ff),
    key: hex(0xb9c6f2), keyStrength: 2.0, fillAbove: hex(0x93a6da), fillBelow: hex(0x59616f), fillStrength: 1.75,
  }),
  // Red dusk: the keeper's fires light the dust from below.
  court: Object.freeze({
    fog: hex(0x7c4550), near: 22, far: 150,
    skyLow: hex(0xff7a4a), skyMiddle: hex(0x7c2f52), skyTop: hex(0x1c1230), cloud: hex(0xff8a5c), moon: hex(0xffb08a),
    key: hex(0xffa066), keyStrength: 2.5, fillAbove: hex(0xb08cc0), fillBelow: hex(0x7d5650), fillStrength: 1.55,
  }),
})
const BORDER = 22 // metres to each side of a border in which the two moods blend

const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t)
export const mixMoods = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key], t)]))

// The mood at a distance along the road. regions: route.regions.
export function moodAt(regions, distance) {
  for (let i = 1; i < regions.length; i++) {
    const t = (distance - regions[i].from + BORDER) / (2 * BORDER)
    if (t <= 0) return MOODS[regions[i - 1].id]
    if (t < 1) return mixMoods(MOODS[regions[i - 1].id], MOODS[regions[i].id], t * t * (3 - 2 * t))
  }
  return MOODS[regions.at(-1).id]
}

// Flicker of one flame at a time: 1 on average, never far from it. `phase` keeps two flames apart.
export const flicker = (seconds, phase) => 1 + 0.1 * Math.sin(seconds * 9.1 + phase) + 0.07 * Math.sin(seconds * 15.7 + phase * 2.3) + 0.05 * Math.sin(seconds * 23.3 + phase * 3.1)

// What drifts in the air. A piece has a home on a stretch of `length` metres that repeats along the
// road, so the same pieces surround the runner wherever the run is and a place depends on the clock
// and the runner's distance alone.
export const DRIFT = Object.freeze({ count: 170, length: 60, behind: 2, side: 15 })
export function driftField(rand, count = DRIFT.count) {
  return Array.from({ length: count }, () => ({ along: rand() * DRIFT.length, across: (rand() * 2 - 1) * DRIFT.side, up: rand(), phase: rand() * Math.PI * 2, pace: 0.6 + rand() * 0.8, size: 0.6 + rand() * 0.8 }))
}
const wrap = (value, length) => ((value % length) + length) % length

// Fills `out` with { distance, offset, height, turn, light } of one piece in the region it is in:
//   leaf    falls and swings, and starts again at the top
//   wisp    hangs low over the graves and breathes
//   ember   rises and dies
export function driftAt(piece, seconds, runner, regions, out) {
  const from = runner - DRIFT.behind
  out.distance = from + wrap(piece.along - from, DRIFT.length)
  const region = regions.findLast((r) => out.distance >= r.from) ?? regions[0]
  out.kind = region.id === 'forest' ? 'leaf' : region.id === 'graveyard' ? 'wisp' : 'ember'
  out.offset = piece.across
  out.turn = 0
  if (out.kind === 'leaf') {
    const fall = wrap(piece.up - (seconds * piece.pace) / 7, 1)
    out.height = fall * 4.6
    out.offset += Math.sin(seconds * 1.3 * piece.pace + piece.phase) * 0.9
    out.turn = seconds * 1.9 * piece.pace + piece.phase
    out.light = Math.min(1, fall * 8)
  } else if (out.kind === 'wisp') {
    out.height = 0.35 + piece.up * 1.5 + Math.sin(seconds * 0.7 * piece.pace + piece.phase) * 0.3
    out.offset += Math.sin(seconds * 0.4 * piece.pace + piece.phase) * 1.1
    out.light = Math.max(0, Math.sin(seconds * 0.9 * piece.pace + piece.phase * 3)) ** 2
  } else {
    const rise = wrap(piece.up + (seconds * piece.pace) / 4, 1)
    out.height = rise * 5
    out.offset += Math.sin(seconds * 2.1 * piece.pace + piece.phase) * 0.5 * rise
    out.light = (1 - rise) * Math.min(1, rise * 10)
  }
  return out
}
