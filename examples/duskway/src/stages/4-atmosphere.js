// Stage 4: atmosphere. Rows 7 to 9 of the layer table in design/art-bible.md, and the lantern
// posts, which have no row of their own and come with row 8.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188.
import { changes, drawn, repeated } from '../visual/kit.js'
import { BASE } from '../visual/palette.js'
import { POST, dustAt, dustField, postPlacements, ridgeProfile } from '../visual/placement.js'

export const name = 'atmosphere'

// Row 7. Fog by distance from the camera, in metres. The read zone, the road of the next 4.0 s,
// ends about 33 m from the camera: the fog starts beyond it, so nothing in it loses its value step.
const FOG = { near: 38, far: 420 }

// Row 8. Two ridge outlines round the route. Their colours are already the faded ones: the nearer
// is darker, and fog does not touch them, so they look the same with row 7 off. `low` and `high`
// are metres; seen from the route the nearer stands about 0.3 to 1.4 degrees above the horizon and
// the farther about 1 to 2.6, of the 5 degrees of sky the frame shows, both darker than the sky behind them.
const RIDGES = [
  { radius: 1150, low: 28, high: 58, colour: 0x7a5f7e, seed: 7349 },
  { radius: 760, low: 10, high: 25, colour: 0x4b3b5e, seed: 7348 },
]
// The lantern posts: dark and unlit, so nothing pale or warm stands off the road. A pole and a
// lantern head, each one instanced mesh (?instancing=0: separate meshes).
const POSTS = { pole: 0x4a3f52, head: 0x2c2835 }

// Row 9. Dust: small, dim, gray-lilac, never the ember's colour. `size` is metres across.
const DUST_LOOK = { colour: 0x8f879a, strength: 0.5, size: 0.07, seed: 7350 }

let fog = null
let backdrop = null
let dust = null

// A ridge as one strip round the middle of the route: for each bearing a point on the verge and a
// point `heights[i]` above it.
function ridgeGeometry(ctx, heights, radius) {
  const { THREE, route } = ctx
  const middle = ctx.worldPosition(route.length / 2, 0)
  const positions = []
  const index = []
  const n = heights.length
  for (let i = 0; i <= n; i++) {
    const bearing = (i / n) * Math.PI * 2
    const [x, z] = [middle.x + Math.sin(bearing) * radius, middle.z - Math.cos(bearing) * radius]
    positions.push(x, 0, z, x, heights[i % n], z)
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  return geometry
}

function showDust(ctx) {
  const { points, motes, at, mote } = dust
  const position = points.geometry.attributes.position
  const colour = points.geometry.attributes.color
  motes.forEach((base, i) => {
    dustAt(base, ctx.clock, ctx.state.runner.distance, mote)
    ctx.worldPosition(mote.distance, mote.offset, at)
    position.setXYZ(i, at.x, at.y + mote.height, at.z)
    // Additive: a mote that fades goes to black, which adds nothing.
    colour.setXYZ(i, dust.tint.r * mote.fade, dust.tint.g * mote.fade, dust.tint.b * mote.fade)
  })
  position.needsUpdate = true
  colour.needsUpdate = true
}

export const layers = [
  drawn('7', { // distance fog in the fog colour
    enter(ctx) {
      fog = changes()
      fog.set(ctx.scene, 'fog', new ctx.THREE.Fog(BASE.fog, FOG.near, FOG.far))
    },
    exit() {
      fog.undo()
      fog = null
    },
  }),
  drawn('8', { // two far ridge outlines beyond the verge, and the lantern posts along the road
    enter(ctx) {
      const { THREE, route, tuning, scene } = ctx
      backdrop = { group: new THREE.Group(), pieces: [], disposable: [] }
      const keep = (made) => { backdrop.disposable.push(made); return made }
      // The ridge sinks where the road ends, so the horizon band stays open above the gate.
      const gateBearing = route.centre.at(-1).heading
      for (const ridge of RIDGES) {
        const heights = ridgeProfile(ctx.seeded(ridge.seed), { low: ridge.low, high: ridge.high, dipAt: gateBearing })
        const material = keep(new THREE.MeshBasicMaterial({ color: ridge.colour, fog: false, side: THREE.DoubleSide }))
        backdrop.group.add(new THREE.Mesh(keep(ridgeGeometry(ctx, heights, ridge.radius)), material))
      }
      const posts = postPlacements(route, tuning.roadWidth)
      const parts = [
        [new THREE.BoxGeometry(POST.width, POST.height, POST.width).translate(0, POST.height / 2, 0), POSTS.pole],
        [new THREE.BoxGeometry(POST.head, POST.headHeight, POST.head).translate(0, POST.height + POST.headHeight / 2, 0), POSTS.head],
      ]
      const dummy = new THREE.Object3D()
      for (const [geometry, colour] of parts) {
        const pieces = repeated(ctx, keep(geometry), keep(new THREE.MeshStandardMaterial({ color: colour, roughness: 1, metalness: 0 })), posts.length)
        posts.forEach((post, i) => {
          ctx.place(dummy, post.distance, post.offset, -ctx.roadHeight) // a post stands on the verge
          dummy.updateMatrix()
          pieces.put(i, dummy.matrix)
        })
        // Flags only: a shadow shows while row 3 has the shadow map on, and not otherwise.
        pieces.each((mesh) => { mesh.castShadow = mesh.receiveShadow = true })
        backdrop.pieces.push(pieces)
        backdrop.group.add(pieces.object)
      }
      scene.add(backdrop.group)
    },
    exit(ctx) {
      ctx.scene.remove(backdrop.group)
      for (const pieces of backdrop.pieces) pieces.each((mesh) => mesh.dispose?.()) // an InstancedMesh holds a buffer of its own
      for (const made of backdrop.disposable) made.dispose()
      backdrop = null
    },
  }),
  drawn('9', { // drifting dust over the road
    enter(ctx) {
      const { THREE } = ctx
      const motes = dustField(ctx.seeded(DUST_LOOK.seed))
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(motes.length * 3), 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(motes.length * 3), 3))
      const material = new THREE.PointsMaterial({ size: DUST_LOOK.size, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      const points = new THREE.Points(geometry, material)
      points.frustumCulled = false // the motes move every tick; the bounds are not kept up with them
      dust = { points, motes, at: new THREE.Vector3(), mote: {}, tint: new THREE.Color(DUST_LOOK.colour).multiplyScalar(DUST_LOOK.strength) }
      showDust(ctx)
      ctx.scene.add(points)
    },
    // Stateless: every place comes from the run's clock and the runner's distance, so run-started
    // puts the dust back at its first places with nothing to reset.
    update: showDust,
    exit(ctx) {
      ctx.scene.remove(dust.points)
      dust.points.geometry.dispose()
      dust.points.material.dispose()
      dust = null
    },
  }),
]
