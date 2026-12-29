---
name: godot-frame-capture
description: >-
  Captures frame times and draw calls in Godot 4 with a GDScript probe that skips a warm-up and
  writes one millisecond value per line. Use when a Godot performance claim needs numbers, or a
  benchmark run needs its frame-time file and draw-call count. Not for fixing the route or
  recording the run (perf-budget:benchmark-route, if installed).
---

# Godot frame capture

A capture gives two numbers that can be compared between runs: the frame times of a fixed-length
window after a warm-up, and the mean draw calls per frame. Both are sampled inside the running game
on the wall clock, so hit stop and slow motion do not shrink them.

Written against Godot 4 in GDScript, using `Time.get_ticks_usec()` and the `Performance` monitors.
It was not run in an editor. Godot 3 names its monitors differently, so this skill does not apply
there as written.

Take the numbers on the machine the baseline names. A cloud thread of a Claude Code project runs on
another one: hand the measurement over (`studio-core:where-work-runs`).

Source notes: the driving and flight test route, steps 2 and 5; the task table row for posts 03 and
04 (the forest raises frame time).

## What is sampled, every frame, in `_process`

| Value | Source | Used for |
| --- | --- | --- |
| Frame time | wall-clock gap between two `_process` calls, from `Time.get_ticks_usec()` | the frame-time file |
| Draw calls | `Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)` | the draw-call count of the run |
| Process time | `Performance.get_monitor(Performance.TIME_PROCESS)`, in seconds | a cross-check only |

Why the wall clock and not `delta`: the `delta` passed to `_process` follows `Engine.time_scale`.
Hit stop and slow motion would shrink the sample.

Why `TIME_PROCESS` is only a cross-check: it is the engine's own figure for the process step, the
same monitor the Debugger's Monitors tab shows. What it includes and how often the engine refreshes
it are version matters. Read the `Performance` class reference of the installed version before
quoting it, and do not build a 95th percentile from it unless that reference says it is updated
every frame.

## Do this

1. Read the project's version from `project.godot` first (`studio-core:engine-version-check`). Keep
   the existing controls: the route is driven with them. On Godot 3, say that the probe does not
   apply as written and stop.
2. Fix the run before capturing. If the perf-budget plugin is installed, load
   `perf-budget:benchmark-route`: it fixes the device, resolution, route and seed, and the warm-up
   and capture lengths. If it is not installed, name it to the user as a suggestion, take the
   conditions from `game-records/baseline.json` (`studio-core:one-variable-iteration`) and agree
   the two lengths with the user once.
3. Add the probe from `references/frame-probe.md` to a node in the baseline scene and set both
   lengths. It is test code: keep it out of release exports.
4. Open the baseline scene in a windowed run on the target device, at the baseline resolution.
5. Drive the route as the baseline describes it, from the moment the scene starts. The probe skips
   the warm-up, samples for the capture length and writes the file by itself. The printed line
   gives the operating-system path of the file and the mean draw calls per frame.
6. With this plugin's server connected, `run_project` and `get_debug_output` can start the scene and
   read the printed line while the game is still running (`godot-run-fix-loop`). That run is a debug
   run from the project folder on this machine, not an exported build on the target device. Use it
   to check that the probe works, and say what kind of run it was if its numbers are reported.
7. Record the run. With perf-budget installed, use the record command of
   `perf-budget:benchmark-route`: pass the printed path as `--frame-ms-file` and the printed mean
   as `--draw-calls`. Without it, report the file path, the number of frames and the mean draw
   calls together with the run's conditions.
8. Put vsync and any frame cap into the notes of the run (`--notes` in that command): the project
   setting `display/window/vsync/vsync_mode` and `Engine.max_fps`. Keep both the same in every run.
9. `Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME` counts primitives of every kind, not triangles
   only. If it is recorded under `--triangles`, say so in the notes.
10. If the gamedev plugin is installed, load `gamedev:performance-optimization` for profiling inside
    Godot. Its notes describe a bundled headless frame-statistics script and state that the script
    cannot establish GPU time, first-use hitches or real frame pacing. If the plugin is not
    installed, name the skill to the user as a suggestion and continue.

## Verify

Confirm against the installed version:

| Check | Expected |
| --- | --- |
| The script parses and the scene runs with the node added | no script errors in the output |
| `frames` in the printed line | close to `capture_seconds` times the frame rate |
| Hide one visible mesh and capture again | mean draw calls fall. If the count stays the same or reads 0, the monitor does not report what this skill assumes in this version or build. |
| Draw calls in an exported build | above 0. The class reference notes that some monitors work only in debug builds; if the count is 0, capture in a debug export. |
| The file | one number per line with a decimal point |

Report which of these checks were run and which were not. A capture that was not made on the target
device is reported as not run there.

## Common mistakes

- Capturing a `--headless` run. It draws nothing, so it gives no draw calls and no GPU cost and
  cannot stand in for the target device.
- Reporting a run inside the editor as the device's number. It carries the editor's own load. Use an
  exported build on the target device for any number that is reported as the device's.
- Reading the frame gap as a cause. It is CPU, GPU and waiting for the display together. It does not
  say which one is slow.
- Leaving `warmup_seconds` and `capture_seconds` at 0. They have no default on purpose; the probe
  then captures nothing and logs an error.
