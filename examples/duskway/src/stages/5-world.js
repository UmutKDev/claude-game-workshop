// Stage 5: the world. The empty plane gives way to a valley with a paved road through three regions:
// the wood, the graveyard and the ruined court (KayKit, CC0: see game-records/asset-ledger.json).
// What stands where is in src/world/layout.js; this file only puts it into the scene.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188.
import { changes, drawn } from '../visual/kit.js'
import { isFinalBlow } from '../state.js'
import { BORDER, createField, groundArrays, smooth } from '../world/ground.js'
import { FLAMES, GATE_SCALE, createLayout } from '../world/layout.js'
import { bake, farPineShape, flameShape, leavesShape, merge, rockShape, stoneShape, tuftShape } from '../world/shapes.js'
import { blended, brokenFloor, cobbles, coldTurf, flagstones, greatSlabs, leafLitter } from '../world/surfaces.js'

export const name = 'world'

const SEEDS = { ground: 7361, road: 7364, shapes: 7367 }
const SHARPNESS = 8 // anisotropy, capped by what the GPU offers

// The road: the stone of each region and what lies in its joints. Paler than any ground, so the
// road reads first.
const ROAD = { stone: [0xa8937e, 0x8f9aa6, 0xa99a94], joint: [0x6b5a34, 0x4d5c46, 0x4a3634], blend: 1.6, relief: 1 }
// What the mask of each ground is: fallen leaves, bare earth, the floor that still shows.
const GROUND = { second: [0xb0642f, 0x6f6456, 0x7f7376], relief: 0.9 }

const CHUNK = 60 // metres of road that one batch covers
const FAR_CHUNK = 180 // and one of the woods on the hills
const WORTH = 1600 // triangles: a batch with fewer is merged with the others of its chunk
const CASTS = 14 // metres from the middle of the road: what stands nearer throws a shadow
// How far ahead of the runner a batch is drawn. Small things are gone long before the tall ones.
const REACH = { small: 85, tall: 240, far: Infinity }
const BEHIND = 120 // the title shot and the shot of a won run look back
const TALL = /^(tree|crypt|arch|pillar|fence|post_|stone|shrine)/
const DOOR = { seconds: 1.2, turn: 2.9 } // the leaves of the gate swing open away from the runner, back against the wall

let ground = null
let scenery = null

const seconds = (ctx) => ctx.airTime

// Lets the pieces of a batch bend in the wind, the more the higher a point is. `time` is shared by
// all of them. `blades`: both sides are lit as the ground under them is. three.js would turn the
// normal round on the far side, and half of the grass would be black.
function swaying(material, time, amount, blades = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float seconds;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec2 root = instanceMatrix[3].xz;
  transformed.xz += vec2(sin(seconds * 1.7 + root.x * 0.6 + root.y * 0.4), cos(seconds * 1.3 + root.y * 0.7)) * position.y * position.y * ${amount.toFixed(4)};
#endif`)
    if (blades) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
  }
  material.customProgramCacheKey = () => `duskway-sway ${amount} ${blades}`
  return material
}

// The batches: one InstancedMesh for each kind of thing, chunk of the road and distance from it. What
// is rare in a chunk, and every flame, is merged into one mesh of that chunk instead.
function buildScenery(ctx) {
  const { THREE, assets, route } = ctx
  const rand = ctx.seeded(SEEDS.shapes)
  const field = createField(route)
  const layout = createLayout(field, ctx.seeded)
  const time = { value: 0 }
  const atlas = () => Object.assign(assets.props.pillar.material.clone(), { roughness: 0.85 }) // the one texture of every model
  const material = {
    prop: Object.assign(atlas(), { vertexColors: true }), // the colours carry the tint of a merged piece
    tree: swaying(Object.assign(atlas(), { vertexColors: true }), time, 0.002),
    gate: atlas(),
    stone: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0 }),
    grass: swaying(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0 }), time, 0.25, true),
    leaves: swaying(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0 }), time, 0, true),
    flame: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, roughness: 1, metalness: 0 }),
  }
  const shapes = {
    stone: [stoneShape(THREE), material.stone], farpine: [farPineShape(THREE), material.stone],
    rock: [rockShape(THREE, rand), material.stone],
    tuft: [tuftShape(THREE, rand), material.grass], leaves: [leavesShape(THREE, rand), material.leaves],
  }
  const wick = flameShape(THREE)
  const geometries = [wick]
  const baked = {}
  // What a piece is drawn with: a list of [geometry, material, part].
  const partsOf = (prop) => (baked[prop] ??= (() => {
    const made = shapes[prop] ? { solid: shapes[prop][0] } : bake(THREE, assets.props[prop])
    geometries.push(...Object.values(made).filter(Boolean))
    const own = shapes[prop]?.[1] ?? (prop.startsWith('tree') ? material.tree : material.prop)
    return [[made.solid, own, prop], ...(made.glow ? [[made.glow, material.flame, `${prop} glow`]] : [])]
  })())

  const batches = new Map()
  const put = (piece, geometry, mat, part, matrix, tint = null) => {
    const near = Math.abs(piece.offset) < CASTS && ![material.flame, material.grass, material.leaves].includes(mat)
    const reach = piece.prop === 'farpine' ? REACH.far : TALL.test(piece.prop) ? REACH.tall : REACH.small
    const long = reach === REACH.far ? FAR_CHUNK : CHUNK
    const from = Math.floor(piece.distance / long) * long
    const key = `${part} ${from} ${near}`
    if (!batches.has(key)) batches.set(key, { material: mat, near, from, to: from + long, reach, items: [] })
    batches.get(key).items.push({ geometry, matrix, tint })
  }
  const dummy = new THREE.Object3D()
  const at = new THREE.Matrix4()
  for (const piece of layout.pieces) {
    ctx.place(dummy, piece.distance, piece.offset)
    dummy.position.y = piece.base
    dummy.rotation.set(piece.pitch, dummy.rotation.y + piece.yaw, piece.roll, 'YXZ')
    dummy.scale.set(...piece.scale)
    dummy.updateMatrix()
    for (const [geometry, mat, part] of partsOf(piece.prop)) put(piece, geometry, mat, part, dummy.matrix.clone(), piece.tint)
    for (const point of FLAMES[piece.prop]?.wicks ?? []) put(piece, wick, material.flame, 'wick', dummy.matrix.clone().multiply(at.makeTranslation(...point)))
  }

  const group = new THREE.Group()
  group.name = 'scenery'
  const colour = new THREE.Color()
  const meshes = []
  const add = (mesh, { material: mat, near, from, to, reach }) => {
    mesh.castShadow = near
    mesh.receiveShadow = mat !== material.flame
    group.add(mesh)
    meshes.push({ mesh, from, to, reach })
  }
  const rare = new Map()
  for (const batch of batches.values()) {
    const { material: mat, items: [{ geometry }], items } = batch
    const triangles = items.length * (geometry.index ?? geometry.attributes.position).count / 3
    if (mat === material.flame || triangles < WORTH) {
      const still = mat === material.tree ? material.prop : mat // the wind needs a batch to know each root
      const key = `${Object.values(material).indexOf(still)} ${batch.from} ${batch.near} ${batch.reach}`
      if (rare.has(key)) rare.get(key).items.push(...items)
      else rare.set(key, { ...batch, material: still })
      continue
    }
    const mesh = new THREE.InstancedMesh(geometry, mat, items.length)
    items.forEach(({ matrix, tint }, i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, colour.set(tint ?? 0xffffff)) })
    mesh.computeBoundingSphere() // so that a batch out of the frame is left out
    add(mesh, batch)
  }
  for (const batch of rare.values()) {
    const geometry = merge(THREE, batch.items)
    geometries.push(geometry)
    add(new THREE.Mesh(geometry, batch.material), batch)
  }
  return { group, meshes, geometries, materials: material, time, layout }
}

// The gate at the end of the road: the arch, and two doors that hang closed until the keeper falls.
function buildGate(ctx, material) {
  const gate = ctx.assets.props.arch_gate.clone(true)
  gate.traverse((object) => { if (object.isMesh) { object.material = material; object.castShadow = object.receiveShadow = true } })
  ctx.place(gate, ctx.route.length, 0, -ctx.roadHeight).scale.set(...GATE_SCALE)
  return { gate, doors: [[gate.getObjectByName('arch_gate_left'), -1], [gate.getObjectByName('arch_gate_right'), 1]], openedAt: null }
}

function show(ctx) {
  const { meshes, time, doors, openedAt } = scenery
  time.value = seconds(ctx)
  const { distance } = ctx.state.runner
  for (const { mesh, from, to, reach } of meshes) mesh.visible = from - distance < reach && distance - to < BEHIND
  const open = openedAt === null ? 0 : smooth(0, DOOR.seconds, ctx.clock - openedAt)
  for (const [door, side] of doors) door.rotation.y = side * open * DOOR.turn
}

export const layers = [
  drawn('ground', { // the valley, the paving and the material of both
    enter(ctx) {
      const { THREE, objects: o, route } = ctx
      const sharpness = Math.min(SHARPNESS, ctx.renderer.capabilities.getMaxAnisotropy())
      const borders = route.regions.slice(1).map((region) => region.from)
      const pictures = (list, seed) => list.map((draw, i) => draw(ctx.seeded(seed + i)))
      const soil = blended(THREE, pictures([leafLitter, coldTurf, brokenFloor], SEEDS.ground), {
        ...GROUND, borders, width: BORDER, tileAt: 'position.xz', sharpness,
        finish: 'mask *= diffuseColor.a; surfaceAt = mix(vec4(0.5, 0.5, 0.42, 0.0), surfaceAt, min(1.0, 0.25 + 1.5 * diffuseColor.a)); diffuseColor.a = 1.0;',
      })
      const paving = blended(THREE, pictures([cobbles, flagstones, greatSlabs], SEEDS.road), {
        borders, width: ROAD.blend, first: ROAD.stone, second: ROAD.joint, relief: ROAD.relief, tileAt: 'vec2(uv.x * 6.0, uv.y)', sharpness,
        // Worn pale along the middle, where feet go; dirt and moss gather at the edges.
        finish: 'float side = abs(vRoute.x * 2.0 - 1.0);\n    base *= 1.12 - 0.3 * smoothstep(0.35, 1.0, side + 0.5 * (broad - 0.5));\n    mask = clamp(mask + 0.55 * smoothstep(0.72, 1.05, side + 0.6 * (broad - 0.4)), 0.0, 1.0);',
      })
      const { positions, colours, uvs, index } = groundArrays(createField(route))
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4))
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
      geometry.setIndex(index)
      geometry.computeVertexNormals()
      const mesh = new THREE.Mesh(geometry, soil.material)
      mesh.receiveShadow = true
      ground = { undo: changes(), soil, paving, mesh }
      ground.undo.set(o.verge, 'visible', false)
      ground.undo.set(o.road, 'material', paving.material)
      ctx.scene.add(mesh)
    },
    exit(ctx) {
      ctx.scene.remove(ground.mesh)
      ground.mesh.geometry.dispose()
      ground.undo.undo()
      ground.soil.dispose()
      ground.paving.dispose()
      ground = null
    },
  }),
  drawn('scenery', { // kerbs, obstacles, trees, graves, ruins, lanterns and the gate
    enter(ctx) {
      const { objects: o, materials, state } = ctx
      const built = buildScenery(ctx)
      scenery = { undo: changes(), ...built, ...buildGate(ctx, built.materials.gate) }
      for (const old of [o.kerbs, o.gate, ...o.blocks]) scenery.undo.set(old, 'visible', false)
      if (state.enemies.some((enemy) => enemy.kind === 'keeper' && enemy.hp === 0)) scenery.openedAt = -DOOR.seconds
      // For the light of stage 6 and the bloom of stage 8.
      o.flames = built.layout.flames.map((flame) => { const position = ctx.worldPosition(flame.distance, flame.offset); position.y += flame.height; return { ...flame, position } })
      materials.flame = built.materials.flame
      ctx.scene.add(scenery.group, scenery.gate)
      show(ctx)
    },
    on(event, ctx) {
      if (event.name === 'run-started' || event.name === 'run-left') scenery.openedAt = null
      if (isFinalBlow(event)) scenery.openedAt = ctx.clock
    },
    update: show,
    exit(ctx) {
      ctx.scene.remove(scenery.group, scenery.gate)
      for (const { mesh } of scenery.meshes) mesh.dispose?.() // an InstancedMesh holds a buffer of its own
      for (const made of [...scenery.geometries, ...Object.values(scenery.materials)]) made.dispose()
      scenery.undo.undo()
      delete ctx.objects.flames
      delete ctx.materials.flame
      scenery = null
    },
  }),
]
