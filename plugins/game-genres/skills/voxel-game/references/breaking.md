# Things that break into cubes

For kind C, and for the crates and enemies of any other game. Every breakable thing is a small grid of its own that can stand anywhere and
turn. Cutting it is work on whole numbers, which is why cubes break so much better than triangles.

## Decide first

- **What stays whole.** If every wall can go, walls stop nobody. Teardown's maker keeps height, distance, water and an unbreakable
  ground as obstacles, and needed almost a year of prototypes to find a game in the technique. Name the unbreakable things and make them look
  different.
- **What breaking is good for.** Donkey Kong Bananza chains it: a rock is torn out, thrown at an enemy, the enemy opens a wall, behind it is
  something. A wall that breaks and changes nothing is an effect.
- **The way back.** A quicksave, a reset of the level, or short rounds.
- **The smallest slice.** One small cluttered level with height, one tool, one thing to reach or bring down, a retry within seconds.

## One hit, in this order

| # | Step | Mind |
| --- | --- | --- |
| 1 | Cut: a sphere or box in the object's own grid | three radii, for soft, medium and hard, make materials differ. Convert the hit point into the grid with the object's turn |
| 2 | Collect: several hits of one moment into one search | waiting a tenth of a second is not noticed |
| 3 | Search for loose pieces, starting at the edge of the hole | a flood over face neighbours. Mark the cubes that hold the object: on the ground, in a wall that cannot break. A part that ends without one is loose. When one part is left growing, stop only if no finished part holds a marked cube; else go on until it meets one or ends. Cut low, the stump ends first and the house is the loose part. A crate without marked cubes keeps its largest part |
| 4 | Decide by size | under about 8 cubes: particles. More: a body. A whole storey: one box that breaks when it lands |
| 5 | Take the piece out of the old grid first, then make its body, a little smaller than its cubes, and hold it still until step 6 has put the new collider in place | the old collider still has the shape from before the hit: a body that moves inside it is thrown away |
| 6 | New mesh for the changed part, new collider, inside the budget of the frame | the old collider stays until the new one is ready |
| 7 | Sound, dust and chips from the same event | how loud and how much from the number of cubes and the speed |

Work that is spread over frames belongs to a piece, and the piece can be gone when its turn comes: a job checks first whether its piece still exists. One trial game crashed
its physics library that way.

If the search runs out of its budget, "not finished" is an answer of its own: go on in the next frame. Taken for "still attached", a house without
a ground floor stays in the air.

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Edge of a cube | 10 cm for tools and rooms, 25 cm for whole buildings | Teardown; a three.js city demo |
| Size of one object | up to 128 cubed; a house is several thin objects, never one box full of air | Teardown's guide for modders |
| Flood through a whole solid object | 32 cubed 0.3 to 0.4 ms, 64 cubed 2 to 3 ms, 128 cubed 16 to 31 ms | two programs measured in Node 24 on an Apple M5 Max |
| Boxes for a wall of 32 x 32 x 4 with a round hole | 26 to 52, depending on the radius | counted |
| Budget in one frame | about 3 ms for breaking, 1.5 ms of it for colliders, at most four new bodies | a browser game with 7.8 million cubes |
| Loose bodies alive | 60 to 90 rigid pieces of at most 36 boxes each in a browser; 300 simple ones with a life of 1 s in a Godot add-on | two trial games; its code |
| Loose single cubes | 10,000, moved by a few lines of your own: fall, stop on the ground and on the pile below, sleep. No bodies of the physics engine | one trial game |
| At rest | slower than 0.25 m/s for 1.5 s: freeze | the three.js demo |
| Damage by touch | only above 2 m/s, and not between pieces of the same break for the first moment | Vox3D |
| Chips | tens of thousands are possible as pure pictures; they bounce, shrink and go | Sector's Edge |

They are starting values from other games on other computers. Measure your own (step 8 of the skill).

## Does it fall?

| Rule | What the player gets | Fits |
| --- | --- | --- |
| Connected or not | everything cut free falls; a house may stand on one cube | tools and sandboxes. Teardown shipped with it |
| Strength of each storey against the weight above | a building gives way when about a third of what carries it is gone | houses that should collapse; not bridges |
| Support that fades with distance from the ground | the player learns how far one can build out | games in which the player builds. Valheim |

**When a storey gives way** take all of its supports on the overloaded side away, or crush the whole layer: most of it to dust, some of it to loose cubes. The part above
becomes one falling body and tips to the side that failed. If only the overloaded cubes go, a whole office stays balanced on the columns that are left.

**A hard landing** is spread over several steps by the physics engine. Compare the speed with that of about six steps ago and not with the last one.

**Few bodies, many cubes.** Two browser games were built for the same wish on 2026-12-31 and broken for 24 s by the same script. The one with about a dozen
bodies and 10,000 self-moved cubes needed 0.2 to 0.3 s of computing for each 3 s of play. The one with about 120 bodies of up to 36 boxes needed 0.7 to 2.3 s. Both looked alike.

For big buildings prepare groups of 6 to 10 cubes across at load and search the graph of groups: about a hundredth of the work.

## Enemies and figures

- One grid for each body part, and one marked cell where it joins. After a hit flood each part from its joint: what is not reached comes off.
- A part goes when its joint is gone or when one hit takes more than its limit. Only that part gets a new mesh.
- Layers of colour inside (cloth, skin, something bright or dark in the middle) make a cut readable. How much of it is shown is a question of the
  age rating and of taste: ask the user once, and offer a switch.
- For dozens at a time: prepared states of each limb and particles, and no search at run time.
- One blow is still one hit event (`hit-feel:hit-event-contract`, if installed). The cut hangs on it and does not deal the damage.

## Explosions

A sphere with a radius for each hardness is right for small cubes. With blocks of 1 m, rays that lose strength in each block give shelter behind
a wall: Minecraft sends 1,352 of them. Push raises the speed of debris up to the value of the blast and does not add to it, or two charges at once fling
everything away.

## Together, and saved

- **Several players.** Send the command ("cut here, this radius, number 418"), reliable and in order, and let every machine cut with whole
  numbers. Teardown's first try sent changed cubes and choked the line. Positions of loose pieces are ordinary state, the nearest first.
- **Saving.** For a closed level the whole grid with run lengths ("40 times air"): half a billion cubes became about 80 MB in Teardown.
  Colliders and meshes are built again on load.

## Faults

| The player sees | Cause | Test |
| --- | --- | --- |
| A house floats | the search gave up, or rested pieces were frozen and nothing wakes them | cut one whole layer, wait 5 s; clear the floor under a heap |
| A piece jumps when it breaks off | it is born inside the old collider | cut a block out without gravity: it stays where it is |
| One long frame at each hit | search, mesh and collider in the same frame | the longest frame of 20 explosions |
| Slower and slower | debris has no cap or never sleeps | break one place for five minutes |
| Rubble eats the floor it lies on | every small touch counts as damage | drop 200 pieces, wait a minute, count the floor |
| Wheels and figures stumble on a flat floor | inner edges between cubes | roll a ball over 100 cubes and log its height |
| Small bits tremble between bricks | soft filling came loose inside hard material | make the filling as hard as its surroundings |

## Sources

Teardown: [guide for modders](https://teardowngame.com/modding/), [design notes](https://blog.voxagon.se/2020/11/05/teardown-design-notes.html),
[multiplayer](https://blog.voxagon.se/2026/03/13/teardown-multiplayer.html), [quicksave](https://blog.voxagon.se/2020/11/18/teardown-quicksave.html),
[interview](https://softwareengineeringdaily.com/wp-content/uploads/2024/12/SED1772-Teardown.txt). Code that was read, not run:
[three-voxel-destruction](https://github.com/sbobyn/three-voxel-destruction) (MIT, the best commented one),
[Vox3D](https://github.com/Tribulla/vox3D/blob/HEAD/docs/fracture.md), [hcmue-in-voxels](https://github.com/longme179/hcmue-in-voxels),
[Godot Voxel Destruction](https://github.com/Terabase-Studios/Godot-Voxel-Destruction),
[Marrow](https://github.com/s-seetoh/marrow-voxel-destruction) for body parts. [Bananza at GDC](https://www.gamedeveloper.com/design/how-voxels-enabled-a-juicy-gameplay-loop-in-donkey-kong-bananza),
[Sector's Edge on particles](https://vercidium.com/blog/opengl-particle-systems/), [explosions in Minecraft](https://minecraft.wiki/w/Explosion). Valheim's
values come from players and not from its makers.
