---
name: compare-runs
description: >-
  Compares two recorded runs from atolye/perf-log.jsonl and explains the verdict, or names the
  condition that differs when they cannot be compared. Writes nothing. Türkçe: iki ölçümü
  karşılaştır.
disable-model-invocation: true
argument-hint: "[before] [after]"
---

# Compare two runs

Runs the comparison tool on two entries of `atolye/perf-log.jsonl` and explains its output. Two runs
are compared only when device, resolution, route and seed are the same, and `content` when either
entry states it. When they are not, the answer is which field differs and that one run must be
repeated.

Labels given: `$ARGUMENTS` (first the "before" label, then the "after" label; both optional)

Source notes: the driving and flight test route, step 5; the task table row for posts 03 and 04.

Answer in the user's language.

## Do this

1. Choose the entries, and run from the project root:

   | Labels given | Command | Compares |
   | --- | --- | --- |
   | none | `node "${CLAUDE_PLUGIN_ROOT}/scripts/perf-log.mjs" compare` | the last two entries, older one as "before" |
   | one | `... compare --before "<label>"` | that entry with the last entry of the log |
   | two | `... compare --before "<label>" --after "<label>"` | those two |

   A label that occurs more than once means its newest entry. `--file <path>` reads another log.
2. Read the exit code.

   | Exit | Meaning | Next |
   | --- | --- | --- |
   | 0 | compared | step 3 |
   | 3 | not comparable: a condition differs | step 5 |
   | 1 | no entry with that label, fewer than two entries, a log line that is not JSON or not an entry, or an entry with `no usable avgMs, p95Ms or budgetMs` | tell the user what is missing; the damaged run is recorded again, the log is not repaired by hand |
   | 2 | wrong usage: an unknown flag, a flag without its value, or a label written without `--before` or `--after` (`unexpected argument "<label>"`) | fix the command |

3. Explain the output line by line.

   | Line | How to read it |
   | --- | --- |
   | `avg ms`, `p95 ms`, `max ms` | before, after and the change in percent |
   | `draw calls`, `triangles` | shown only when both entries recorded the value |
   | `budget ... (3% tolerance): p95 met/missed before, met/missed after` | the 95th percentile against the budget of each entry's target FPS. `met` means at most 3 percent over the budget; a frame counts as over budget only beyond that. |
   | `note: the target FPS differs` | the two entries were recorded against different targets; say so |
   | `Result: faster` or `slower` | the average frame time changed by more than 3 percent |
   | `Result: no measurable change` | the average moved 3 percent or less. That band is a fixed stand-in for run-to-run noise. Repeat the run before concluding anything. |

4. Check what the tool does not check. Run the same command with `--json` and read both entries:
   `targetFps`, `frames`, `commit` and `notes` (vsync, capture length, build type). If any of these
   differ, say so next to the verdict.
5. When the tool refuses, it prints each differing field with both values, for example
   `route: r1 vs r2`. `content: not stated vs trees=5000` means only one run was recorded with
   `--content`. Tell the user which field differs and that one of the two runs must be repeated
   under the other's conditions, with the same `--content` value (the user can run
   `/perf-budget:record-run`). Do not compare the numbers by hand, and do not edit the log to make
   the conditions match.
6. Give the result in this form:

   ```
   Compared: <before> -> <after> on <device>, <resolution>, route <route>, seed <seed>[, <content>]
   Frame time: avg <a> -> <b> ms (<change>), p95 <a> -> <b> ms
   Draw calls: <a> -> <b>, or "not recorded"
   Budget: <ms> ms at <fps> FPS (3% tolerance); p95 <met|missed> before, <met|missed> after
   Verdict: <faster | slower | no measurable change | not comparable: <field> differs>
   Limits: <see below>
   ```

## Limits to state every time

- One run on each side. The 3 percent band is a fixed value in the tool, not the measured spread of
  repeated runs.
- The verdict comes from the average. The budget line comes from the 95th percentile. Both can be
  true at once: "faster" and still over budget.
- The result holds for this device, resolution, route, seed and scene content. It says nothing about
  another device.
- With vsync on, a run that already meets the refresh interval cannot show a gain in frame time.

## Verify

| Check | Expected |
| --- | --- |
| The two entries | the ones the user meant; quote both labels and their `at` times from `--json` |
| Exit code | 0, or 3 with the differing fields named in the answer |
| Percentages in the answer | copied from the tool's output, not recomputed |
| The answer | carries the verdict, the budget line and the limits |

Report which checks you ran and which you did not.

## Common mistakes

- Comparing by hand after the tool refused. A different route or seed is a different scene.
- Reporting "faster" from the average and leaving out that the 95th percentile still misses.
- Treating "no measurable change" as "no effect". It means this pair of runs cannot tell.
- Comparing the last two entries when they are two unrelated runs. Name the labels.
- Trusting an object count written in `notes`. The tool checks it only when both runs were recorded
  with `--content`.
