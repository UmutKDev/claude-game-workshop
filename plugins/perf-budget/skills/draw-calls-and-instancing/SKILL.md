---
name: draw-calls-and-instancing
description: >-
  Decides whether many copies of one geometry and material justify instancing, and proves the effect
  with draw calls and frame time recorded before and after on the same route, object count and seed.
  Use when a forest, crowd or field of props raises frame time or draw calls. Not for profiling a
  whole frame (gamedev:performance-optimization).
---

# Draw calls and instancing

Instancing draws one geometry and material many times with different transforms, which can cut draw
calls for similar objects. This skill decides when it is worth trying and requires the same route,
the same object count and the same seed before and after, so the effect is a recorded number and
not an impression.

Source notes: post 04 (00:31.1) and its limits note; post 03 (00:15.8); the symptom table row
for the forest that is sparse or slow; the task table row for posts 03 and 04; the glossary row
"Instancing".

## What the source shows, and what it does not

Post 04 turns one tree into a forest and names the step instancing. Its limits note says the video
does not show that the forest kept its frame rate. A term on screen also does not prove that the
code uses that technique. Do not cite the video as evidence that instancing is fast. Measure it in
this project.

| What | Detail |
| --- | --- |
| The player notices | The forest stretch stops stuttering, and the forest looks the same as before. |
| How to apply | One instanced batch per geometry and material pair, with nothing else changed. |
| How to test | Same route, same tree count, same seed: draw calls and frame time, before and after. |

## When it fits

| Situation | Instancing |
| --- | --- |
| Many copies of the same geometry and the same material, differing in position, rotation, scale | Try it |
| Several tree species | One batch per species; each geometry and material pair is its own batch |
| Every object has its own geometry or its own material | Does not apply |
| Figures with a skeleton, each in a pose of its own | Does not apply as it stands. Read `${CLAUDE_SKILL_DIR}/references/animated-figures.md` |
| A handful of copies | Measure first; there is little to save |
| Draw calls are already low and frame time is still high | Will not help; the cost is elsewhere |

## What instancing does not fix

- Triangle count. Every instance is still drawn in full.
- Pixel cost: overlapping transparent leaves and expensive materials.
- Work per object outside drawing: scripts, collision, animation on each tree.
- Placement. Where plants grow is a matter of slope and distribution rules.
- Culling can get worse. In three.js (`InstancedMesh`) and in Godot (`MultiMesh`) a batch is culled
  as one object. One batch that spans the whole map is drawn in full whenever any part of it is in
  view, so triangles can rise while draw calls fall. Record both counters.
- Trees can vanish while they are in view: three.js keeps the bounding sphere of a batch after copies were added or moved, Godot renews
  its box by itself. The call that mends it is in `engine-web:web-layer-switches`, if that plugin is installed; if it is not, name it.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Fix the run (`perf-budget:benchmark-route`). The route passes through the forest. The seed is
   fixed, so every tree stands in the same place in both runs.
3. Record the "before" run with `--draw-calls` and `--content "trees=<count>"`, under a label such
   as `trees-individual`. Read the count from the code or the scene. Do not estimate it from a frame.
4. Check the fit with the table above: count how many objects share one geometry and one material.
5. Make one change: draw that one geometry and material pair as an instanced batch. Keep the count,
   the placement, the model and the material. Lowering the tree count, swapping the model, adding
   level of detail or shortening the draw distance are separate changes with their own runs.
6. For the instancing API of the installed version, use the upstream skill for the engine:
   `threejs-skills:threejs-performance` for three.js, `gamedev:performance-optimization` for Godot,
   Unity or Unreal. If that plugin is installed, load the skill. If it is not, name the skill to the
   user as a suggestion and continue.
7. Replay the same route. Record the "after" run with the same four conditions, the same
   `--content` and a label such as `trees-instanced`.
8. Compare. The user triggers `/perf-budget:compare-runs trees-individual trees-instanced`, or run
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/perf-log.mjs" compare --before trees-individual --after trees-instanced`.
   The script takes labels only after `--before` and `--after`; without the flags it exits with 2.
9. Find out whether the draw-call counter includes the shadow pass: switch shadows off for one frame
   and see whether it falls. If it does, an object that casts a shadow is counted in both passes, and
   a batch saves its draws twice. Then read both numbers and keep or revert the change:

   | Draw calls | Frame time | Reading |
   | --- | --- | --- |
   | fell | fell | Instancing paid off on this route and device. Keep it. |
   | fell | no measurable change | Draw calls were not what limited the frame, or vsync hides the gain. Look at triangles, pixels and per-object work. |
   | fell | rose | Check triangles: the batch is probably drawn in full. Split it by area. |
   | unchanged | any | The objects are not drawn as one batch, or the counter does not see the change. |

10. Log the step as one entry in `game-records/iterations.md` (`studio-core:one-variable-iteration`).

## Verify

| Check | Expected |
| --- | --- |
| Both log entries | same device, resolution, route, seed and content; the tool refuses the pair otherwise |
| `content` in both entries | the same `trees=<count>`. The tool refuses the pair with exit 3 when the values differ or only one run states it. |
| The comparison output | has a `draw calls` row. A missing row means one run was recorded without `--draw-calls`. |
| The baseline frame, before and after | the same trees in the same places; nothing lost its colour variation or its motion |
| The budget line | says whether the 95th percentile met the budget before and after |

Report which of these checks you ran and which you did not. A comparison not made on the target
device says so.

## Common mistakes

- Instancing and a lower tree count in one step. The gain cannot be assigned to either.
- A new seed for the "after" run. The trees moved, so the two runs are different scenes.
- The tree count written into `--notes`. The comparison checks `--content`, not the notes.
- Calling it solved because draw calls fell. The source's check asks for draw calls and frame time.
- One batch for the whole world, which defeats culling.
- Instancing objects that need their own collision, picking or animation without planning how each
  instance keeps it.
- Quoting post 04 as proof. Nothing in it shows that the forest held its frame rate.
