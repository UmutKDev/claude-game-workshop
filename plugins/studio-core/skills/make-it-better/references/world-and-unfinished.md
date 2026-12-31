# Places, and "it feels unfinished"

Two wishes that name no fault. "The level is boring" asks what there is to do in it. "It feels unfinished" and a general "better" ask for a
walk through the whole game with a list in hand.

## It feels unfinished

Play from the first screen to the end once, and once badly. Go through the list and note what is missing, with the place. Then take the three that
the player meets soonest and that cost least; they make the first round, whatever area they belong to.

| Look for | Missing when |
| --- | --- |
| A beginning | the game starts in the middle, or on a list of keys |
| A goal the player is told or shown | after half a minute a stranger does not know what to do |
| An end | nothing happens on a win; a loss freezes or reloads the page |
| Trying again | it takes more than one press, or something of the last run is left (`studio-core:restart-and-state-reset`) |
| An answer to what happens | hits, finds and losses without a pose or a sound (`feel-and-sound.md`) |
| Sound at all | silence |
| Real things in place of stand-ins | boxes, default colours, texts such as "New Label" |
| Edges that hold | the ground ends in nothing, things appear or vanish in view, a wall can be walked through |
| A place that is one | empty ground between the things that matter |
| Pause, and a way out | Escape does nothing |
| It runs evenly | it hitches at the same place each time (`perf-budget:benchmark-route`) |

Show the list to the user as it is: what is there and what is not. It is the most useful answer to a wish without an area, and it
gives them words for the next one.

## Places and levels

**Often the cause is elsewhere.** "Boring" may be a game with one thing to do. "I get lost" is often the light. "Empty" is often a
place that is too large for the speed of the figure.

**Look like this.** Walk it with the real controls and the real camera; flying through it in an editor does not count. Measure: seconds between two
things that happen, the longest stretch with nothing, how far ahead the next goal can be seen. Draw it from above and mark every
place where the player decides something.

| # | Step | The player notices | Missing when | Do |
| --- | --- | --- | --- | --- |
| 1 | Something to do here | a reason to be in this place | a room has no choice, no danger, no find | decide what the player does there before anything is built; or take the room out |
| 2 | The right size (metrics) | doors, jumps and rooms fit | the figure is lost in the hall or scrapes along the walls | rough shapes round the figure, then walk it. Passages 2 to 3 m wide for a figure of 1.8 m, 3 to 4.5 m when a camera hangs behind it; twice its width is the least that can be borne. Ceilings 3 to 4 m, with a camera behind 3.2 to 4.5 m |
| 3 | The way can be read | they turn the right way without an arrow | at a fork nothing draws the eye | light, a landmark, a colour that means "here"; the guiding light before the mood |
| 4 | Tension and rest | a rise, a breath, a rise | the same thing at the same distance all the way | group what happens, leave gaps on purpose, raise it towards the end |
| 5 | Places that differ | "the bridge", "the old mill" | screenshots of two places cannot be told apart | one large thing for each place, its own light and ground. Between neighbours four of these change: ground cover, main height, main shape, density, material, how far one sees, traces of use, what moves |
| 6 | Dressing (set dressing, art pass) | somebody lives here | 1 to 5 hold and the walk is still bare | the ground first: grass, leaves, patches of earth, thick at the foot of things and none on the path. Then groups of three to five small things that tell what happened, and quiet ground between them |

A layout is cheap to change while it is rough and dear after it is dressed. So a wish for a "more beautiful level" gets one question first: does the
way through it stay as it is? One team found that its rough version could not tell whether walking, looking and talking would carry
the game, and then built one small finished stretch instead.

## Goes on in

If the plugin is installed, load it, else name it as a suggestion: `level-building:level-building` for every row of this table, with a script that walks
the level; `gamedev:level-design` for layout and pace; `studio-core:playable-slice`
when there is nothing to do yet; `render-pipeline:procedural-worlds` for where rocks and trees stand;
`render-pipeline:atmosphere-depth` for distance; `studio-team:design-documents` for the plan of a level; the look of it all: `look.md`.

## How to check a row

Rows 1 and 4: the longest stretch without an event, in seconds, before and after. Row 3: somebody who does not know the level walks it; note
where they stop and look round. Row 2: every door, jump and passage once with the real figure. Row 5: two stills of each place, grey and small, shuffled; somebody who
does not know the game sorts them into pairs.

## Sources

[The Level Design Book](https://book.leveldesignbook.com/process/blockout) on rough shapes, sizes, walking before dressing and
the team that needed a finished stretch, its pages on
[light that leads](https://book.leveldesignbook.com/process/lighting) and on [dressing](https://book.leveldesignbook.com/process/env-art). The list
for "unfinished", rows 4 and 5, the number of things in a group and the order are this plugin's own. Sizes:
[Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/designer-01-project-setup-and-level-blockout-in-unreal-engine), half as much again in width for a camera behind the figure; the ceiling there is
calculated from the height the camera reaches.
