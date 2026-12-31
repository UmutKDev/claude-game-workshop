// The surfaces of stage 5: six tiled pictures drawn in code, three grounds and three pavings, and
// the material that blends the picture of one region into the next. A picture is drawn as a height,
// a tone and a mask; the normals come from the same height, so a joint that is dark is also deep.
// One pixel holds all of it: normal x and y in red and green, tone in blue, mask in alpha. The
// mask says where the second colour shows: fallen leaves, bare earth, moss in a joint.
// The drawing is pure. blended() at the end is the one part that needs three.js.

const SIZE = 512 // pixels a side
export const TILE = 4 // metres a side
const PER_METRE = SIZE / TILE

const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (from, to, x) => { const t = clamp((x - from) / (to - from)); return t * t * (3 - 2 * t) }
const wrap = (x) => ((x % SIZE) + SIZE) % SIZE

const blank = (height = 0, tone = 0.5, mask = 0) => ({ height: new Float32Array(SIZE * SIZE).fill(height), tone: new Float32Array(SIZE * SIZE).fill(tone), mask: new Float32Array(SIZE * SIZE).fill(mask) })
const each = (paint) => { for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) paint(i, x, y) }

// Soft noise from 0 to 1 that tiles: random values on `cells` by `cells` points, blended between.
function soft(rand, cells) {
  const grid = Float32Array.from({ length: cells * cells }, rand)
  const step = SIZE / cells
  return (x, y) => {
    const [gx, gy] = [x / step, y / step]
    const [i, j] = [Math.floor(gx), Math.floor(gy)]
    const [u, v] = [gx - i, gy - j]
    const [s, t] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]
    const [i1, j1] = [(i + 1) % cells, (j + 1) % cells]
    const top = grid[j * cells + i] * (1 - s) + grid[j * cells + i1] * s
    return top * (1 - t) + (grid[j1 * cells + i] * (1 - s) + grid[j1 * cells + i1] * s) * t
  }
}

// Stones that fit against each other: for each pixel how far it is from the joint, in pixels, and
// which stone it lies on. `cells` stones a side, each centre moved off its grid point by `loose`.
function stones(rand, cells, loose) {
  const step = SIZE / cells
  const at = Array.from({ length: cells * cells }, () => [(rand() - 0.5) * loose, (rand() - 0.5) * loose, rand()])
  return (x, y) => {
    const [i, j] = [Math.floor(x / step), Math.floor(y / step)]
    let [first, second, id] = [1e9, 1e9, 0]
    for (let b = -1; b <= 1; b++) {
      for (let a = -1; a <= 1; a++) {
        const cell = ((j + b + cells) % cells) * cells + ((i + a + cells) % cells)
        const [dx, dy] = [(i + a + 0.5 + at[cell][0]) * step - x, (j + b + 0.5 + at[cell][1]) * step - y]
        const far = dx * dx + dy * dy
        if (far < first) { second = first; first = far; id = cell } else if (far < second) second = far
      }
    }
    return { joint: (Math.sqrt(second) - Math.sqrt(first)) / 2, tone: at[id][2] }
  }
}
// Cut slabs in courses across the road: `courses` rows, each with `least` to `least` + 1 slabs of
// uneven width. The same two answers as stones().
function slabs(rand, courses, least) {
  const cut = (count) => { // the tile's side in `count` uneven pieces
    const start = rand() * SIZE
    const cuts = Array.from({ length: count }, (_, i) => start + ((i + (rand() - 0.5) * 0.5) * SIZE) / count)
    return cuts.map((from, i) => ({ from, wide: (cuts[i + 1] ?? cuts[0] + SIZE) - from, tone: rand() }))
  }
  const rows = cut(courses).map((row) => ({ ...row, slabs: cut(least + (rand() < 0.5 ? 0 : 1)) }))
  const within = (list, at) => list.find(({ from, wide }) => wrap(at - from) < wide) ?? list[0]
  return (x, y) => {
    const row = within(rows, y)
    const slab = within(row.slabs, x)
    const [a, b] = [wrap(x - slab.from), wrap(y - row.from)]
    return { joint: Math.min(a, slab.wide - a, b, row.wide - b), tone: slab.tone }
  }
}

// Stamps a long shape with pointed ends on the picture: a leaf or a blade of grass.
function stamp(rand, half, width, paint) {
  const [cx, cy, turn] = [rand() * SIZE, rand() * SIZE, rand() * Math.PI]
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  for (let y = -half; y <= half; y++) {
    for (let x = -half; x <= half; x++) {
      const along = (x * c + y * s) / half
      const across = (y * c - x * s) / (width * (1 - along * along) + 1e-6)
      if (Math.abs(along) < 1 && Math.abs(across) < 1) paint(wrap(Math.floor(cy) + y) * SIZE + wrap(Math.floor(cx) + x), along, across)
    }
  }
}

// Packs height, tone and mask. `depth` is the height of 1 in metres.
function pack({ height, tone, mask }, depth) {
  const data = new Uint8Array(SIZE * SIZE * 4)
  const slope = (a, b) => (height[a] - height[b]) * depth * PER_METRE / 2
  each((i, x, y) => {
    const dx = slope(y * SIZE + ((x + 1) % SIZE), y * SIZE + ((x + SIZE - 1) % SIZE))
    const dy = slope(((y + 1) % SIZE) * SIZE + x, ((y + SIZE - 1) % SIZE) * SIZE + x)
    const long = Math.hypot(dx, dy, 1)
    data[i * 4] = 127.5 - (127 * dx) / long
    data[i * 4 + 1] = 127.5 - (127 * dy) / long
    data[i * 4 + 2] = 255 * clamp(tone[i])
    data[i * 4 + 3] = 255 * clamp(mask[i])
  })
  return { width: SIZE, height: SIZE, data }
}

// ---- the ground

// Forest: dark earth under fallen leaves.
export function leafLitter(rand) {
  const made = blank()
  const [grain, lumps] = [soft(rand, 128), soft(rand, 12)]
  each((i, x, y) => { const g = grain(x, y); made.height[i] = g * 0.25 + lumps(x, y) * 0.5; made.tone[i] = 0.3 + g * 0.22 })
  for (let n = 0; n < 620; n++) {
    const [shade, hue, top] = [0.38 + rand() * 0.5, 0.35 + rand() * 0.65, 0.5 + rand() * 0.5]
    stamp(rand, 9 + Math.floor(rand() * 9), 5 + rand() * 3, (i, along, across) => {
      made.height[i] = top + 0.3 * (1 - across * across)
      made.tone[i] = shade - (Math.abs(across) < 0.14 ? 0.12 : 0) + 0.06 * across
      made.mask[i] = hue
    })
  }
  return pack(made, 0.03)
}
// Graveyard: short cold turf, worn through to bare earth in places.
export function coldTurf(rand) {
  const made = blank()
  const [worn, grain] = [soft(rand, 5), soft(rand, 170)]
  each((i, x, y) => {
    const bare = smooth(0.5, 0.85, worn(x, y) + (grain(x, y) - 0.5) * 0.3)
    const g = grain(x, y)
    made.height[i] = g * 0.3 - bare * 0.4
    made.tone[i] = 0.32 + g * 0.3
    made.mask[i] = bare
  })
  for (let n = 0; n < 5200; n++) {
    const shade = 0.36 + rand() * 0.42
    stamp(rand, 6 + Math.floor(rand() * 6), 1.5, (i, along) => {
      if (made.mask[i] > 0.4) return
      made.height[i] = 0.5 + 0.4 * along
      made.tone[i] = shade + 0.1 * along
    })
  }
  return pack(made, 0.035)
}
// Court: a broken stone floor with earth over it. The mask is the stone that still shows.
export function brokenFloor(rand) {
  const made = blank()
  const [plate, buried, grain] = [stones(rand, 5, 0.8), soft(rand, 4), soft(rand, 100)]
  const chips = stones(rand, 26, 0.9)
  each((i, x, y) => {
    const { joint, tone } = plate(x, y)
    const g = grain(x, y)
    const open = smooth(2, 7, joint + g * 4 - 2) * smooth(0.78, 0.62, buried(x, y) + g * 0.12)
    const chip = chips(x, y)
    made.height[i] = open * (0.75 + 0.2 * tone) + (1 - open) * (0.3 * g + (chip.tone > 0.8 ? 0.4 * smooth(1, 6, chip.joint) : 0))
    made.tone[i] = open * (0.42 + 0.28 * tone + 0.12 * g) + (1 - open) * (0.3 + 0.18 * g + (chip.tone > 0.8 ? 0.2 * smooth(1, 4, chip.joint) : 0))
    made.mask[i] = open
  })
  return pack(made, 0.07)
}

// ---- the road. The mask is what grows or lies in the joints.

function paving(rand, stoneAt, { gap, round, crown, depth, crack = 0 }) {
  const made = blank()
  const [grain, wear, moss] = [soft(rand, 128), soft(rand, 9), soft(rand, 6)]
  const cracks = crack ? stones(rand, crack, 0.95) : null
  each((i, x, y) => {
    const wobble = wear(x, y) * 3
    const { joint, tone } = stoneAt(x, y)
    const g = grain(x, y)
    const on = smooth(gap, gap + round, joint + wobble + g * 2 - 2.5)
    const split = cracks && tone > 0.45 ? 1 - smooth(0.4, 1.6, cracks(x, y).joint) : 0
    made.height[i] = on * (0.7 + 0.3 * smooth(gap, gap + crown, joint)) + g * 0.05 - split * 0.35 + tone * 0.12
    made.tone[i] = 0.16 + on * (0.34 + 0.26 * tone + 0.1 * wear(x, y)) + g * 0.07 - split * 0.22
    made.mask[i] = (1 - on) * smooth(0.25, 0.6, moss(x, y) + 0.15) + on * 0.16 * smooth(0.6, 0.85, moss(x, y))
  })
  return pack(made, depth)
}
export const cobbles = (rand) => paving(rand, stones(rand, 9, 0.62), { gap: 2, round: 5, crown: 20, depth: 0.055 })
export const flagstones = (rand) => paving(rand, slabs(rand, 5, 3), { gap: 2, round: 4, crown: 9, depth: 0.045, crack: 5 })
export const greatSlabs = (rand) => paving(rand, slabs(rand, 3, 2), { gap: 2.5, round: 4, crown: 8, depth: 0.05, crack: 4 })

// ---- the material

const BLEND = `
uniform sampler2D surfaces[3];
uniform vec3 first[3];
uniform vec3 second[3];
uniform vec4 borders; // where the second and the third region start, half the width of a blend, how far joints stand out
varying vec2 vTile;
varying vec2 vRoute; // the mesh's uv: its second number is the distance along the road
vec4 surfaceAt;
vec3 blendOf(vec3 list[3], float a, float b) { return list[0] * (1.0 - a) + list[1] * (a - b) + list[2] * b; }
vec4 surfaceOf(vec2 at, float a, float b) {
  return texture2D(surfaces[0], at) * (1.0 - a) + texture2D(surfaces[1], at) * (a - b) + texture2D(surfaces[2], at) * b;
}
vec3 bend(vec3 n, vec2 slope) {
  vec3 q0 = dFdx(-vViewPosition); vec3 q1 = dFdy(-vViewPosition);
  vec2 s0 = dFdx(vTile); vec2 s1 = dFdy(vTile);
  vec3 t = cross(q1, n) * s0.x + cross(n, q0) * s1.x;
  vec3 b = cross(q1, n) * s0.y + cross(n, q0) * s1.y;
  float size = max(dot(t, t), dot(b, b));
  return size == 0.0 ? n : normalize(n + (t * slope.x + b * slope.y) * inversesqrt(size));
}`

// A material over the three pictures. `tileAt` is the shader's own line for where in the tile a
// vertex is, in metres; the vertex uv's second number is the distance along the road. `first` is the
// colour of each picture, or left out where the mesh has vertex colours; `second` is the colour of
// its mask, and `finish` more shader lines that may change `base` and `mask`.
export function blended(THREE, pictures, { borders, width, first, second, relief, tileAt, finish = '', sharpness }) {
  const textures = pictures.map(({ width: w, height: h, data }) => {
    const texture = new THREE.DataTexture(data, w, h)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = sharpness
    texture.needsUpdate = true
    return texture
  })
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: !first })
  const colours = (list) => list.map((hex) => new THREE.Color(hex))
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { surfaces: { value: textures }, first: { value: colours(first ?? [0xffffff, 0xffffff, 0xffffff]) }, second: { value: colours(second) }, borders: { value: new THREE.Vector4(...borders, width, relief) } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTile;\nvarying vec2 vRoute;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vTile = (${tileAt}) / ${TILE.toFixed(1)};\n  vRoute = uv;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${BLEND}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor = clamp(diffuseColor, 0.0, 1.0); // with edge smoothing a vertex colour runs far out of its range on a triangle seen edge-on: one green pixel, and the bloom made a flash of it
  {
    float a = smoothstep(borders.x - borders.z, borders.x + borders.z, vRoute.y);
    float b = smoothstep(borders.y - borders.z, borders.y + borders.z, vRoute.y);
    surfaceAt = surfaceOf(vTile, a, b);
    // The same picture again, much larger: it breaks up the repeat of the tile.
    float broad = surfaceOf(vTile * 0.137 + 0.31, a, b).b;
    float mask = surfaceAt.a;
    vec3 base = diffuseColor.rgb * blendOf(first, a, b);
    ${finish}
    diffuseColor.rgb = mix(base, blendOf(second, a, b), mask) * (0.25 + 1.5 * surfaceAt.b) * (0.78 + 0.44 * broad);
  }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = 1.0 - 0.3 * surfaceAt.b;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = bend(normal, (surfaceAt.rg * 2.0 - 1.0) * borders.w);')
  }
  material.customProgramCacheKey = () => `duskway-blend ${tileAt} ${finish}` // the function above reads the same for both materials
  return { material, dispose() { material.dispose(); for (const texture of textures) texture.dispose() } }
}
