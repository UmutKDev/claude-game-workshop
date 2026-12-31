# Narrative template

Owner: `narrative-designer`. File in the game project: `design/narrative.md`. Limit: 60 lines.

This document exists only when the game has a story. Whether it has one is the user's decision or
is shown by the project (dialogue files, named characters, written scenes). If the answer is no,
write no file and say so. If nobody knows, that is the one question to ask before writing.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write.

The slice shows one beat of the story, through the cheapest channel that carries it. The story
never interrupts the core loop of `design/gdd.md`: a retry does not replay text the player has
already read. The setting and the genre are never `[assumed]`. A scene that takes the controls is the dearest channel: it is
listed with its reason, and the skill `cutscenes:cutscene-contract` holds how it is planned and built.

````markdown
# Narrative: <working title>

Owner: narrative-designer · Scope: first playable slice · Reads: design/vision.md, design/gdd.md
Story: [decided] yes, because <the user's words, or the project file that shows it>

## Premise
[assumed] <Two sentences: who wants what, and what stands in the way.>

## Characters
Only those the slice shows.

| Name | Wants | How the player meets them |
| --- | --- | --- |
| [assumed] <name> | <...> | <seen, heard, read about, or played> |

## How the story reaches the player
| Channel | Used in the slice | What it needs built |
| --- | --- | --- |
| Environment (what the level shows) | [assumed] <yes or no> | <props, placement> |
| Text on screen | [assumed] <yes or no> | <a text box, a font, a language> |
| Dialogue | [assumed] <yes or no> | <a dialogue system; voice or text> |
| A scene that takes the controls | [assumed] <yes or no> | <the scenes below> |

## Scenes that take the controls
<When the row above says no: write "none" and drop the rest of this part.> How many the project can afford: [open] <the user's number>

| Moment | What the player knows afterwards | Why no other channel carries it | Form | Cut when time runs out |
| --- | --- | --- | --- | --- |
| [assumed] <opening> | <one sentence> | <reason> | <panels, held shots, directed scene> | <first, or last> |

## The one beat in the slice
- [assumed] What the player learns: <...>
- [assumed] Where in the loop it happens, and how a retry treats it: <shown once, skippable, or silent>

## Text rules
- [assumed] Voice and line length: <for example second person, at most two short lines at a time>
- [open] Languages: <one language for the slice, or the user's list>

## Later
| Story element | Why it waits |
| --- | --- |
| <arc, character or ending> | <not needed for one beat> |

## Open questions
1. [open] <the question whose answer changes this page the most>

## Next
<the role or specialist that acts next, and what it needs from this page>
````
