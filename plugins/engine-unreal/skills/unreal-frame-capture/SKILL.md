---
name: unreal-frame-capture
description: >-
  Captures frame times and draw calls in Unreal Engine 5 with console commands only: stat unit,
  stat scenerendering and the CSV profiler. Use when an Unreal performance claim needs numbers, or a
  benchmark run needs its frame-time file and draw-call count. Not for fixing the route or
  recording the run (perf-budget:benchmark-route, if installed).
---

# Unreal frame capture

A capture gives two numbers that can be compared between runs: the frame times of a fixed-length
window after a warm-up, and the mean draw calls over the same frames. Both come from the engine's
own CSV profiler. No code is added to the project. The capture uses console commands only.

Written against Unreal Engine 5, using three long-standing console tools: `stat unit`,
`stat scenerendering` and the CSV profiler. Nothing here was run in an editor. Treat every column
and counter name below as something to confirm in the project's engine version.

Take the numbers on the machine the baseline names. A cloud thread of a Claude Code project runs on
another one: hand the measurement over (`studio-core:where-work-runs`).

Source notes: the driving and flight test route, steps 2 and 5; the task table row for posts 03 and
04 (the forest raises frame time).

## The three tools

| Tool | Console command | What it gives | Used for |
| --- | --- | --- | --- |
| Unit stats | `stat unit` | On-screen times in ms: Frame (the whole frame), Game (game thread), Draw (render thread), GPU | a live look at which side is slow |
| Scene rendering stats | `stat scenerendering` | On-screen rendering counters, including mesh draw calls | a live look at draw calls |
| CSV profiler | `CsvProfile Start`, then `CsvProfile Stop` | A CSV file with one row per frame | the frame-time file and the draw-call count of the run |

The on-screen stats are for looking. The recorded numbers come from the CSV file, because it holds
every frame of the capture and not a smoothed readout. Newer versions add more lines to `stat unit`;
the four above are the long-standing ones.

## Do this

1. Read the project's engine version from `EngineAssociation` in the `*.uproject` file first
   (`studio-core:engine-version-check`). Keep the existing controls: the route is driven with them.
2. Fix the run before capturing. If the perf-budget plugin is installed, load
   `perf-budget:benchmark-route`: it fixes the device, resolution, route and seed, and the warm-up
   and capture lengths. If it is not installed, name it to the user as a suggestion, take the
   conditions from `game-records/baseline.json` (`studio-core:one-variable-iteration`) and agree
   the two lengths with the user once.
3. Run the baseline map in a standalone or packaged build on the target device, at the baseline
   resolution. Do not capture in the editor viewport.
4. Fix what would move the result: the same quality settings, dynamic resolution off or noted, and
   vsync and frame cap unchanged between runs (`r.VSync`, `t.MaxFPS`). Write them into the notes of
   the run (`--notes` in the perf-budget record command).
5. Drive the route as the baseline describes it for the warm-up length.
6. Open the console and enter `CsvProfile Start`. Drive the route for the capture length. Enter
   `CsvProfile Stop`. The user types both commands. Do not send console commands through
   the bridge or the editor's own server for them unless the user asks for that exact action
   (`unreal-editor-loop`).
7. Find the newest file under the project's `Saved/Profiling/CSV` folder.
8. Read its header row. In the versions this was written against, the frame time column is named
   `FrameTime`, in milliseconds, and draw calls appear in a column under the `RHI` category. Confirm
   both names in the header before using them.
9. Write the frame-time column to a temporary file, one value per line. Skip rows that are not
   numeric: the file can carry header or metadata rows besides the per-frame rows.
10. Take the mean of the draw-call column over the same rows and round it to a whole number: the
    perf-budget tool refuses a fraction.
11. Record the run. With perf-budget installed, use the record command of
    `perf-budget:benchmark-route`: pass the file as `--frame-ms-file` and the mean as
    `--draw-calls`. Without it, report the file path, the number of rows and the mean draw calls
    together with the run's conditions.
12. If the gamedev plugin is installed, load `gamedev:performance-optimization` for profiling inside
    Unreal. If it is not installed, name the skill to the user as a suggestion and continue.

Typing the two commands by hand makes the capture length approximate. If the project already has a
way to run console commands at fixed points of the route, use it and say so in the notes. Do not add
one as part of a measurement: that is a change of its own.

## Verify

Confirm against the installed version:

| Check | Expected |
| --- | --- |
| `CsvProfile Start` and `Stop` in the build used | a new file appears under `Saved/Profiling/CSV`. If nothing appears, the build configuration may leave the profiler out; use a Development build. |
| The frame-time column | values in the range the game runs at, for example near 16 to 33 for a game between 60 and 30 FPS. Values a thousand times smaller mean the unit is seconds: convert before recording. |
| Number of rows | close to capture seconds times the frame rate |
| The draw-call column against `stat scenerendering` at the same spot | the same order of magnitude. The two can count different things, so they need not be equal. |
| Hide one visible actor and capture again | the draw-call mean falls. If it does not move, do not quote that column. |

Report which of these checks were run, by whom, and which were not. A capture that was not made on
the target device is reported as not run there.

## Reading `stat unit` beside the record

| Observation | What it suggests |
| --- | --- |
| Frame is close to Game | the game thread sets the pace: gameplay code, animation, physics |
| Frame is close to Draw | the render thread sets the pace: many draw calls or much visibility work |
| Frame is close to GPU | the GPU sets the pace: pixels, shadows, post-processing, triangle count |
| Frame sits at a round value such as 16.7 or 33.3 ms while all three are lower | vsync or a frame cap sets the pace |

These are first hints for where to look. They are not measurements of a cause.

## Common mistakes

- Reporting an editor session as the device's number. It carries the editor's own load. A number
  reported for the target device comes from a build on that device.
- Leaving dynamic resolution on. The resolution condition is then not fixed, and the recorded
  resolution (`--resolution`) no longer describes the run.
- Reusing column names from an earlier engine version. The CSV file is written by the engine in its
  own format, and this skill does not parse it: read the header of the actual file each time the
  engine version changes.
