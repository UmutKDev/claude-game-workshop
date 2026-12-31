# Art bible template

Owner: `art-director`. File in the game project: `design/art-bible.md`. Limit: 120 lines. Also at most 1,200 words,
counted with `wc -w`: a line can hold a paragraph, and the page is read before every task.

Copy the block below, replace every `<...>` and keep the headings in this order. Every rule has a number, a **must** or
a **should**, and one mark: `[decided]` (the user said it or a project file shows it; name the source), `[assumed]`
(chosen to keep the slice moving) or `[open]` (a question). The marks in the block are placeholders. Delete a row the
game does not need. A number is never used again for another rule.

- The page holds rules only. What was captured, measured or judged, and why a value was tried, goes to `game-records/`.
- Write what a stranger can check on the screen. "Beautiful" and "cinematic" are not rules.
- Colours belong to the approved target image, not to a texture: light, fog and tone mapping change them. Measure them there
  with a tool. Without one, name the file that sets the colour, or say it in words, `[assumed]`; never estimate by eye.
- Numbers for value are L* from 0 (black) to 100 (white), as the frame script of `render-pipeline` prints them.
- A layer is added alone and judged against the same frame. If `render-pipeline` is installed, take the stage order from
  `render-pipeline:staged-scene-build`; if it is not, name it as a suggestion and continue.
- A reference is looked at, not shipped, and says what is taken from it and what is not. Never one game as the only
  source and never "in the style of" a living artist. Do not guess a licence; write `[open]` until the terms were read.

Until the user has chosen between looks in the running game (`look-options.md` in this folder), the look is `[assumed]`
and the version is 0.1. If the gamedev plugin is installed, `gamedev:create-game-assets` has the longer brief for a whole
family of assets; if it is not, name it as a suggestion.

````markdown
# Art bible: <working title>

Owner: art-director · Version 0.1, <date> · Scope: first playable slice · Reads: design/vision.md, design/gdd.md

Before you find, make, place or judge something visible, read the rules it touches. Answer with one of: **fits**; **does not
fit** (rule number, place, smallest repair); **the bible does not say** (propose one rule); **not looked at**.
When two rules disagree, the order is: what the player must read, <...>, theme and mood.

## Readability first
| Rule | Must be readable | Against what | Carried by | Rank |
| --- | --- | --- | --- | --- |
| R1 must | [assumed] <the player> | <ground, fog, glow> | <value, shape, colour or motion> | 1 |
| R2 must | [assumed] <the threat> | <...> | <...> | 2 |
| R3 must | [assumed] <the goal or the way> | <...> | <...> | 3 |

## Style statement
- S1 must [assumed] <One sentence that names what is seen.>
- S2 should [assumed] <Three adjectives, each tied to something visible and to a pillar.>

## Value and light
- V1 must [assumed] Darkest to lightest: <ground, scenery, threat, player, accent>. <The threat is darker or lighter than the ground it stands on, by about <n> L*.>
- V2 should [assumed] Camera and main light: <height and angle; where the light comes from as seen on the usual way>.

## Palette
Colour is never the only cue: <the second cue, for example shape or motion>.

| Rule | Role | Colour on screen | Used on |
| --- | --- | --- | --- |
| C1 must | [assumed] Player | <hex> | <...> |
| C2 must | [assumed] Threat | <hex> | <kept for this and nothing else> |
| C3 must | [assumed] Goal | <hex> | <...> |
| C4 should | [assumed] Background, interface | <hex, hex> | <...> |

## Shape and size
- F1 must [assumed] <Player, threat and goal differ as filled outlines: how.>
- F2 must [assumed] <Reference height in metres; character height in heads; one pixel, voxel or polygon size per role.>

## Surface and detail
- M1 must [assumed] <How surfaces differ: roughness, pattern, or flat colour only. What is never used.>
- M2 should [assumed] <Where fine detail may live, and what stays calm: the ground under the action first.>

## Regions
| Rule | Region | Light, fog or sky | How player and threat stay apart there |
| --- | --- | --- | --- |
| G1 should | [assumed] <...> | <...> | <...> |

## Settings that decide the look
- P1 must [assumed] <Texture filter, flat or smooth normals, tone mapping, shadows painted into textures or not: the value and the file it lives in.>

## Order of visual layers
| # | Layer | The player notices | Stays readable when on |
| --- | --- | --- | --- |
| 1 | [assumed] Blockout in plain volumes | <whether the space can be read> | <...> |
| 2 | [assumed] <...> | <...> | <...> |

## Target and near misses
| Frame | Shows | Mark |
| --- | --- | --- |
| <file of a real game moment with player, threat and interface> | the look the user approved on <date> | [open] |
| <file> | almost right, but <rule number>: <what is wrong> | [open] |

## Exceptions
- X1 [assumed] <What breaks a rule on purpose, and where. Do not report it.>

## References
| Reference | Taken from it | Not taken | Source, licence, read on |
| --- | --- | --- | --- |
| <name> | <palette, shape or material> | <...> | [open] <address or file; terms as read> |

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
