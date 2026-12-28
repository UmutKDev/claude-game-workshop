# Art bible template

Owner: `art-director`. File in the game project: `design/art-bible.md`. Limit: 120 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write.

Two rules shape this document. A layer is added alone and judged against the same frame, from plain
volumes first to finishing effects last; if `render-pipeline` is installed, take the stage order
from `render-pipeline:staged-scene-build`, and if it is not, name it as a suggestion and continue.
A reference is looked at, not shipped: a file that enters the project gets an entry in
`game-records/asset-ledger.json`, and this document only names the intended source and licence. Do
not guess a licence from a file name or a site's name; write `[open]` until the terms were read.

````markdown
# Art bible: <working title>

Owner: art-director · Scope: first playable slice · Reads: design/vision.md

## Readability first
What the player must always be able to see, whatever effect is on.

| Must be readable | Against what | How it is kept |
| --- | --- | --- |
| [assumed] <for example the player, the goal, the hazard, the path edge> | <background, fog, glow> | <value contrast, outline, silhouette> |

## Style statement
[assumed] <One sentence. Then three adjectives, each tied to something visible on screen.>

## Palette
| Role | Colour | Used on | Mark |
| --- | --- | --- | --- |
| Background | <hex> | <...> | [assumed] |
| Player | <hex> | <...> | [assumed] |
| Hazard | <hex> | <...> | [assumed] |
| Goal | <hex> | <...> | [assumed] |
| Interface | <hex> | <...> | [assumed] |

Colour is never the only cue: <the second cue, for example shape or motion>.

## Shape language
| Thing | Shape | Why it reads |
| --- | --- | --- |
| [assumed] Player | <...> | <...> |
| [assumed] Hazard | <...> | <...> |
| [assumed] Goal | <...> | <...> |

## Material rules
- [assumed] How surfaces differ: <roughness, metalness, pattern, or flat colour only>
- [assumed] What is never used: <...>

## Order of visual layers
One row per layer, in the order it is added. Each is added alone and compared on the same frame.

| # | Layer | The player notices | Stays readable when on |
| --- | --- | --- | --- |
| 1 | [assumed] Blockout in plain volumes | <whether the space can be read> | <...> |
| 2 | [assumed] <...> | <...> | <...> |

## References
| Reference | Shows | Source | Licence | Mark |
| --- | --- | --- | --- | --- |
| <name> | <palette, shape or material> | <address or file> | <as read from the source's terms> | [open] |

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
