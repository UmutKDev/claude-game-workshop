---
name: import-checklist
description: >-
  Checks the first sample of a new model, texture or sound in the engine before the rest is imported:
  format, scale, axes, pivot, polygons, textures, materials, fit with the look, sound level. Use when
  a model has the wrong size, lies on its side, floats or looks grey or out of place, or
  before importing a pack. Not for choosing the source (asset-sourcing).
---

# Import checklist

One sample of a new asset is checked in the engine, next to something already in the scene, before
the pack it came from is imported. What was found goes into the asset's ledger entry, so the rest of
the pack reuses the settings instead of repeating the search.

Source notes: post 06 (00:34 and 00:42.5) for scale, axis, pivot and material mapping; post 13
(00:02.6 and 00:12.1); post 15 (00:08.8) for a sound that arrives late; the tools table row for Poly
Haven; the starting-point row "model, texture or sound missing" (13 and 16); the skill table row
for 02 and 13 (model and environment do not match); and the sound decision under the melee hit test.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and the project's existing import settings. Use a file format the project
   already imports. Do not add an importer or an engine plugin for one file.
2. Fix the frame (`studio-core:one-variable-iteration`). Use `game-records/baseline.json` when it exists:
   same start position, camera and light. Put the sample next to something whose size the player
   already knows, such as the player character, a door or the vehicle.
3. Import ONE file with the importer's settings as the project has them. Write down every setting
   changed afterwards.
4. Go through the checks below in order. At the first one that fails, fix that one thing and look
   again. One change at a time.
5. Decide where the fix belongs. A fault in the file (scale, axis, pivot, material slots) is fixed
   in the file or its export. If the blender-bridge plugin is installed, hand over to
   `blender-bridge:blender-export-check`, which also holds the axis, unit and normal-map conventions
   per engine; if it is not, name it to the user and fix the one export setting the failed check
   points at. A fault in the import settings is fixed in the import settings. Neither is hidden by
   typing a scale or a rotation into the scene.
6. Write the findings into the entry's `notes` in `game-records/asset-ledger.json`
   (`asset-pipeline:license-ledger`), with the date and the engine version. Example:
   `Import check 2026-12-28 (Godot 4.3): glb, scale 1, upright at zero rotation, origin at base, 12 400 triangles, 2k maps. Not checked: cost with many copies.`
7. Import the rest of the pack with the recorded settings.

## The checks

| Check | What the player notices when it is wrong | Look at | Passes when |
| --- | --- | --- | --- |
| File format | Nothing appears, or the asset arrives without its materials or animation | the engine's import log | the file imports with no error or warning through an importer the project already uses |
| Scale | A prop the size of a building, or a toy, next to the character | the sample beside the reference object, in the fixed frame | its size is right with scale left at 1 |
| Up axis and forward axis | A model lying on its side, or facing backwards as it moves | the sample at zero rotation, then moved along the engine's forward direction | it stands upright and its front leads |
| Pivot or origin | An object floating above the ground or sunk into it, or turning around a point outside itself | the sample at ground height, then rotated in place | it rests on the ground and turns around the point the game needs |
| Polygon density | Frame time rising when many copies are on screen | the triangle count the engine reports, beside comparable assets already in the project | it is in line with them, or its cost was measured before and after on the same route |
| Texture size | A blurred surface up close, or memory and load time spent on detail nobody sees | the pixel size of each map, against how large the surface appears in the fixed frame | the smallest size that shows no blur in that frame |
| Material mapping | A surface that is flat grey, too shiny, or lit from the wrong side | which map sits in which slot: colour, normal, roughness, metalness | it answers the scene light like the assets around it |
| Fit with the look | One thing that seems to come from another game, also when it is better made than the rest | the sample beside one or two accepted assets of the same role, in the game's own light: size, pixel, voxel or polygon size, roughness, amount of detail, colour | it keeps the rules of `design/art-bible.md`; without that file, it does not stand out from its neighbours |
| Clips of a figure | Limbs that stay stiff, a hitch in every round, feet that slide, a figure that runs away from its shadow | joint names against the figure they shall move; names and seconds of the clips; time of the first key; first against last pose of a loop; whether the clip carries the figure along (root motion); at most four weights for a vertex | every joint is found, a loop closes, it begins at 0, and the game knows which of the two moves the body |
| Sound level | A new sound that buries the mix or vanishes in it, or a hit that sounds late | the sound played against an existing one of the same family, at the same output volume | it sits with its family without the master volume being touched, and it starts at the start of the file |

Notes on single checks:

- **Axis.** Blender works with Z up. Engines differ in up axis, forward axis and unit, which is why
  a file that looked right in Blender can arrive on its side or at the wrong size. The test in the
  project decides, not a table.
- **Material.** A wet surface shines because its roughness is low. That does not make it metal.
  Poly Haven ships normal maps in two conventions, `nor_dx` and `nor_gl`; the wrong one makes the
  surface look lit from the wrong side.
- **Fit.** Answer with the rule, the place and the smallest repair, in this order: scale, tint, roughness, texture size,
  replace. More detail than the neighbours have is a reason not to fit. If the art bible does not cover it, say so and
  propose one rule. People agree on fit only in clear cases, so a doubtful one is shown to the user.
- **Cost.** Similar models drawn many times are a case for instancing. Any frame budget quoted in
  the source notes is an example, not a target.
- **Clips.** Seconds that differ from what the maker states mean a wrong number of frames a second: a well-known library was
  once shipped at 24 instead of 30. If the character-motion plugin is installed, `character-motion:figure-motion` reads all of
  this from a `.glb` file, with the speed at which the feet hold the ground; if it is not, name it to the user as a
  suggestion and read what the engine's importer shows.
- **Sound.** Keep the output levels of the two sounds close while comparing. Silence before the
  first transient makes an impact sound late on contact. Do not carry the loudness of a source
  recording or a reference video into the game: the recording may hold narration and music as well.

Two of these checks have a fuller method in other plugins. If the perf-budget plugin is installed,
measure cost with `perf-budget:benchmark-route` and read `perf-budget:draw-calls-and-instancing` for
many copies. If the game-audio plugin is installed, compare levels with `game-audio:ab-listening`.
If the gamedev plugin is installed, also load `gamedev:create-game-assets` when the sample is 2D art
that needs normalising (size, transparency, palette) before import. Where one of them is not
installed, name it to the user as a suggestion and continue with the check as written here.

## Verify

- The sample stands in the fixed frame next to the reference object, at scale 1 and zero rotation,
  upright and on the ground. Take a screenshot when the session can, and say so when it cannot. Save
  it under `game-records/frames/` with the name `studio-core:one-variable-iteration` gives; files there
  are records and need no ledger entry.
- The import log shows no error or warning for the file.
- Each of the ten checks has a result, or is marked "not checked" with the reason.
- The ledger entry's `notes` hold the findings, and
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" check` exits 0.

Report which checks were run in the engine, which were only read from the file, and which were not
done. A check that was not run is not a pass.

## Common mistakes

- Typing a scale or a rotation into the scene to hide a wrong export. Every later file from the same
  pack then needs the same patch.
- Judging scale in an empty scene, with nothing of known size beside the sample.
- Changing the light, the camera and the model in the same step, so no one can say what helped.
- Importing the whole pack first and finding the pivot wrong on all of it.
- Matching a sound's level by moving the master volume.
- Reading the up axis from a README or from this skill instead of from the sample in the project.
