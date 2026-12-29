---
name: frame-budget
description: >-
  Turns the project's target frame rate into a time budget per frame and judges a measured run on
  its 95th percentile, not its average. Use when the user asks whether the game is fast enough,
  reports a low frame rate, or quotes one seen in a video. Not for capturing the numbers or for a
  hitch now and then (perf-budget:benchmark-route).
---

# Frame budget

A frame budget is the time one frame may take at the frame rate the project aims for. This skill
makes the target come from the user and the target device, puts the measured 95th percentile next
to the budget, and keeps frame rates read off videos out of the judgement.

Source notes: the driving and flight test route, step 5; the recordings' measurement table (FPS
column) and the glossary row for FPS and sample rate.

Answer in the user's language.

## The numbers

| Target | Budget per frame | Status in the source notes |
| --- | --- | --- |
| 60 FPS | about 16.7 ms | example |
| 30 FPS | about 33.3 ms | example |
| any other | 1000 / target FPS | computed for this project |

The source notes call the first two example budgets. The target of a project comes from its user and
its target device.

`node "${CLAUDE_PLUGIN_ROOT}/scripts/perf-log.mjs" budget <fps>` prints the budget for any target.

| What | Detail |
| --- | --- |
| The player notices | Frames that miss the budget, as stutter or a hitch, most of all in the heavy stretch of a route. A good average does not hide them. |
| How to apply | Fix target FPS and device, compute the budget, measure on the benchmark route. |
| How to test | The 95th percentile of the recorded frame times is within the budget. The tool allows 3 percent over it. |

Why the 95th percentile: ten frames of 10, 10, 10, 10, 10, 10, 10, 10, 20 and 40 ms average 14 ms,
which is under 16.7 ms. Their 95th percentile is 40 ms and two frames in ten miss the budget. The
recording tool reports average, median, 95th percentile, maximum and the share of frames over budget,
and marks the budget as met only when the 95th percentile is within it.

The tool's budget test has a 3 percent tolerance, and its output says `(3% tolerance)`. A display
that presents every frame on time yields gaps a hair over 1000 / FPS about as often as under it, so
a strict test would report a run that holds its target as missing it. At 60 FPS a frame counts as
over budget above about 17.2 ms, not above 16.7 ms. The tolerance is fixed. It does not cover a timer
rounded to 1 ms at a 90 or 120 FPS target: such a run can read as over budget while it holds.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Find the target frame rate and the target device. Look in `game-records/baseline.json` (`target_fps`,
   `device`) and in the latest entry of `game-records/perf-log.jsonl` (`targetFps`, `device`).
3. If either is missing or `null`, ask one question: which device, and which frame rate on it. Do not
   take 60 or 30 from this skill, from a video or from another project.
4. Compute the budget with the `budget` command above. State it in milliseconds.
5. Measure under fixed conditions (`perf-budget:benchmark-route`). The user records a run with
   `/perf-budget:record-run <label>`.
6. Read the recorded line: frames, average, 95th percentile, share of frames over budget. Judge on the
   95th percentile. Give the average and the maximum beside it, not instead of it. For "it stutters now and then" the
   95th percentile is no answer: a few long frames do not move it. Follow that section of `perf-budget:benchmark-route`.
7. If the budget is missed, find the cost before changing anything. For many copies of one mesh use
   `perf-budget:draw-calls-and-instancing`. If the gamedev plugin is installed, also load
   `gamedev:performance-optimization`; if it is not, name it to the user as a suggestion and continue.
   A phone that gets hot can meet its budget and still do too much. Cap the frame rate at the target, then lower the
   render resolution, one change each. Let the user play for the same time, ten minutes for example, before and after,
   and compare the last minute's frame times and what the hand feels. This tool measures no temperature.
8. A fix is one change, measured before and after on the same device, resolution, route and seed.
   The user can run `/perf-budget:compare-runs` on the two recorded runs.

## Verify

| Check | Expected |
| --- | --- |
| Target FPS and device in the report | each traced to the user's words or to a project record, and the report says which |
| `budget 60` | prints `16.7 ms per frame at 60 FPS` |
| The verdict | names the 95th percentile, the budget in ms and the number of frames measured, and says so when the run is met only inside the 3 percent tolerance |
| Number of frames | 20 or more; with fewer, the tool's 95th percentile is the slowest frame |
| Where it was measured | on the target device at the baseline resolution; a run made elsewhere is reported as such and supports no claim about the target device |

Report which of these checks you ran and which you did not.

## Common mistakes

- Treating 16.7 ms or 33.3 ms as the goal. They are the examples for 60 and 30 FPS.
- Reading a video's frame rate as the game's. The recordings behind the source notes are 24 or 30 FPS
  files. That number describes the video, not how fast the game ran.
- Judging on the average, or on an FPS counter glanced at during play.
- Comparing in FPS. From 60 to 50 FPS a frame gains 3.3 ms; from 30 to 20 FPS it gains 16.7 ms.
  Compare in milliseconds.
- Measuring on the development machine and reporting the result for the target device. Timings
  depend on hardware.
- Reading a vsync-capped run as headroom. With vsync on, frame time does not fall below the display's
  refresh interval, so a run that never misses shows that interval and nothing about spare time.
- Passing a comma-joined list of decimal-comma numbers. The tool reads `16,7,16,6` as four frames
  with no error, and refuses a lone `16,7` as ambiguous. Decimal-comma values on separate lines or
  separated by spaces are read as decimals. Write `16.7`.
