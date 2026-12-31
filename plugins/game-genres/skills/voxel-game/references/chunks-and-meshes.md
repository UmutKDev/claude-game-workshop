# Cubes as data, chunks and meshes

For the kinds B, C and D. In C the "chunk" is the grid of one object.

## Why not one object for each cube

16 chunks of 32 x 32 x 32 with rolling ground and caves, 247,942 cubes, counted with `voxels.mjs` on 2026-12-31:

| Drawn as | Triangles |
| --- | --- |
| every cube whole | 2,975,304 |
| faces that touch air | 205,088 |
| the same, equal neighbours merged | 59,660 |

And triangles are the smaller half of it. The number of things the engine has to manage kills first:

| Engine | What people met |
| --- | --- |
| three.js | about 19,000 boxes: under 20 frames a second; the same as one mesh: about 60 |
| Unity | 100,000 cube objects: 19 frames a second; with full instancing 32, because the objects stay |
| Unreal | 4,200 cubes were measurable in UE4. One chunk of 16 cubed as actors took about half a minute to appear |
| Godot | about 100,000 block scenes: collapse, and hiding them did not help |

Single reports from different computers: they show the order of size and no limit to aim for.

## Chunks

- **Size.** 32 is a good first choice. 16 when the player changes things all the time or the processor is weak, 64 with a very fast mesher.
  Small chunks cost draw calls, large ones cost a longer rebuild for each change: one edit looks at 4,096, 32,768 or 262,144 cubes.
  Drawing, colliders and saving may use different sizes. If draw calls are the limit, draw several chunks as one mesh.
- **World to chunk.** Shift and mask (`x >> 5`, `x & 31`) or floor division, in one function that everybody calls. Division that rounds
  towards zero puts -1 into chunk 0.
- **Borders.** The mesher needs one layer of each neighbour, for darker corners also of those across edges and corners. A neighbour that is still to come counts as
  solid for the mesh, and the chunk is meshed again when it has come. Outside the grid of an object, above the world and beyond the edge of a closed one is air: those faces are drawn.
  A change on a border marks up to three neighbours for the faces and up to seven with darker corners. With light in the mesh, every chunk whose light changed is built again too, up
  to 14 cells away.
- **Storage.** One or two bytes for each cube to begin with. A chunk of one kind is one value. When memory is short: a list of the kinds in the
  chunk and small indices into it, as Minecraft does.
- **Threads.** A worker gets a copy of the numbers and returns arrays. Objects of the engine are made on the main thread. Give it a budget
  in milliseconds, nearest chunk first, and let the rest wait for the next frame. Freeing many meshes at once also costs: spread it.
- **A result that is too old.** If the chunk changed while the worker ran, throw the result away. A version number for each chunk is enough.
- **Memory.** Meshes and textures made by code are freed by code, in every engine.

## The mesh

1. **Faces that touch air.** For each filled cube and each of six sides: draw the side if the neighbour is empty. About 1.5 ms for a chunk of 32
   in plain JavaScript on an Apple M-series Mac (own run), and good enough for many games.
2. **See-through blocks** (water, glass, leaves) go into a mesh and a material of their own. The rule becomes: draw the side if the neighbour is
   empty or see-through and of another kind. Between two water blocks there is no face.
3. **Merging** (greedy meshing) saves a lot on flat ground and one-colour models and little on rough ground with many kinds. Ordinary greedy
   merging takes several times as long as step 1. The variant that works on the bits of a 64-bit number takes about 0.1 ms for a chunk
   of 62 (Ryzen 3800X, author's figure, without corner shades) and is the one to use when merging is needed. Reference code: `cgerikj/binary-greedy-meshing`; its main version knows no
   corner shades, its slower branch `v1.0.0` does.
   - Merge only faces with the same kind, the same corner shades and the same light, or smears run across the floor.
   - Merged faces leave tiny gaps where a corner meets the middle of an edge: single bright dots that flicker. Known cures: draw each
     face about a pixel larger, or split the edges.
   - A texture has to repeat over the merged face. That needs a texture array and not an atlas (`voxel-look.md`).
   - In a world that is changed all the time, plain faces near the player and merged ones far away avoid buffers that jump in size.
4. **More than 65,535 corners** need 32-bit indices. A chunk of 32 filled like a chessboard has 393,216.

## Colliders

They often cost more than the picture: 3 to 5 times the meshing in Godot by the manual of its voxel module, and the same in a Roblox prototype.

- In a block world (B) the player and simple enemies do not need any: test their box against the numbers (`world-and-player.md`). In C, where things are turned and move, and in D, where
  the ground is smooth, the player is a body of the engine and needs the colliders near it.
- For free bodies: boxes merged from cubes, only near the bodies, smaller than the drawn chunk, built when something comes close.
- A mesh collider is for things that do not move. In most engines it cannot be used for a moving body.
- Bodies catch on the inner edges of a flat floor and on the seam between two chunk bodies. Merged boxes, the engine's own setting for inner edges, or a
  collider type made for voxels cure it.

## Far away

First ask whether the far view is needed; fog and hills are cheaper. Then: coarser chunks with a skirt that hides the crack, or a second and
simpler picture of far land. Neighbours differ by one level at most. After an edit the coarse level has to know it too.

## Smooth ground (kind D)

- Each voxel holds a distance to the surface, negative inside. Store 16 bits and do not cut the values at -1 and 1, or the ground gets steps.
- Surface nets or marching cubes make the mesh: about 0.1 to 0.5 ms for a chunk of 32 in fast code. Sharp edges need dual contouring.
- Between two levels of detail Transvoxel closes the seam. It has no patent claims by its author's word.
- There are no texture coordinates: project the texture from three sides.
- This is much work. Take the engine's package if there is one (engine page).

## Drawing without triangles

Teardown steps through a 3D texture for each object in the pixel shader. It fits very small cubes, constant change and closed levels, and it
needs a renderer of one's own: light, shadow and physics of the engine do not see such objects. Not a first step.

## Tests that need no engine

| Test | Expected |
| --- | --- |
| A solid block of 8 x 8 x 8 | 384 faces, 6 when merged |
| A chessboard of 4 x 4 x 4 | 192 faces, merged or not |
| Two solid chunks side by side | no face between them |
| Set and get at -33, -32, -1, 0, 31, 32 on each axis | the same value comes back and no other place changes |
| Take the block at local 0 and at local 31 | the neighbour is marked and gets a new face |
| A random chunk, merged and not | the same area in total |
| Every index of the mesh | below the number of corners; every corner is used |
| One block on a flat floor, merged | the faces round it stay apart, because their corners are darker |
| Generate 5 x 5 chunks in three different orders | the same blocks |

## Sources

[three.js on voxel geometry](https://threejs.org/manual/#en/voxel-geometry) and [on many objects](https://raw.githubusercontent.com/mrdoob/three.js/dev/manual/pages/optimize-lots-of-objects.html);
[Unity test with 100,000 cubes](https://dev.to/chris_majcher_de2b3fa94ff/series-unity-gpu-instancing-learning-out-loud-part-1-of-4-1dgf);
Unreal forum on [4,200 cubes](https://forums.unrealengine.com/t/why-is-ue4-so-sluggish-with-4200-cubes/355369);
[Godot forum](https://forum.godotengine.org/t/instantiating-thousands-of-blocks-gives-big-performance-drop/38794) and the
[performance page of Voxel Tools](https://voxel-tools.readthedocs.io/en/latest/performance/);
[0fps on meshing](https://0fps.net/2012/06/30/meshing-in-a-minecraft-game/), [binary greedy meshing](https://github.com/cgerikj/binary-greedy-meshing);
Roblox on [storage](https://zeux.io/2017/03/27/voxel-terrain-storage/) and [colliders](https://zeux.io/2017/12/30/voxel-terrain-physics/);
[Transvoxel](https://transvoxel.org/); [a frame of Teardown](https://acko.net/blog/teardown-frame-teardown/);
[Minecraft's chunk format](https://minecraft.wiki/w/Chunk_format). The chunk sizes, the order and the tests are this plugin's own.
