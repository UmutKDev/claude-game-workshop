# UX template

Owner: `ux-designer`. File in the game project: `design/ux.md`. Limit: 120 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write. The platform and the input
device are never `[assumed]`.

In an existing project the control map is read from the input code or the input settings and kept
as it is: a row read from a file is `[decided]`, and a change to an existing binding is a question
for the user, never an edit. Feedback names the events of `design/gdd.md`. An effect that can cost
the player control or comfort, such as camera shake, has an option to turn it off, and the event
must still read with it off. The rows of the settings other than camera shake are general practice,
not from the source notes: keep the ones this slice can honour and delete the rest. A first value is
chosen as if nobody will open the menu, and its reason stands beside it. If the `game-interface` plugin is
installed, `game-interface:screens-and-settings` has a set for each kind of game and
`game-interface:play-display` the rules for hints and warnings; if it is not, name it as a suggestion.

````markdown
# UX: <working title>

Owner: ux-designer · Scope: first playable slice · Reads: design/vision.md, design/gdd.md

## Control map
Input device: [open] <keyboard, gamepad or touch: named by the user, or read from <file>>
Screens it is seen on: [open] <monitor, television, handheld, phone, the frame of a portal>
Languages: [open] <the ones planned; the font has the letters of each>

| Action | Input | Read from | Mark |
| --- | --- | --- | --- |
| <the one player action> | <key, button or touch> | <file and line, or "new"> | [decided] |
| Retry | <one input> | <...> | [assumed] |
| Pause | <...> | <...> | [assumed] |

## HUD
Only what the player needs to make the next decision.

| Element | Shows | Where | Hidden when |
| --- | --- | --- | --- |
| [assumed] <for example progress to the goal> | <...> | <corner or edge> | <...> |

## Hints and notices
One function shows them, one after the other, never over the middle.

| What it says | Comes when | Goes when | Second sense |
| --- | --- | --- | --- |
| [assumed] <the one action> | <the first time it is needed> | <the player has done it> | <sound, or none: it is no danger> |

## Menus and flow
[assumed] <start> -> <play> -> <goal or fail screen> -> <retry in one input> -> <play>
- [assumed] First start: <presses until the figure moves, 0 or 1>; later starts: <Continue first>
- [assumed] Pause: <opens in every state; what stops, sound and timers included; what the menu offers>
- [assumed] Look: <main colour, lettering, mark of the chosen entry, and where in this world each comes from>
- [assumed] Fail and goal screens: <what is shown, and that retry needs one input>

## Feedback
One row per event of the GDD.

| Event | Seen | Heard | Still reads with shake off |
| --- | --- | --- | --- |
| <name from the GDD> | [assumed] <flash, pose, number> | <see design/audio-direction.md> | <yes, because <...>> |

## Settings
Kept apart from the save, written when they change, applied at once.

| Option | First value, and why | What it changes | Mark |
| --- | --- | --- | --- |
| Camera shake | on | 0 to 100 percent, 0 removes it; the event still reads | [assumed] |
| Camera bob, motion blur, widening with speed | off, off, small | each goes to zero | [assumed] |
| Camera speed, sideways and up; inverting, each axis | <value>; off | at least half to one and a half times | [assumed] |
| The camera turning by itself | <on for a stick, off for a mouse> | on and off, wait, speed | [assumed] |
| Less movement | the system's wish | sets shake, bob, blur and widening to zero | [assumed] |
| Volume: all, music, effects | <...> | <each reaches silence> | [assumed] |
| Colour is not the only cue | always | <shape or motion as the second cue> | [assumed] |
| Text size | <...> | <...> | [assumed] |
| Subtitles, when anyone speaks | on, or offered before the first scene | <size, background> | [assumed] |
| Leaving a scene, when the game has one | always | <the input>; pause is another input and works there too | [assumed] |
| Rebinding | <...> | <...> | [open] |

## Later
| Screen or option | Why it waits |
| --- | --- |
| <tutorial, further languages, more options> | <not needed for one loop> |

## Open questions
1. [open] <the question whose answer changes this document the most>

## Next
<the role or specialist that acts next, and what it needs from this document>
````
