---
name: one-variable-iteration
description: >-
  Fixes the test conditions of a game change and runs the change loop one variable at a time, with
  one record per change under game-records/. Use when adding or tuning an effect, a camera value or
  an optimisation, or when two changes were made together and nobody can tell which helped. Not for
  recording frame times (perf-budget:benchmark-route).
---

# One-variable iteration

Every comparison is taken from the same start position, camera, light, seed and route, and every step
changes one thing. A result can then be traced to one edit, and that edit can be kept or reverted on
its own.

Source notes: post 02 (00:10) "ask for one thing per step", with its caption rule not to move on until
the stage is accepted; the driving and flight test route, steps 2, 4 and 5.

## The records

All of them live in the user's game project, under `game-records/`. This table is the one definition of
that layout. The other skills of this marketplace refer to it and define no variant.

| Path | Holds | Written by |
| --- | --- | --- |
| `game-records/baseline.json` | the fixed test conditions | step 2 below, or the user's `/studio-core:baseline` |
| `game-records/iterations.md` | one entry per change, in the format below | step 9 |
| `game-records/frames/` | before and after captures, named `NN-<change>-before.png` and `NN-<change>-after.png`, where NN is the entry number; and one folder for each cutscene, `<scene id>/`, with the stills its review needs | steps 3 and 6; `cutscenes:cutscene-contract` |
| `game-records/perf-log.jsonl` | measurements | the perf-budget plugin |
| `game-records/asset-ledger.json` | source and licence per asset | the asset-pipeline plugin |

One person or agent keeps these records. A builder who is not that one writes no entry and no
baseline: they return the entry's five lines without a number (`Decision` as a proposal), the baseline
values they read, and the paths of the before and after captures. They save a capture under
`game-records/frames/` only with a file name the keeper gave. The keeper numbers the entry, files the
captures and decides.

Everything under `game-records/` is a record. It is never an asset that needs a licence entry.

Field table, rules and a JSON example for the baseline: `${CLAUDE_SKILL_DIR}/references/baseline-schema.md`.

## Entry format

````markdown
## 03 · 2026-12-28 · contact darkening under rocks
- Change: ambient occlusion turned on for the terrain; nothing else touched.
- Player should notice: rocks and kerbs sit on the ground instead of floating above it.
- Check: baseline frame with the effect off and on; frame time with labels `ao-off` and `ao-on`.
- Result: ran the off/on screenshots, rocks read as grounded in sun and in shade. Not run: frame time
  on the target device.
- Decision: keep
````

This is the only entry format. Number the entries in order. `Result` separates what was run from
what was not. `Decision` is `keep` or `revert`, with `(proposal)` behind it until a person has judged a
look, a feel or a sound, and nothing else; the reason for a revert goes in `Result`. A domain may put its own facts inside `Check` and `Result` (measured loudness, what was
heard), but adds no new field and no other heading shape. The captures of this entry would be
`game-records/frames/03-contact-darkening-before.png` and `03-contact-darkening-after.png`. The values
above are an example, not defaults. Write in the language the file already uses. An investigation that changed nothing
writes no entry: its findings go into the report, its measurements into `perf-log.jsonl`.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Load `game-records/baseline.json`. If it is missing, record one before judging anything. The user can run
   `/studio-core:baseline`, or you write the file from the schema reference: read values from project
   files, ask for what cannot be read, leave unknown fields `null`. `target_fps` comes from the user only.
3. Capture the "before" under the baseline: same scene, start, camera, light, seed, route and
   resolution. Use a screenshot for a visual change, a count for behaviour, a measurement for cost.
   Save a screenshot as `game-records/frames/NN-<change>-before.png`.
4. Before editing, state the single change and what the player should notice. If two edits cannot be
   separated, call them one variable and say why.
5. Put the change behind a switch where the engine allows it (a flag, an exported property, a debug
   key), so the same frame can be compared with the effect off and on.
6. Replay the same route and save the frame as `game-records/frames/NN-<change>-after.png`. Compare the
   same frame with the effect off and on. Look at what the effect hides as well as what it adds:
   the road edge, the target's silhouette, the next turn.
7. If the change can cost frame time, measure before and after on the same device, resolution, route
   and seed. If the perf-budget plugin is installed, load `perf-budget:benchmark-route` for the
   measurement; if it is not, name it as a suggestion and write the numbers in `Result`.
8. Decide: keep or revert. A revert restores only this step's edits. To undo an older change, find its entry and its
   commit, show the user both, take back only that change and add a new entry that says so. Never delete the old entry.
9. Append one entry to `game-records/iterations.md` in the entry format above.
   Several changes are in already and nobody can tell which helped: put each behind a switch, turn all off and
   capture that as the "before", then turn on one at a time, with a capture, a decision and an entry for each.
10. When the user reviews step by step, wait for their acceptance before the next change. The kept
    state is the next step's "before".

## Verify

| Check | Expected |
| --- | --- |
| `game-records/baseline.json` parses as JSON | yes |
| Every baseline value | read from a project file, given by the user, or `null` |
| Before and after captures | share scene, start, camera, light, seed, route and resolution |
| Effect switched off | the frame matches the previous kept state |
| Each `game-records/iterations.md` entry | names exactly one change and has all five lines |
| Screenshots of a visual change | `game-records/frames/` holds a before and an after under the entry's number |
| Frame-time comparison, if made | both entries share device, resolution, route and seed, and scene content when either states it; the perf-budget comparison refuses the pair otherwise |

If one condition differs between before and after, the comparison is void. Retake it.
Report which of these checks you ran and which you did not.

## Common mistakes

- Changing the light and the material in one step, then crediting the material. With direction and
  camera fixed, change the light first, then the material.
- Taking the "after" from a better-looking spot or a different time of day.
- A scatter with no seed: the forest differs on every run, so no two frames can be compared.
- Filling `target_fps` with 60 because an example used it. The 16.7 ms and 33.3 ms in the source notes
  are example budgets.
- Reverting with a broad reset that also discards earlier kept steps.
- Writing the iteration entry after three changes, from memory.
