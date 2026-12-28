// Stage 5: hit feel and sound. Rows 10 to 13 of the layer table in design/art-bible.md, the hit
// stop with the slow motion on the final blow, and the sound layers of src/audio.js.
// The contract every layer keeps is the comment at the top of src/stages.js.
//
// Every layer here is a reader of events and of nothing else, and changes no rule:
//   swing-started   the arc (10) and, in audio.js, the air sound. A miss gets these and nothing more.
//   hit             the flash (11), the sparks (12), the shake (13), the hit stop and the contact sound.
//   run-started     every layer drops what it spawned.
// Time comes from ctx.clock and the tick length, random numbers from ctx.random, and every effect
// lives in a fixed pool. The values to try are in src/feel/values.js.
//
// A layer that draws needs ctx.THREE. The node tests enter the real layer list with a bare ctx; a
// drawing layer then builds nothing and does nothing.
import { layers as sound } from '../audio.js'
import { isFinalBlow } from '../state.js'
import { FEEL } from '../feel/values.js'
import { createArc } from '../feel/arc.js'
import { createSparks } from '../feel/sparks.js'

export const name = 'hit feel and sound'

// The one end condition of the run is written once, in src/state.js: this hit takes the keeper's
// last hit point. The slow motion, the longest hit stop and the largest shake read it here, and
// the keeper's fall reads it in src/audio.js.
export { isFinalBlow }
const weight = (event) => (isFinalBlow(event) ? 'final' : event.targetKind)

const discard = (object) => {
  object.removeFromParent()
  object.geometry.dispose()
  object.material.dispose()
}

// ---- 10: the staff arc, from swing-started. The staff's own pose is read once a step, and the arc
// is the path its tip took into the first step that can strike: the blockout's own swing, hit or miss.
const arc = createArc()
const pose = () => ({ hand: [0, 0, 0], dir: [0, 1, 0] })
let arcMesh = null
let swingArc = null // the swing whose arc is still to be drawn: { id, at }, the step its windup ends in
let [before, now] = [pose(), pose()]
let readStep = -1 // the step the staff was last read in; -1 when there is no earlier pose of this run

function readStaff(staff, into) {
  staff.updateMatrix()
  const e = staff.matrix.elements // column 1 is the staff's own +Y, in the runner's space
  into.hand[0] = staff.position.x
  into.hand[1] = staff.position.y
  into.hand[2] = staff.position.z
  into.dir[0] = e[4]
  into.dir[1] = e[5]
  into.dir[2] = e[6]
}

const arcLayer = {
  id: '10',
  enter(ctx) {
    if (!ctx.THREE) return
    const { THREE } = ctx
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(arc.positions, 3))
    geometry.setIndex(arc.index)
    geometry.setDrawRange(0, 0)
    arcMesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: FEEL.accent, side: THREE.DoubleSide, transparent: true, opacity: FEEL.arc.opacity, depthWrite: false }))
    arcMesh.frustumCulled = false // the strip is rewritten every tick, so its bounds are never worked out
    ctx.objects.runner.add(arcMesh) // the samples are in the runner's space: the arc runs with the runner
  },
  on(event) {
    if (event.name === 'run-started') { arc.clear(); swingArc = null; readStep = -1 }
    if (event.name === 'swing-started') swingArc = { id: event.swingId, at: event.step + event.windupSteps }
  },
  update(ctx) {
    if (!arcMesh) return
    const { state } = ctx
    if (state.step !== readStep) { // a freeze runs no step: the pose is held and nothing is read
      ;[before, now] = [now, before]
      readStaff(ctx.objects.staff, now)
      if (swingArc && readStep >= 0 && state.step >= swingArc.at && state.swing?.id === swingArc.id) {
        const rod = ctx.objects.staff.children[0]
        arc.clear()
        arc.sweep(before, now, rod.position.y + rod.geometry.parameters.height / 2, ctx.clock)
        swingArc = null
      }
      readStep = state.step
    }
    arcMesh.geometry.setDrawRange(0, arc.write(ctx.clock))
    arcMesh.geometry.attributes.position.needsUpdate = true
  },
  exit() {
    if (arcMesh) discard(arcMesh)
    arcMesh = null
    arc.clear()
    swingArc = null
    readStep = -1
  },
}

// ---- 11: the flash on the struck body, from hit. The body's own meshes take one shared material
// in the accent colour for FEEL.flash seconds and then get back what they had. One flash at a time.
let flashMaterial = null
let flashed = null // { until, parts: [[mesh, the material it had]] }
function unflash() {
  for (const [mesh, material] of flashed?.parts ?? []) mesh.material = material
  flashed = null
}

const flashLayer = {
  id: '11',
  enter(ctx) { if (ctx.THREE) flashMaterial = new ctx.THREE.MeshBasicMaterial({ color: FEEL.accent }) },
  on(event, ctx) {
    if (event.name === 'run-started') unflash()
    if (event.name !== 'hit' || !flashMaterial) return
    unflash()
    const figure = ctx.objects.enemies[event.targetId]
    flashed = { until: ctx.clock + FEEL.flash, parts: [figure.torso, figure.head, figure.bar].filter(Boolean).map((mesh) => [mesh, mesh.material]) }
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
let [origin, along] = [null, null]

const sparkLayer = {
  id: '12',
  enter(ctx) {
    if (!ctx.THREE) return
    const { THREE } = ctx
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(sparks.positions, 3))
    geometry.setDrawRange(0, 0)
    sparkPoints = new THREE.Points(geometry, new THREE.PointsMaterial({ color: FEEL.accent, size: FEEL.sparks.size, sizeAttenuation: true }))
    sparkPoints.frustumCulled = false
    ctx.scene.add(sparkPoints)
    ;[origin, along] = [new THREE.Vector3(), new THREE.Vector3()]
  },
  on(event, ctx) {
    if (event.name === 'run-started') sparks.clear()
    if (event.name !== 'hit' || !sparkPoints) return
    // hit.point carries a distance and an offset; the height is the struck body's own chest.
    const { distance, offset } = event.point
    ctx.worldPosition(distance, offset, origin)
    ctx.worldPosition(distance + event.direction.distance, offset + event.direction.offset, along).sub(origin).normalize()
    origin.y = ctx.objects.enemies[event.targetId].contactHeight
    sparks.burst(origin, along, FEEL.sparks.count, ctx.random, ctx.clock)
  },
  update(ctx, tickSeconds) {
    if (!sparkPoints) return
    sparkPoints.geometry.setDrawRange(0, sparks.update(tickSeconds, ctx.clock))
    sparkPoints.geometry.attributes.position.needsUpdate = true
  },
  exit() {
    if (sparkPoints) discard(sparkPoints)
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
    if (event.name === 'run-started') { shake = null; ctx.cameraOffset?.set(0, 0, 0) }
    if (event.name === 'hit' && ctx.options.shake) shake = { from: ctx.clock, size: FEEL.shake[weight(event)] }
  },
  update(ctx) {
    if (!shake) return
    const t = ctx.clock - shake.from
    const left = 1 - t / FEEL.shake.seconds
    if (left <= 0) { shake = null; ctx.cameraOffset.set(0, 0, 0); return }
    const turn = 2 * Math.PI * FEEL.shake.hertz * t
    const size = shake.size * left * left
    const side = Math.sin(turn) * size
    const { distance } = ctx.state.runner
    ctx.worldPosition(distance, 0, here)
    ctx.worldPosition(distance, 1, across) // one metre to the right: the road's width as a world direction
    ctx.cameraOffset.set((across.x - here.x) * side, Math.cos(turn * 1.3) * size * 0.6, (across.z - here.z) * side)
  },
  exit(ctx) { shake = null; ctx.cameraOffset?.set(0, 0, 0) },
}

// ---- The hit stop, and the slow motion on the final blow. Both ask run.js, the one owner of
// time, through ctx: this file never holds or sets a time scale. Both count down in tick time, so
// they end by themselves; a restart clears them in run.js, and so does this layer's exit.
let asked = false

const hitStopLayer = {
  id: 'hit-stop',
  enter() {},
  on(event, ctx) {
    if (event.name === 'run-started') asked = false
    if (event.name !== 'hit') return
    asked = true
    ctx.freeze(FEEL.hitStop[weight(event)])
    if (isFinalBlow(event)) ctx.slow(FEEL.slow.scale, FEEL.slow.seconds) // run.js counts the freeze down first, then the slow motion
  },
  exit(ctx) {
    if (asked) { ctx.freeze(0); ctx.slow(1, 0) }
    asked = false
  },
}

// What the effects hold right now, for a check in the browser or in node. Nothing reads it in play.
export const feelStats = () => ({ arc: arc.live, sparks: sparks.live, flash: Boolean(flashed), shake: Boolean(shake), asked })

export const layers = [arcLayer, flashLayer, sparkLayer, shakeLayer, hitStopLayer, ...sound]
