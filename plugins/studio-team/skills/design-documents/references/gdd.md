# Game design document template

Owner: `game-designer`. File in the game project: `design/gdd.md`. Limit: 180 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write. The genre is never `[assumed]`.

The core loop comes first and is complete before any other section is written. A starting value in
the tunables table is `[assumed]` until it was tried under the fixed test conditions; values are then
tuned one at a time, with one entry each in `game-records/iterations.md`
(`studio-core:one-variable-iteration`). The numbers in the source notes, such as a 60 ms hit stop,
are examples and never starting values taken on trust.

````markdown
# Game design document: <working title>

Owner: game-designer · Scope: first playable slice · Vision: design/vision.md

## Core loop
| Part | Rule | The player notices |
| --- | --- | --- |
| One player action | [assumed] <verb and what it does> | <...> |
| One goal | [assumed] <the condition that ends a run as a success> | <...> |
| One fail condition | [assumed] <the condition that ends a run as a failure> | <...> |
| Fast retry | [assumed] <the one input; what is reset> | <...> |

Loop in one line: <act> -> <result> -> <goal or fail> -> <retry>.
Controls the loop uses: [decided] <existing controls, read from <file>> | [open] <question>

## Mechanics
Only what the slice needs. One row per rule.

| Mechanic | Rule | The player notices | Test |
| --- | --- | --- | --- |
| [assumed] <name> | <when, what, how much> | <...> | <an observable check> |

## Events the game raises
Other documents subscribe to these names: sound, effects and tests use the same list.

| Event | Raised when | Carries |
| --- | --- | --- |
| [assumed] <for example goal-reached, run-failed, hit> | <the one place it is raised> | <data, for example contact point and direction> |

## Tunable values
| Value | Where it lives | Start | Range to try | The player notices | Mark |
| --- | --- | --- | --- | --- | --- |
| <name and unit> | <file or setting> | <number> | <low to high> | <...> | [assumed] |

## Deliberately left for later
| Item | Why it waits | The pillar it would serve |
| --- | --- | --- |
| <feature> | <not needed for one loop> | <pillar number> |

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
