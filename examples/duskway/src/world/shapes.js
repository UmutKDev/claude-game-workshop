// The geometry of stage 5: the packed models made ready for instancing, and the few shapes that are
// too plain to need a model. Written against three.js r188; THREE is handed in.

// Cells of the shared texture atlas, 8 across and 4 down, that are light and not paint: the glass
// of a lantern and the hollow of a carved pumpkin.
const GLOWS = { post_lantern: [2, 3], lantern_standing: [2, 3], pumpkin_orange_jackolantern: [1, 0] }

// One model as one geometry in the model's own axes, whatever nodes it has, and its glowing faces
// as a second one, or null: { solid, glow }.
export function bake(THREE, model) {
  const glowing = GLOWS[model.name]
  const parts = { solid: { position: [], normal: [], uv: [], color: [] }, glow: { position: [], normal: [], uv: [], color: [] } }
  const point = new THREE.Vector3()
  model.updateMatrixWorld(true)
  const home = model.matrixWorld.clone().invert()
  model.traverse((mesh) => {
    if (!mesh.isMesh) return
    const { index, attributes: { position, normal, uv } } = mesh.geometry
    const matrix = home.clone().multiply(mesh.matrixWorld)
    const turn = new THREE.Matrix3().getNormalMatrix(matrix)
    for (let i = 0; i < index.count; i += 3) {
      const face = [0, 1, 2].map((k) => index.getX(i + k))
      const [u, v] = [Math.floor(uv.getX(face[0]) * 8), Math.floor(uv.getY(face[0]) * 4)]
      const part = glowing && glowing[0] === u && glowing[1] === v ? parts.glow : parts.solid
      for (const at of face) {
        part.position.push(...point.fromBufferAttribute(position, at).applyMatrix4(matrix).toArray())
        part.normal.push(...point.fromBufferAttribute(normal, at).applyMatrix3(turn).normalize().toArray())
        part.uv.push(uv.getX(at), uv.getY(at))
        part.color.push(1, 1, 1)
      }
    }
  })
  return Object.fromEntries(Object.entries(parts).map(([id, part]) => [id, part.position.length ? geometryOf(THREE, part) : null]))
}

// Several pieces as one geometry, where each is there too few times to be worth a batch of its own.
// items: [{ geometry, matrix, tint }]. Geometries without uv get none, so all of one call are alike.
export function merge(THREE, items) {
  const made = { position: [], normal: [], uv: [], color: [] }
  const [point, turn, tone] = [new THREE.Vector3(), new THREE.Matrix3(), new THREE.Color()]
  for (const { geometry, matrix, tint } of items) {
    const { position, normal, uv, color } = geometry.attributes
    turn.getNormalMatrix(matrix)
    tone.set(tint ?? 0xffffff)
    for (let k = 0; k < (geometry.index?.count ?? position.count); k++) {
      const i = geometry.index ? geometry.index.getX(k) : k
      point.fromBufferAttribute(position, i).applyMatrix4(matrix)
      made.position.push(point.x, point.y, point.z)
      point.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize()
      made.normal.push(point.x, point.y, point.z)
      if (uv) made.uv.push(uv.getX(i), uv.getY(i))
      if (color) made.color.push(color.getX(i) * tone.r, color.getY(i) * tone.g, color.getZ(i) * tone.b)
    }
  }
  return geometryOf(THREE, made)
}

function geometryOf(THREE, { position, normal, uv, color }) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  if (normal?.length) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  if (uv?.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (color?.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  return geometry
}

// Colours a geometry by height, dark at the foot: a cheap shade where a thing meets the ground.
function shaded(THREE, geometry, foot, top) {
  const { position } = geometry.attributes
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  const color = Array.from({ length: position.count * 3 }, (_, i) => foot + (top - foot) * ((position.getY(Math.floor(i / 3)) - min.y) / (max.y - min.y)))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  return geometry
}

// A cut stone, 1 m each way, its foot at 0: a block with its upper edges worn off.
export const stoneShape = (THREE) => shaded(THREE, new THREE.LatheGeometry([[0.68, 0], [0.7, 0.72], [0.56, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 4).rotateY(Math.PI / 4), 0.6, 1)

// A rock, about 1 m high and 2 m across, its foot at 0: a ball of twenty faces pushed in and out at
// its corners.
export function rockShape(THREE, rand) {
  const geometry = new THREE.IcosahedronGeometry(1)
  const { position } = geometry.attributes
  const push = new Map() // a corner is stored once for each face that meets there
  for (let i = 0; i < position.count; i++) {
    const at = [position.getX(i), position.getY(i), position.getZ(i)]
    const key = at.map((v) => v.toFixed(3)).join()
    if (!push.has(key)) push.set(key, 0.78 + rand() * 0.4)
    position.setXYZ(i, ...at.map((v, axis) => v * push.get(key) * (axis === 1 ? 0.62 : 1) + (axis === 1 ? 0.38 : 0)))
  }
  return shaded(THREE, geometry, 0.45, 1.1)
}

// A pine of the far woods, 1 m high and about 0.6 across: three skirts and no trunk.
export function farPineShape(THREE) {
  const position = []
  for (const [foot, top, radius] of [[0.06, 0.55, 0.33], [0.3, 0.78, 0.26], [0.55, 1, 0.18]]) {
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / 6) * Math.PI * 2 + foot * 5)
      position.push(0, top, 0, Math.sin(a) * radius, foot, Math.cos(a) * radius, Math.sin(b) * radius, foot, Math.cos(b) * radius)
    }
  }
  const geometry = shaded(THREE, geometryOf(THREE, { position }), 0.55, 1.15)
  geometry.computeVertexNormals()
  return geometry
}

// A tuft of grass, about 0.45 m high: blades that lean out from one foot, lit as the ground is.
export function tuftShape(THREE, rand) {
  const [position, normal, color] = [[], [], []]
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2 + rand()
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const [high, out, foot] = [0.26 + rand() * 0.22, 0.1 + rand() * 0.16, 0.05]
    position.push(c * foot - s * 0.035, 0, s * foot + c * 0.035, c * foot + s * 0.035, 0, s * foot - c * 0.035, c * (foot + out), high, s * (foot + out))
    normal.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
    color.push(0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1.6, 1.6, 1.6)
  }
  return geometryOf(THREE, { position, normal, color })
}

// A few fallen leaves on 0.8 m of ground, each a bent four-sided blade.
export function leavesShape(THREE, rand) {
  const [position, normal, color] = [[], [], []]
  for (let i = 0; i < 8; i++) {
    const [turn, far, spin, long, light] = [rand() * 7, Math.sqrt(rand()) * 0.42, rand() * 7, 0.07 + rand() * 0.05, 0.75 + rand() * 0.45]
    const [x, z, c, s] = [Math.cos(turn) * far, Math.sin(turn) * far, Math.cos(spin) * long, Math.sin(spin) * long]
    const tip = [x + c, 0.02 + rand() * 0.05, z + s]
    const end = [x - c, 0.01, z - s]
    for (const side of [-0.55, 0.55]) position.push(...tip, ...end, x - s * side, 0.05, z + c * side)
    for (let k = 0; k < 6; k++) { normal.push(0, 1, 0); color.push(light, light, light) }
  }
  return geometryOf(THREE, { position, normal, color })
}

// A candle flame: a drop with its foot at 0.
export const flameShape = (THREE) => new THREE.LatheGeometry([[0, -0.02], [0.05, 0.05], [0.035, 0.13], [0, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 5)
