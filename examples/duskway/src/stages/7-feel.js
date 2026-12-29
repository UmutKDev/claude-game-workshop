// Stage 7: hit feel and sound. Rows 10 to 13 of the layer table in design/art-bible.md, the hit
// stop with the slow motion on the final blow, and the sound layers of src/audio.js.
// The contract every layer keeps is the comment at the top of src/stages.js.
//
// Every layer here is a reader of events and of nothing else, and changes no rule:
//   swing-started   the arc (10) and, in audio.js, the air sound. A miss gets these and nothing more.
//   hit             the flash (11), the sparks (12), the shake (13), the bones, the hit stop and the contact sound.
//   bolt-struck, blocked  sparks, a small shake, a short hit stop and a sound of their own.
//   hurt            the shake, the hit stop and a dull blow.
//   run-started     every layer drops what it spawned.
// Time comes from ctx.clock and the tick length, random numbers from ctx.random, and every effect
// lives in a fixed pool. The values to try are in src/feel/values.js.
//
// A layer that draws needs ctx.THREE. The node tests enter the real layer list with a bare ctx; a
// drawing layer then builds nothing and does nothing.
import { layers as sound } from '../audio.js'
import { isFinalBlow } from '../state.js'
import { FEEL } from '../feel/values.js'
import { canvasTexture, spotPixels } from '../visual/textures.js'
import { createArc } from '../feel/arc.js'
import { createSlash } from '../feel/slash.js'
import { createSparks } from '../feel/sparks.js'
import { FOOT_DOWN, STRIDE, buried } from '../cast/poses.js'

export const name = 'hit feel and sound'

// The one end condition of the run is written once, in src/state.js: this hit takes the keeper's
// last hit point. The slow motion, the longest hit stop and the largest shake read it here, and
// the keeper's fall reads it in src/audio.js.
export { isFinalBlow }
const WEIGHT = { 'bolt-struck': 'bolt', blocked: 'blocked', hurt: 'hurt' }
const weight = (event) => WEIGHT[event.name] ?? (event.name !== 'hit' ? null : isFinalBlow(event) ? 'final' : event.targetKind) // null: not a contact

const RESETS = ['run-started', 'run-left'] // a new run, and the way back to the title

const discard = (object) => {
  object.removeFromParent()
  object.geometry.dispose()
  object.material.dispose()
}

// ---- 10: the trail of the swing, from swing-started. The staff's own pose is read once a step. With
// the plain staff of the blockout the trail is the arc its tip took into the first step that can
// strike (arc.js). With the rigged warden of stage 4 it is a crescent of light that the staff drags
// round for TRAIL_STEPS steps (slash.js). Hit or miss, the trail is the same.
const TRAIL_STEPS = 4
const arc = createArc()
const slash = createSlash()
const pose = () => ({ hand: [0, 0, 0], dir: [0, 1, 0] })
let trail = null // { mesh, strip, rigged }
let swingArc = null // the swing whose arc is still to be drawn: { id, at }, the step its windup ends in
let [before, now] = [pose(), pose()]
let readStep = -1 // the step the staff was last read in; -1 when there is no earlier pose of this run

function readStaff(staff, into) {
  staff.updateMatrix()
  const e = staff.matrix.elements // column 1 is the staff's own +Y, in the runner's space
  into.hand = [staff.position.x, staff.position.y, staff.position.z]
  into.dir = [e[4], e[5], e[6]]
}
function dropTrail() {
  arc.clear()
  slash.clear()
  swingArc = null
  readStep = -1
}

const arcLayer = {
  id: '10',
  enter(ctx) {
    if (!ctx.THREE) return
    const { THREE } = ctx
    const rigged = Boolean(ctx.objects.readStaff)
    const strip = rigged ? slash : arc
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(strip.positions, 3))
    if (rigged) geometry.setAttribute('color', new THREE.BufferAttribute(strip.colours, 3))
    geometry.setIndex(strip.index)
    geometry.setDrawRange(0, 0)
    const look = rigged ? { vertexColors: true, blending: THREE.AdditiveBlending, fog: false } : { color: FEEL.accent, opacity: FEEL.arc.opacity }
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ ...look, side: THREE.DoubleSide, transparent: true, depthWrite: false }))
    mesh.frustumCulled = false // the strip is rewritten every tick, so its bounds are never worked out
    ctx.objects.runner.add(mesh) // the samples are in the runner's space: the trail runs with the runner
    trail = { mesh, strip, rigged }
  },
  on(event) {
    if (RESETS.includes(event.name)) dropTrail()
    if (event.name === 'swing-started') swingArc = { id: event.swingId, at: event.step + event.windupSteps }
  },
  update(ctx) {
    if (!trail) return
    const { state, objects: o } = ctx
    if (state.step !== readStep) { // a freeze runs no step: the pose is held and nothing is read
      ;[before, now] = [now, before]
      if (trail.rigged) o.readStaff(now)
      else readStaff(o.staff, now)
      if (swingArc && readStep >= 0 && state.step >= swingArc.at && state.swing?.id === swingArc.id) {
        if (trail.rigged) {
          if (state.step === swingArc.at) slash.clear()
          slash.sweep(before, now, ctx.clock)
          if (state.step >= swingArc.at + TRAIL_STEPS) swingArc = null
        } else {
          const rod = o.staff.children[0]
          arc.clear()
          arc.sweep(before, now, rod.position.y + rod.geometry.parameters.height / 2, ctx.clock)
          swingArc = null
        }
      }
      readStep = state.step
    }
    const { geometry } = trail.mesh
    geometry.setDrawRange(0, trail.strip.write(ctx.clock))
    geometry.attributes.position.needsUpdate = true
    if (trail.rigged) geometry.attributes.color.needsUpdate = true
  },
  exit() {
    if (trail) discard(trail.mesh)
    trail = null
    dropTrail()
  },
}

// ---- 11: the flash on the struck body, from hit. The body's own meshes take one shared material
// in FEEL.flashColour for FEEL.flash seconds and then get back what they had. One flash at a time.
let flashMaterial = null
let flashed = null // { until, parts: [[mesh, the material it had]] }
function unflash() {
  for (const [mesh, material] of flashed?.parts ?? []) mesh.material = material
  flashed = null
}

const flashLayer = {
  id: '11',
  enter(ctx) { if (ctx.THREE) flashMaterial = new ctx.THREE.MeshBasicMaterial({ color: FEEL.flashColour }) },
  on(event, ctx) {
    if (RESETS.includes(event.name)) unflash()
    if (event.name !== 'hit' || !flashMaterial) return
    unflash()
    const figure = ctx.objects.enemies[event.targetId]
    flashed = { until: ctx.clock + FEEL.flash, parts: (figure.parts ?? [figure.torso, figure.head, figure.bar]).filter(Boolean).map((mesh) => [mesh, mesh.material]) }
    for (const [mesh] of flashed.parts) mesh.material = flashMaterial
  },
  update(ctx) { if (flashed && ctx.clock >= flashed.until) unflash() },
  exit() {
    unflash()
    flashMaterial?.dispose()
    flashMaterial = null
  },
}

// ---- 12: sparks at the hit's point, thrown along its direction, from hit.
const sparks = createSparks()
let sparkPoints = null
let sparkSpot = null
let [origin, along] = [null, null]

const sparkLayer = {
  id: '12',
  enter(ctx) {
    if (!ctx.THREE) return
    const { THREE } = ctx
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(sparks.positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(sparks.colours, 4))
    geometry.setDrawRange(0, 0)
    sparkSpot = canvasTexture(THREE, spotPixels(32))
    sparkPoints = new THREE.Points(geometry, new THREE.PointsMaterial({ color: FEEL.accent, size: FEEL.sparks.size, map: sparkSpot, vertexColors: true, sizeAttenuation: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))
    sparkPoints.frustumCulled = false
    ctx.scene.add(sparkPoints)
    ;[origin, along] = [new THREE.Vector3(), new THREE.Vector3()]
  },
  on(event, ctx) {
    if (RESETS.includes(event.name)) sparks.clear()
    if (!event.point || !sparkPoints) return
    // The point carries a distance and an offset; the height is the struck body's own chest.
    const { distance, offset } = event.point
    ctx.worldPosition(distance, offset, origin)
    ctx.worldPosition(distance + 1, offset, along).sub(origin).normalize()
    origin.y = ctx.objects.enemies[event.targetId]?.contactHeight ?? 1.15
    sparks.burst(origin, along, FEEL.sparks.count, ctx.random, ctx.clock)
  },
  update(ctx, tickSeconds) {
    if (!sparkPoints) return
    sparkPoints.geometry.setDrawRange(0, sparks.update(tickSeconds, ctx.clock))
    sparkPoints.geometry.attributes.position.needsUpdate = sparkPoints.geometry.attributes.color.needsUpdate = true
  },
  exit() {
    if (sparkPoints) discard(sparkPoints)
    sparkSpot?.dispose()
    sparkSpot = null
    sparkPoints = null
    sparks.clear()
  },
}

// ---- 13: camera shake, from hit. It moves the camera and nothing else: an offset across the road
// and up that swings and dies away. With ctx.options.shake false (?shake=0, or the browser's
// reduced-motion setting) no shake ever starts, the offset stays zero and no other layer changes.
let shake = null // { from, size }
let [here, across] = [null, null]

const shakeLayer = {
  id: '13',
  enter(ctx) { [here, across] = [ctx.cameraOffset?.clone(), ctx.cameraOffset?.clone()] },
  on(event, ctx) {
    if (RESETS.includes(event.name)) { shake = null; ctx.cameraOffset?.set(0, 0, 0) }
    if (weight(event) && ctx.options.shake) shake = { from: ctx.clock, size: FEEL.shake[weight(event)] }
  },
  update(ctx) {
    if (!shake) return
    const t = ctx.clock - shake.from
    const left = 1 - t / FEEL.shake.seconds
    if (left <= 0) { shake = null; ctx.cameraOffset.set(0, 0, 0); return }
    const turn = 2 * Math.PI * FEEL.shake.hertz * t
    const size = shake.size * left * left
    const side = Math.sin(turn) * size
    const { distance } = ctx.view.runner
    ctx.worldPosition(distance, 0, here)
    ctx.worldPosition(distance, 1, across) // one metre to the right: the road's width as a world direction
    ctx.cameraOffset.set((across.x - here.x) * side, Math.cos(turn * 1.3) * size * 0.6, (across.z - here.z) * side)
  },
  exit(ctx) { shake = null; ctx.cameraOffset?.set(0, 0, 0) },
}

// ---- Dust: from the feet of the warden, from the ground as the dead come up, and where one falls.
const dust = createSparks(FEEL.dust)
let dustPoints = null
let foot = null // the number of the last footfall
let [spot, way] = [null, null]
const puff = (ctx, distance, offset, count) => {
  ctx.worldPosition(distance, offset, spot)
  ctx.worldPosition(distance + 1, offset, way).sub(spot).normalize()
  spot.y = ctx.roadHeight + 0.12
  dust.burst(spot, way, count, ctx.random, ctx.clock)
}

const dustLayer = {
  id: 'dust',
  enter(ctx) {
    if (!ctx.THREE) return
    const { THREE } = ctx
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(dust.positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(dust.colours, 4))
    geometry.setDrawRange(0, 0)
    dustPoints = new THREE.Points(geometry, new THREE.PointsMaterial({ color: FEEL.dust.colour, opacity: FEEL.dust.opacity, size: FEEL.dust.size, map: canvasTexture(THREE, spotPixels(32)), vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false }))
    dustPoints.frustumCulled = false
    ctx.scene.add(dustPoints)
    ;[spot, way] = [new THREE.Vector3(), new THREE.Vector3()]
  },
  on(event, ctx) {
    if (RESETS.includes(event.name)) { dust.clear(); foot = null }
    if (!dustPoints) return
    const enemy = ctx.state.enemies.find((one) => one.id === (event.enemyId ?? event.targetId))
    if (event.name === 'enemy-woke' && enemy.wokeAt > 0 && buried(enemy)) puff(ctx, enemy.distance, enemy.offset, FEEL.dust.rise)
    if (event.name === 'enemy-dodged') puff(ctx, enemy.distance, enemy.offset, FEEL.dust.foot * 3)
    if (event.name === 'hit' && event.felled) puff(ctx, enemy.distance + 1, enemy.offset, FEEL.dust.fall)
    if (event.name === 'hurt' || event.name === 'run-failed') puff(ctx, ctx.state.runner.distance, ctx.state.runner.offset, FEEL.dust.rise)
  },
  update(ctx, tickSeconds) {
    if (!dustPoints) return
    const { distance, offset } = ctx.state.runner
    const landed = Math.floor((distance / STRIDE - FOOT_DOWN) * 2)
    if (foot !== null && landed > foot && ctx.state.phase === 'running') puff(ctx, distance - 0.2, offset + (landed % 2 ? 0.14 : -0.14), FEEL.dust.foot)
    foot = landed
    dustPoints.geometry.setDrawRange(0, dust.update(tickSeconds, ctx.clock))
    dustPoints.geometry.attributes.position.needsUpdate = dustPoints.geometry.attributes.color.needsUpdate = true
  },
  exit() {
    dustPoints?.material.map.dispose()
    if (dustPoints) discard(dustPoints)
    dustPoints = null
    foot = null
    dust.clear()
  },
}

// ---- Bones off a felled enemy: the bone of the world's own pack, drawn as one batch.
const bones = createSparks(FEEL.bones)
let boneBatch = null // { mesh, matrix, turn, spin, size }

const boneLayer = {
  id: 'bones',
  enter(ctx) {
    let source = null
    ctx.assets?.props?.bone_A?.traverse((object) => { source ??= object.isMesh ? object : null })
    if (!ctx.THREE || !source) return
    const { THREE } = ctx
    const mesh = new THREE.InstancedMesh(source.geometry, source.material, bones.size)
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.count = 0
    ctx.scene.add(mesh)
    boneBatch = { mesh, matrix: new THREE.Matrix4(), turn: new THREE.Quaternion(), spin: new THREE.Euler(), size: new THREE.Vector3().setScalar(FEEL.bones.size), at: new THREE.Vector3(), along: new THREE.Vector3() }
  },
  on(event, ctx) {
    if (RESETS.includes(event.name)) bones.clear()
    if (event.name !== 'hit' || !event.felled || !boneBatch) return
    const { at, along } = boneBatch
    ctx.worldPosition(event.point.distance, event.point.offset, at)
    ctx.worldPosition(event.point.distance + 1, event.point.offset, along).sub(at).normalize()
    at.y = ctx.objects.enemies[event.targetId].contactHeight
    bones.burst(at, along, isFinalBlow(event) ? FEEL.bones.last : FEEL.bones.count, ctx.random, ctx.clock)
  },
  update(ctx, tickSeconds) {
    if (!boneBatch) return
    const { mesh, matrix, turn, spin, size, at } = boneBatch
    mesh.count = bones.update(tickSeconds, ctx.clock)
    for (let i = 0; i < mesh.count; i++) {
      const slot = bones.slots[i]
      const left = bones.colours[i * 4 + 3]
      spin.set(slot * 2.1 + left * 14, slot * 1.3, slot * 0.7 + left * 9)
      matrix.compose(at.fromArray(bones.positions, i * 3), turn.setFromEuler(spin), size.setScalar(FEEL.bones.size * Math.min(1, left * 5)))
      mesh.setMatrixAt(i, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  },
  exit() {
    boneBatch?.mesh.removeFromParent()
    boneBatch?.mesh.dispose() // the geometry and the material belong to the loaded pack
    boneBatch = null
    bones.clear()
  },
}

// ---- The hit stop, and the slow motion on the final blow. Both ask run.js, the one owner of
// time, through ctx: this file never holds or sets a time scale. Both count down in tick time, so
// they end by themselves; a restart clears them in run.js, and so does this layer's exit.
let asked = false

const hitStopLayer = {
  id: 'hit-stop',
  enter() {},
  on(event, ctx) {
    if (RESETS.includes(event.name)) asked = false
    if (!weight(event)) return
    asked = true
    ctx.freeze(FEEL.hitStop[weight(event)])
    if (weight(event) === 'final') ctx.slow(FEEL.slow.scale, FEEL.slow.seconds) // run.js counts the freeze down first, then the slow motion
  },
  exit(ctx) {
    if (asked) { ctx.freeze(0); ctx.slow(1, 0) }
    asked = false
  },
}

// What the effects hold right now, for a check in the browser or in node. Nothing reads it in play.
export const feelStats = () => ({ arc: arc.live + slash.live, sparks: sparks.live, dust: dust.live, bones: bones.live, flash: Boolean(flashed), shake: Boolean(shake), asked })

export const layers = [arcLayer, flashLayer, sparkLayer, shakeLayer, dustLayer, boneLayer, hitStopLayer, ...sound]
