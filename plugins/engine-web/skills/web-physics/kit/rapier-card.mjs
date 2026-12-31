#!/usr/bin/env node
// Which traps does the Rapier 3D a project uses have? node rapier-card.mjs <path to its rapier .mjs or .js file>
// 0.19, 0.20 and 0.21 trade faults, so "take the newest" and "take the old one" are both wrong. Each trial builds a small world,
// looks at what happens and prints it with what to do about it. Tried with rapier3d-compat 0.19.3, 0.20.0 and 0.21.0 in Node 24.
import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DT = 1 / 60
const quiet = (n) => Math.round(n * 100) / 100
// A flat floor of 1 m squares made of triangles. up false: the triangles face down.
function sheet(R, { up = true, flags } = {}) {
  const points = [], corners = []
  for (let i = 0; i <= 40; i++) for (let j = 0; j <= 8; j++) points.push(i, 0, j - 4)
  for (let i = 0; i < 40; i++) for (let j = 0; j < 8; j++) {
    const a = i * 9 + j, b = a + 1, c = a + 9, d = c + 1
    up ? corners.push(a, b, c, b, d, c) : corners.push(a, c, b, b, c, d)
  }
  return R.ColliderDesc.trimesh(new Float32Array(points), new Uint32Array(corners), flags)
}
const box = (R, w, hx, hy, hz, x, y, z) => w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z))
const loose = (R, w, shape, x, y, z, v = [0, 0, 0]) => {
  const body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(...v))
  return { body, collider: w.createCollider(shape, body) }
}
const steps = (w, n, each) => { for (let i = 0; i < n; i++) { w.step(); each?.(i) } }

// Each trial gets a module and a world of its own, because some faults kill the module they happen in.
// It returns [does the trap exist, what was seen].
export const TRIALS = [
  ['fast things fall through thin ground', 'setCcdEnabled(true) on every small or fast body; thick floors', (R, world) => {
    let through = 0
    for (let k = 0; k < 20; k++) { const w = world(); w.createCollider(sheet(R)); const { body } = loose(R, w, R.ColliderDesc.ball(0.1), 20.3, 2 + k * 0.137, 0.2, [0, -15, 0]); steps(w, 40); if (body.translation().y < -0.3) through++ }
    return [through > 0, `${through} of 20 balls went through a triangle floor`]
  }],
  ['the CCD switch is blind on height fields', 'setSoftCcdPrediction(speed / 30) on the body, or a triangle floor for hills', (R, world) => {
    let through = 0
    for (let k = 0; k < 20; k++) { const w = world(); w.createCollider(R.ColliderDesc.heightfield(20, 20, new Float32Array(441), { x: 20, y: 1, z: 20 })); const { body } = loose(R, w, R.ColliderDesc.ball(0.1), 0.3, 2 + k * 0.137, 0.2, [0, -15, 0]); body.enableCcd(true); steps(w, 40); if (body.translation().y < -0.3) through++ }
    return [through > 0, `${through} of 20 balls with CCD went through a flat height field`]
  }],
  ['things hop on flat ground made of triangles', 'TriMeshFlags.FIX_INTERNAL_EDGES as third argument of trimesh(), triangles facing up; rows of boxes: one box or one mesh', (R, world) => {
    const hop = (flags) => { const w = world(); w.createCollider(sheet(R, { flags })); const { body, collider } = loose(R, w, R.ColliderDesc.ball(0.25), 1.3, 0.251, 0.13, [8, 0, 0]); collider.setFriction(0); let top = 0; steps(w, 200, (i) => { if (i > 10) top = Math.max(top, body.translation().y - 0.25) }); return quiet(top * 100) }
    const without = hop(), flagged = hop(R.TriMeshFlags.FIX_INTERNAL_EDGES)
    return [without > 1, `a ball at 8 m/s hops ${without} cm, with the flag ${flagged} cm`]
  }],
  ['that flag drops everything through triangles that face down', 'turn the triangles, also after a mirrored scale; FIX_INTERNAL_EDGES_TWO_SIDED where the version has it', (R, world) => {
    const w = world(); w.createCollider(sheet(R, { up: false, flags: R.TriMeshFlags.FIX_INTERNAL_EDGES })); const { body } = loose(R, w, R.ColliderDesc.ball(0.25), 20.3, 1, 0.13); steps(w, 120)
    return [body.translation().y < -1, `a ball ends at ${quiet(body.translation().y)} m${R.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED === undefined ? '' : '; the two-sided flag exists'}`]
  }],
  ['a ball on a voxel collider ends the physics', 'ColliderDesc.capsule(0, r) in place of ball(r)', (R, world) => {
    const cells = []; for (let x = -8; x < 8; x++) for (let z = -8; z < 8; z++) cells.push(x, -1, z)
    const w = world(); w.createCollider(R.ColliderDesc.voxels(new Int32Array(cells), { x: 0.25, y: 0.25, z: 0.25 })); loose(R, w, R.ColliderDesc.ball(0.2), 0, 0.21, 0.03, [2, 0, 0])
    try { steps(w, 200); return [false, 'a ball rolled over the edge and fell'] } catch (e) { return [true, `after a ball left the edge: ${e.message}`] }
  }],
  ['fast rolling balls are braked', 'for a marble, pinball or tennis game take four steps of 1/240 s in place of one, or 0.19.3 with CCD on ball and bats', (R, world) => {
    const w = world(); box(R, w, 200, 0.5, 5, 150, -0.5, 0); const { body } = loose(R, w, R.ColliderDesc.ball(0.1), 0, 0.1, 0, [15, 0, 0]); body.setAngvel({ x: 0, y: 0, z: -150 }, true); steps(w, 240)
    return [body.linvel().x < 10, `a ball of 10 cm radius rolling at 15 m/s has ${quiet(body.linvel().x)} m/s after 4 s`]
  }],
  ['new friction is ignored while a thing rests on it', 'setEnabled(false), then true, on the collider after the change', (R, world) => {
    const w = world(); const floor = box(R, w, 20, 0.5, 20, 0, -0.5, 0); const { body, collider } = loose(R, w, R.ColliderDesc.cuboid(0.5, 0.5, 0.5), 0, 0.5, 0); steps(w, 20)
    for (const c of [floor, collider]) c.setFriction(0)
    body.addForce({ x: 3 * body.mass(), y: 0, z: 0 }, true); steps(w, 60)
    return [body.translation().x < 0.5, `pushed for 1 s on ground that turned to ice, a crate moved ${quiet(body.translation().x)} m (1.5 is right)`]
  }],
  ['a collider that gets heavier later stays light', 'body.recomputeMassPropertiesFromColliders() after the change', (R, world) => {
    const w = world(); const { body, collider } = loose(R, w, R.ColliderDesc.cuboid(0.5, 0.5, 0.5), 0, 5, 0); w.step(); collider.setMass(10); w.step(); body.applyImpulse({ x: 20, y: 0, z: 0 }, true)
    return [body.linvel().x > 3, `20 Ns gave a body set to 10 kg ${quiet(body.linvel().x)} m/s (2 is right)`]
  }],
  ['bodies locked to a plane have no friction', 'for a side view in 3D lock only the turns, enabledRotations(false, false, true), and leave z free', (R, world) => {
    const w = world(); box(R, w, 40, 0.5, 5, 0, -0.5, 0); const body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, 0.5, 0).setLinvel(3, 0, 0).enabledTranslations(true, true, false).enabledRotations(false, false, true)); w.createCollider(R.ColliderDesc.cuboid(0.5, 0.5, 0.5), body); steps(w, 180)
    return [body.translation().x > 2, `a crate pushed to 3 m/s slides ${quiet(body.translation().x)} m (about 0.9 is right)`]
  }],
  ['a joint to a switched-off body tears its partner away', 'switch the body on before the joint is made', (R, world) => {
    const w = world(); const a = loose(R, w, R.ColliderDesc.ball(0.2), 10, 10, 0).body, b = loose(R, w, R.ColliderDesc.ball(0.2), 11, 10, 0).body; a.setEnabled(false)
    w.createImpulseJoint(R.JointData.spherical({ x: 0.5, y: 0, z: 0 }, { x: -0.5, y: 0, z: 0 }), a, b, true); w.step(); const p = b.translation(), moved = Math.hypot(p.x - 11, p.y - 10, p.z)
    return [moved > 0.5, `the partner jumped ${quiet(moved)} m in one step`]
  }],
  ['small crates do not stack', 'build small things ten times larger and leave gravity at 9.81, or take 0.20 or later', (R, world) => {
    const w = world(); box(R, w, 5, 0.5, 5, 0, -0.5, 0); const crates = Array.from({ length: 8 }, (_, i) => loose(R, w, R.ColliderDesc.cuboid(0.05, 0.05, 0.05), i % 2 ? 0.004 : 0, 0.051 + i * 0.101, 0).body); steps(w, 300); const top = crates[7].translation().y
    return [top < 0.6, `a tower of eight 10 cm crates has its top at ${quiet(top)} m after 5 s (0.75 is right)`]
  }],
  ['a restored snapshot goes another way', 'restart by building the world again in the same order; rewinding needs 0.20 or later', (R, world) => {
    const w = world(); box(R, w, 80, 0.5, 80, 0, -0.5, 0); const heap = Array.from({ length: 60 }, (_, i) => loose(R, w, R.ColliderDesc.cuboid(0.25, 0.25, 0.25), (i % 4) * 0.4, 0.5 + i * 0.3, ((i * 7) % 5) * 0.37).body); steps(w, 90)
    const copy = R.World.restoreSnapshot(w.takeSnapshot()); steps(w, 300); steps(copy, 300)
    const gap = Math.max(...heap.map((b) => { const p = b.translation(), q = copy.getRigidBody(b.handle).translation(); return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) }))
    return [gap > 0, `after 5 s the copy of a heap of 60 crates is up to ${quiet(gap)} m off`]
  }],
  ['hinge limits written into JointData are ignored', 'joint.setLimits(min, max) on the finished joint', (R, world) => {
    const w = world(); const post = w.createRigidBody(R.RigidBodyDesc.fixed()), door = loose(R, w, R.ColliderDesc.cuboid(0.5, 1, 0.05), 0.5, 0, 0).body
    const data = R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: -0.5, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }); data.limitsEnabled = true; data.limits = [-0.3, 0.3]
    w.createImpulseJoint(data, post, door, true); door.setAngvel({ x: 0, y: 6, z: 0 }, true); let most = 0; steps(w, 60, () => { const q = door.rotation(); most = Math.max(most, Math.abs(2 * Math.atan2(q.y, q.w))) })
    return [most > 0.5, `a door limited to 0.3 rad opened to ${quiet(most)}`]
  }],
  ['a figure moved by code does not set off a fixed trigger zone', 'setActiveCollisionTypes with KINEMATIC_FIXED on the figure, when it is made; kit/walker.mjs does it', (R, world) => {
    const w = world(); w.createCollider(R.ColliderDesc.cuboid(0.5, 1, 1).setSensor(true).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)); const body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-3, 0, 0)); w.createCollider(R.ColliderDesc.capsule(0.5, 0.3), body)
    const queue = new R.EventQueue(true); let events = 0; for (let i = 0; i < 90; i++) { body.setNextKinematicTranslation({ x: -3 + i / 15, y: 0, z: 0 }); w.step(queue); queue.drainCollisionEvents(() => { events++ }) }
    return [events === 0, `${events} events on the way through`]
  }],
  ['the walking helper loses steps while it is pulled down', 'ask for no downward motion while the figure stands; kit/walker.mjs does it', (R, world) => {
    let lost = 0
    // One start and one direction are not enough: 0.19.3 is fine on the first way and loses a sixth of the steps on the second.
    for (const [x, z, dx, dz] of [[1.37, -2.21, 4, 0], [0, 0, 2.83, 2.83]]) {
      const w = world(); box(R, w, 60, 0.5, 60, 0, -0.5, 0); const body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 0.93, z)), capsule = w.createCollider(R.ColliderDesc.capsule(0.5, 0.4), body), helper = w.createCharacterController(0.02); helper.enableSnapToGround(0.4); w.step()
      for (let i = 0; i < 600; i++) { helper.computeColliderMovement(capsule, { x: dx * DT, y: -0.5 * DT, z: dz * DT }); const m = helper.computedMovement(), p = body.translation(); if (i > 30 && Math.hypot(m.x, m.z) < 2 * DT) lost++; body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }); w.step() }
    }
    return [lost > 3, `${lost} of 1140 steps lost more than half of the walk`]
  }],
  ['the walking helper hardly moves on a platform', 'leave that one collider out of the query and carry the figure yourself; kit/walker.mjs does it', (R, world) => {
    const w = world(); const platform = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); w.createCollider(R.ColliderDesc.cuboid(10, 0.5, 10).setTranslation(0, -0.5, 0), platform)
    const body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.93, 0)), capsule = w.createCollider(R.ColliderDesc.capsule(0.5, 0.4), body), helper = w.createCharacterController(0.02); w.step()
    for (let i = 0; i < 60; i++) { helper.computeColliderMovement(capsule, { x: 4 * DT, y: -0.5 * DT, z: 0 }); const m = helper.computedMovement(), p = body.translation(); body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }); w.step() }
    return [body.translation().x < 3, `walked ${quiet(body.translation().x)} of 4 m on a platform at rest`]
  }],
]

// load(n) gives a fresh copy of the RAPIER module, already started.
export async function card(load) {
  const rows = []
  for (const [n, [trap, cure, trial]] of TRIALS.entries()) {
    const R = await load(n)
    let seen
    try { seen = trial(R, () => new R.World({ x: 0, y: -9.81, z: 0 })) } catch (e) { seen = [null, `could not be tried: ${e.message}`] }
    rows.push({ trap, cure, has: seen[0], seen: seen[1] })
  }
  return rows
}

async function main([file]) {
  if (!file) { console.error('usage: node rapier-card.mjs <path to the rapier3d-compat file the project loads>'); process.exit(2) }
  const url = pathToFileURL(resolve(file)).href
  const warn = console.warn; console.warn = () => {} // init() warns about its own parameters
  const load = async (n) => { const m = await import(`${url}?trial=${n}`); const R = m.default?.World ? m.default : m; await R.init?.(); return R }
  let first
  try { first = await load('version') } catch (e) { console.error(`${file} is not a Rapier module that Node can load: ${e.message}`); process.exit(2) }
  const rows = await card(load)
  console.warn = warn
  console.log(`Rapier ${first.version()}: does it have this trap?`)
  for (const { trap, cure, has, seen } of rows) console.log(`${has === null ? ' ? ' : has ? 'YES' : 'no '} ${trap}\n      seen: ${seen}${has === false ? '' : `\n      do:   ${cure}`}`)
}

const startedDirectly = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false } }
if (startedDirectly()) await main(process.argv.slice(2))
