# Rapier: which version, and what each one does wrong

Read this when a project starts with Rapier, changes its version, or shows a fault that
`kit/rapier-card.mjs` names. Everything marked "seen" was run in Node 24 with the version named.

## Which version for which game

| Game | Version | Why (seen) |
| --- | --- | --- |
| Small fast balls: pinball, marbles, tennis | 0.21.0 with four steps of 1/240 s in place of one; or 0.19.3 with CCD on the ball and on every bat, no height field | From 0.20.0 on turning is limited, at 60 steps to about 47 rad/s: a ball of 10 cm radius rolling at 15 m/s has 4.5 m/s after 4 s, at 240 steps 14.95 |
| Towers, dominoes, small crates | 0.21.0 | In 0.19.3 a tower of eight 10 cm crates, each 4 mm out of line, falls over by itself |
| Hills from a height field | 0.21.0 | In 0.19.3 the CCD switch does nothing there: 13 of 20 balls fell through |
| Rewind, continue from a snapshot, cloth, jelly | 0.21.0 | In 0.19.3 a restored heap of 60 crates goes another way |
| A figure on foot | any of the three | `kit/walker.mjs` passed the same course in each |
| A side view drawn in 3D | any | From 0.20.0 on lock only the turns out of the plane; a full lock to the plane removes friction ([1047](https://github.com/dimforge/rapier/issues/1047)). Never lock a body that hangs on a hinge |
| Things that break into cubes | any | From 0.20.0 on use `ColliderDesc.capsule(0, r)` in place of `ball(r)` on a voxel collider; in 0.19.3 every piece needs `setCcdEnabled(true)` |

0.19.3 comes from a repository that is archived now; 0.21.0 is of 2026-09-25. Pin the exact version and
run both kit scripts again before a newer one is taken. Compressed size: about 600 KB for 0.19.3 and 1.2 MB
for 0.21.0. `cannon-es` has had no release since 2022; do not start a game with it.

## Four ways to end the whole world

The first two end it every time, the other two often: from then on every call throws ("unreachable",
"recursive use of an object") and the game stands still. Seen in all three versions unless noted.

1. Reading or moving a body after `world.removeRigidBody(body)`. Ask `body.isValid()` first, and drop the
   reference in the same line that removes the body.
2. Calling `world.step()` inside the function given to `drainCollisionEvents`. Collect in that function,
   act after it. An error thrown inside it is swallowed without a word, so keep it to a `push`.
3. Making a joint to a body that is switched off (0.20.0 and later). Where the world goes on, the partner is
   thrown metres away. Switch the body on first.
4. A ball collider that rolls over the edge of a voxel collider (0.20.0 and later, [1046](https://github.com/dimforge/rapier/issues/1046)).

## Hops on flat ground: the flag and its three warnings

Third argument of `ColliderDesc.trimesh(points, corners, flags)` and fifth of
`ColliderDesc.heightfield(rows, columns, heights, scale, flags)`: `TriMeshFlags.FIX_INTERNAL_EDGES`,
`HeightFieldFlags.FIX_INTERNAL_EDGES`. It ended the hops in every trial.

- Triangles must face up. With the flag, everything falls through triangles that face down, also after a
  negative scale. 0.21.0 has `FIX_INTERNAL_EDGES_TWO_SIDED` for meshes whose direction nobody knows.
- A thin wall made of one layer lets things in from behind. Close the shape or use a box.
- From 0.20.0 on a rolling ball loses 4 to 14 percent of its way on such a mesh. A game that lives from
  rolling takes one large box or 0.19.3.

The flag does nothing between separate colliders. Merge a row of boxes into one box or one mesh.

`heightfield` stores its heights with z running fastest: `heights[column * (rows + 1) + row]`, rows along
z, columns along x. A three.js `PlaneGeometry` runs along x fastest. Copy the array straight over and hills
stand mirrored to what is drawn; check one hill away from the diagonal with a ray.

## Fast things

- A thing that moves less than its own radius in a step never fell through. At 60 steps a ball of 10 cm
  radius is safe up to 6 m/s.
- 0.19.3 needs `setCcdEnabled(true)` on the thing (0 of 100 through, 45 to 84 without). From 0.20.0 on
  it is safe against fixed ground without it; boxes still slip through floors of 5 cm now and then.
- Against a door or bat that code moves, CCD on the ball is not enough. Take four short steps in place of
  one, or in 0.19.3 put CCD on the bat. From 0.20.0 on set it on one of the two only
  ([984](https://github.com/dimforge/rapier/issues/984)).
- 0.20.0 and later cap speed at 400 units a second. A game that counts in pixels sets `world.lengthUnit`.

## Weight, friction, joints

- Sizes between 0.1 and 10 m behave. Smaller things: build everything ten times larger and leave gravity at
  9.81. With gravity ten times larger too, a tower of small crates fell as before; without, it stood. Things
  then seem to fall more slowly, as large things do.
- Nothing heavy on something light: past ten times the weight, piles sink and ropes stretch.
- Friction and bounce are the average of both surfaces, so a figure with friction 0 still sticks to a wall
  of 0.5. Set `setFrictionCombineRule(CoefficientCombineRule.Min)` too.
- New friction on a thing at rest is ignored from 0.20.0 on
  ([1091](https://github.com/dimforge/rapier/issues/1091)): switch the collider off and on after the change.
- Hinge limits written into `JointData` are ignored. Call `joint.setLimits(min, max)`.
- Parts held by a joint still collide with each other: `joint.setContactsEnabled(false)`.
- Balls on open ground never fall asleep and cost time for ever. Give them angular damping of about 2.

## Cost

One step with everything awake on an Apple M5 Max took 0.1 to 0.6 ms for 100 simple bodies and 1 to 7 ms
for 1,000. No phone was measured. Cut in this order: let things sleep, let rubble touch only the ground
(collision groups), simpler shapes, fewer things, and fewer steps last, because that changes how the game
feels.
