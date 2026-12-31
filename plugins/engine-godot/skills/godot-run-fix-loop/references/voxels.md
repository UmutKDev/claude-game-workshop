# Voxels in Godot

The Godot form of `game-genres:voxel-game`. Load that skill first if the `game-genres` plugin is installed; if it is not, name it to the user as a suggestion. It
decides which kind of voxel game it is and holds the rules and the tests. This page says what Godot does with them.

Read on 2026-12-31 in the documentation and the source of Godot 4.8 and of Voxel Tools 1.7. Nothing here was run. Confirm in the installed version.

## Own mesher or package

| Need | Way |
| --- | --- |
| Only looks voxel | models as `.glb`; no package |
| Small closed block world, coloured cubes | an own mesher with `ArrayMesh`, one mesh for each chunk |
| Endless or large block world, smooth ground | [Voxel Tools](https://github.com/Zylann/godot_voxel) by Zylann (MIT) |
| A handful of placed blocks in the editor | `GridMap`. It never removes hidden faces, builds a group of 8 x 8 x 8 cells again for each change, and wraps round without a word beyond cell 32,767 |

**Voxel Tools.** Two forms: an extension for the official Godot 4.5 and later, whose own release note calls it little tested, and a build of the editor (1.7: on
Godot 4.7.2) that also needs its own export templates. No web build of the extension. From C# its classes are reached by name as text only.

- Nothing loads without a `VoxelViewer` in the scene. Since 1.7 also not round the origin.
- `VoxelTerrain` for blocks with one level of detail (`max_view_distance` 128, `mesh_block_size` 16 or 32). `VoxelLodTerrain` for far views; edits work about as far as
  `lod_distance`.
- `VoxelMesherBlocky` darkens corners but does not merge faces. The darkening is seen only when the material has *Vertex Color > Use as Albedo* on. `VoxelMesherCubes` takes
  colours and merges. `VoxelMesherTransvoxel` for smooth ground; its seams need the vertex shader of the manual (`u_transition_mask`).
- Bodies: `VoxelBoxMover` for figures on blocks, climbing steps reliably from 1.7 on; `VoxelTool.raycast` for picking, which gives the cell before the hit too.
- Loose pieces: `separate_floating_chunks` exists for smooth `VoxelLodTerrain` only, in a box of about 30 voxels.
- Saving: `VoxelStreamSQLite`. Only edited blocks are written, and only when they unload or when you call `save_modified_blocks()`: call it on a timer and before quitting, and wait until it is done, because it runs in the
  background. The Stop button of the editor ends the game before that.
- Several players: `VoxelTerrain` only, and called very experimental.

## An own mesher

- Fill `PackedVector3Array` and the others and give them to `ArrayMesh.add_surface_from_arrays`. `SurfaceTool` is a little slower and more comfortable, `ImmediateMesh`
  is wrong here.
- GDScript is fine for 16 x 16 x 16 and a small world. Three nested loops over 32 cubed in many chunks want C# or C++. Started from the editor, GDScript in several threads
  can be slower than in one, because of debug locks: measure in an exported build.
- `WorkerThreadPool.add_task` for the numbers, `call_deferred` to make the mesh and the node on the main thread. Each task has to be waited for once.
- Thousands of chunks: `RenderingServer.mesh_create`, `mesh_add_surface_from_arrays` with the same arrays, and `instance_create2`, without nodes. (`mesh_create_from_surfaces` wants ready byte buffers.) Each RID is freed with
  `free_rid`.
- Freeing many small mesh buffers in one frame makes spikes with Vulkan. Spread it, or use chunks of 32.

## Colliders

`ConcavePolygonShape3D` is the slowest shape to test and only for what stands still. Making it costs 3 to 5 times the meshing and happens on the main thread, with Jolt
at the moment it enters the tree. So: only near bodies, a few in each frame, and none at all for the player if a box against the numbers does. Jolt is the standard for new
3D projects since 4.6; it smooths inner edges within one body and not between two chunks. Its limit is 10,240 bodies (`physics/jolt_physics_3d/limits/max_bodies`).

## Light

- SDFGI takes in new ground as it comes near, but a mesh that was changed is not renewed until the camera has gone away and come back. In a freshly dug tunnel it stays bright.
  Keep dark corners and flood-filled light in the vertex colours as the base. It runs in Forward+ only and needs about 30 frames to settle.
- `LightmapGI` bakes in the editor only. `VoxelGI` takes seconds.
- Texture filter "nearest with mipmaps", and the anisotropic one for ground. Plain nearest glitters.

## In the browser

Compatibility renderer only, and no C#. Threads and extensions work only when they are switched on in the export settings and the server sends the two isolation headers. For a voxel game in the browser three.js is the shorter way.

## Tests

- The tests of the data run without a window: `godot --headless --path . --quit-after 20000 --script res://tests/voxels.gd`. The script extends `SceneTree` and ends with `quit(0)` or `quit(1)`; without that it never returns.
  A fresh clone needs `godot --headless --path . --import` first.
- Walk the same way with `generate_collisions` on and off. If the spikes go, the colliders are the cause.
- Close a room block by block and look whether the light follows.

## Sources

Voxel Tools: [performance](https://voxel-tools.readthedocs.io/en/latest/performance/), [changes](https://voxel-tools.readthedocs.io/en/latest/changelog/),
[how to get it](https://voxel-tools.readthedocs.io/en/latest/getting_the_module/), [streams](https://voxel-tools.readthedocs.io/en/latest/streams/);
Godot: [threads](https://docs.godotengine.org/en/stable/tutorials/performance/thread_safe_apis.html), [Jolt](https://docs.godotengine.org/en/stable/tutorials/physics/using_jolt_physics.html),
[SDFGI](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_sdfgi.html), [web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html),
[GridMap's code](https://github.com/godotengine/godot/blob/4.8-stable/modules/gridmap/grid_map.cpp).
