# Test plan template

Owner: `qa-lead`. File in the game project: `design/test-plan.md`. Limit: 120 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write.

This document says what will be checked and what counts as proof. It holds no result: a result goes
into the `Check` and `Result` lines of an entry in `game-records/iterations.md`, in the format
`studio-core:one-variable-iteration` defines. A target frame rate appears in the exit criteria only
when the user chose one. A runner or tool is named only when the project already has it. The three
hit cases in the test table are the ones the source notes give for melee combat; delete the rows
for a game with no hits.

````markdown
# Test plan: <working title>

Owner: qa-lead · Scope: first playable slice · Reads: design/gdd.md, design/tdd.md

## What "works" means
One row per feature of the GDD.

| Feature | Works means | Checked by | Mark |
| --- | --- | --- | --- |
| <the player action> | <an observable result with the listed controls> | <automated test, real-input playtest, or read in code> | [assumed] |
| Goal | <reaching it shows a clear result> | <...> | [assumed] |
| Fail condition | <it can be triggered on purpose and ends the run> | <...> | [assumed] |
| Retry | <one input; the state equals a fresh start> | <...> | [assumed] |

## Test tables
| Case | Steps | Expected |
| --- | --- | --- |
| [assumed] Retry three times in a row | <...> | no value carries over: score, timers, speed, time scale |
| [assumed] One swing held inside the target | <...> | damage is applied once |
| [assumed] Two separate swings | <...> | damage is applied twice |
| [assumed] A miss | <...> | no damage and no contact sound |

## Playtest protocol
Real input means a key, button or touch event the game receives as a player's. A call into game
code is synthetic and is reported apart.

1. [assumed] Start the build: <command, as in design/tdd.md>
2. [assumed] Play the route (design/levels.md if it exists, otherwise the slice from start to goal) with the listed controls.
3. [assumed] Fail on purpose, then retry with one input.
4. [assumed] After the retry check: <score, control state, errors in the log or console>
5. [assumed] Who or what plays: <a person, or a tool the project already has>

## Exit criteria
The slice is done when all of these were observed, not when they are expected from the code.
- [assumed] A run can be won, lost and retried <n> times in a row.
- [assumed] Every control that worked before still works.
- [open] Frame time on <device> at <resolution> stays within the budget of <target frame rate>.

## Evidence rules
- A check counts when it leaves a trace: the command and its output, a capture, a log entry.
- Evidence older than the last edit of the files it covers does not count.
- Report three lists apart: ran with real input, ran synthetically or read in code, not run.
- "Feels better" is confirmed only as far as its observable part is: a count, a capture, a measurement.

## Open questions
1. [open] <the question whose answer changes this plan the most>

## Next
<the role or specialist that acts next, and what it needs from this plan>
````
