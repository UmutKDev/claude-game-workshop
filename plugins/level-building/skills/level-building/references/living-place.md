# A place that looks lived in

Worlds made by code or by beginners look empty or like a toy box although nothing in them is wrong. Go down the table and mend the first row that is true. The order is
this plugin's own judgement; only the first row was tried, in a small test described below.

| # | The player sees | Cure | How to see it |
| --- | --- | --- | --- |
| 1 | a bare ground, as if painted | short grass, leaves, patches of earth: thick at the edge of the path and at the foot of things, none on the path | the lower half of a still is one flat colour |
| 2 | nowhere to look | one large thing that differs from all around it in height, shape or angle; something near that overlaps it, something pale far behind | shrink a still to 160 pixels: can a stranger name the place? |
| 3 | things dropped from the sky | sink them, tilt them to the slope, put two to five smaller things at their foot | `level-check.mjs` lists gaps and edges in the air |
| 4 | the same thickness everywhere | an even spread times a map of density, with clearings on purpose | the share of squares of 20 m that are empty |
| 5 | decoration without a cause | choose the kind by slope, water, path and wall | one line "why here" for each kind |
| 6 | nobody lives here | one event for each place, in three things: before, what happened, after. Wear where feet and hands pass | ask a stranger what happened here |
| 7 | nothing answers | grass that bends, birds that fly up at 5 m, a door that opens, cloth in the wind | a clip of ten seconds |

**The small test.** The same 90 trees, 120 bushes and 120 stones were drawn from the same camera: spread evenly, at random, in groves, and in groves with the small things at the foot of the large. Three
AI readers who did not know which was which put both pictures with a covered ground first, clearly. On the rule of spreading they did not agree at eye level. A study with 71 people points the same way for trees:
density mattered more than the algorithm, and clusters looked more real only from the air. In a view from above, row 4 comes before row 1. Covered ground was not tried on people, nor in a moving picture. Grass
costs frames: measure it (`perf-budget:benchmark-route`, if installed).

## Woods

- **Spacing and density are two tools.** A least distance for each kind keeps trunks apart so that nobody gets stuck. A slow noise, with features some twenty times as wide as that distance, decides where the wood is thick and
  where there is none. Horizon Zero Dawn does both in one step. Where they go in code: `render-pipeline:procedural-worlds`, if installed.
- **Young plants, bushes and flowers stand in clumps of one kind.** Old trees of a closed wood stand somewhere between random and regular: do not clump trunks by force.
- **An edge has bands:** grass, bushes, low trees, then the wood, with bays. A guide for real woods asks for 3, 5 and 10 m at least; 2, 2 and 4 m suit a small map (own judgement). A wall of trunks behind a lawn is what makes it a toy.
- Inside a wood trunks count, not crowns. Add stumps and fallen logs, and cover nearly the whole floor.
- Large things first, small ones round them, and keep the way, the doors and the view to the landmark free from the beginning.

## Rock, water, ruins

- A cliff has one tilt; its pieces turn only about that axis, plus a few degrees. Free turning is for stones that fell, and they lie below the cliff, the larger ones [farther down](https://en.wikipedia.org/wiki/Scree). The tilt is own judgement.
- A river is steep and deep on the outer side of a bend and flat with gravel on the inner one. It never climbs, and branches join it downhill.
- A ruin loses its roof first, then the tops of its walls. Gables and chimneys without support fall. Rubble lies at the foot of the gap it came from, grass grows on wall tops.

## Rooms and streets

- Say it in relations and let code find the position: the back of the sofa to the wall, two to six chairs for a table, free space in front of what opens.
- What stands in a home is there for somebody: name the person before the furniture. A text that explains what the room shows already can go.
- Every light has a source: a window, a lamp, a fire, a hole.
- A lane is as wide as its houses are high, up to one and a half times. An ordinary street is one and a half to three times as wide, a square four to five. In the best streets a new house begins every 6.6 m or sooner.
  Vary width, height and roof before colour.

## The end of the world

- Behind the level stand two or three rows of simple hills or roofs, each paler, one of them repeating a shape of the level.
- The sides of a valley are steeper than what the figure climbs, the whole way round. The border is a mix: cliff, water, thicket, houses, a broken bridge, in a jagged line. Wherever only a collider stops the player, a visible reason stands within a metre (own judgement).
- Where one can climb, the height of a wall is a statement. A level design director at Ubisoft Toronto finds that walls of 3 m look climbable, 5 m do not, and 4 m confuse.
  One and a half to twice the figure's height suits a room seen through its eyes, is low with a camera behind, and is wrong for the end of the world (own judgement).

## Places that differ

Between neighbours at least four of these eight change (the four are own judgement): ground cover, main height, main shape, density, stone or building material, how far one can see, traces of use, what moves. One or two plants
may cross the border.

**Test:** two stills of each place, grey, 160 pixels wide, shuffled. Somebody who does not know the game sorts them into pairs. Two places that are mixed up are one place. The check says when two places share most of their kinds of
things (`place` in the level file).

A season has to change where one can go: a frozen lake opens an island, a dry river a road. White paint alone is the same map.

## Not supported

- "Even spacing looks like an orchard": in a study with 107 people, who saw city lots from above, a layout with even spacing could not be told from a real one, rows of trees could. Used alone it still has no clearings.
- "More things look more real": with the same model behind it, no clear difference was found between a room with 54 things and one with 71, in a study too small to show a small one.
- Fixed shares of large, medium and small; feelings caused by round or pointed shapes; lines that lead the eye. Professionals disagree, and we found no measurement.

## Sources

[71 people on spreading plants](https://www.mdpi.com/2073-431X/9/1/20/htm), [107 people on layouts](https://www.cs.purdue.edu/homes/bbenes/papers/Niese22ToG.pdf), [Horizon Zero Dawn](https://www.guerrilla-games.com/media/News/Files/GDC2017_VanMuijden_GPUBasedProceduralPlacementInHorizonZeroDawn.pdf),
[real edges of woods](https://cdn.bio-austria.at/app/uploads/2023/11/waldraender.pdf), [a forest for a game](https://www.gamedeveloper.com/art/art-tips-for-building-forests), [streams](https://content.ces.ncsu.edu/natural-stream-processes),
[ruins](https://www.buildingsofireland.ie/app/uploads/2019/10/Ruins-The-Conservation-and-Repair-of-Masonary-Ruins-2010.pdf), [homes as constraints](https://arxiv.org/html/2406.11824), [rooms made by models](https://arxiv.org/html/2602.09153v1),
[streets](https://people.utm.my/lylai/wp-content/uploads/sites/630/2017/05/Urban-Design-Compendium-1.89.pdf), [the height of walls](https://www.pcgamer.com/uk/how-level-designers-make-us-feel-smart), [events in things](https://slidetodoc.com/level-design-workshop-what-happened-here-environmental-storytelling/),
[seasons](https://www.redbull.com/us-en/forza-horizon-4-interview). Hills behind the level and the answers of row 7 are this plugin's own.
