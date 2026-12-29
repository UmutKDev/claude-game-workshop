// Stage 2: light and grounding. Rows 2 to 4 of the layer table in design/art-bible.md.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188. Each layer keeps what its enter changed in a changes() list and
// its exit undoes that list, so the frame after exit is the frame from before enter.
import { changes, drawn, repeated, sizeOf } from '../visual/kit.js'
import { canvasTexture, skyPixels, patchPixels } from '../visual/textures.js'
import { patchFor } from '../visual/placement.js'

export const name = 'light and grounding'

// Row 2. The sky's own light in place of the flat fill: lilac from above, the dark ground's
// bounce from below, so a face that looks up is lighter than a side.
const SKY_LIGHT = { above: 0xc9bfe2, below: 0x9d92a6, strength: 0.7 * Math.PI }

// Row 3. The key light: warm, low, from behind the runner's left shoulder, so it crosses the
// road's main direction, the sides that face the camera stay lit and a shadow falls away from the
// camera. `toLight` points from the scene to the light (x right, y up, z towards the start).
// With the sky light at 0.7 and the light 24 degrees up, a shadow on the road keeps about two
// thirds of the lit road's value (sampled on capture point P2: 0.66 to 0.69).
const KEY = { colour: 0xffc890, strength: 0.7 * Math.PI, toLight: [-0.749, 0.407, 0.521], reach: 100 }
// The one shadow map: a square of `half` metres to each side of a point `ahead` of the runner.
const SHADOW = { mapSize: 2048, half: 42, ahead: 24, bias: -0.0005, normalBias: 0.04 }

// Row 4. How dark the middle of a contact patch is, and how far it floats above the ground.
const PATCH = { strength: 0.6, lift: 0.01 }

let sky = null
let key = null
let contact = null

// Every mesh stage 1 made, by role, without the marks: a mark neither casts nor takes a shadow.
function bodies(ctx) {
  const { objects: o } = ctx
  const found = []
  for (const top of [o.verge, o.road, o.kerbs, o.gate, o.runner, ...o.blocks, ...Object.values(o.enemies).map((figure) => figure.root)]) {
    top.traverse((object) => { if (object.isMesh && object.material !== ctx.materials.mark) found.push(object) })
  }
  return found
}

// The light and its shadow map go with the runner. The map moves in whole texels, so the edge of
// a shadow does not crawl as the runner moves.
function follow(ctx) {
  const { light, toLight, right, up, at } = key
  ctx.worldPosition(ctx.view.runner.distance + SHADOW.ahead, 0, at)
  const texel = (SHADOW.half * 2) / SHADOW.mapSize
  const snapped = (axis) => Math.round(at.dot(axis) / texel) * texel
  const [x, y, z] = [snapped(right), snapped(up), at.dot(toLight)]
  at.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(toLight, z)
  light.target.position.copy(at)
  light.position.copy(at).addScaledVector(toLight, KEY.reach)
}

// One patch: piece i under a body of `size` at a place of the route. `drop` is how far below the
// road surface the body stands (the gate stands on the verge).
function patch(ctx, i, size, distance, offset, fallen = false, drop = 0) {
  const { pieces, dummy } = contact
  const { width, depth, along } = patchFor(size, fallen)
  ctx.place(dummy, distance + along, offset, PATCH.lift - drop)
  dummy.scale.set(width, 1, depth)
  dummy.updateMatrix()
  pieces.put(i, dummy.matrix)
}
// The runner and the enemies move, so their patches are placed again every tick.
function showPatches(ctx) {
  const { view: state } = ctx
  patch(ctx, 0, contact.runner, state.runner.distance, state.runner.offset)
  // By route order: an enemy behind the checkpoint has no patch, so its piece is put under the ground.
  const present = new Map(state.enemies.map((enemy) => [enemy.id, enemy]))
  ctx.route.enemies.forEach(({ id, distance }, i) => {
    const enemy = present.get(id)
    patch(ctx, 1 + i, contact.enemies[i], enemy?.distance ?? distance, enemy?.offset ?? 0, !enemy?.wokeAt || enemy.hp === 0, enemy && !(enemy.hp === 0 && ctx.objects.enemies[id].parts) ? 0 : 5) // nor has a rigged body that was thrown aside
  })
}

export const layers = [
  drawn('2', { // sky gradient and sky fill light in place of the flat background
    enter(ctx) {
      const { THREE, scene, lights } = ctx
      sky = { undo: changes(), texture: canvasTexture(THREE, skyPixels()), light: new THREE.HemisphereLight(SKY_LIGHT.above, SKY_LIGHT.below, SKY_LIGHT.strength) }
      sky.texture.mapping = THREE.EquirectangularReflectionMapping // a panorama round the camera
      sky.undo.set(scene, 'background', sky.texture)
      sky.undo.set(lights.fill, 'visible', false)
      scene.add(sky.light)
      lights.sky = sky.light
    },
    exit(ctx) {
      sky.undo.undo()
      ctx.scene.remove(sky.light)
      delete ctx.lights.sky
      sky.light.dispose()
      sky.texture.dispose()
      sky = null
    },
  }),
  drawn('3', { // low warm key light with one directional shadow; ?shadows=0 leaves the shadow out
    enter(ctx) {
      const { THREE, lights } = ctx
      const light = lights.key
      const toLight = new THREE.Vector3(...KEY.toLight).normalize()
      const right = new THREE.Vector3(0, 1, 0).cross(toLight).normalize()
      key = { undo: changes(), light, toLight, right, up: toLight.clone().cross(right), at: new THREE.Vector3() }
      const { undo } = key
      undo.set(light, 'color', new THREE.Color(KEY.colour))
      undo.set(light, 'intensity', KEY.strength)
      undo.copy(light.position, light.position) // follow() moves both
      undo.copy(light.target.position, light.target.position)
      if (ctx.options.shadows) {
        const { shadow } = light
        undo.set(ctx.renderer.shadowMap, 'enabled', true)
        undo.set(light, 'castShadow', true)
        undo.copy(shadow.mapSize, new THREE.Vector2(SHADOW.mapSize, SHADOW.mapSize))
        undo.set(shadow, 'bias', SHADOW.bias)
        undo.set(shadow, 'normalBias', SHADOW.normalBias)
        for (const [side, value] of Object.entries({ left: -SHADOW.half, right: SHADOW.half, top: SHADOW.half, bottom: -SHADOW.half, near: 1, far: KEY.reach * 2 })) undo.set(shadow.camera, side, value)
        shadow.camera.updateProjectionMatrix()
        for (const mesh of bodies(ctx)) {
          undo.set(mesh, 'castShadow', mesh !== ctx.objects.verge)
          undo.set(mesh, 'receiveShadow', true)
        }
      }
      follow(ctx)
    },
    update: follow,
    exit() {
      const { shadow } = key.light
      key.undo.undo()
      shadow.camera.updateProjectionMatrix()
      shadow.map?.dispose()
      shadow.map = null
      key = null
    },
  }),
  drawn('4', { // contact darkening under runner, enemies, blocks and gate
    enter(ctx) {
      const { THREE, objects: o, route, tuning } = ctx
      const texture = canvasTexture(THREE, patchPixels())
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: PATCH.strength, depthWrite: false })
      const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
      const pillars = o.gate.children.filter((child) => child.position.x !== 0) // the lintel is the one in the middle
      contact = {
        texture, material, geometry, dummy: new THREE.Object3D(),
        pieces: repeated(ctx, geometry, material, 1 + route.enemies.length + route.blocks.length + pillars.length),
        runner: sizeOf(ctx, o.runner.children[0]), // the cloak: the runner is widest at the ground
        enemies: route.enemies.map((enemy) => sizeOf(ctx, o.enemies[enemy.id].torso)),
      }
      // Blocks and gate never move: placed once.
      let i = 1 + route.enemies.length
      for (const block of route.blocks) patch(ctx, i++, { width: tuning.blockWidth, depth: tuning.blockDepth }, block.distance, block.offset)
      for (const pillar of pillars) patch(ctx, i++, sizeOf(ctx, pillar), route.length, pillar.position.x, false, ctx.roadHeight)
      showPatches(ctx)
      ctx.scene.add(contact.pieces.object)
    },
    update: showPatches,
    exit(ctx) {
      ctx.scene.remove(contact.pieces.object)
      contact.pieces.each((mesh) => mesh.dispose?.()) // an InstancedMesh holds a buffer of its own
      contact.geometry.dispose()
      contact.material.dispose()
      contact.texture.dispose()
      contact = null
    },
  }),
]
