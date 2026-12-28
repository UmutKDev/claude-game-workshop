---
name: fix-one-thing
description: >-
  Finds the most visible player problem in a game, applies the smallest fix and compares the same
  scene before and after. Writes game files, atolye/frames/ captures and one atolye/iterations.md
  entry. Türkçe: en belirgin sorunu düzelt.
disable-model-invocation: true
argument-hint: "[area or symptom to look at, optional]"
---

# Fix one thing

One pass, one problem, one fix. The pass ends with a before/after comparison of the same scene and a
report that separates what was run from what was not.

Source notes: the document's first example task, for an existing game; the sources of the chosen
triage row, cited as that row gives them.

Focus given by the user, if any: `$ARGUMENTS`

## Do this

1. Read the engine and version: `node "${CLAUDE_PLUGIN_ROOT}/scripts/engine-detect.mjs"` from the
   project root. Keep the installed version and the existing controls. If more than one engine is
   found, ask which one this pass is about.
2. Read the core loop: the entry scene or file, the input handling, the main update, how a run ends
   and how it restarts. Read only. This is not a refactor.
3. Collect candidates. In a large project delegate the reading to the `studio-core:triage-lead` agent
   and use its answer. Otherwise go through the rows of `studio-core:symptom-triage` yourself.
4. Pick one problem, in this order of preference: play that breaks (a run cannot be finished, failed
   or restarted, or input is lost); then the action the player repeats most (a hit that is unclear, a
   car that floats, a turn that cannot be read); then presentation. Between equals, take the one a
   player meets soonest and most often. If the user gave a focus, choose inside it.
5. Justify the choice in three lines: the symptom as the player meets it; the source; why this one
   comes before the others. For the source, name the triage row and cite it as the row gives it:
   rows 1 to 6 carry two timecodes. Row 7 names posts 13 and 16 without a timecode, so add two from
   those posts' tables in `${CLAUDE_PLUGIN_ROOT}/skills/technique-vocabulary/references/source-index.md`
   that match the missing asset. When no row fits (a run that cannot be restarted has none), write
   "no source row" and cite a timecode from that index only if it bears on the problem; otherwise
   say the document gives none. Never force a row and never invent a timecode.
6. If one essential fact is unknown and changes the choice (which scene is the real game, which device
   it targets), ask that one question and wait. Otherwise continue.
7. Fix the frame. Use `atolye/baseline.json`. If it is missing, state the scene, start position,
   camera, light and seed you will use for both captures, and suggest `/studio-core:baseline` afterwards.
8. Capture the "before": a screenshot, a count or a measurement, whichever the row's sign of success
   needs. Save a screenshot as `atolye/frames/NN-<change>-before.png`, where NN is the number the
   iteration entry will get. If the game cannot be run from this session, say so now and give the
   user the steps to capture it.
9. Apply the smallest fix. One variable. No renames, no cleanup, no second improvement.
10. Replay the same scene under the same conditions and capture the "after"
    (`atolye/frames/NN-<change>-after.png`). Compare it with the row's sign of success.
11. Keep or revert. Append one entry to `atolye/iterations.md` in the entry format of
    `studio-core:one-variable-iteration`: its five lines (Change, Player should notice, Check,
    Result, Decision) and no others.
12. Report in three parts (`studio-core:verification-report`): the files changed, the test result, and
    what could not be measured. Name the next candidate in one line. Do not start on it.

## Verify

| Check | Expected |
| --- | --- |
| Problem statement | says what the player sees or feels, not what the code does |
| Justification | names one triage row or says "no source row"; every timecode cited exists in the source index; a missing timecode is stated, not filled in |
| Before and after | same scene, start, camera, light and seed; screenshots are in `atolye/frames/` under the entry's number |
| Size of the change | the diff touches only what the fix needs (`git diff --stat` in a git repository) |
| Existing controls | every input that worked before still works |
| Engine and library versions | unchanged |
| Row's sign of success | observed, or listed as not run |

Report which of these you ran and which you could not.

## Common mistakes

- Fixing three things "while in the file". Each one hides the effect of the others.
- Choosing the most interesting technical problem instead of the one the player meets first.
- Taking the "before" from the editor view and the "after" from the game camera.
- Upgrading the engine or a library as part of the fix. A version change is the user's decision.
- Reporting that the game "feels better" with no playtest behind the words.
- Skipping the iteration entry, so the next pass cannot tell what was already tried.
