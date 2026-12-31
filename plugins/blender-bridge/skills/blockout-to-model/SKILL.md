---
name: blockout-to-model
description: >-
  Builds a Blender scene in fixed stages, primitive volumes first, then models, materials and light,
  one change per step, captured from one camera. Use when a Blender scene should start as a
  blockout, a one-line request gave a poor scene, or proportion is wrong under finished materials.
  Not for a scene built in the engine (render-pipeline:staged-scene-build).
---

# Blockout to model

A Blender scene is built in the order post 02 shows: boxes, models, surfaces, light, and effects
last. Each step changes one thing, and each stage is accepted from the same camera before the next
one starts. A wrong proportion is found while it costs one primitive to fix.

Blender has to be on the same machine, so this runs on the user's computer. In a cloud thread of a
Claude Code project it is not there: do the part that needs none of it and hand the rest over
(`studio-core:where-work-runs`).

Source notes: post 02 (00:03.4 to 00:10), post 06 (00:34 and 00:42.5).

For a scene built in the game engine itself, the same method is in
`render-pipeline:staged-scene-build`. If the render-pipeline plugin is installed, load it; if it is
not, name it to the user as a suggestion.

## The stages

| Stage | What changes | What stays fixed | What the viewer notices | Accept when |
| --- | --- | --- | --- | --- |
| 1. Blockout, post 02 (00:05.4) | Plain primitives at real size. One camera. No materials | nothing yet | Proportion and perspective: where things are and how large | Spacing and silhouettes read from the camera, and an object of known size looks right beside the rest |
| 2. Models, post 02 (00:06.3) | One primitive at a time is replaced by a shaped model | position, size, camera | Form: what each thing is | Every model fills the volume its box had, and nothing moved |
| 3. Materials, post 02 (00:07.3) | Colour, roughness and texture of one surface at a time | geometry, camera, light | Surfaces separate from one another | Each material can be told apart under the neutral light |
| 4. Light, post 02 (00:08) | Key light, sky or HDRI, exposure | geometry, materials, camera | Time of day, mood, depth | The subject is still readable and shadows fall where intended |
| 5. Effects, last, post 02 (00:08.9) | Weather, particles, atmosphere | everything above | In post 02 the rain reads mostly through wet ground and long reflections | The effect hides nothing that stages 1 to 4 established |

## Do this

1. Identify the connected Blender server and its tools (`blender-mcp-options`). If none is
   connected, give the user the stage plan to follow by hand and stop. This skill installs nothing.
2. If the request does not say, ask whether the result is a rendered image or an asset for a game.
   For a game asset, read the engine and version from the project
   (`studio-core:engine-version-check`), build at real size in metres from stage 1, and run
   `blender-export-check` on one sample after stage 2.
   If the game project has `design/art-bible.md`, read shape and size, surface and detail, and palette before stage 2, and name
   the rule numbers a model keeps. Where the page does not say, propose one rule.
3. Inspect before creating. Summarise what is already in the file, keep its names, collections and
   existing objects, and ask the user to save.
4. Stage 1. Place primitives at real-world size, with one object whose size the user knows as a
   reference. Add one camera, name it, and do not move it again. Add one neutral light for stages 1
   to 3, so a change in the picture comes from the thing that was changed.
5. Write down the fixed frame: camera name, location, rotation and focal length, the neutral light,
   and the capture resolution. Keep the note beside the `.blend` file. It is not the game's
   `game-records/baseline.json`, which describes the test scene in the engine.
6. Capture the viewport from that camera and show it. Post 02's caption adds the rule: do not move
   on until the current stage is accepted. Wait for the user.
7. Inside a stage, one step changes one thing: one object, one material or one light. Capture after
   each step. If a capture is worse, undo that step only.
8. Keep a copy of the file at each accepted stage, so a stage can be restored without redoing it.
9. Say for each step, in the reply: stage, what changed, the capture, accepted or not. When the
   work belongs to a game project, add one entry to `game-records/iterations.md` for each step that is
   kept or reverted, one change per entry, in the format `studio-core:one-variable-iteration`
   gives, and save that step's captures in `game-records/frames/` as `NN-<change>-before.png` and
   `NN-<change>-after.png`.

On both servers, primitives and edits go through `execute_blender_code`. Keep each call to one
object or one change, so the capture that follows has one cause. Ask before any call that deletes
or replaces something the user made.

Capturing, by connected server:

| Server | Capture with |
| --- | --- |
| Official Blender Lab MCP | `get_screenshot_of_area_as_image` with `area_ui_type` `VIEW_3D`. Its description says it takes a screenshot of that area, so the picture is the 3D viewport as displayed, not the fixed camera. Switch that viewport to the fixed camera's view first and tell the user you did. `render_viewport_to_path` writes a file on disk; its description says it renders the current scene with the current render settings. Neither tool was run when this skill was written: on the first capture, check that the picture is framed by the fixed camera |
| Community mcp-for-blender | The tool list has `look`. Its behaviour was not read when this skill was written: read its description in the session before relying on it |
| Neither | Ask the user to save a viewport render from the fixed camera |

For the look of a finished scene, if the gamedev plugin is installed, also load
`gamedev:game-visuals`; if it is not, name it to the user as a suggestion and continue.

## Verify

| Check | Expected |
| --- | --- |
| Camera location, rotation and focal length, read back before each capture | equal to the recorded values |
| Stage 1 object dimensions | the real sizes the user gave, in metres |
| Each capture | taken through the fixed camera's view, not from a free viewport angle |
| Each capture against the previous one | differs in the one thing that step changed |
| Stage 2 models | same position and bounding size as the primitives they replaced |
| Stages 1 to 3 | captured under the same neutral light |
| Every stage | accepted by the user before the next began |

Report which of these checks you ran and which you did not. If no capture could be taken, say so;
a stage that nobody saw is not accepted.

## Common mistakes

- Asking for the whole scene in one sentence. Post 02 (00:01) shows the result.
- Two things in one step, such as "add the railing and make it evening". Neither can then be judged.
- Starting with materials and light. A wrong proportion then sits under every later stage.
- Moving the camera to flatter a stage. The comparison with the previous capture is lost.
- Replacing every primitive in one code call.
- Using a coloured or dramatic light during stages 1 to 3, so materials are judged under a tint.
- Adding rain or fog early. Post 02 puts it last.
