---
name: record-run
description: >-
  Captures one benchmark run under the project's baseline conditions and appends it to
  game-records/perf-log.jsonl with its label, device, resolution, route, seed and target FPS.
disable-model-invocation: true
argument-hint: "<label>"
---

# Record a run

Records one measured run in `game-records/perf-log.jsonl`, with the conditions it was taken under. Every
condition and the target FPS come from the project's records or from the user. Nothing is recorded
until all of them are known, and no frame time is written that was not captured.

Label for this run: `$ARGUMENTS`

Source notes: the driving and flight test route, steps 2 and 5.

Answer in the user's language.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Settle the label. If none was given above, ask for one short name of the state being measured,
   for example `trees-individual`. If `game-records/perf-log.jsonl` already has that label, say so: a
   comparison by label uses the newest entry with it.
3. Read `game-records/baseline.json` and take `device`, `resolution`, `route` and `seed` from it.

   | Finding | Action |
   | --- | --- |
   | The file is missing | Stop. The user runs `/studio-core:baseline`, or you follow `studio-core:one-variable-iteration`. |
   | `device`, `resolution` or `route` is `null` | Ask the user for it in one question. Do not fill it in. |
   | `seed` is `null` and the scene scatters or generates anything at random | Stop. Runs cannot be compared until the scatter is seeded, and seeding is a change of its own. |
   | `seed` is `null` and nothing in the scene is random | Pass `--seed none` and say so in the notes. |

4. Take the target FPS from `target_fps` in the baseline. If it is `null`, ask the user. Do not use
   60 or 30 because an example did, and do not copy it from another project.
5. Capture the run as `perf-budget:benchmark-route` describes: warm-up, then a capture of the agreed
   length, with the frame-capture skill of the engine plugin when it is installed and the
   engine-neutral probe pattern when it is not. If you cannot run the game on the target device
   yourself, give the user the capture steps and wait for the frame-time file. Never make up frame
   times, and never reuse those of another run.
6. Check the frame-time file: one positive number per line, decimal point, no brackets or text.
7. Record, from the project root:

   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/perf-log.mjs" record --label "<label>" --device "<device>" \
     --resolution <WxH> --route <route> --seed <seed> --target-fps <n> --frame-ms-file "<path>" \
     [--content "<text>"] [--draw-calls <n>] [--triangles <n>] [--notes "<text>"]
   ```

   | Flag | Value |
   | --- | --- |
   | `--frame-ms-file <path>` | the captured file. `--frame-ms "16.1,16.9,..."` passes a short list inline instead. |
   | `--content "trees=5000"` | what the scene holds, when that is the thing held constant: an object count read from the code or the scene, never estimated. Optional. Once either run of a pair states it, `compare` refuses the pair unless both state the same value, so pass it on both runs. |
   | `--draw-calls`, `--triangles` | per-frame figures from the engine's counter, when captured. Whole numbers without separators: `1200`, not `1.200` or `1,200`. Round a mean first. |
   | `--notes` | warm-up and capture length, vsync or frame cap, build type, and who captured the run |
   | `--file <path>` | another log file. The default is `game-records/perf-log.jsonl`. |

8. Relay the tool's line: frames, average, 95th percentile and the share of frames over the budget.
   A frame counts as over the budget when it exceeds it by more than 3 percent; the line says
   `(3% tolerance)`. Say whether the 95th percentile is within the budget by the same rule.

## When the tool refuses

| Message | Cause | Action |
| --- | --- | --- |
| `missing <fields>. A measurement without its conditions cannot be compared later.` | the label or a condition was not passed | get it from the baseline or the user |
| `target FPS must be a positive number chosen for this project` | `--target-fps` is missing or not a number | ask the user |
| `no frame times given` | the file is empty, or neither frame-time flag was passed | capture again |
| `frame times must be positive, finite numbers in milliseconds` | a zero, a negative value, `Infinity`, a value too large to be a number, text or a JSON bracket in the data | fix the file format |
| `frame times are ambiguous: a comma can be a decimal mark or a separator. ...` | a lone `16,7`; separated values that mix decimal commas with decimal points (`16,7 16.6`); or several lines of comma-joined values where a line has no decimal point (`16,7,16,6` on each line, or `16.1,16.9` followed by `16,17`) | rewrite the file with decimal points, one value per line |
| `--draw-calls must be a number of 0 or more, whole and without separators, got "<value>"` (also `--triangles`) | the counter value is text, empty, negative, a fraction, or written with a thousands point (`1.200`) | pass the captured number as a whole number, or leave the flag out |
| `--<flag> needs a value`, `unknown flag --<name>` or `unexpected argument "<word>"` | a flag without its value, a mistyped flag, or a word that belongs to no flag | fix the command; nothing was recorded |

Exit codes: 0 recorded, 1 bad data, 2 wrong usage (the last row).

## Verify

| Check | Expected |
| --- | --- |
| Last line of `game-records/perf-log.jsonl` | the new entry: label, the four conditions, `content` when it was passed, `targetFps`, `frames`, `avgMs`, `p95Ms`, `budgetMs` |
| `frames` | close to capture seconds times the frame rate, and at least 20 |
| `commit` | present when the project is a git repository |
| Each condition and the target FPS | traced to the baseline or to the user's answer |

Report what you ran yourself, what the user captured, and what you could not check, for example
that the run really took place on the named device.

## Common mistakes

- Writing a device name or a target FPS the user never gave.
- Recording an editor run under the target device's name.
- Decimal commas. Separated values that are all written like `16,7` (spaces, semicolons or new
  lines between them) are read as decimals. A lone `16,7` is refused as ambiguous, and so are
  separated values that mix decimal commas with decimal points (`16,7 16.6`). One comma-joined token
  is a list: `16.1,16.9` is two frames, and `16,7,16,6` is four frames with no error. Write decimals
  with a dot.
- Putting the object count into `--notes`, where the comparison never reads it, or passing
  `--content` on one run of a pair only.
- Recording without `--draw-calls` and expecting a draw-call row in the later comparison.
- Running the command outside the project root. It then starts a second `game-records/` folder there.
- Editing `game-records/perf-log.jsonl` by hand to correct a run. Record the run again.
