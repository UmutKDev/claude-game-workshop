# Technical design document template

Owner: `technical-director`. File in the game project: `design/tdd.md`. Limit: 180 lines. The same
document is also called a software design document, or SDD.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write. Engine, version, platform and
target frame rate are never `[assumed]`: they are read from the project, said by the user, or `[open]`.

The budget per frame is 1000 divided by the target frame rate the user chose. The 16.7 ms and
33.3 ms in the source notes are example budgets for 60 and 30 FPS, not defaults. Commands in the
"Build and run" section are copied from project files, not written from memory.

````markdown
# Technical design document: <working title>

Owner: technical-director · Scope: first playable slice · Reads: design/vision.md, design/gdd.md

## Engine and version
| Item | Value | Read from | Mark |
| --- | --- | --- | --- |
| Engine or library | <name> | <project file> | [decided] |
| Version | <as written in the file> | <project file and lockfile> | [decided] |
| Platform and input device | <...> | <the user, or a build setting> | [open] |

## Architecture
| Module | One responsibility | Depends on |
| --- | --- | --- |
| [assumed] <name, with its file or folder> | <...> | <...> |

Entry point and main loop: [decided] <file>, or [open] <question>

## Data and save format
- [assumed] What is saved: <nothing in the slice, or the list>
- [assumed] Where and in which format: <...>, with a version field: <yes or no>

## Events, time and input
| Concern | The one owner | Rule |
| --- | --- | --- |
| Hit event | [assumed] <module that raises it> | one attack damages one target once; damage, sound, sparks and reaction subscribe to the same event |
| Time scale | [assumed] <module> | a freeze or slow motion ends on real time; restart and scene change reset it |
| Input | [assumed] <module that reads it> | existing controls are kept; what happens to a press during a freeze: <latest, all or drop> |
| Restart | [assumed] <module> | the state after a retry equals a fresh start |

A row that does not apply, for example a game with no hits, says "not applicable" and why.

## Performance budget
- [open] Target device, resolution and target frame rate: <the user's choice>
- Budget per frame: <1000 / target frame rate> ms, measured <how, on which route>

## Test strategy
| Kind | Covers | Runner or tool already in the project |
| --- | --- | --- |
| Automated | <rules that can be counted> | [decided] <read from <file>> or "none in the project" |
| Playtest with real input | <the loop from start to retry> | see design/test-plan.md |

## Build and run
- [decided] Run: `<command, read from <file>>`
- [decided] Build: `<command, read from <file>>`, or [open] <question>

## Risks
| Risk | Sign that it is happening | First response |
| --- | --- | --- |
| [assumed] <...> | <...> | <...> |

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
