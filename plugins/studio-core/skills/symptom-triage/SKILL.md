---
name: symptom-triage
description: >-
  Maps a symptom the player meets to the first thing to try, the sign that it worked and the skill
  that owns the next step. Use when a problem is described by how it looks or feels: a car that
  floats, corners that cannot be read, a slow forest, a hit that may not have landed. Not for a wish
  with no symptom (make-it-better).
---

# Symptom triage

One symptom gets one first attempt and one sign of success. A second skill is opened only when a
separate need appears.

Source notes: post 01 (00:18.3; 00:26.5), post 02 (00:05.4), post 03 (00:15.8; 00:37.6), post 04
(00:20.6; 00:23.1; 00:31.1), post 13, post 14 (00:05.9 to 00:13.9; 00:19 to 00:30.9), post 15 (00:08.8;
00:21.9), post 16; the document's starting-point table and its task table.

## The table

| # | Symptom the player meets | First attempt | It worked when | Source | Next step in this marketplace | Engine detail upstream |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The car seems to float above the ground | Check wheel contact, then the directional shadow. Add contact darkening at the base of rocks and kerbs. | From the same camera angle the vehicle sits on the ground both in shade and in sun. | post 01 (00:18.3), post 04 (00:20.6) | `render-pipeline:light-and-grounding` | `gamedev:game-visuals`; in three.js `gamedev:threejs-materials-lighting` |
| 2 | Corners are hard to read | Fix road width and the follow camera with plain volumes first. Add fog and particles afterwards. | The next turn is visible before the point where the driver has to decide. | post 02 (00:05.4), post 04 (00:23.1) | `render-pipeline:follow-camera-readability` for the camera, `render-pipeline:staged-scene-build` for the blockout stage | `gamedev:camera-systems`, `gamedev:level-design` |
| 3 | The forest is sparse or slow | Decide where plants grow with slope and scatter rules. Try instancing for similar models. | On the same route with the same tree count, frame time and draw calls can be compared. | post 03 (00:15.8), post 04 (00:31.1) | sparse: `render-pipeline:procedural-worlds`; slow: `perf-budget:draw-calls-and-instancing`, measured with `perf-budget:benchmark-route` | `gamedev:performance-optimization`, `gamedev:procedural-gen` |
| 4 | In flight, speed and depth cannot be read | Try rocks nearby that give scale, haze in the distance, a cloud layer on the pass-through. | Flight direction and the approaching obstacle stay readable inside the cloud pass. | post 01 (00:26.5), post 03 (00:37.6) | `render-pipeline:atmosphere-depth` | `gamedev:game-visuals` |
| 5 | It is unclear whether a hit landed | Bind damage, the target's reaction and the contact sound to the same hit event. | A miss plays no contact sound. One hit applies damage once. | post 14 (00:05.9 to 00:13.9), post 15 (00:08.8) | `hit-feel:hit-event-contract` | `gamedev:game-feel`, `gamedev:audio-design` |
| 6 | The impact is strong but control breaks | Try the short stop, the camera shake and the slow-down on the finishing blow one by one. | The next command is not lost. The hit is still noticeable with shake turned off. | post 14 (00:19 to 00:30.9), post 15 (00:21.9) | `hit-feel:impact-layers`, then `hit-feel:hitstop-and-time` and `hit-feel:input-through-freeze` | `gamedev:input-systems`, `gamedev:physics-tuning` |
| 7 | A model, texture or sound is missing | Choose the file type and the licence that are needed. Try one sample in the current engine first. | Scale, orientation, sound level and terms of use are on record. | post 13, post 16 | `asset-pipeline:asset-sourcing`, then `asset-pipeline:import-checklist` and `asset-pipeline:license-ledger`; sounds: `game-audio:sfx-ambience-music` | `gamedev:create-game-assets`, `gamedev:game-visuals` |

Rows 2, 3, 5 and 6 match rows of the document's task table. Row 7 borrows the row for a model that
does not fit its environment (posts 02 and 13). Rows 1 and 4 have no row there: the upstream skill
shown is the nearest match by its own description. Offer it as a suggestion and say that it is the
nearest match.

Symptoms the document has no row for, and the skill that owns each:

| Symptom | Skill |
| --- | --- |
| The hit lands but feels weak | `hit-feel:impact-layers`; a thin sound: `game-audio:impact-sound-layers` |
| The final blow feels like any other | `hit-feel:finisher-conditions` |
| The hit sound comes late or early | `game-audio:contact-sync-check` |
| Health, score or controls keep their old state after a restart | `studio-core:restart-and-state-reset` |
| A model lies on its side or has the wrong size | downloaded: `asset-pipeline:import-checklist`; from your own Blender file: `blender-bridge:blender-export-check` |
| A press is lost or counts twice around a hit | `hit-feel:input-through-freeze` |
| The game hangs, or the controls or the camera stay away, after a cutscene was watched or skipped | `cutscenes:cutscene-contract` |
| A world of cubes is slow, has holes or cracks at chunk borders, stops at every dig, or lets the player fall through | `game-genres:voxel-game` |
| Feet slide, a figure jumps between two moves, flashes a stiff pose or stands frozen in one | `character-motion:figure-motion` |
| A talk opens again right after it closed, or an answer was taken before anybody read it | `engine-web:web-talk`; other engines: the page on talk of the engine's loop skill |
| The hero swings, jumps or shoots when a talk is closed | the same pages |
| A person says something that is no longer true, or greets the hero as a stranger again | `studio-core:make-it-better`, "Quests and people who talk" |
| A quest hangs, or the game cannot be finished or never shows its ending | the same section; after a cutscene: `cutscenes:cutscene-contract` |
| The player gets stuck in a pit, falls through a gap in the ground, cannot reach the goal or misses a jump that looks easy | `level-building:level-building` |
| A place looks bare or like a toy box, things hang in the air or stand in one another | `level-building:level-building` |
| Time is wrong after pause and resume | `hit-feel:hitstop-and-time` |
| A fast body passes through a wall, crates fly off, or things fall faster or slower on another computer | `engine-web:web-physics`, `engine-unreal:unreal-physics`; other engines upstream `gamedev:physics-tuning` |
| In a browser game things hop on flat ground or fall through it, or a figure cannot walk on a lift | `engine-web:web-physics` |
| A target takes damage after it died, or from an attacker that died | `hit-feel:hit-event-contract` |
| The phone gets hot or the battery drains | `perf-budget:frame-budget` |
| Shadows flicker | `render-pipeline:light-and-grounding` |
| A repeated sound, such as footsteps, is monotonous | upstream `gamedev:audio-design` |
| The camera goes into a wall, jumps or turns by itself; the hero trembles or is hidden | `render-pipeline:camera-faults` |
| The controls flip when the picture changes | `render-pipeline:camera-faults` |
| A jump hangs in the air or falls too fast | upstream `gamedev:platformer` |
| A menu does not answer to a controller, or somebody gets stuck in a menu, shop or dialog | `game-interface:interface-check` to find where; the engine's interface page, which it names, for the cause |
| A setting is forgotten, or says "Off" and nothing changes | `game-interface:screens-and-settings` |
| Something goes on behind the pause: a sound, a timer, a shot | `studio-core:restart-and-state-reset`, "The pause" |
| A press in the menu also strikes in the game | `studio-core:restart-and-state-reset`, "The pause", and the engine's interface page it names |
| Hints cover the action, messages lie over each other, nobody notices the warning | `game-interface:play-display` |
| Words are cut off, too small, or lost over a bright place | `game-interface:interface-check` |
| The menu looks cheap or like any other | `game-interface:menu-of-this-game` |
| Camera shake is too strong or makes the player sick | lower it first, then give the player a setting that turns it off; `render-pipeline:camera-faults` |
| The game hitches now and then | `perf-budget:benchmark-route` |

## Checks from the task table

| Row | How the document checks the result |
| --- | --- |
| 2 | At the same speed, change the camera follow distance first. If the turn is still hidden, test the roadside object that blocks the view on its own. |
| 3 | Regenerate the scene with the same seed and route. Record draw calls and frame time before and after. |
| 5 | Add the hit sound alone first, then the hit stop. Neither may fire on a miss. |
| 6 | Give the same input shortly before, during and after the stop. Watch how many times the command is processed. |
| 7, when a sourced model does not fit the scene | Inspect the scale and texture of the model at the same position. Keep camera and model fixed while the lighting changes. |

Three cases from the same part of the document that have no symptom row:

- A scene is too dark (the document's case is a three.js flight scene): with direction and camera fixed, change
  the light first, then the material. Check the silhouette of what the player must see in the same frame. Here:
  `render-pipeline:light-and-grounding`. Upstream for three.js: `gamedev:threejs-scene-setup`,
  `gamedev:threejs-materials-lighting`.
- A game must restart cleanly: start, fail and restart with real key or touch input. Check score,
  control state and browser errors. Here: `studio-core:restart-and-state-reset`; with the engine-web
  plugin installed, `engine-web:web-real-input-playtest`, and the user can run `/engine-web:playtest`.
  Upstream: `gamedev:web-game-playtest`.
- The engine changes the upstream skill. Damage written twice in one attack: `gamedev:godot-physics`
  in Godot, `gamedev:unity-physics` in Unity, to inspect collision events. Damage correct but the spark
  in the wrong place in Unreal: `gamedev:unreal-niagara`, for the contact point and effect direction.
  The document gives these as three separate project examples. Here the engine plugin holds the
  engine's own hit pattern, and `hit-feel:hit-event-contract` names the one to load.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Reproduce the symptom before changing anything. Note the scene, position and camera where it shows.
   Use `game-records/baseline.json` when it exists (`studio-core:one-variable-iteration`).
3. Find the row in the table above. If the user's words match none, restate the problem as what the
   player sees or feels and look again. If it still matches none, do not force a row. Take the skill in your skill list whose name says it, ours
   first and then `gamedev:`, and keep it only if its "Use when" and "Not for" fit. When no name fits, load
   `studio-core:skill-routing`.
4. Make the row's first attempt as one change.
5. Check the row's sign of success under the same conditions as the reproduction.
6. Start with the first skill of the row. Move to a second skill only when a separate need appears.
   Example: the hit now counts once, but its sound arrives late. That is a new need
   (`game-audio:contact-sync-check`). A skill from
   another plugin of this marketplace is loaded only when it is in this session's skill list; if
   it is not, name it as a suggestion and continue with the row's first attempt.
7. For engine detail: if the gamedev plugin is installed, load the upstream skill named in the row. If
   it is not, name it to the user as a suggestion and continue.

## Verify

- The symptom was reproduced before the change, at a recorded scene and position.
- The row's sign of success was observed under the same camera, light and seed.
- One change was made. If more were needed, each has its own entry in `game-records/iterations.md`.
- Only one skill was in play, unless a separate need was stated in words.

Report which of these you observed and which you could not check.

## Common mistakes

- Adding fog and particles to a road whose width and camera are still wrong.
- Reading a normal-mapped tyre track as a real rut. Visible relief does not prove a hollow, and the
  vehicle's physics is a separate problem.
- Opening the game-feel, audio, input and physics skills together for one sword bug.
- Calling the forest optimised without the same route and the same tree count.
- Treating a wet road as metal. Wetness is tuned with roughness; a wet road shines without being metal.
- Using a number from the row's sources as a target. They are examples.
