---
name: verification-report
description: >-
  Writes the closing report of a game change in three parts: files changed, checks actually run with
  what they showed, and what could not be run or measured. Use when finishing an edit to game code,
  scenes or assets, when the Stop check asks for a report, or before saying something works. Not for
  auditing an existing report (the evidence-auditor agent).
---

# Verification report

Every game change ends with the same three-part report, written in the user's language. A check that
was not run is never described as passed, and a playtest that was not performed is never claimed.

Source notes: the document's usage rules (report the tests really run and the checks not yet tried
separately) and its first and second example tasks; post 14, whose limits note says an edited video
cannot confirm that the game stops for 60 ms.

## The three parts

| Part | Contains | Never contains |
| --- | --- | --- |
| 1. Files changed | each edited file with one line on what changed | files that were only read |
| 2. Checks run | the command or action performed in this session and what it showed: counts, numbers, pass or fail | checks that were planned, assumed, or run before the last edit |
| 3. Not run or not measured | each skipped check, why, and how the user can run it | nothing; this part is always present |

## How the Stop check uses this

The studio-core Stop hook asks for exactly this report. What it does:

- It acts only in a game project (an engine in the project root or one folder below it, or a
  `game-records/` folder), and only after game source files inside the project were edited. A scratch
  script outside the project does not count.
- It looks at the final reply for wording that separates run from unrun checks. "Nothing was run"
  passes as easily as "12 tests passed". It also recognises Turkish wording for the same reports. If
  no such wording is found it blocks the stop once for that batch of edits and asks for the three
  parts.
- Its message lists the last check commands it saw in this session (test, lint, playtest and
  measurement commands, `--headless` and `--check` runs), or says that none was seen.
- Edits made while you write the report it asked for are not asked about a second time.
- It recognises wording, not truth. A reply that says "tested" when nothing ran passes the hook and
  breaks this skill. The rule here is stricter than the hook.
- The user can turn it off with the plugin setting `evidence_gate`.

## Examples

Good. Commands and counts are illustrative.

```text
Files changed
- player/sword.gd: damage now goes through one hit event per swing.

Checks run
- Ran `godot --headless -s addons/gut/gut_cmdln.gd`: 12 passed, 0 failed. New case: one swing with the
  target inside the hitbox for 6 frames gives 1 damage event.
- Ran the miss case in the same suite: 0 damage events, no contact sound call.

Not run or not measured
- No playtest with real input: the editor cannot be driven from this session. To check, swing once at
  the dummy and watch the health value drop once.
- Frame time was not measured.
```

Bad.

```text
Done! The sword now feels great and hits register correctly. Tested and working.
```

It names no file. "Tested" names no command and no result. "Feels great" claims a playtest that did
not happen. Nothing is listed as unchecked. The word "tested" would still satisfy the hook, which is
why the hook is not the standard.

## Do this

1. List the files you edited in this session. In a git repository confirm with `git status --short`.
2. Take every claim you are about to make (works, fixed, faster, feels better). Find the check that
   supports it. With no check, move the claim to part 3 or reword it as an expectation.
3. Write part 2 only from tool results that exist in this session: a test command with its counts, a
   playtest with the inputs given and the state seen, a measurement with its conditions (device,
   resolution, route, seed).
4. Write part 3. Typical entries: no playtest because the game could not be launched or driven from
   here; not measured on the target device; sound not heard; the editor was not available; the frame
   was not looked at.
5. Use plain verbs so the report cannot be misread: "ran", "measured", "tested", "could not run", "not
   measured". In another language use its plain past-tense verbs in the same way; the Stop hook also
   recognises Turkish ones.
6. Reading code is not running it. "I read the hit handler and expect one damage event" belongs in
   part 3, worded as an expectation.
7. If nothing was run, say so in one sentence. That is a valid report.
8. With no access to project files or to a way of running the game, list the missing information and
   give a test plan the user can carry out: steps, inputs, expected counts.

## Verify

- The report has three parts, in order, and part 3 is present.
- Every entry in part 2 matches a command or action visible in this session's tool results.
- Every number carries its conditions.
- No sentence outside part 3 uses "should", "expected" or "probably" for a result.
- The report is in the language the user writes in.

State which of these you checked before sending the report.

## Common mistakes

- Writing "works" for "should work".
- Reporting a test run that happened before the last edit.
- Claiming a playtest after reading code or after one screenshot. A screenshot shows one frame.
- Presenting a scripted or automated input run as a human playtest. Say that it was automated, also for a verdict of
  `studio-core:playtest-with-autopilot`.
- Frame-time numbers without device, resolution, route and seed.
- Dropping part 3 because it is longer than part 2.
