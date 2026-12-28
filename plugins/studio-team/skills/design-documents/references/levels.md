# Level plan template

Owner: `level-designer`. File in the game project: `design/levels.md`. Limit: 120 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write.

The level is planned in plain volumes before any model, material or effect, and one level is enough
for the slice. Sizes and speeds come from the tunables table of `design/gdd.md`; do not restate a
value here, name its row. The test route is written so that anyone can repeat it. Its fixed
conditions belong in `game-records/baseline.json` (`scene`, `start`, `camera`, `seed`, `route`,
`route_steps`), which `studio-core:one-variable-iteration` defines: this document describes the
route, and the baseline records it once the user confirms the values.

````markdown
# Level plan: <level name>

Owner: level-designer · Scope: first playable slice · Reads: design/vision.md, design/gdd.md

## Purpose
[assumed] <What this level lets the player do once from start to goal, in one sentence.>

## Blockout plan
Plain volumes only. One row per beat, in the order the player meets them.

| # | Beat | The player does | Volumes | Must be visible before the decision |
| --- | --- | --- | --- | --- |
| 1 | [assumed] Start | <first input> | <ground, start marker> | <where to go> |
| 2 | [assumed] Teach | <the action once, with no risk> | <...> | <...> |
| 3 | [assumed] Test | <the action where failing is possible> | <...> | <the hazard and the way past it> |
| 4 | [assumed] Goal | <reach or finish> | <goal marker> | <the goal, from the last decision point> |

Scale: [assumed] <player size, widths and gaps, as GDD tunable rows>

## Readability goals
| Thing to read | From where | Check |
| --- | --- | --- |
| [assumed] <the next turn, the hazard, the goal> | <camera position or distance> | <visible before the point where the player must decide> |

Camera: [decided] <existing camera, read from <file>> | [open] <question>

## Repeatable test route
| Item | Value | Mark |
| --- | --- | --- |
| Scene or entry file | <project path> | [decided] |
| Start position and heading | <...> | [assumed] |
| Steps | <inputs, landmarks and duration, in order> | [assumed] |
| Seed of anything random | <value, or "not seeded"> | [open] |
| Fail on purpose at | <where and how> | [assumed] |
| Expected length of one run | <...> | [assumed] |

## Later levels
| Level | What it would add |
| --- | --- |
| <name> | <one line> |

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
