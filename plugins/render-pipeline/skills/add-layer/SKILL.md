---
name: add-layer
description: >-
  Adds one visual layer against game-records/baseline.json, saves before and after frames to
  game-records/frames/, keeps or reverts the layer, and appends the entry to
  game-records/iterations.md.
disable-model-invocation: true
argument-hint: "[layer]"
---

# Add layer

Adds one visual layer and nothing else. The frame is captured from the same view before and after,
the layer is judged by a check that was named before the edit, and the step ends with a recorded
decision: keep or revert.

Source notes: post 02 (00:10), post 03 (the prompt in the post description), and steps 2, 4 and 5
of the driving and flight test route.

Layer named by the user, if any: `$ARGUMENTS`

This is the change loop of `studio-core:one-variable-iteration`, narrowed to one visual layer.
That skill defines the records under `game-records/` and the entry format. This action adds nothing to
either. The order of many layers is in `staged-scene-build`.

## Layers

| Layer | Stage | Read first | Named check |
| --- | --- | --- | --- |
| Displacement, terrain shape, collision surface | 2 | `surface-detail` | The outline changes, and the vehicle reacts where a slope affects driving |
| Noise mask, foliage, city, instancing | 2 | `procedural-worlds` | Same seed gives the same placement; the next turn is still visible |
| Normal map, metalness, roughness, wetness | 3 | `surface-detail` | Materials differ in reflection width; wet is not metal |
| Directional shadow, contact darkening, environment light | 4 | `light-and-grounding` | The vehicle sits on the ground in sun and in shade |
| Scattering, aerial perspective, fog, clouds, god rays | 5 | `atmosphere-depth` | The next turn or obstacle is readable at the decision point |
| Particles, reflections, waves, vapour | 5 | `particles-and-water` | Direction and ending match the cause; the road edge is not hidden |
| Bloom, colour grading, lens streaks, radial blur | 6 | `finishing-pass` | Road edge and target silhouette are visible with the effect off and on |
| Stacked sprite | 2D | `sprite-stacking` | Solid from four headings, no gaps |

A layer is only testable when it can be switched off and on for the same frame. Where each layer's
switch usually lives is a skill of the engine plugin for the engine in use:
`engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`,
`engine-unreal:unreal-layer-switches` or `engine-web:web-layer-switches`. If that plugin is
installed, load the skill. If it is not, name it to the user as a suggestion and find the switch in
the project's own code and scene files. Confirm a name against the installed version before relying
on it and do not guess one that is not there. Looking a name up online is the user's decision: ask
first. A missing switch is never a reason to change the engine version.

When the layer has no switch, add one as part of the step: a boolean in the scene's settings
object, an exported property, or a debug key. The switch is listed on the entry's `Change` line.
A layer that cannot be switched off cannot be compared again later.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. Answer in the user's language.
2. Settle on one layer. If the input is empty, read `game-records/iterations.md` and propose the next
   layer in stage order. If the input names several layers, take the first, list the others as
   queued, and say so. If the input is a general wish ("more realistic"), ask which one layer to
   start with and offer two or three candidates (`studio-core:technique-vocabulary`).
3. Load `game-records/baseline.json`. If it is missing, stop and record one first: the user can run
   `/studio-core:baseline`, or you write the file as step 2 of `studio-core:one-variable-iteration`
   describes. Without fixed start, camera, light, seed and route there is nothing to compare against.
4. Read the skill in the "Read first" column for this layer, and the rules of `design/art-bible.md` it touches, if the
   project has that file. Then state, before any edit: the one
   change, what the player should notice, and the named check.
5. Capture "before" from the baseline view. Save it as `game-records/frames/NN-<change>-before.png`.
   `NN` is the number the new entry in `game-records/iterations.md` will have, and `<change>` is a short
   name for the layer (`07-shadow-before.png`). If the user's `/render-pipeline:grounding-check`
   already saved the "before" frame of this fix under that number, keep the file and its name,
   and take "after" in step 7 from the spot its report names; if the spot is not known, capture
   "before" again from the baseline view. Use the capture path the project already has: the
   engine's screenshot call, a browser playtest, or an editor bridge. If nothing in this session
   can capture a frame, ask the user to take it from the baseline view.
6. Implement the layer behind a switch that can be flipped at run time. Touch nothing that belongs
   to another layer. The `technical-artist` agent can do this step in a separate context.
7. Replay the same route and capture "after" from the same view, as `NN-<change>-after.png`. Then let the
   script say where the layer changed the frame: `node "${CLAUDE_PLUGIN_ROOT}/scripts/frame-values.mjs"
   --compare <before> <after> --diff <picture outside the project>`. No change at all: the switch did nothing, or one
   file was compared with itself. A change where the layer has no business: the pair differs in something else, or
   the frame is never quite still. Two captures without a change between them tell which.
8. Judge by the named check, not by whether the frame looks better. Also look at what the layer
   hides: the road edge, the target's silhouette, the next turn. The `frame-reviewer` agent can
   give an independent verdict on the two files. If you could not see a frame, the check is "not seen".
9. If the layer can cost frame time, measure before and after on the same device, resolution,
   route and seed. If the perf-budget plugin is installed, load `perf-budget:benchmark-route`; if
   it is not, name it to the user as a suggestion. Without a measurement, write "cost not measured".
10. Decide. Keep the layer if the named check passes and nothing the player must read was lost.
    Otherwise revert this step's edits only. Never use a broad reset that discards other work.
11. Append one entry to `game-records/iterations.md` in the entry format of
    `studio-core:one-variable-iteration`: the numbered heading, then `Change`, `Player should
    notice`, `Check`, `Result` and `Decision`. Add no other line. Name the two capture files on the
    `Check` line. `Result` separates what was run from what was not. `Decision` is `keep` or
    `revert`, and a revert carries its reason. Use today's date and the next free number.
12. Stop. Report the decision and the queued layers. The next layer is a new run of this action.

## Verify

| Check | Expected |
| --- | --- |
| Edits in this run | They belong to one layer: list each edited file and the one technique it touches. If the one-layer guard fired, this check failed. Its silence proves nothing: it speaks only when a single edit names three or more technique families that were not in the text it replaced, once per file per session. |
| The two captures | Same scene, start, camera, light, seed, route and resolution |
| Switch off | The frame matches the "before" capture |
| `game-records/iterations.md` | One new entry with the heading and all five lines, naming one change |
| `game-records/frames/` | `NN-<change>-before.png` and `NN-<change>-after.png`, with the entry's number |
| After a revert | The project is back at the "before" state and the entry says why |
| Cost | Two measurements under the same conditions, or the words "cost not measured" |

Report which of these you ran and which you could not, in the user's language.

## Common mistakes

- Adding "the small related things" in the same step: shadows plus fog plus a bloom tweak.
- Capturing "after" from a better spot or at another time of day.
- Keeping a layer because it looks good although the named check failed.
- Writing the entry before the "after" capture exists.
- Filling in a frame-time gain that was not measured.
- Starting the next layer in the same run.
