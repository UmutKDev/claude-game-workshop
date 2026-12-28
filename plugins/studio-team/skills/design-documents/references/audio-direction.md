# Audio direction template

Owner: `audio-director`. File in the game project: `design/audio-direction.md`. Limit: 120 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write.

Three rules shape this document. The event names come from the "Events the game raises" table of
`design/gdd.md`, so a sound is bound to the same event as the damage or the result it belongs to.
Music and in-game effects are separate needs. A level is checked by measuring the game's own
output, never by copying the loudness of a source recording; if `game-audio` is installed,
`game-audio:loudness-measurement` holds the method, and if it is not, name it as a suggestion and
continue. A sound file that enters the project gets an entry in `game-records/asset-ledger.json`
with its licence, creator and attribution requirement; this document only names the intended source.

````markdown
# Audio direction: <working title>

Owner: audio-director · Scope: first playable slice · Reads: design/vision.md, design/gdd.md

## Sonic palette
[assumed] <One sentence. Then the materials and sources: for example metal, wood, synthetic; dry or
reverberant; close or distant.>

## Events mapped to sounds
One row per event of the GDD. An event with no sound says "silent" and why.

| Event | Sound | Layers | Plays without the event? | Mark |
| --- | --- | --- | --- | --- |
| <name from the GDD> | <what is heard> | <for example body, short accent, tail> | <no; a swing sound may play on a miss, a contact sound may not> | [assumed] |

## Ambience
- [assumed] <what is heard when nothing happens, or "none in the slice">

## Music needs
- [open] Does the slice need music at all?
- [assumed] If yes: <where it plays, loop length, how it starts and stops on retry>

## Sources and licences
| Sound | Intended source | Licence | Creator and attribution | Mark |
| --- | --- | --- | --- | --- |
| <name> | <site, pack, recording or synthesis> | <as read from the source's terms> | <...> | [open] |

## How loudness is checked
| Check | Method | Who or what does it |
| --- | --- | --- |
| Level of each sound against the others | [assumed] <the measurement and the tool already available, compared at close output levels> | <a measurement; an agent cannot hear> |
| The sound coincides with the contact | [assumed] <one pass following only the sound, one following only the screen> | <a person listening> |
| Nothing plays after a retry | [assumed] <...> | <...> |

Buses and volume options: [assumed] <for example effects, music; one slider each>

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
