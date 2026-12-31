# The block world and the player in it

For kind B. Kind D takes the parts on saving, streaming and enemies.

## The smallest slice

A closed world of 128 x 64 x 128 blocks, five kinds of block, break and place, one tool that breaks faster, one night with a danger that a
shelter solves, save and load, a retry. No endless land, no recipes tree, no water, no second player. It has done its job when a tester builds
something nobody asked for and comes back to it. Then add land.

What such games die of is known: no goal and no hint what to do (Cube World), and years on the engine before the game. So the first minutes
hold one goal in sight, one thing that can be built, and one danger with a time.

## Making the land

In this order, because later steps read the earlier ones: shape of the ground, surface kinds, caves, ores, trees and houses, light.

| Part | Simple way | When it is not enough |
| --- | --- | --- |
| Ground | height from two to four layers of 2D noise | overhangs and floating land need 3D noise: solid where the value is above 0, with a push towards air for each metre up. Sample every 4 x 8 x 4 blocks and blend: noise for each block is slow |
| Caves | 3D noise: large values give halls. Long tunnels need two different 3D noises and are open where both are near zero; one alone gives thin cracks | a ball walked along a random path |
| Places that differ | two slow noises, warmth and rain, pick the surface, trees and colours | the shape of the ground depends on them too: blend at the seams |
| Trees and houses over a chunk border | each chunk asks its neighbours' random numbers again and builds the part that reaches in | they have to look at real ground or caves: a second pass when all neighbours stand |

- A chunk's random numbers come from the seed **and** a hash of its place. From the seed alone, every chunk has the same trees.
- A generator is a promise. Store its version in the world. A repaired generator does not repair saved chunks: decide whether they are kept or
  made again, and say it.
- The same noise can differ between processors and between processor and graphics card. If two machines have to agree, use whole numbers.
- Generated land teaches when a sign means something. In Hytale one dark tree grows only above a cave.

## Loading round the player

Cost grows with the square of the distance: columns of 16 blocks, seen 128 m far, are 197; 256 m are 797. Walking at 4.3 m/s needs about 9 new
columns a second at 256 m, flying at 20 m/s 41. Load in rings, nearest first; keep a ring of data outside the ring of meshes; drop a ring later than
it was loaded, or the border flickers. Creatures and growth run in a much smaller ring than the view. Far from zero (about 16 km) positions
lose precision: draw relative to the player.

## Saving

- Seed, generator version, and only the chunks that were changed. For a closed level that is broken everywhere, the whole level.
- Not one file for each chunk. One database (SQLite on a computer, IndexedDB in a browser) with the place as key, or files that hold 32 x 32 chunks.
- Each block of data begins with a version number.
- Save on a timer and when leaving, and wait for it: a save in the background is lost when the program is stopped from outside.

## The body

| Value | Start | From |
| --- | --- | --- |
| Width, height, eyes | 0.6, 1.8, 1.62 | Minecraft |
| Walk, run, sneak | 4.3, 5.6, 1.3 m/s | Minecraft |
| Jump | 1.25 blocks: over one and not over two | Minecraft |
| Step without a jump | 0.6 on the ground, 0.2 in the air | Luanti |
| Reach | 4.5 blocks | Minecraft |

- **Moving.** Fixed steps. Move along one axis at a time, up and down first, and stop at the face of the block. That gives sliding along walls for nothing.
  Set the side exactly on the border and use a tiny margin when turning edges into cells. If a step can be longer than half a block, cut it
  into pieces: with a gravity of 32 that is a fall of 14 blocks at 60 steps a second.
- **Not loaded is solid.** Hold the player still until the chunks under and round the feet are there, after every start, teleport and respawn.
- **Sneaking** lets the body lean out until only its edge still stands on the block (about 0.3 beyond it for a body of 0.6). Stopped earlier, the eyes stay above the
  block, its side cannot be seen, and nobody can build a bridge.
- **A step in an action game** may be a whole block on the ground. Then walls are at least two high.

## Picking and placing

Walk the ray from cell to cell: for each axis the distance to the next border, always step where it is smallest (Amanatides and Woo). The side is
the axis of the last step, and the new block goes into the cell before the hit. Do not find the side by rounding the point of the hit. If the ray
begins in a solid block there is no side. Refuse a place where a body stands. Show the chosen block with a thin frame, and let holding the button
go on. Blocks that do not fill their cell need a second test against their own box.

## Camera

First person is the simplest and suits building. In third person sweep a small box of 0.2 m from the eyes backwards; move in at once when it is
blocked and out again slowly. Under ground a third-person camera sees mostly rock.

## Enemies

- One or a few: search on the cells themselves, in a small box, with a limit of time, and walk the best piece found. Bodies one wide and two high that
  jump one block are easy to search.
- Dozens after one player: one map of "which way to the player" for all of them, renewed a few times a second.
- Before each step look at the next two cells: the way may have been dug away or built up since.
- A ready navigation mesh is for ground that does not change.

## Several players

The host decides. A new player gets whole chunks, later changes are collected for each chunk and tick. Whoever places a block sees it at once with a
number; the host answers with the real block and that number, also when it refuses. The host checks the reach itself. Build this in from the first
day or not at all: every rule of the world has to run on the host.

## Faults

| The player sees | Cause | Test |
| --- | --- | --- |
| Falling through the ground after a start | missing chunks count as air | make loading 3 s slower and teleport |
| Falling through a thin floor | a step longer than a block | drop from 200 blocks at 20 steps a second, a hundred times |
| Sticking at walls | a rounding error leaves the box inside the block | run at an angle along 100 blocks: the speed stays the same |
| Climbing walls by jumping | the full step also counts in the air | jump against two blocks for 10 s |
| Trees cut off in a straight line | each chunk builds only its own | build 5 x 5 chunks in three orders and compare |
| Digging fails on one side of the world | rounding towards zero | set and get at -1, -16, -17 |
| A placed block comes back or flickers | an old message covers a newer change | 200 ms delay, place and break five times quickly |

## Sources

Minecraft: [player](https://minecraft.wiki/w/Player), [world generation](https://minecraft.wiki/w/World_generation),
[chunks and loading](https://minecraft.wiki/w/Chunk), [region files](https://minecraft.wiki/w/Region_file_format),
[movement](https://www.mcpk.wiki/wiki/Collisions), all wikis of players; [Zucconi on its noise](https://www.alanzucconi.com/2022/06/05/minecraft-world-generation/).
Luanti's code: [collision](https://github.com/luanti-org/luanti/blob/master/src/collision.cpp), [saving](https://github.com/luanti-org/luanti/blob/master/doc/world_format.md).
Voxel Tools on [generation](https://voxel-tools.readthedocs.io/en/latest/generators/) and
[navigation](https://github.com/Zylann/godot_voxel/blob/master/doc/source/navigation.md). [Hytale on generation](https://hytale.com/news/2026/1/the-future-of-world-generation) and
[on its two engines](https://hytale.com/news/2025/11/hytale-is-saved). [Deep Rock Galactic: Survivor on many enemies](https://80.lv/articles/how-deep-rock-galactic-survivor-s-levels-were-designed-around-mining).
[The ray walk in code](https://github.com/fenomas/fast-voxel-raycast/blob/master/index.js). The slice, the order and the column counts are this plugin's own.
