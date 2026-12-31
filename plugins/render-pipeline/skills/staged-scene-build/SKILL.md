---
name: staged-scene-build
description: >-
  Builds a 3D scene in six stages, from blockout to finishing, one change per step, each checked
  against the same frame. Use when a one-sentence request gave a flat scene, a list of graphics
  terms is about to be applied in one pass, or nobody can tell which change helped. Not for choosing
  the techniques (studio-core:technique-vocabulary).
---

# Staged scene build

A scene is built in six stages, one change per step, and every step is judged from the same camera
before the next one starts. When the picture gets worse, the cause is the last step, and that step
can be undone on its own.

Source notes: post 02 (00:03.4 to 00:10), post 03 (the prompt in the post description), posts 01
and 04 (the order of their twelve steps), and the driving and flight test route.

## The stages

| # | Stage | What changes | What the player notices | Do not move on until |
| --- | --- | --- | --- | --- |
| 1 | Blockout | Plain boxes for the main masses, road width, follow camera | Whether the route can be read at all | The next turn is visible before the driver must decide |
| 2 | Models | Shape and silhouette: vehicle, props, terrain form, placed trees and buildings | Objects are recognised by their outline | Collision still matches the shape wherever a slope affects driving |
| 3 | Materials | Colour, roughness, metalness, normal maps | Surfaces separate: stone from cloth, paint from glass, wet from dry | Each material reads from the baseline camera with the light unchanged |
| 4 | Light | Key light, directional shadow, contact darkening, environment light | Objects stand on the ground; time of day | The vehicle sits on the ground in sun and in shade |
| 5 | Weather or atmosphere | Haze, fog, rain, clouds, particles, water | Distance, weather, speed | The road edge and the target's silhouette are still visible |
| 6 | Finishing | Bloom, colour grading, lens streaks, blur | Mood | Toggling the effect loses nothing the player must read |

Which skill holds the detail for each stage:

| Stage | Read |
| --- | --- |
| 1 | `follow-camera-readability` for the follow camera, `atmosphere-depth` for the readability tests. If the gamedev plugin is installed, also load `gamedev:level-design` and `gamedev:camera-systems`; if it is not, name them to the user as suggestions and continue. |
| 2 | `procedural-worlds` for terrain and placement, `surface-detail` for displacement and collision |
| 3 | `surface-detail` |
| 4 | `light-and-grounding` |
| 5 | `atmosphere-depth`, `particles-and-water` |
| 6 | `finishing-pass` |

Post 02 names the first five stages in this order: boxes, models, covering, light, and rain last.
Rain is read best from the wet walkway, with puddles and stretched reflections (post 02, 00:08.9),
so a weather step is often a roughness change and belongs with `surface-detail`.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. Answer in the user's language.
2. Fix the frame before the first change: start position, light, camera distance and the random
   seed, recorded in `game-records/baseline.json` (the user can run `/studio-core:baseline`). Replay the
   same route after every change.
   If `design/art-bible.md` exists, read it: its rules say what must stay readable, how light and dark are ordered and which
   layers come in which order. A step that breaks a **must** is not taken without the user. No look chosen yet: if
   `studio-team` is installed, `studio-team:design-documents` holds the way to choose one in the running game; if it is not,
   name it as a suggestion and continue.
3. If the scene already exists, find its stage: the first row whose "do not move on until" check
   fails. Start there, not at stage 1.
4. Turn the request into steps. A list of terms the user gave becomes an ordered list with one
   technique per step, sorted into the six stages. For a general wish such as "make it realistic",
   first get two or three techniques from `studio-core:technique-vocabulary`, then sort those.
   Show the list before editing.
5. Do one step. One step changes one thing: one technique, one object group or one parameter
   family. The loop, the records and the entry format are in `studio-core:one-variable-iteration`:
   one entry per step in `game-records/iterations.md`. The user can run the loop for a single layer with
   `/render-pipeline:add-layer`.
6. Look at the frame after every step (post 03's prompt asks for a screenshot check at each step).
   Capture it from the baseline view, save it under `game-records/frames/` as `NN-<change>-before.png`
   and `NN-<change>-after.png` (`NN` is the entry number), and compare the two. If you cannot see
   the frame in this session, say so and ask the user to look. Do not describe a frame you did not see.
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/frame-values.mjs" --compare <before> <after>` says where the step changed
   the picture, thin layers included; `references/frame-values.md` tells how to get it drawn and how to read it.
   When figures must stand out from their ground, `references/frame-values.md` tells how to capture a mask and
   measure it. The numbers show where to look; they decide nothing.
7. Keep shape and material apart. When one step changes both silhouette and surface, the gain
   cannot be credited to either (post 03, 00:07.9). When a slope affects driving, check the
   collision surface in the same step as the shape.
8. Close the stage. Post 02's description adds: do not go to the next stage until this one is
   liked. Show the stage's frame and wait for the user's decision, unless the user asked you to run
   all stages on the checks alone.
9. Measure cost before and after any step that adds geometry, lights, particles or a full-screen
   effect, on the target device with the same resolution and route. If the perf-budget plugin is
   installed, load `perf-budget:benchmark-route`; if it is not, name it to the user as a suggestion
   and write "cost not measured" in the entry.
10. Put every layer behind a switch that can be flipped at run time, so the same frame can be
    compared with it off and on. Switching a layer off puts back every value that switching it on
    changed. When a later layer changed the same thing, switch layers off in reverse order. For
    where the project's engine keeps each switch, use the engine
    plugin for it. If it is installed, load `engine-godot:godot-layer-switches`,
    `engine-unity:unity-layer-switches`, `engine-unreal:unreal-layer-switches` or
    `engine-web:web-layer-switches`. If it is not, name it as a suggestion and find the switch in
    the project's own code.

## Verify

| Check | Expected |
| --- | --- |
| `game-records/iterations.md` | One entry per step, each naming one change |
| Capture pairs | Same camera, light, seed and route in both frames |
| Stage 1 | The next turn is visible before the decision point, at the speed the game is played |
| Stage 2 | The vehicle drives the slope it appears to stand on |
| Stage 4 | Grounded at the same camera angle in sun and in shade |
| Stages 5 and 6 | With the newest layer switched off, the previous frame returns; road edge and target silhouette are visible in both |

Report which of these checks you ran and which you could not. A frame you did not see is not a result.

## Common mistakes

- Asking for the finished look in one sentence. Posts 01, 02 and 04 open with exactly this and show
  the flat result it gives.
- Adding fog and particles before road width and the follow camera are right. They hide the layout
  problem instead of fixing it.
- Moving the camera or changing the time of day between the before and after captures.
- Changing a model and its material in the same step.
- Taking the "before" frame of the source videos as a typical first result. Post 03 states that
  its first version was exaggerated on purpose.
- Treating a term list as a recipe. A term on screen does not prove the code uses that technique.
  Choose each step by what the player should notice.
