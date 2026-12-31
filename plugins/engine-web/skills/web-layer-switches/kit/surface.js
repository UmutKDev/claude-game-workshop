// Textures made by code: one height field gives colour, normal and roughness, so the three always fit
// together. Plain arrays, no three.js: the same code runs in the page, in a worker and in a node test.

/** Repeatable random numbers: the same seed gives the same surface. */
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const mix = (a, b, t) => a + (b - a) * t

/** Noise that repeats after `period` cells, so the texture has no seam. u and v run from 0 to 1. */
export function noise(seed) {
  const next = random(seed)
  const table = Float32Array.from({ length: 4096 }, next)
  const at = (x, y, period) => {
    const i = ((x % period) + period) % period
    const j = ((y % period) + period) % period
    return table[(i * 157 + j * 311 + period * 17) & 4095]
  }
  return (u, v, period) => {
    const x = u * period, y = v * period
    const x0 = Math.floor(x), y0 = Math.floor(y)
    const fx = smooth(x - x0), fy = smooth(y - y0)
    return mix(mix(at(x0, y0, period), at(x0 + 1, y0, period), fx),
      mix(at(x0, y0 + 1, period), at(x0 + 1, y0 + 1, period), fx), fy)
  }
}

/** Several layers of noise, each twice as fine and half as strong. Returns 0 to 1. */
export function layers(field, u, v, period, count = 5) {
  let sum = 0, weight = 0.5, total = 0
  for (let k = 0; k < count; k++) {
    sum += field(u, v, period << k) * weight
    total += weight
    weight /= 2
  }
  return sum / total
}

/**
 * Bakes a surface of size x size pixels.
 * height(u, v) gives 0 to 1. shade(h, u, v) gives [red, green, blue, roughness], each 0 to 1, colours as
 * one would pick them on the screen (sRGB). `relief` is how deep the surface is, measured in its own width.
 */
export function bake({ size = 512, height, shade, relief = 0.02 }) {
  const heights = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) heights[y * size + x] = height(x / size, y / size)

  const color = new Uint8Array(size * size * 4)
  const normal = new Uint8Array(size * size * 4)
  const rough = new Uint8Array(size * size * 4)
  const wrap = (i) => (i + size) % size
  const byte = (n) => Math.round(Math.min(1, Math.max(0, n)) * 255)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x, o = i * 4
      const dx = (heights[y * size + wrap(x + 1)] - heights[y * size + wrap(x - 1)]) * relief * size / 2
      const dy = (heights[wrap(y + 1) * size + x] - heights[wrap(y - 1) * size + x]) * relief * size / 2
      const length = Math.hypot(dx, dy, 1)
      const [r, g, b, q] = shade(heights[i], x / size, y / size)
      color.set([byte(r), byte(g), byte(b), 255], o)
      normal.set([byte(-dx / length / 2 + 0.5), byte(-dy / length / 2 + 0.5), byte(1 / length / 2 + 0.5), 255], o)
      rough.set([255, byte(q), 0, 255], o) // three.js reads roughness from green and metalness from blue
    }
  }
  return { size, color, normal, rough, heights }
}

/** Example: blocks of stone with mortar, chipped edges and stains. */
export function stoneBlocks({ seed = 1, size = 512, rows = 6 } = {}) {
  const field = noise(seed)
  const block = (u, v) => {
    const y = v * rows, row = Math.floor(y)
    const x = u * rows / 2 + (row % 2) / 2, column = Math.floor(x) % (rows / 2)
    const wobble = (layers(field, u, v, 16, 3) - 0.5) * 0.09
    const edge = Math.min(x - Math.floor(x), 1 - x + Math.floor(x)) * 2
    const rim = Math.min(edge, y - row, 1 - y + row) + wobble
    return { id: row * 31 + column * 7, stone: Math.min(1, Math.max(0, (rim - 0.03) / 0.07)) }
  }
  return bake({
    size,
    relief: 0.018,
    height: (u, v) => {
      const { id, stone } = block(u, v)
      const own = random(seed * 1000 + id)()
      return smooth(stone) * (0.7 + own * 0.15) + layers(field, u, v, 12, 5) * 0.15
    },
    shade: (h, u, v) => {
      const { id, stone } = block(u, v)
      const own = random(seed * 77 + id)()
      const stain = layers(field, u, v, 4, 4)
      const light = mix(0.2, 0.42 + own * 0.14, stone) * (0.72 + stain * 0.5)
      return [light * 1.04, light * 0.98, light * 0.88, mix(0.95, 0.72, stone * stain)]
    },
  })
}

/**
 * Example: polished slabs of marble with clouds and running veins. `tone` is the brightness of the stone, 0.1 for
 * black and 0.6 for pale marble; `vein` is added where a vein runs, so a negative one is dark.
 */
export function marble({ seed = 9, size = 1024, slabs = 4, tone = 0.42, vein = -0.2 } = {}) {
  const field = noise(seed)
  const joint = (u, v) => Math.min(...[u * slabs, v * slabs].map((t) => Math.min(t % 1, 1 - (t % 1)))) / slabs * 500
  return bake({
    size,
    relief: 0.003,
    height: (u, v) => Math.min(1, joint(u, v)),
    shade: (h, u, v) => {
      // Each slab is cut from another place of the stone.
      const next = random(seed + Math.floor(u * slabs) * 17 + Math.floor(v * slabs) * 131)
      const du = Math.floor(next() * 8) / 8, dv = Math.floor(next() * 8) / 8
      const cloud = layers(field, u + du, v + dv, 4, 5) - 0.5
      const bend = layers(field, u + dv, v + du, 4, 4) - 0.5
      const line = 1 - Math.min(1, Math.abs(layers(field, u + du + bend * 0.25, v + dv, 3, 6) - 0.5) * 26)
      const light = (tone + cloud * 0.3 + line * line * vein) * (h < 0.7 ? 0.45 : 1)
      return [light, light * 0.985, light * 0.96, h < 0.7 ? 0.85 : 0.12 + (cloud + 0.5) * 0.18]
    },
  })
}
