# perf-budget

Frame budgets, a repeatable benchmark run, and a before/after comparison that is refused when the
two runs were not taken under the same conditions.

The source document asks for one thing whenever a change can cost frame time: measure before and
after on the target device, at the same resolution, on the same route, with the same seed. This
plugin turns that into a record (`game-records/perf-log.jsonl` in the game project) and a tool that
compares two entries only when device, resolution, route and seed match, and the scene content too
when a run states it.

## Install

```
/plugin install perf-budget --marketplace UmutKDev/claude-game-workshop
```

Installing this plugin installs `studio-core` too: every skill here starts from
`studio-core:engine-version-check`, and a run's conditions come from the baseline it describes.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `frame-budget` | knowledge | Turns the project's target FPS into a budget per frame and judges a run on the 95th percentile, not the average. |
| `benchmark-route` | knowledge | Fixes start, route, camera, seed, resolution and device, then captures frame times and draw calls after a warm-up. The probe pattern is engine-neutral; the engine's own probe is a skill of the engine plugin (see below). |
| `draw-calls-and-instancing` | knowledge | Decides when many copies of one geometry and material justify instancing, and what instancing does not fix. |
| `/perf-budget:record-run <label>` | action, user-triggered | Captures a run under the baseline conditions and appends it to the log. Refuses to invent a missing condition or a target FPS. |
| `/perf-budget:compare-runs [before] [after]` | action, user-triggered | Compares two entries and explains the verdict. When conditions differ, names the field and says which run to repeat. |

Knowledge skills load when the conversation calls for them. The two actions run only when you type
them.

## Agent

| Agent | Tools | Use it for |
| --- | --- | --- |
| `perf-analyst` | Read, Grep, Glob, Bash, Edit, Write | Measuring one change before and after in its own context, and returning the comparison with its limits. It asks instead of guessing when a condition or the target FPS is missing. |

## Hook

| Event | Script | Behaviour |
| --- | --- | --- |
| SessionStart | `hooks/perf-status.mjs` | When `game-records/perf-log.jsonl` exists, adds two lines of context: the last run's label, its average and 95th percentile against its budget, its conditions, and the reminder that a new number is comparable only under the same device, resolution, route and seed. When the last run states `content`, both lines name it as a fifth condition. |

The hook prints nothing in a project without that file, and nothing when the file is malformed. It
has no settings.

## The tool

`scripts/perf-log.mjs` needs Node 18 or later and nothing else.

| Command | Does |
| --- | --- |
| `budget <fps>` | Prints the budget per frame, for example `16.7 ms per frame at 60 FPS`. |
| `record --label --device --resolution --route --seed --target-fps` with `--frame-ms` or `--frame-ms-file`, optional `--content`, `--draw-calls`, `--triangles`, `--notes`, `--file` | Appends one entry: frames, average, median, 95th percentile, maximum, budget, share of frames over budget. |
| `compare [--before <label>] [--after <label>] [--json] [--file]` | Compares two entries. Exit 3 when a condition differs. |

`--content "trees=5000"` records what the scene holds when that is the thing held constant. Once
either run of a pair states it, `compare` refuses the pair unless both state the same value. A flag
without its value, an unknown flag and a stray word (`compare a b`: labels follow `--before` and
`--after`) are refused with exit 2. `--draw-calls` and `--triangles` take whole numbers.

A frame counts as over budget when it exceeds the budget by more than 3 percent, and the 95th
percentile is judged the same way: a run that holds its target exactly measures a hair over
1000 / FPS on about half of its frames. The output lines say `(3% tolerance)`.

Write frame times in milliseconds with a decimal point. This is how the tool reads commas:

| Input | Read as |
| --- | --- |
| `16,7 16,6` (decimal commas, separated by spaces, semicolons or line breaks) | 16.7 and 16.6 |
| `16.1,16.9`, on one line or on several | a comma-separated list: 16.1 and 16.9 |
| `16,7,16,6` on one line | four frames: 16, 7, 16 and 6, with no error |
| a lone `16,7`; `16,7 16.6`; several lines that each hold `16,7,16,6` | refused as ambiguous, exit 1 |

## The engine side

This plugin holds what is the same in every engine: the budget, the fixed run, the probe pattern,
the log and the comparison. The engine's own probe, counters and limits are a skill of the engine
plugin. `benchmark-route` loads it when that plugin is installed, and otherwise names it as a
suggestion and builds the probe from the engine-neutral pattern.

| Engine | Skill |
| --- | --- |
| Godot | `engine-godot:godot-frame-capture` |
| Unity | `engine-unity:unity-frame-capture` |
| Unreal Engine | `engine-unreal:unreal-frame-capture` |
| three.js or another browser renderer | `engine-web:web-frame-capture`, which holds the browser probe `frame-probe.mjs` |

## What it needs

- Node 18 or later on the machine that runs Claude Code.
- A game project. Conditions are read from `game-records/baseline.json`, which the `studio-core` plugin
  describes and creates.
- Optional: the engine plugin of this marketplace for the project's engine (`engine-godot`,
  `engine-unity`, `engine-unreal` or `engine-web`), for the capture skill in the table above.
- Optional: the linked `gamedev` and `threejs-skills` plugins. The skills point to
  `gamedev:performance-optimization` and `threejs-skills:threejs-performance` for engine detail and
  only name them as suggestions when they are not installed.

## What it deliberately does not do

- It does not set a target. 16.7 ms and 33.3 ms are the source document's examples for 60 and 30 FPS.
  The target comes from you and your target device.
- It does not profile. It records the gap between frames and the renderer's draw-call count; it
  does not say which function or shader is slow.
- It does not compare runs from different devices, resolutions, routes or seeds, or with a different
  stated scene content, and it does not estimate one device from another.
- It does not measure repeatability for you. The 3 percent band in the comparison is a fixed
  stand-in for run-to-run noise, and the 3 percent budget tolerance is a fixed value too.
- It does not install an engine, a browser or a package, and it reaches no network host.
- It does not treat a frame rate seen in a video as a measurement of any game.

## Tests

From the marketplace repository, on Node 18 or later (the tests are not part of the installed
plugin). `npm test` runs every test of the repository; the second line runs this plugin's files.

```
npm test
node --test tests/perf-budget/hooks.test.mjs tests/perf-budget/perf-log.test.mjs
```

The tests cover the hook and the log tool. The browser probe and its test live in `engine-web`
(`tests/engine-web/`).
