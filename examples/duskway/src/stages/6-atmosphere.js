// Stage 6: atmosphere. The air of each region (fog, sky, light), the far ridges, the light of the
// lanterns and what drifts over the road. The moods are in src/visual/moods.js.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188.
import { changes, drawn } from '../visual/kit.js'
import { DRIFT, driftAt, driftField, flicker, moodAt } from '../visual/moods.js'
import { ridgeProfile } from '../visual/placement.js'
import { canvasTexture, spotPixels } from '../visual/textures.js'
import { createSky } from '../visual/sky.js'

export const name = 'atmosphere'

// Two ridge outlines that travel with the camera, so they stay as far away as they look. `low` and
// `high` are degrees above the horizon, `fade` how much of the sky's low colour is in them.
const RIDGES = [
  { radius: 900, low: 1.4, high: 3.4, fade: 0.55, seed: 7349 },
  { radius: 700, low: 0.5, high: 1.9, fade: 0.28, seed: 7348 },
]
const MOON = { left: 0.16, up: 0.085 } // radians left of the last straight, and above the horizon

// Light of the flames the world lists in ctx.objects.flames: a few real lights that jump to the
// flames nearest ahead of the runner, and a soft halo on every one.
const LANTERNS = { lights: 5, colour: 0xff9a4a, strength: 34, reach: 13, ahead: 26, behind: 7, halo: 2.6, smallHalo: 1.1 }

const DRIFT_SEED = 7350
const LEAF_COLOURS = [0xe8823a, 0xd9a13b, 0xb8542e, 0x8f4a35]
const GLOWS = { wisp: [0.55, 0.95, 0.9], ember: [1.6, 0.62, 0.2] }

let air = null
let backdrop = null
let lanterns = null
let drift = null

const colourOf = (THREE, rgb) => new THREE.Color().setRGB(...rgb, THREE.SRGBColorSpace)

function showAir(ctx) {
  const mood = moodAt(ctx.route.regions, ctx.view.runner.distance)
  if (mood === air.mood) return // nothing changes away from a border
  air.mood = mood
  const { THREE, scene, lights } = ctx
  const write = (colour, rgb) => colour.setRGB(...rgb, THREE.SRGBColorSpace)
  write(scene.fog.color, mood.fog)
  scene.fog.near = mood.near
  scene.fog.far = mood.far
  write(lights.key.color, mood.key)
  lights.key.intensity = mood.keyStrength
  if (!lights.sky) return
  write(lights.sky.color, mood.fillAbove)
  write(lights.sky.groundColor, mood.fillBelow)
  lights.sky.intensity = mood.fillStrength
}

function showBackdrop(ctx) {
  const { THREE } = ctx
  const mood = moodAt(ctx.route.regions, ctx.view.runner.distance)
  backdrop.sky.set(mood, ctx.airTime)
  for (const { material, fade } of backdrop.ridges) material.color.copy(colourOf(THREE, mood.skyMiddle)).multiplyScalar(0.5).lerp(colourOf(THREE, mood.fog), fade)
}

function ridgeGeometry(THREE, heights, radius) {
  const positions = []
  const index = []
  const n = heights.length
  for (let i = 0; i <= n; i++) {
    const bearing = (i / n) * Math.PI * 2
    const [x, z] = [Math.sin(bearing) * radius, -Math.cos(bearing) * radius]
    positions.push(x, -60, z, x, Math.tan((heights[i % n] * Math.PI) / 180) * radius, z)
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  return geometry
}

function showLanterns(ctx) {
  const { flames, lights, halos } = lanterns
  const { distance } = ctx.view.runner
  const seconds = ctx.airTime
  // The lights go to the big flames in the window round the runner, nearest to the middle first.
  const near = flames.map((flame, i) => ({ flame, i, gap: flame.distance - distance })).filter(({ flame, gap }) => !flame.small && gap > -LANTERNS.behind && gap < LANTERNS.ahead).sort((a, b) => Math.abs(a.gap - 6) - Math.abs(b.gap - 6))
  lights.forEach((light, n) => {
    const pick = near[n]
    // A light fades towards the ends of the window, so none is seen to jump.
    const edge = pick ? Math.min(1, (pick.gap + LANTERNS.behind) / 4, (LANTERNS.ahead - pick.gap) / 6) : 0
    light.intensity = pick ? LANTERNS.strength * edge * flicker(seconds, pick.i) : 0
    if (pick) light.position.copy(pick.flame.position)
  })
  const { color } = halos.geometry.attributes
  flames.forEach((flame, i) => { const f = flicker(seconds, i) * (flame.small ? 0.5 : 0.62); color.setXYZ(i, f, f * 0.52, f * 0.2) })
  color.needsUpdate = true
}

function showDrift(ctx) {
  const { pieces, leaves, glows, dummy, at, piece } = drift
  const seconds = ctx.airTime
  const low = ctx.moment.phase === 'scene' // a leaf right before a camera near the ground would cover the face behind it
  const { position, color } = glows.geometry.attributes
  pieces.forEach((home, i) => {
    driftAt(home, seconds, ctx.view.runner.distance, ctx.route.regions, piece)
    ctx.worldPosition(piece.distance, piece.offset, at)
    at.y += piece.height
    const leaf = piece.kind === 'leaf'
    dummy.position.copy(at)
    dummy.rotation.set(piece.turn, piece.turn * 0.6, home.phase)
    const clear = low ? Math.min(1, Math.max(0, at.distanceTo(ctx.camera.position) - 1.8)) : 1
    dummy.scale.setScalar(leaf ? 0.16 * home.size * piece.light * clear : 0)
    dummy.updateMatrix()
    leaves.setMatrixAt(i, dummy.matrix)
    position.setXYZ(i, at.x, at.y, at.z)
    const [r, g, b] = leaf ? [0, 0, 0] : GLOWS[piece.kind]
    color.setXYZ(i, r * piece.light, g * piece.light, b * piece.light)
  })
  leaves.instanceMatrix.needsUpdate = true
  position.needsUpdate = true
  color.needsUpdate = true
}

// Additive points with a soft spot, `size` metres across.
function softPoints(ctx, count, size, texture) {
  const { THREE } = ctx
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3))
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size, map: texture, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))
  points.frustumCulled = false
  return points
}
const discard = (object) => { object.removeFromParent(); object.geometry.dispose(); object.material.dispose() }

export const layers = [
  drawn('7', { // the air of the region: fog, and the colour and strength of the light
    enter(ctx) {
      const { THREE, scene, lights } = ctx
      const undo = changes()
      undo.set(scene, 'fog', new THREE.Fog(0xffffff, 1, 2))
      undo.copy(lights.key.color, lights.key.color)
      undo.set(lights.key, 'intensity', lights.key.intensity)
      if (lights.sky) {
        undo.copy(lights.sky.color, lights.sky.color)
        undo.copy(lights.sky.groundColor, lights.sky.groundColor)
        undo.set(lights.sky, 'intensity', lights.sky.intensity)
      }
      air = { undo, mood: null }
      showAir(ctx)
    },
    update: showAir,
    exit() {
      air.undo.undo()
      air = null
    },
  }),
  drawn('8', { // sky with cloud and moon, and two far ridges
    enter(ctx) {
      const { THREE, route, scene } = ctx
      const group = new THREE.Group()
      const bearing = route.centre.at(-1).heading - MOON.left
      const sky = createSky(THREE, new THREE.Vector3(Math.sin(bearing) * Math.cos(MOON.up), Math.sin(MOON.up), -Math.cos(bearing) * Math.cos(MOON.up)))
      group.add(sky.mesh)
      const ridges = RIDGES.map(({ radius, low, high, fade, seed }) => {
        const heights = ridgeProfile(ctx.seeded(seed), { low, high, dipAt: route.centre.at(-1).heading })
        const material = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide })
        const mesh = new THREE.Mesh(ridgeGeometry(THREE, heights, radius), material)
        mesh.frustumCulled = false
        // It goes where the camera is in the frame being drawn, along the ground alone.
        mesh.onBeforeRender = (_, __, camera) => { mesh.matrixWorld.makeTranslation(camera.position.x, 0, camera.position.z) }
        mesh.matrixAutoUpdate = false
        group.add(mesh)
        return { mesh, material, fade }
      })
      scene.add(group)
      backdrop = { group, sky, ridges }
      showBackdrop(ctx)
    },
    update: showBackdrop,
    exit() {
      backdrop.group.removeFromParent()
      backdrop.sky.dispose()
      for (const { mesh, material } of backdrop.ridges) { mesh.geometry.dispose(); material.dispose() }
      backdrop = null
    },
  }),
  drawn('lanterns', { // light and halo of every flame the world has placed
    enter(ctx) {
      const { THREE, scene, objects } = ctx
      const flames = objects.flames ?? []
      const texture = canvasTexture(THREE, spotPixels())
      const halos = softPoints(ctx, flames.length, 1, texture)
      // A size for each point: the shader multiplies the material's size by it.
      halos.geometry.setAttribute('spread', new THREE.Float32BufferAttribute(flames.map((flame) => (flame.small ? LANTERNS.smallHalo : LANTERNS.halo)), 1))
      halos.material.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float spread;').replace('gl_PointSize = size;', 'gl_PointSize = size * spread;') }
      flames.forEach((flame, i) => halos.geometry.attributes.position.setXYZ(i, flame.position.x, flame.position.y, flame.position.z))
      const lights = Array.from({ length: LANTERNS.lights }, () => new THREE.PointLight(LANTERNS.colour, 0, LANTERNS.reach, 1.7))
      scene.add(halos, ...lights)
      lanterns = { flames, texture, halos, lights }
      showLanterns(ctx)
    },
    update: showLanterns,
    exit() {
      for (const light of lanterns.lights) { light.removeFromParent(); light.dispose() }
      discard(lanterns.halos)
      lanterns.texture.dispose()
      lanterns = null
    },
  }),
  drawn('9', { // leaves in the wood, wisps over the graves, embers in the court
    enter(ctx) {
      const { THREE, scene } = ctx
      const pieces = driftField(ctx.seeded(DRIFT_SEED))
      // A leaf: two triangles with a fold along the middle.
      const leaf = new THREE.BufferGeometry()
      leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0.55, 0.18, 0, 0, 0, 1, -0.55, 0.18, 0], 3))
      leaf.setIndex([0, 2, 1, 0, 3, 2])
      leaf.computeVertexNormals()
      const leaves = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), DRIFT.count)
      leaves.frustumCulled = false
      pieces.forEach((_, i) => leaves.setColorAt(i, new THREE.Color(LEAF_COLOURS[i % LEAF_COLOURS.length])))
      const texture = canvasTexture(THREE, spotPixels(32))
      const glows = softPoints(ctx, DRIFT.count, 0.3, texture)
      scene.add(leaves, glows)
      drift = { pieces, leaves, glows, texture, dummy: new THREE.Object3D(), at: new THREE.Vector3(), piece: {} }
      showDrift(ctx)
    },
    // Stateless: every place comes from the clock and the runner's distance, so run-started puts
    // the air back at its first places with nothing to reset.
    update: showDrift,
    exit() {
      drift.leaves.dispose()
      discard(drift.leaves)
      discard(drift.glows)
      drift.texture.dispose()
      drift = null
    },
  }),
]
