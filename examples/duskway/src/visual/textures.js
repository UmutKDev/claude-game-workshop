// The textures of stages 2 to 4, drawn in code. Each drawing function is pure: it fills a plain
// pixel array from a seeded generator, so node can test it. canvasTexture() at the end is the one
// part that needs a page: it puts the pixels on a canvas and hands that to three.js.
import { skyAt } from './palette.js'

// A picture: four bytes a pixel, the form a canvas takes. `paint(x, y)` returns [r, g, b, a].
function picture(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(paint(x, y), (y * width + x) * 4)
  return { width, height, data }
}
const gray = (value) => { const byte = Math.round(value * 255); return [byte, byte, byte, 255] }
const smooth = (edge0, edge1, x) => { const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0))); return t * t * (3 - 2 * t) }

// The surface textures are gray multipliers: white leaves the role colour as it is and a darker
// pixel darkens it. The floor of each keeps the 10-point rule of design/art-bible-first-build.md for the roles
// that use it (tests/visual.test.mjs works the lightness out for both palettes).
export const FLOOR = Object.freeze({ road: 0.86, stone: 0.9, verge: 0.82, streak: 0.64, grain: 0.84 })

// The sky as a panorama: a column of the gradient, top row straight up, bottom row straight down.
export const skyPixels = (height = 512, width = 4) => picture(width, height, (x, y) => [...skyAt(90 - ((y + 0.5) / height) * 180), 255])

// The contact patch: black, opaque over the inner half and gone just inside the rim, so the square
// it is drawn on has no edge. The body hides the middle: what shows is the falloff round its foot.
export const patchPixels = (size = 64) => picture(size, size, (x, y) => {
  const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2)
  return [0, 0, 0, Math.round(255 * (1 - smooth(0.5, 0.92, r)))]
})

// A soft round spot, white in the middle and nothing at the rim: halos, wisps, embers and sparks.
export const spotPixels = (size = 64) => picture(size, size, (x, y) => {
  const far = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2)
  return [255, 255, 255, Math.round(255 * Math.max(0, 1 - far) ** 2)]
})

// Soft grain: the verge and the keeper's iron. Random values on a grid of `cell` pixels, blended
// between the grid points and wrapped at the edges, so the picture tiles without a seam.
export function grainPixels(random, floor = FLOOR.grain, cell = 2, size = 64) {
  const n = size / cell
  const grid = Array.from({ length: n * n }, () => random())
  const at = (gx, gy) => grid[(gy % n) * n + (gx % n)]
  return picture(size, size, (x, y) => {
    const [gx, gy] = [Math.floor(x / cell), Math.floor(y / cell)]
    const [tx, ty] = [smooth(0, 1, x / cell - gx), smooth(0, 1, y / cell - gy)]
    const value = (at(gx, gy) * (1 - tx) + at(gx + 1, gy) * tx) * (1 - ty) + (at(gx, gy + 1) * (1 - tx) + at(gx + 1, gy + 1) * tx) * ty
    return gray(1 - value * (1 - floor))
  })
}

// The road: `slabs` slabs along the direction of travel (y), each with its own tone, a dark joint
// across the road at the start of each, and grain. The joints pass at running speed.
export function roadPixels(random, { width = 64, height = 256, slabs = 2 } = {}) {
  const tones = Array.from({ length: slabs }, () => 1 - random() * 0.05)
  const slab = height / slabs
  return picture(width, height, (x, y) => {
    const joint = y % slab < 2 ? 0.07 : 0
    return gray(Math.max(FLOOR.road, tones[Math.floor(y / slab)] - joint - random() * 0.04))
  })
}

// Stone: `courses` courses of `stones` stones, every other course shifted by half a stone, coarse
// joints between them, a tone for each stone and grain.
export function stonePixels(random, { size = 128, courses = 2, stones = 2 } = {}) {
  const tones = Array.from({ length: courses * stones }, () => 1 - random() * 0.04)
  const [high, wide] = [size / courses, size / stones]
  return picture(size, size, (x, y) => {
    const course = Math.floor(y / high)
    const along = (x + (course % 2) * wide / 2) % size
    const joint = y % high < 3 || along % wide < 3 ? 0.05 : 0
    return gray(Math.max(FLOOR.stone, tones[course * stones + Math.floor(along / wide)] - joint - random() * 0.02))
  })
}

// An enemy body: vertical streaks, each column one tone, softened between neighbours. No grain: matte.
export function streakPixels(random, { width = 64, height = 8 } = {}) {
  const raw = Array.from({ length: width }, () => random())
  const column = raw.map((v, x) => 1 - ((raw[(x + width - 1) % width] + 2 * v + raw[(x + 1) % width]) / 4) * (1 - FLOOR.streak))
  return picture(width, height, (x) => gray(column[x]))
}

// Puts a picture on a canvas and makes the texture. `repeat` tiles it.
export function canvasTexture(THREE, pixels, repeat = [1, 1]) {
  const canvas = document.createElement('canvas')
  canvas.width = pixels.width
  canvas.height = pixels.height
  canvas.getContext('2d').putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(...repeat)
  return texture
}
