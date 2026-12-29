// The shape and the colour of the ground: a shallow valley with the road on its floor. Level beside
// the road, uneven banks from about 7 m out, hills beyond them. Pure: numbers in, numbers out, no
// three.js. x and z are those of route.js, z along the road; the stage negates z where it hands
// them to three.js, as scene.js does.
import { centreAt } from '../route.js'
import { channels, toLinear } from '../visual/palette.js'

const FROM = -130 // the ground reaches this far before the start line
const PAST = 150 // and this far beyond the gate
const SAMPLE = 2 // metres between two samples of the centre line
export const BORDER = 11 // metres to each side of a border over which the ground of two regions blends
const VERGE = 0.1 // the ground at the foot of the road slab: the slab's edge stays visible

const clamp = (x) => Math.min(1, Math.max(0, x))
export const smooth = (from, to, x) => { const t = clamp((x - from) / (to - from)); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t

// Value noise, 0 to 1, one bump for each unit of x and z. The same numbers on every machine.
const hash = (i, j) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function noise(x, z) {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [u, v] = [smooth(0, 1, x - i), smooth(0, 1, z - j)]
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}

// How much of each region is in the ground at a distance: three numbers that add up to 1.
export function regionWeights(regions, distance, border = BORDER) {
  const [a, b] = [1, 2].map((i) => smooth(regions[i].from - border, regions[i].from + border, distance))
  return [1 - a, a - b, b]
}

// Metres: how high the banks beside the road and the hills behind them rise, by region.
const BANK = [2.7, 2.1, 2.2]
const HILL = [13, 9, 11]

export function createField(route) {
  const line = []
  for (let d = FROM; d <= route.length + PAST; d += SAMPLE) line.push({ d, ...centreAt(route, d) })

  // The nearest point of the road as { distance, offset }. The road never turns back, so z finds
  // the place to start from and only the samples within reach of it are looked at.
  function nearest(x, z) {
    let low = 0
    let high = line.length - 1
    while (high - low > 1) { const middle = (low + high) >> 1; if (line[middle].z <= z) low = middle; else high = middle }
    const squared = (p) => (p.x - x) ** 2 + (p.z - z) ** 2
    let best = low
    const reach = Math.min(40, Math.ceil(Math.abs(line[low].x - x) / SAMPLE) + 2)
    for (let i = Math.max(0, low - reach); i <= Math.min(line.length - 1, low + reach); i++) if (squared(line[i]) < squared(line[best])) best = i
    const { d, x: px, z: pz, heading } = line[best]
    const [dx, dz] = [x - px, z - pz]
    return { distance: d + dx * Math.sin(heading) + dz * Math.cos(heading), offset: dx * Math.cos(heading) - dz * Math.sin(heading) }
  }

  function height(x, z, at = nearest(x, z)) {
    const side = Math.abs(at.offset)
    const by = regionWeights(route.regions, at.distance)
    const tall = (list) => list.reduce((sum, value, i) => sum + value * by[i], 0)
    const near = smooth(3.2, 7, side) * (0.05 + 0.3 * noise(x / 5, z / 5))
    const bank = smooth(6.5, 17, side) * tall(BANK) * (0.3 + 1.2 * noise(x / 15 + 40, z / 15))
    const hill = smooth(24, 105, side) * tall(HILL) * (0.35 + noise(x / 52, z / 52 + 9))
    // The valley closes behind the start and beyond the gate, where the road ends.
    const ends = 9 * smooth(-44, -100, at.distance) + 11 * smooth(route.length + 96, route.length + 145, at.distance)
    return VERGE + near + bank + hill + ends
  }
  // The same by a place of the route.
  function heightAt(distance, offset) {
    const { x, z, heading } = centreAt(route, distance)
    return height(x + Math.cos(heading) * offset, z - Math.sin(heading) * offset, { distance, offset })
  }
  return { route, line, nearest, height, heightAt }
}

const linear = (hex) => channels(hex).map(toLinear)
// The ground colours of each region: beside the road, the usual one, its second one in patches, and
// what the hills behind are.
const COLOUR = [
  [0x80603f, 0x6e4e35, 0x6a6a38, 0x4b3527],
  [0x77736a, 0x62705c, 0x7f8560, 0x43504a],
  [0x7a6a62, 0x665450, 0x7d7059, 0x46363a],
].map((list) => list.map(linear))

// Returns [r, g, b, cover]: cover is how much of the region's second colour shows, the leaves, the
// bare earth or the old floor, and how strong the detail of the tile is. It ends on the hills, where
// the tile would show as a pattern.
export function groundColour(field, x, z, at) {
  const by = regionWeights(field.route.regions, at.distance)
  const side = Math.abs(at.offset)
  const patch = smooth(0.42, 0.66, noise(x / 7 + 90, z / 7) * 0.7 + noise(x / 2.7, z / 2.7 + 50) * 0.3)
  const edge = 1 - smooth(3.4, 6.5, side + 1.5 * noise(x / 3, z / 3))
  const far = smooth(18, 60, side)
  const light = 0.82 + 0.36 * noise(x / 23 + 7, z / 23 + 31)
  // Leaves gather off the grass; the floor of the court is whole beside the road and the keeper's gate.
  const cover = (1 - smooth(16, 42, side)) * (by[0] * (1 - 0.75 * patch) + by[1] * (0.35 + 0.65 * edge) + by[2] * (1.1 - 0.7 * smooth(9, 17, side)))
  return [...[0, 1, 2].map((c) => light * COLOUR.reduce((sum, [verge, base, second, hills], i) => sum + by[i] * mix(mix(mix(base[c], second[c], patch), verge[c], edge), hills[c], far), 0)), cover]
}

// Columns of the ground mesh, metres from the road's middle: close together where the player looks.
const HALF = [1.6, 3.1, 4, 5.2, 6.6, 8.2, 10, 12.2, 15, 18.5, 23, 28.5, 35, 43, 53, 66, 82, 102, 128, 160, 200, 250]
const COLUMNS = [...HALF.map((u) => -u).reverse(), 0, ...HALF]
const ROW = 2.4

// The ground as arrays for one mesh. A row lies at one z and its columns follow the road sideways,
// so no two rows cross however the road bends. uv is (0, distance): the material blends the
// regions by it.
export function groundArrays(field) {
  const { line } = field
  const [positions, colours, uvs, index] = [[], [], [], []]
  const width = COLUMNS.length
  const rows = Math.floor((line.at(-1).z - line[0].z) / ROW)
  let i = 0
  for (let row = 0; row <= rows; row++) {
    const z = line[0].z + row * ROW
    while (i < line.length - 2 && line[i + 1].z < z) i++
    const middle = mix(line[i].x, line[i + 1].x, clamp((z - line[i].z) / (line[i + 1].z - line[i].z)))
    COLUMNS.forEach((u, column) => {
      const x = middle + u
      const at = field.nearest(x, z)
      positions.push(x, field.height(x, z, at), -z)
      colours.push(...groundColour(field, x, z, at))
      uvs.push(0, at.distance)
      if (!row || !column) return
      const [d, c] = [row * width + column, row * width + column - 1]
      index.push(c - width, d - width, d, c - width, d, c)
    })
  }
  return { positions, colours, uvs, index }
}
