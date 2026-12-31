// The physics kit: the game check against a small game with one planted fault each, and, where the file of a Rapier build is
// named in RAPIER_FILE, the walking figure and the version card against the real engine. Nothing here uses the network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { playCheck } from '../../plugins/engine-web/skills/web-physics/kit/play-check.mjs'
import { card } from '../../plugins/engine-web/skills/web-physics/kit/rapier-card.mjs'
import { createWalker } from '../../plugins/engine-web/skills/web-physics/kit/walker.mjs'

const kit = (name) => fileURLToPath(new URL(`../../plugins/engine-web/skills/web-physics/kit/${name}`, import.meta.url))

// A room of 10 by 10 m with a jumping point, one ball that rolls to a stop and a guard who walks to and fro, in plain lines and
// 60 steps a second.
const room = (fault) => () => {
  let p, up, ball, guard, speed, rest, wants, held
  const start = () => { p = { x: 0, y: 0, z: 0 }; up = 0; ball = { x: 2, y: 0, z: 2 }; guard = { x: -3, y: 0, z: 0, t: 0 }; speed = 1; rest = 0; wants = held = false }
  start()
  const inside = (n, wall) => Math.max(-wall, Math.min(wall, n))
  const patrol = (dt) => { guard.t += dt; guard.x = -3 + Math.sin(guard.t) }
  function step(dt, keys) {
    if (fault === 'throws' && p.x > 1) throw new Error('the crate is gone')
    if (keys.jump && p.y <= 0) up = 7
    up -= 20 * dt; p.y += up * dt
    if (p.y <= 0 && !(fault === 'no wall' && Math.abs(p.x) > 5)) { p.y = 0; up = 0 }
    const wall = fault === 'no wall' ? 99 : fault === 'pit' && Math.hypot(p.x, p.z) < 0.6 ? 0.4 : 5
    p.x = inside(p.x + (keys.x ?? 0) * 4 * dt, wall); p.z = inside(p.z + (keys.z ?? 0) * 4 * dt, wall)
    speed = fault === 'restless' ? 1 : Math.max(0, speed - dt); ball.x = inside(ball.x + speed * dt, 5000)
    if (fault !== 'guard steps with the frame') patrol(dt)
    if (fault === 'trembles') ball.z = 2 + 0.03 * Math.sin(guard.t * 62.8)
  }
  return {
    frame(seconds, keys) {
      if (fault === 'guard steps with the frame') patrol(1 / 60)
      if (fault === 'press lost') { const pressed = keys.jump && !held; held = keys.jump; keys = { ...keys, jump: pressed } }
      if (fault === 'one step a frame') return step(1 / 60, keys)
      if (fault === 'step as long as the frame') return step(seconds, keys)
      for (rest += Math.min(seconds, 0.1); rest >= 1 / 60; rest -= 1 / 60) step(1 / 60, keys)
    },
    restart() { const old = { p, speed }; start(); if (fault === 'figure not put back') p = old.p; if (fault === 'speed kept') speed = old.speed },
    bodies: () => ({ figure: p, ball, guard }),
    moving: ['guard'],
    ...(fault === 'no floor given' ? {} : { floor: -2 }),
    ...(fault === 'no keys' ? {} : { player: 'figure', moves: [{ x: 1 }, { z: 1 }, { x: -1 }, { z: -1 }], jump: { jump: true } }),
  }
}
const failed = async (fault) => (await playCheck(room(fault))).filter((row) => row.ok === false).map((row) => row.name)

test('a sound game passes every check', async () => {
  const rows = await playCheck(room())
  assert.deepEqual(rows.filter((row) => !row.ok), [])
  assert.equal(rows.length, 6)
})

for (const [fault, check] of [
  ['restless', 'comes to rest'],
  ['trembles', 'comes to rest'],
  ['one step a frame', 'same way at 30, 60 and 144 frames'],
  ['guard steps with the frame', 'same way at 30, 60 and 144 frames'],
  ['press lost', 'every short press jumps'],
  ['no floor given', 'comes to rest'],
  ['step as long as the frame', 'same jump at 30, 60 and 144 frames'],
  ['figure not put back', 'restart is a first start'],
  ['speed kept', 'restart is a first start'],
  ['no wall', 'walks stay in the world and never get stuck'],
  ['pit', 'walks stay in the world and never get stuck'],
  ['throws', 'same way at 30, 60 and 144 frames'],
]) test(`the game check finds: ${fault}`, async () => assert.ok((await failed(fault)).includes(check)))

test('a check without keys is reported as not run, never as passed', async () => {
  const rows = await playCheck(room('no keys'))
  assert.deepEqual(rows.map((row) => row.ok), [true, true, null, null, true, null])
})

test('a sound game that ends, draws lots or restarts late is not called faulty', async () => {
  const create = room()
  const odd = async () => { // it is over at the right wall, a random number decides nothing the player sees, and the restart takes a moment
    const game = create(), frame = game.frame, restart = game.restart
    const over = () => game.bodies().figure.x > 4.9
    let luck = 0
    return { ...game, over, frame: (seconds, keys) => { luck = Math.random(); frame(seconds, over() ? {} : keys) }, restart: async () => { await null; restart() }, bodies: () => ({ ...game.bodies(), leaf: { x: luck > 2 ? 1 : 0, y: 0 } }) }
  }
  assert.deepEqual((await playCheck(odd)).filter((row) => row.ok === false), [])
})

test('the scripts say how they are called and end with code 2', () => {
  for (const name of ['play-check.mjs', 'rapier-card.mjs']) {
    const run = spawnSync(process.execPath, [kit(name)], { encoding: 'utf8' })
    assert.equal(run.status, 2); assert.match(run.stderr, /usage/)
  }
})

const file = process.env.RAPIER_FILE
const real = { skip: !file && 'set RAPIER_FILE to the module file of rapier3d-compat to run it' }
const load = async (n) => { const m = await import(`${pathToFileURL(file).href}?test=${n}`); const R = m.default?.World ? m.default : m; await R.init(); return R }

test('every trial of the version card runs, and the traps of all versions are found', real, async () => {
  const rows = await card(load)
  assert.deepEqual(rows.filter((row) => row.has === null), [])
  const has = (words) => rows.find((row) => row.trap.includes(words)).has
  assert.ok(has('hop on flat ground')); assert.ok(has('triangles that face down')); assert.ok(has('hardly moves on a platform'))
})

test('the walking figure: way, zone, jump, slope, lift, restart', real, async () => {
  const R = await load('walker')
  const events = new R.EventQueue(true)
  const start = (add) => {
    const world = new R.World({ x: 0, y: -9.81, z: 0 })
    world.createCollider(R.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(0, -0.5, 0))
    const more = add?.(world), walker = createWalker(R, world, { position: { x: 0, y: 0.95, z: 0 } })
    world.step()
    return { world, walker, more, run(steps, wish, jump, each) { for (let i = 0; i < steps; i++) { each?.(i); walker.move(wish, jump); world.step(events) } return walker.position() } }
  }
  const flat = start(); flat.run(10, {})
  assert.ok(Math.abs(flat.run(120, { x: 4 }).x - 8) < 0.02, 'walks 8 m in 2 s')
  let top = 0; for (let i = 0; i < 60; i++) top = Math.max(top, flat.run(1, {}, i === 0).y)
  assert.ok(Math.abs(top - flat.walker.position().y - 1.2) < 0.01, `jumps ${top - flat.walker.position().y}`)
  flat.walker.place({ x: 0, y: 0.92, z: 0 }); assert.equal(flat.walker.position().x, 0)

  const zone = start((world) => world.createCollider(R.ColliderDesc.cuboid(0.5, 1, 1).setTranslation(3, 1, 0).setSensor(true).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)))
  let seen = 0; for (let i = 0; i < 90; i++) { zone.run(1, { x: 4 }); events.drainCollisionEvents((a, b) => { if (a === zone.more.handle || b === zone.more.handle) seen++ }) }
  assert.equal(seen, 2, 'enters and leaves the zone'); assert.ok(zone.walker.position().x > 5.9)

  const cliff = start((world) => world.createCollider(R.ColliderDesc.cuboid(6, 0.5, 6).setTranslation(6, 0, 0).setRotation({ x: 0, y: 0, z: Math.sin(0.55), w: Math.cos(0.55) })))
  assert.ok(cliff.run(600, { x: 4 }, true).y < 3, 'does not jump up a slope of 63 degrees')

  const lift = start((world) => { const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -0.2, 0)); world.createCollider(R.ColliderDesc.cuboid(3, 0.25, 3), body); return body })
  const ride = lift.run(120, { x: 1 }, false, () => { const t = lift.more.translation(); lift.more.setNextKinematicTranslation({ x: t.x, y: t.y + 1 / 60, z: t.z + 1 / 60 }) })
  // A press comes down on it, a door swings into it, and a crate slides away under it.
  const press = start((world) => { const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 3, 0)); world.createCollider(R.ColliderDesc.cuboid(3, 0.2, 3), body); return body })
  let felt = null; press.run(80, {}, false, () => { const t = press.more.translation(); if (press.walker.crushed) felt ??= t.y - 0.2; press.more.setNextKinematicTranslation({ x: 0, y: t.y - 1 / 60, z: 0 }) })
  assert.ok(felt > 1.6, `the press is felt when its underside is at ${felt} m`)
  const door = start((world) => { const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-0.6, 1.1, -0.6)); world.createCollider(R.ColliderDesc.cuboid(0.5, 1.1, 0.05).setTranslation(0.5, 0, 0), body); return body })
  let highest = 0, angle = 0; door.run(45, {}, false, () => { highest = Math.max(highest, door.walker.position().y - 0.92); angle -= 2 / 60; door.more.setNextKinematicRotation({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }) })
  const aside = door.walker.position(); assert.ok(highest < 0.1 && Math.hypot(aside.x, aside.z) > 0.2, `the door lifts it ${highest} m and pushes it to ${JSON.stringify(aside)}`)
  const beside = start((world) => { const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(1, 1, 0)); world.createCollider(R.ColliderDesc.cuboid(0.5, 1, 20), body) })
  beside.run(60, { x: 2, z: 3 }); let over = 0; for (let i = 0; i < 40; i++) over = Math.max(over, beside.run(1, { x: 2 }, i === 0).y - 0.92)
  assert.ok(beside.walker.position().z > 2.9 && over > 1.15, `beside a body that code moves it walks ${beside.walker.position().z} of 3 m and jumps ${over} m`)
  const crate = start((world) => { const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(5, 0.5, 0)); world.createCollider(R.ColliderDesc.cuboid(0.5, 0.5, 0.5), body); return body })
  crate.walker.place({ x: 5, y: 1.95, z: 0 }); crate.run(20, {}); crate.more.setLinvel({ x: 2, y: 0, z: 0 }, true); crate.run(60, {})
  assert.ok(crate.more.translation().x > 5.2 && Math.abs(crate.walker.position().x - crate.more.translation().x) < 0.1, 'the crate carries it')
  crate.walker.remove(); crate.world.step()
  assert.ok(Math.abs(ride.x - 2) < 0.05 && Math.abs(ride.z - 2) < 0.05 && Math.abs(ride.y - lift.more.translation().y - 0.25 - 0.92) < 0.03, JSON.stringify(ride))
})
