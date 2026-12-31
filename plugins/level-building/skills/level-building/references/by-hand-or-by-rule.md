# By hand or by rule

## Which one

| Situation | Way | Who did it |
| --- | --- | --- |
| Few places, each seen once or twice | by hand | the makers of Into the Breach judged that drawing a hundred small maps would be far cheaper than a generator |
| The same rooms, another order each time | rooms by hand, order by script | Dead Cells, Enter the Gungeon, Spelunky |
| Ground, wood, filler over a large area | by rule, round what was placed by hand | Horizon Zero Dawn |
| Making worlds is the game | all by rule | Minecraft, Unexplored: about 5,000 rules in each of its two generators |

We found no source that compares hours. Up to about twenty places, seen once, by hand is the default here (own judgement).

**The cheap third way:** let the generator make 200 results, look at small pictures of them and keep the best 20. A maker of Spore's planets kept a list of good seeds because that was quicker than mending the rule.

## When a rule makes it

- **Different seeds, different places?** That two maps differ in a number does not mean that a player sees it. Give each seed two or three large choices (palette, main shape, one rare thing) and few small ones. Print small pictures of 20 seeds: can each be
  described in another sentence?
- **Rooms:** begin with a ring from the entrance to the goal and give its two halves a meaning: short and dangerous, long and safe, a key and its lock. Brogue opens a door wherever the two sides of a wall are more than 20 steps apart on foot.
- **Land:** large shape by hand or formula; bend it with a second noise; ridges; erosion; then cut in the road and flatten the ground under houses; look last at where one can walk. Erosion with the same settings raised the walkable share of a coarse grid
  from 70 to 89 percent and lowered it on a fine one from 66 to 62. A road takes the cheapest way over the slope: a search over the four nearest neighbours climbs straight up, over eight it begins to bend, and the paper asks for more than eight and a cost for turning.
- **Clear plants after the houses are placed,** and try every door: blocked doors and floating leaves were long the usual faults in a yearly contest of generated villages.
- **Tiles that must fit** (wave function collapse): good for walls, roofs and coasts, blind for entrance, way and climax. When some attempts fail, the grid is too large, a tile is missing or the order of cells is at fault: filling row by row instead of the cell
  with the fewest choices raised the middle rate of success from 14 to 100 percent at 24 x 24 in a trial with 12 sets of tiles, though one set never worked. Fix the entrance and the goal first, and expect it to fail more often then.
- **Mend what is near and cheap** (a door, a tree in the way), throw away what is wrong as a whole (too short, no ring). Cap the attempts and keep one map made by hand for the end of them.
- **A seed for each part.** Work it out from the seed of the world, a name and the coordinates, never from the order in which one walks there. In a browser `Math.sin` and `Math.exp` may differ in the last digit: if two machines have to agree, decide with whole numbers or send the
  finished map.

Rooms, noise, tiles and seeds in code: `gamedev:procedural-gen`, if installed; spreading plants `render-pipeline:procedural-worlds`, if installed. Every result goes through `level-check.mjs`; a sweep over many seeds says how often it fails.

## One owner for the file

The user will want to move a tree. That holds only if one side owns the file.

| Step | Rule |
| --- | --- |
| 1 | The script writes the first version **once** |
| 2 | From then on the file belongs to the user. Things have ids that stay |
| 3 | A later change edits ids. It never writes the whole file again |
| 4 | Compare the file before and after each change and name everything that moved. In one test a third of the successful repairs by AI agents had also changed something nobody asked for |
| 5 | A thing with `"locked": true` in the file is not touched |

| The user moves things in | For | An agent writes it as | Watch out |
| --- | --- | --- | --- |
| [Tiled](https://www.mapeditor.org) 1.12 | 2D | text (JSON) | Phaser needs the tile set inside the map |
| [LDtk](https://ldtk.io) 1.5.3 | 2D | text, but tiles set by rules are stored as results: delete `autoLayerTiles` of a changed layer, then open and save | no release since January 2024 |
| the engine's own editor | 3D | through its scripts | save and close the scene first, or one side overwrites the other. In Godot's `GridMap` a cell stores the number of a piece: a piece added in the middle of the file turns walls into doors |
| [TrenchBroom](https://trenchbroom.github.io) 2026.2 | rooms of blocks | text; let it write boxes along the axes only | FuncGodot, the add-on that brings its maps into Godot, deletes everything under its map node when it builds, also what was added by hand |
| Blender | free forms | through Python | it has to be learned |
| a file of the game's own | anything | text | needs a small edit mode in the game, or the user can only edit numbers |

## Sources

[Into the Breach](https://www.gamedeveloper.com/design/reimagining-failure-in-strategy-game-design-in-i-into-the-breach-i-), [Dead Cells](https://deepnight.net/tutorial/the-level-design-of-dead-cells-a-hybrid-approach/),
[Enter the Gungeon](https://www.boristhebrave.com/2019/07/28/dungeon-generation-in-enter-the-gungeon), [Unexplored](https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/), [Spore](https://www.gamedeveloper.com/design/practical-procedural-generation-for-everyone-),
[Brogue](https://raw.githubusercontent.com/tmewett/BrogueCE/master/src/brogue/Architect.c), [large choices](https://www.boristhebrave.com/2026/07/05/oatmeal-spice/), [roads](https://perso.liris.cnrs.fr/egalin/Articles/2010-roads.pdf), [villages](https://ar5iv.labs.arxiv.org/html/2108.02955),
[why tiles fail](https://paulmerrell.org/wp-content/uploads/2021/07/comparison.pdf), [repairs that change more](https://arxiv.org/html/2609.36777), [GridMap](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/modules/gridmap/grid_map.h). The trials with erosion and tiles were run for this page on made-up data. Editors were read about, not run.
