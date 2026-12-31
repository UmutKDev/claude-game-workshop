---
name: benchmark-route
description: >-
  Sets up a repeatable performance run and records it: same device, resolution, route and seed, a
  warm-up, then a fixed-length capture of frame times and draw calls. Use when a before/after
  performance claim needs numbers, two runs disagree, or the game hitches now and then. Not for choosing the target and its
  budget (perf-budget:frame-budget).
---

# Benchmark route

A benchmark route is one fixed run through the game that can be repeated exactly. Two measurements
are comparable only when both came from it: same device, resolution, route and seed. This skill
fixes the run and captures frame times and draw calls with the engine's own counters.

A cloud thread of a Claude Code project runs on a machine that is not the baseline's device. Prepare
the route there and hand the runs over (`studio-core:where-work-runs`).

Source notes: the driving and flight test route, steps 2 and 5; the task table row for posts 03 and
04 (the forest raises frame time).

What the player notices is the slow stretch itself. The route exists to pass through that stretch the
same way every time, and the test of a route is that two unchanged runs agree.

## What is fixed

| Condition | Comes from | Passed to the tool as |
| --- | --- | --- |
| Device | `game-records/baseline.json` `device` | `--device` |
| Render resolution | baseline `resolution` | `--resolution` |
| Route: start position, path, camera, light | baseline `route`, `route_steps`, `start`, `camera`, `light` | `--route` |
| Seed of everything scattered or generated | baseline `seed` | `--seed` |
| What the scene holds, when that is held constant (an object count) | read from the code or the scene | `--content` |
| Target frame rate | baseline `target_fps`, set by the user | `--target-fps` |
| Warm-up length, capture length, vsync or frame cap, build type | chosen once for the project | `--notes` |

The comparison tool checks the first four, and `--content` when either run states it, and refuses a
pair that differs in any of them. Pass `--content "trees=5000"` on both runs or on neither. For the
target frame rate the tool only prints a note when the two entries differ. It knows nothing about the
last row: keep those settings equal yourself and write them into `--notes`.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls: the route is driven with them.
2. Read `game-records/baseline.json`. If the file is missing, or `device`, `resolution`, `route` or `seed`
   is `null`, stop and get the value: the user runs `/studio-core:baseline`, or you follow
   `studio-core:one-variable-iteration`. Never fill a condition with a guess.
3. Pick the stretch the player complains about. One track section is enough, but it must pass
   through the heavy part (the forest, the cloud layer). A run on the empty road measures nothing.
4. Replay the same route after every change, as `route_steps` describes it. If the project can
   replay recorded input or move the camera along a fixed path, use that. A hand-driven run varies:
   say in the notes that it was hand-driven.
5. Warm up, then capture. Let the scene run for a fixed time first, so loading and first-use hitches
   are not sampled. Then sample for a fixed time. Use the same two lengths in every run. Earlier log
   entries carry them in `notes`. If there are none, take the capture length from the duration that
   `route_steps` states, or agree both lengths with the user once.
6. Capture with a probe that samples every frame once the warm-up is over. The pattern is the same
   in every engine:
   - Frame time: the wall-clock gap between two frames, not a delta scaled by the game's time scale.
   - Draw calls, and triangles where the engine counts them: the renderer's own counter, as the
     mean per frame over the capture.
   - The probe is test code. Keep it out of release builds.

   For the engine's own probe, counters and limits, use the engine plugin for the engine in use:

   | Engine | Skill |
   | --- | --- |
   | Godot | `engine-godot:godot-frame-capture` |
   | Unity | `engine-unity:unity-frame-capture` |
   | Unreal Engine | `engine-unreal:unreal-frame-capture` |
   | three.js or another browser renderer | `engine-web:web-frame-capture`, which holds the browser probe |

   If that plugin is installed, load the skill. If it is not, name it to the user as a suggestion
   and build the probe from the three points above with the engine's own clock and counter.
7. Write the frame times to a temporary file: milliseconds, one value per line, decimal point.
8. Record the run from the project root. The user triggers `/perf-budget:record-run <label>`, or run:

   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/perf-log.mjs" record --label <name> --device "<device>" \
     --resolution <WxH> --route <route> --seed <seed> --target-fps <n> --frame-ms-file <path> \
     [--content "<text>"] [--draw-calls <n>] [--triangles <n>] \
     [--notes "<warm-up, capture, vsync, build type>"]
   ```

   The entry is appended to `game-records/perf-log.jsonl`. The printed line gives the share of frames over
   the budget; a frame counts as over when it exceeds the budget by more than 3 percent.
   `--draw-calls` and `--triangles` take whole numbers without separators (`1200`, not `1.200`):
   round a mean first. The tool refuses a fraction with exit 1 and records nothing.

## When it stutters now and then

An average, a warm-up and a 95th percentile all hide the rare long frame, so the steps above would answer "within
budget" while the player still sees the hitch.

1. Look for intended holds first: hit stop, slow motion, a pause at a checkpoint. Ask whether the stutter comes with a
   hit, and play once with that layer switched off. A hold is a question of feel, not of frame time.
2. Record one run from the first frame, without a warm-up, with its own label and "no warm-up" in `--notes`. List every
   frame longer than one missed refresh with its moment and its length, and count gaps above one second apart: a
   probe may drop them as a tab switch.
3. Play the route a second time in the same process. A long frame only in the first pass comes from first use (a shader,
   a texture, a sound); one at the same place in both comes from that place.
4. Judge by that list and the maximum. Never compare this run with a warmed-up one.
5. After a fix record the same kind of run again, both passes, and compare the two lists and the two maxima. The verdict
   of `perf-log.mjs compare` does not apply here: it judges the average, which a few long frames do not move.

## Verify

| Check | Expected |
| --- | --- |
| Two runs back to back with nothing changed, then `perf-log.mjs compare` | `no measurable change`. A larger difference means the route is not repeatable yet; fix that before measuring any change. |
| Draw calls of those two runs | equal or nearly equal. A clear difference means the seed or the path is not fixed. |
| Hide one visible mesh and capture again | draw calls fall. If the count does not move or reads 0, the counter does not mean what the capture assumes: do not quote it. |
| Render resolution during capture | equals baseline `resolution` |
| The frame-time file | one positive number per line, decimal points, no brackets or text |
| `frames` in the recorded line | close to capture seconds times the frame rate, and at least 20 |
| Vsync, frame cap and build type | the same in both runs and written in `--notes` |

Report which of these checks you ran and which you did not. A run you could not make on the target
device is reported as not run.

## Common mistakes

- Comparing a run through the forest with a run on the open road.
- A scatter that draws a new seed on every launch. The trees move, so the cost moves.
- Sampling from the first frame for a comparison. Loading and first-use hitches then dominate the 95th percentile.
- Timing frames with a delta that the game's time scale changes. Hit stop and slow motion shrink it.
- Changing the capture length, the quality settings or the window size between two runs.
- Leaving dynamic resolution or adaptive quality on. The engine then changes the workload to hold the
  frame rate, and frame time stops reflecting the change under test.
- Measuring in the editor, or on the development machine, and reporting it for the target device.
- Reading a vsync-capped run as proof of no gain. With vsync on, frame time cannot fall below the
  display's refresh interval. Draw calls still show a change in what is drawn. They do not show an effect that
  only got cheaper for each pixel, such as fog or bloom at half resolution: that takes the GPU time.
- Mixing decimal commas and decimal points in one file. The tool refuses it as ambiguous, as it does
  a file whose only value is `16,7`. A file with one decimal-comma value per line is read as
  decimals, but a comma-joined list (`16,7,16,6`) is read as four frames. Write decimal points.
- Writing the object count into `--notes`. The comparison reads `--content`, not the notes.
- Taking the frame rate of a source video as a measurement. It says nothing about the game.
