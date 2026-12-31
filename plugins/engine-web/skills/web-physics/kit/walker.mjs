// A figure on foot for Rapier 3D, for a browser game. Copy it into the game's source tree. It imports nothing: hand in the
// RAPIER module the game already loads. Metres and seconds, y is up. Run in Node with Rapier 0.19.3, 0.20.0 and 0.21.0.
//
// One step of the game, in this order: move the platforms (setNextKinematicTranslation), walker.move(), world.step().
const DEG = Math.PI / 180
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 }
const DOWN = { x: 0, y: -1, z: 0 }
const UP = { x: 0, y: 1, z: 0 }

const turn = (q, v) => { // the vector v turned by the quaternion q
  const x = 2 * (q.y * v.z - q.z * v.y), y = 2 * (q.z * v.x - q.x * v.z), z = 2 * (q.x * v.y - q.y * v.x)
  return { x: v.x + q.w * x + q.y * z - q.z * y, y: v.y + q.w * y + q.z * x - q.x * z, z: v.z + q.w * z + q.x * y - q.y * x }
}
const back = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w })
// Where a point that stands on a body is, when the body goes from one place and turn to another.
const carried = (p, from, to) => {
  const local = turn(back(from.turn), { x: p.x - from.at.x, y: p.y - from.at.y, z: p.z - from.at.z })
  const out = turn(to.turn, local)
  return { x: out.x + to.at.x, y: out.y + to.at.y, z: out.z + to.at.z }
}

// groups: Rapier's collision groups of the figure, for example so that splinters are no walls to it.
export function createWalker(RAPIER, world, { position, height = 1.8, radius = 0.35, gravity = 20, jumpHeight = 1.2, maxSlope = 50, stepHeight = 0.4, gap = 0.02, mass = 80, groups }) {
  const { QueryFilterFlags, ActiveEvents, ActiveCollisionTypes } = RAPIER
  const half = height / 2 - radius
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(position.x, position.y, position.z))
  // Without the collision types a figure moved by code passes through fixed trigger zones unnoticed.
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(half, radius).setCollisionGroups(groups ?? 0xffffffff).setActiveEvents(ActiveEvents.COLLISION_EVENTS)
    .setActiveCollisionTypes(ActiveCollisionTypes.DEFAULT | ActiveCollisionTypes.KINEMATIC_FIXED | ActiveCollisionTypes.KINEMATIC_KINEMATIC), body)
  const helper = world.createCharacterController(gap)
  helper.setMaxSlopeClimbAngle(maxSlope * DEG)
  helper.setMinSlopeSlideAngle(maxSlope * DEG)
  helper.enableAutostep(stepHeight, 0.15, true)
  helper.setApplyImpulsesToDynamicBodies(true)
  helper.setCharacterMass(mass)
  const probe = new RAPIER.Capsule(half, radius - 0.01) // a little thinner, so that a wall beside the figure is not ground
  const around = new RAPIER.Capsule(half + 0.3, radius + 0.3)
  const walkable = Math.cos(maxSlope * DEG), tooSteep = Math.tan(maxSlope * DEG)
  let rise = 0 // speed upwards
  let drift = { x: 0, z: 0 } // the speed of the platform it jumped or walked off, kept until it stands again
  let standing = false
  let crushed = false
  let climbing = 0 // metres it may still hover after stepping up a stair, or a slow figure sinks back beside the edge

  const seen = QueryFilterFlags.EXCLUDE_SENSORS // or a coin's trigger zone is a wall
  // What is under the feet of a figure at p: how far below its resting height, on which collider, and whether it is too steep to
  // stand on. Two questions, because each alone is wrong somewhere: the capsule finds the edge of a stair and is up to 17 cm off
  // on a very wide box; the ray is exact and sees only the middle.
  function ground(p, reach) {
    const met = world.castShape(p, UPRIGHT, DOWN, probe, 0, reach + gap + 0.01, true, seen, groups, collider)
    const hit = met && met.time_of_impact <= 0 && met.normal1.y < 0.3 ? null : met // a door or a press that overlaps the figure is no ground
    const ray = world.castRayAndGetNormal(new RAPIER.Ray(p, DOWN), height / 2 + stepHeight + reach, true, seen, groups, collider)
    const slope = ray && ray.timeOfImpact > 0 ? Math.abs(ray.normal.y) : 0
    const middle = slope >= walkable ? ray.timeOfImpact - height / 2 - radius * (1 / slope - 1) - gap : Infinity
    const edge = hit ? hit.time_of_impact - 0.01 - gap : Infinity
    const below = Math.min(middle, edge)
    if (below > reach) return null
    return { below, collider: (middle <= edge ? ray : hit).collider, steep: slope < walkable && Math.abs(hit.normal1.y) < walkable }
  }
  // Where a body is now, and where it is after this step.
  function journey(what) {
    const from = { at: what.translation(), turn: what.rotation() }
    if (what.isFixed()) return { from, to: from }
    if (what.bodyType() === RAPIER.RigidBodyType.KinematicPositionBased) {
      const to = { at: what.nextTranslation(), turn: what.nextRotation() }
      const far = Math.hypot(to.at.x - from.at.x, to.at.y - from.at.y, to.at.z - from.at.z)
      return { from, to: far > 40 * world.timestep ? from : to } // faster than 40 m/s it is put back to its start and takes nobody along
    }
    const v = what.linvel(), dt = world.timestep // shortcut: the turning of a loose body or one driven by velocity is left out, drive a turning platform by position
    return { from, to: { at: { x: from.at.x + v.x * dt, y: from.at.y + v.y * dt, z: from.at.z + v.z * dt }, turn: from.turn } }
  }
  // What a door, a wall or a press that code moves will overlap in this step, as the way out of it. The engine does not push
  // a figure that is moved by code, it goes through it.
  function pushed(p, platform) {
    const near = []
    world.intersectionsWithShape(p, UPRIGHT, around, (c) => { near.push(c); return true }, seen | QueryFilterFlags.EXCLUDE_FIXED | QueryFilterFlags.EXCLUDE_DYNAMIC, groups, collider)
    let deepest = null
    for (const c of near) {
      if (c.handle === platform?.handle) continue
      const { from, to } = journey(c.parent())
      const met = c.contactShape(probe, carried(p, to, from), UPRIGHT, 0) // asked where the collider still is
      if (!met || met.distance >= 0) continue
      const out = turn(to.turn, turn(back(from.turn), met.normal1))
      if (!deepest || met.distance < deepest.distance) deepest = { distance: met.distance, x: out.x, y: out.y, z: out.z }
    }
    return deepest
  }

  return {
    body, collider,
    get standing() { return standing },
    get rising() { return rise },
    // Something that code moves has pressed the figure into something solid. What that costs is the game's rule.
    get crushed() { return crushed },
    position: () => body.translation(),
    // Puts the figure somewhere else. Nothing of the old speed is left.
    place(p) { body.setTranslation(p, true); body.setNextKinematicTranslation(p); world.propagateModifiedBodyPositionsToColliders(); climbing = 0; rise = 0; drift = { x: 0, z: 0 }; standing = false; crushed = false },
    // For a crouching or a smaller figure: remove this one, then create the next.
    remove() { world.removeCharacterController(helper); world.removeRigidBody(body) },
    // x and z: the wanted speed in metres a second. jump: true in the step in which the press is used.
    move({ x = 0, z = 0 }, jump = false) {
      const dt = world.timestep
      const p = body.translation()
      const under = rise > 0 ? null : ground(p, standing ? stepHeight : 0.02) // while it rises it stands on nothing, or a jump uphill is swallowed
      standing = Boolean(under) && !under.steep
      const leaves = standing && jump
      const platform = standing && under.collider.parent() && !under.collider.parent().isFixed() ? under.collider : null
      const way = platform && journey(platform.parent())
      const base = way ? carried(p, way.from, way.to) : p // where standing still leads to
      if (standing) drift = { x: (base.x - p.x) / dt, z: (base.z - p.z) / dt }
      if (leaves) rise = Math.sqrt(2 * gravity * jumpHeight) + Math.min(Math.max((base.y - p.y) / dt, 0), 3) // a lift helps, a fast one does not shoot it off
      const stays = standing && !leaves
      const up = stays ? 0 : rise * dt - (gravity * dt * dt) / 2
      rise = stays ? 0 : Math.max(rise - gravity * dt, -40)

      // Rapier's helper hardly moves on ground that code moves (issue 1072), so exactly that one collider is left out.
      const others = platform ? (c) => c.handle !== platform.handle : undefined
      const wish = { x: (x + drift.x) * dt, y: up, z: (z + drift.z) * dt }
      const push = pushed(p, platform)
      if (push) { wish.x -= push.distance * push.x; wish.z -= push.distance * push.z }
      helper.computeColliderMovement(collider, wish, seen, groups, others)
      let m = helper.computedMovement()
      const wanted = Math.hypot(wish.x, wish.z)
      if (Math.hypot(m.x, m.z) < wanted * 0.9) { // along a door or a lift the same fault holds it back: slide by hand and let the helper see the rest
        for (let i = 0; i < 2; i++) {
          const wall = pushed({ x: p.x + wish.x, y: p.y, z: p.z + wish.z }, platform)
          if (wall && Math.abs(wall.y) < 0.7) { wish.x -= wall.distance * wall.x; wish.z -= wall.distance * wall.z }
        }
        helper.computeColliderMovement(collider, wish, seen | QueryFilterFlags.EXCLUDE_KINEMATIC, groups)
        const slid = helper.computedMovement()
        const free = !((pushed({ x: p.x + slid.x, y: p.y + slid.y, z: p.z + slid.z }, platform)?.distance ?? 0) < -0.01)
        if (free && Math.hypot(slid.x, slid.z) > Math.hypot(m.x, m.z)) m = slid
      }
      if (rise > 0 && m.y < up * 0.5) { // a ceiling, or beside a door or a lift from 0.20 on: the helper holds the figure down for nothing
        const above = world.castShape(p, UPRIGHT, UP, probe, 0, up + gap + 0.01, true, seen, groups, collider, undefined, others)
        if (above && above.normal1.y < -0.3) rise = 0
        else m.y = up
      }
      const to = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }
      if (stays) {
        // The height is measured here and not left to the helper: its pull and its snap behave differently in 0.19 and 0.20.
        // Queries see colliders where they were before this step, so on a platform the question is asked there.
        const at = way ? carried({ x: to.x, y: base.y + m.y, z: to.z }, way.to, way.from) : to
        const rest = ground(at, stepHeight)
        const moved = Math.hypot(m.x, m.z)
        climbing = m.y > 1e-4 && m.y > moved * tooSteep ? radius : x || z ? climbing - moved : 0
        if (rest && (rest.below < 0 || (climbing <= 0 && m.y < 1e-4))) at.y -= rest.below
        to.y = way ? carried(at, way.from, way.to).y : at.y
      } else if (rise <= 0) { // a fall ends on the ground, also where the helper sees a wide floor too late
        const rest = ground({ x: to.x, y: p.y, z: to.z }, p.y - to.y)
        if (rest && !rest.steep) to.y = Math.max(to.y, p.y - Math.max(rest.below, 0))
      }
      if (leaves) standing = false
      crushed = (pushed(to, platform)?.distance ?? 0) < -0.05 || world.intersectionWithShape(to, UPRIGHT, probe, seen | QueryFilterFlags.EXCLUDE_DYNAMIC | QueryFilterFlags.EXCLUDE_KINEMATIC, groups, collider) !== null
      body.setNextKinematicTranslation(to)
    },
  }
}
