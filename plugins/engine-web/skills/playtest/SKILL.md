---
name: playtest
description: >-
  Runs the real-input playtest on a served web build: start, fail on purpose and restart with keys
  or touch, then a report that keeps run, synthetic and unrun checks apart. Writes no file.
disable-model-invocation: true
argument-hint: "[url]"
---

# Playtest

Runs the real-input playtest on one build and returns the report. It edits no file and fixes
nothing: a failed row is reported, and the user decides what happens next. Answer in the user's
language.

Source notes: post 03 and the task table row for post 03 (restart in the web version).

Build to test: $ARGUMENTS

## Do this

1. Load `engine-web:web-real-input-playtest`. It holds the kinds of evidence, the nine rows,
   the URL parameters and the report format. The steps below only settle the inputs of this run.
2. Read the engine and version from the project (`studio-core:engine-version-check`) and keep the
   existing controls.
3. Settle the build. Use the URL given above. With none, ask for it, or for the dev server the
   project uses. If nothing is being served, say which command you would run and wait for a yes
   before running it. A `file://` address does not load module scripts.
4. Settle the seed. Use `seed` from `game-records/baseline.json` when that file has one; otherwise use 1
   and say so. Remove `capture=` from the URL if it is there: capture mode hides the touch buttons.
5. Run rows 1 to 9 of the skill in order, with the browser tool this session has and the tab
   visible. With no browser tool, follow the skill's "Without a browser tool" section: its driver plays
   the rows in an installed Chromium, and only without one is the playtest NOT PERFORMED.
6. Run the synthetic checks of the skill (`?selftest=1` and `node --test`) and label them synthetic.
7. Return the report in the skill's format. Do not fix a failed row here. If the user asks for a
   fix, make one change and run the same sequence on the same seed again.

## Verify

- The report names the URL, the seed and the tool that sent the input.
- Every row has an observed value, or "not run" with the reason.
- Real input, synthetic and not run are separate groups, and so is the script-driven fallback if used.
- No file in the project was changed by this run.

Report which of these you checked and which you could not.

## Common mistakes

- Fixing a failed row inside this action instead of reporting it.
- Reporting a self-test pass as the playtest.
- Running the sequence on a `?capture=` URL, where the touch buttons do not exist.
- Describing the expected value of a row that was not run.
