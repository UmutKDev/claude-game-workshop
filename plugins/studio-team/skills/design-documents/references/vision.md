# Vision template

Owner: `game-director`. File in the game project: `design/vision.md`. Limit: 60 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write. Platform and genre are never
`[assumed]`.

A reader of this page can say in one breath what the player does, and can reject a feature that
serves no pillar. The four parts of the slice are the ones `studio-core:playable-slice` defines.

````markdown
# Vision: <working title>

Owner: game-director · Scope: first playable slice

## Player fantasy
[assumed] <One or two sentences: who the player is and what they get to do, in a player's words.>

## Pillars
Three, no more. A feature that serves none of them is cut or parked.

| # | Pillar | The player notices | A feature it rules out |
| --- | --- | --- | --- |
| 1 | [assumed] <name> | <what is seen, heard or felt> | <example> |
| 2 | [assumed] <name> | <...> | <...> |
| 3 | [assumed] <name> | <...> | <...> |

## Audience
- [open] Who plays it, and for how long in one sitting?
- [open] Platform and input device: <read from the project, said by the user, or asked>

## What the game is not
- [assumed] <a mode, a genre feature or a scope the game deliberately leaves out>
- [assumed] <...>

## First playable slice
| Part | Definition |
| --- | --- |
| One player action | [assumed] <the one thing the player does again and again> |
| One goal | [assumed] <the condition that ends a run as a success> |
| One fail condition | [assumed] <the condition that ends a run as a failure> |
| Fast retry | [assumed] <the one input that returns to the start> |

Done when: [assumed] <an observable result, for example "a run can be won, lost and retried three
times in a row with the listed controls">.

## Conflict rule
When two documents disagree, a pillar on this page decides. If no pillar covers it, the user decides.

## Open questions
1. [open] <the question whose answer changes this page the most>

## Next
<the role or specialist that acts next, and what it needs from this page>
````
