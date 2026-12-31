---
name: blender-export-check
description: >-
  Checks a model before it leaves Blender and after it lands in the engine: scale, axes, origin,
  material mapping, density, texture size, naming, one sample first. Use when an imported model is
  tiny or huge, lies on its side, faces backwards, turns around the wrong point or looks unlike
  Blender. Not for licence records (asset-pipeline:license-ledger).
---

# Blender export check

A model is checked at both ends of the trip: in Blender before export, and in the engine after
import. One sample goes through first, so a wrong export setting costs one file and not a whole set.
What was found is written down, and the rest of the set reuses the recorded settings.

Blender has to be on the same machine, so this runs on the user's computer. In a cloud thread of a
Claude Code project it is not there: do the part that needs none of it and hand the rest over
(`studio-core:where-work-runs`).

Source notes: post 06 (00:34 and 00:42.5), post 13 (00:02.6), the starting-point row "model,
texture or sound missing" (posts 13 and 16), and the tools-table row for Poly Haven.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). The target
   engine decides the axes, the unit and the material inputs. Keep the project's existing import
   settings and controls.
2. Pick one sample asset that has what the set has: a textured material, an obvious front, and a
   real-world size the user can state.
3. Fix the test frame in the engine before importing anything: one test scene, a 1 m reference cube
   on the ground at the origin, the project's player character or camera, and the light unchanged.
   Every import is judged in this frame (`studio-core:one-variable-iteration`).
4. Check the sample in Blender against the table below. Read the values with the connected server's
   summary tools; `blender-mcp-options` says which server is connected. With no Blender server, ask
   the user to read them from the sidebar, or give them the read-only snippet at the end of
   `${CLAUDE_SKILL_DIR}/references/engine-conventions.md`.
5. Export in the format the target engine's importer treats as its main path. Change one export
   setting at a time.
6. Import into the test frame and check the same seven things there.
7. When something is wrong, fix it in Blender or in the export setting, export again and re-check.
   Do not patch it by scaling or rotating the node in the engine: every later asset would need the
   same patch.
8. Record the result: format, export settings, scale factor, axis result, texture size, triangle
   count, and which checks were not run. If the asset-pipeline plugin is installed, load
   `asset-pipeline:import-checklist` and record it the way that skill says. If it is not, name it
   as a suggestion and put the same facts in the report. Then export the rest of the set with the
   recorded settings.

For axes, units, normal-map convention, PBR input names and file format per engine, read
`${CLAUDE_SKILL_DIR}/references/engine-conventions.md`. Read the rows for the target engine only.

A figure that moves has more to check: clips that are missing, begin late or stand still, and how a script writes clips
that survive the export. Read `${CLAUDE_SKILL_DIR}/references/clips.md` before the first key is set.

## The seven checks

| Check | In Blender, before export | In the engine, after import | What the player notices when it is wrong |
| --- | --- | --- | --- |
| Applied scale and real size | Object scale reads 1, 1, 1. Dimensions match the real object in metres. Scene unit scale is 1.0 | The root's scale is 1, or exactly the engine's documented conversion. Next to the 1 m cube and the player character the size is right | A door too low to walk through, a car the size of a toy, movement speeds that feel wrong |
| Up and forward axis | Up is +Z. The model's front faces −Y | The model stands upright and faces the way it moves. The root has no unexplained 90° rotation | A character lying on its side or walking backwards |
| Origin | The origin sits where the object should rest and turn: base centre for a prop or character, hinge for a door, axle for a wheel | At position zero it rests on the ground. Rotating it turns it around the expected point | Objects floating or sunk into the floor, a door swinging around its middle |
| Material mapping | One Principled BSDF per material, fed by image textures. Data maps are set to Non-Color. Procedural nodes are baked | Each map is on the matching PBR input. The normal map follows the engine's convention. Data maps are not read as colour | A surface that looks like plastic, shines where it should be rough, or seems lit from below |
| Polygon density | Triangle count written down | The count the engine reports, set beside the project's own assets and budget | Frame time rising when many copies are on screen, or a faceted silhouette |
| Texture size | Pixel size of every image written down | Size after import, judged by how large the surface appears on screen in play | A blurred surface up close, or load time and memory spent on detail nobody sees |
| Naming | Objects, meshes and materials named for what they are. No `.001` leftovers. No accidental importer keyword | Nodes and materials arrive under the expected names. Nothing was skipped or turned into a collider by its name | Nothing directly. A name the importer reads as a hint changes what gets imported |

There is no universal triangle or texture number. Use the project's own budget. When the asset
appears many times, measure its cost on the fixed route: if the perf-budget plugin is installed,
load `perf-budget:benchmark-route`; if it is not, name it as a suggestion and continue.

If the gamedev plugin is installed, also load `gamedev:create-game-assets` for sourcing and
consistency, and for a three.js target `gamedev:threejs-gltf-loading`; if the threejs-skills plugin
is installed, `threejs-skills:threejs-loaders` covers loader setup. If they are not installed, name
them to the user as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Sample at the origin of the test frame | upright, resting on the ground, facing forward |
| Sample next to the 1 m cube and the player character | the size the user stated |
| Root transform after import | scale 1 and no rotation, or only the engine's documented axis conversion |
| Rotation test | turns around the intended point |
| Same camera and light, Blender capture beside engine capture | each surface reads as the same material |
| Triangle count and texture sizes | written in the import record |
| A second asset exported with the recorded settings | passes with no new change |

Report which of these checks you ran and which you did not. Values read in Blender are not an engine
check: if the engine was not opened, every "after import" row is unrun, and the report says so.

## Common mistakes

- Exporting the whole set before one sample has passed.
- Correcting scale or rotation on the engine node instead of at the source.
- Leaving scale unapplied, or negative. Children, physics shapes and normals inherit the error.
- Feeding a DirectX normal map to an engine that expects the OpenGL convention, or the reverse.
- Expecting procedural shader nodes to arrive in the engine. Only image textures travel.
- Choosing texture size by the largest download instead of by size on screen.
- Writing "import verified" from Blender values alone.
- Setting keys before the frames for each second are set. A new scene stands at 24.
