# Voxels in Unreal

The Unreal form of `game-genres:voxel-game`. Load that skill first if the `game-genres` plugin is installed; if it is not, name it to the user as a suggestion. It
decides which kind of voxel game it is and holds the rules and the tests. This page says what Unreal does with them.

**Run** on 2026-12-31 in Unreal Engine 5.9.0 on an Apple M5 Max, without a window, from Python, in the editor world, in Play-in-Editor and with `-game`. Everything else is
**read**, and says so. Other versions differ: confirm in the project's own.

## First: the ground that is not there (5.9.0, run)

A runtime mesh with **16,384 or more collision vertices in one component** gets the collision of another mesh when it is cooked synchronously. The player falls through ground that is
drawn, traces hit where nothing is. `ProceduralMeshComponent` and `DynamicMeshComponent` both do it, in the editor, in Play-in-Editor and with `-game`, and a rebuilt component keeps its old
collision too. The wrong ground comes from the derived data cache on disk, so it can be yesterday's, or another project's.

A chunk of 32 cubed with caves has 11,768 to 16,108 vertices: it stays just below the limit until one has more caves. A chunk of 64 is far above.

The cure that worked everywhere, also with a cache that was already wrong, in `Config/DefaultEngine.ini`:

```ini
[SystemSettings]
p.BodySetupSkipDDCThreshold=2147483647
```

- **Not 0.** That sends every mesh through the cache and breaks the small ones as well.
- Also right: asynchronous cooking in game worlds (it is ignored in the editor world), or splitting a chunk over several components below the limit. Sections of one component are added together (read).
- A different small shape on each mesh looks like a cure and fails in the next session. Test it in two sessions, with the ground in different places.
- A packaged game should be free of it: the code stands inside `#if WITH_EDITOR` (read, not run).

It is a fault of this version. Look whether a later one has mended it, and take the line out again then.

## Which component

| Way | For | Mind |
| --- | --- | --- |
| Static meshes from a `.glb` | games that only look voxel | see "Models" |
| `DynamicMeshComponent` (Geometry Framework, comes with the engine) | an own mesher; the cheapest call when the mesh was prepared before | no Nanite, no distance field, no levels of detail (read). Its collision is one-sided: a ray from inside the ground goes out |
| `ProceduralMeshComponent` | the same, older | its page still calls it experimental. Each `CreateMeshSection` cooks the collision of **all** sections again, also with `create_collision` false: water and leaves go into a component of their own. Collision is double-sided |
| [Realtime Mesh Component](https://github.com/TriAxis-Games/RealtimeMeshComponent) (Core is MIT, 5.5 to 5.9, read) | many chunks, levels of detail, updates from threads | a C++ plugin. The paid Pro adds distance fields and Nanite while playing |
| [Voxel Plugin 2](https://docs.voxelplugin.com/) (read) | large smooth land made in the editor | paid, 2.0p8 for 5.6 and 5.7 only. Edits while playing are experimental, are not sent to others, and nothing falls when it is cut free |
| Instanced static meshes | loose cubes, a first try | hidden cubes are drawn too |
| Cutting with Geometry Script booleans | one or two holes | slower with each cut (reports). Digging needs the numbers and a new mesh |

"Nanite Voxels" in 5.7 and later is a far form of foliage and no voxel world (read).

## What it costs (run, medians of 30, two runs; the call alone, nothing drawn)

| Chunk | Vertices | Section without collision | with, synchronous | with, asynchronous: call, then ground after |
| --- | --- | --- | --- | --- |
| 16 cubed | 3,232 | 0.1 to 0.2 ms | 1 to 2 ms | 0.1 to 0.2 ms, 1 to 2 ms |
| 32 cubed | 14,628 | 0.3 to 0.5 ms | 5 to 8 ms | 0.4 to 0.6 ms, 4 to 8 ms |
| 64 cubed | 96,172 | 2 to 4 ms | 50 to 76 ms | 3 to 5 ms, 47 to 96 ms |

`SetDynamicMesh` with a mesh filled beforehand takes 0.05 to 0.14 ms for 32 cubed without collision. If a chunk of 64 seems to cook in 7 to 10 ms, that is the wrong data out of the cache.

So: `bUseAsyncCooking` on, chunks of 32 or smaller colliders, and hold the player until a trace finds the ground. Wait for the trace and not for a number of frames. Keep the old body until the new one is there.

## Walking and rolling (run)

- The default character walks over inner edges and chunk borders without any change of height. It climbs 45 units by itself (`MaxStepHeight`) and gets onto a cube of 100 with a held jump. For small cubes that is
  enough; a block world with 100-unit cubes decides whether `MaxStepHeight` goes to 100.
- A physics ball makes tiny hops on the edges between cube faces and drifts sideways when it rolls at an angle. On merged faces it does not. Merge the collision mesh of flat ground, or give loose things boxes.

## Light (read)

Software Lumen sees static meshes, instances and landscape only. Since 5.6 the dynamic mesh component has no distance field, so dug ground is missing from the bounced light: caves too bright, and nothing in the view *Mesh DistanceFields*.
Ways: hardware ray tracing for Lumen, a component that builds distance fields, or corners and flood-filled light in the vertex colours with a sky light. Walls thinner than 10 cm leak. Each
changed chunk makes the shadows under its box new: small chunks, one change of mesh for several edits of a frame.

## Models (run)

`UnrealEditor-Cmd` imports the `.glb` of `voxels.mjs` without a window: parts stay separate and named, 168 units for a figure of 1.68 m, nearest filter kept.

1. The figure looks along +Y, and Unreal's forward is +X: turn the mesh by -90 degrees under the character (worked out, not run).
2. Joints: by default every part has its pivot at the feet of the figure. With `bake_meshes` off in the pipeline each pivot is at its node, but the places of the parts are then no longer in the
   meshes and are set by hand. Or use `import_scene`, which makes one actor for each part at its place, with the pivot at its node, and no collision.
3. The colour picture: `TC_EDITOR_ICON` and `TMGS_NO_MIPMAPS`, or block compression may mix neighbouring colours (the mixing was not seen, there was no renderer).
4. Nanite is switched on for each part and is of no use for 40 triangles: `build_nanite` off.

Unreal has no `.vox` import. [VOX4U](https://github.com/Muppetsg2/VOX4U), a fork of 2026 (MIT), says it adds one (read).

## Trying it without a window (run)

```bash
UnrealEditor-Cmd <project>.uproject -unattended -nullrhi -nosplash -NoSound -ExecCmds="py <file.py>"
```

The project needs `PythonScriptPlugin` switched on in its `.uproject` (off by default in 5.9.0), and `GeometryScripting` for `append_buffers_to_mesh`: ask before you change the user's project, or use a throw-away one.
The editor stays open after the script: end it with `unreal.SystemLibrary.execute_console_command(None, 'QUIT_EDITOR')`, which drops unsaved work without a word, and give the command a time limit.

With `-game` add `-EnablePython`. For a trial over many frames use `unreal.register_slate_post_tick_callback`. A component is added at run time with `actor.call_method('AddComponentByClass', ...)`; set its properties with
`PropertyAccessChangeNotifyMode.NEVER`, or the old reference is dead afterwards. Triangles face up in the order (0,0), (0,1), (1,0) seen from above.

The one trial to keep in the project: two chunks above the limit with ground at different places, a trace down at each, the editor closed and opened, the ground moved, the traces again.

## Sources

The [report of the fault](https://forums.unrealengine.com/t/5-9-preview-1-ue-380849-now-causes-wrong-collision-not-only-non-deterministic-cooks/2857211); Epic on
[Geometry Script and dynamic meshes](https://dev.epicgames.com/documentation/en-us/unreal-engine/geometry-scripting-users-guide-in-unreal-engine), [Lumen](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine),
[the end of distance fields in 5.6](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-6-release-notes), [Virtual Shadow Maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine) and
[Nanite Foliage](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-foliage); [edits in Voxel Plugin](https://docs.voxelplugin.com/knowledgebase/blueprints/runtime-edits-and-sculpting.html);
[boolean cuts that get slower](https://forums.unrealengine.com/t/ue5-dynamic-mesh-actor-optimize-performance/2580722).
