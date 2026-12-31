# Factory and automation

The player builds a line that does a job by itself, sees where it stalls and removes that bottleneck, which moves it somewhere else. It stays
good because the machine is the player's own and keeps running.

**Ask once:** enemies or time pressure, or only building in peace? Without an answer: no enemies, buildings cost little or nothing, and raw
materials never run out, as in shapez.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Pure factory | No enemies, free buildings, endless raw materials; only shape and speed count. The cheapest open kind to build | shapez, shapez 2 |
| Factory with danger | Raw materials run out, research brings new machines, enemies react to growth | Factorio, Mindustry |
| Factory in first person | The player walks through it; height and looks matter, speeds are given per minute | Satisfactory |
| Closed machine puzzle | A small board with fixed input and output, scored by speed, cost and size | Opus Magnum, Infinifactory, SpaceChem |

## The first version

- **Has:** a flat map of cells with one raw material; a miner, a belt, a machine that turns A into B, a delivery point; pieces that visibly queue when
  something is full; a goal of 10 raw pieces, the first of which arrives within half a minute, then 20 of B, then 30 of a piece whose machine needs
  two inputs; free removal of everything.
- **Leaves out:** power, liquids, enemies, trains, robots, a research tree, blueprints, an endless map, wires, several players.
- **Is good when:** a tester who has met a goal with one line builds a second, better one without being asked.
- **The whole small game:** three raw materials, about ten machines, six or eight goals of which each brings a new machine and adds a visible part to
  one large thing beside the delivery point, such as a rocket; splitting and crossing of belts, one pressure such as power, figures for each minute,
  saving; half an hour until everything was built, with the first four goals in about five minutes.

## Order of building

It can be played after step 3; the first version ends with step 4. **Danger** comes after step 8: ways, balance and defence take time from the
factory. An attack is seen on the map half a minute ahead and breaks machines at the edge, never the whole factory (own judgement). **First person**
begins with cells on a flat floor. A **closed puzzle** takes 1 to 6, then many small boards with a score, not 7, 8 and 10.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Building with a direction (grid, rotation) | One pull lays a row of belts, corners turn by themselves, removing gives everything back | A belt with two corners takes more than one pull for each straight piece, or a cell has to be turned by hand afterwards | Store cell, type and direction as data. While dragging, take the direction from the movement. Arrows in the preview show where things go in and out. A refused place says why, beside the pointer |
| 2 | A clock with equal steps (tick) | The factory makes the same on a slow and a fast computer | Two copies of one factory run 10 minutes, at 30 and at 144 frames a second: the delivered numbers differ, even by one piece | Run the factory in fixed steps apart from drawing, and draw pieces between two steps. Whole-number timers. Update in a fixed order, never in the order of a hash table |
| 3 | Source, belt, delivery point, first goal (back-pressure) | Pieces leave the ground, ride to the goal and a counter climbs; at a closed end they queue and start again without a jump | Close a belt, wait, open it: pieces overlap or vanish. Or a tester who is told nothing does not know after 10 seconds what to deliver | Pieces are numbers in the data of the belt, never objects in the scene, or step 10 becomes a rewrite. First find which pieces cannot move, then move all others together, so that a full ring turns |
| 4 | Machine with a recipe (input and output store) | A machine works, waits for material or is full, and one sees which of the three | Take away one input, then block the output: both look the same, or the machine swallows material without limit | Recipe as data: what goes in, what comes out, seconds. Take in material for about two runs of the recipe, no more. Consume and produce in the same step. Save cells, pieces and timers from here on. After the last goal the game says so and runs on; one key starts a new map |
| 5 | Split, join, cross (splitter, merger, bridge) | One belt feeds two machines equally, and lines can cross | 1,000 pieces into a splitter with two free exits do not come out as 500 and 500, or one blocked exit stops the other too | Change the exit with every piece and skip a full one. When joining, change which side goes first. Add a bridge or tunnel now: without crossings a flat map becomes a knot |
| 6 | Speeds that invite counting (ratios, throughput) | One belt feeds a round number of machines, and each machine tells its pieces per minute | One of the first three recipes has no ratio one can count in the head (up to about 8 machines for a belt, or 3 to 2 between two kinds of machine), or a machine does not show its speed | Define the speed of a machine as a fraction of a belt. Show measured and possible speed side by side. Crooked ratios may come later, they are part of the fun |
| 7 | One thing that presses back, and new machines (unlocks) | A longer belt is no longer always the answer; a delivery brings a machine that is needed soon | The last three goals were all met by making the same line longer | Choose one: power that sags under load, scarce room, or fields far away. It begins after the fourth goal, not while building is still new. Goals are data: piece, amount, reward. Each reward is needed for one of the next two goals |
| 8 | Goals per second, faster machines (tiers) | A small line that would finish some day is no longer enough | Left alone for an hour, the first factory meets the next three goals by itself | Change from amounts to a speed once the basics are known. Upgrades are paid with goods of earlier lines, so that old lines keep their use |
| 9 | Copying what works (blueprints) | A good block is selected once and set down ten times | A tester who needs a block of 12 buildings five times places each building by hand | Keep a selection as cells relative to its corner, turn it as a whole, place what fits. Give it after two or three times by hand, not hours later |
| 10 | Room for growth (sleeping machines, belt runs) | Ten times the factory without stutter | With 5,000 machines and 20,000 pieces, set up by a script, one step takes more than half of its length | Measure first. Waiting machines leave the update list until something arrives. Join straight belts into one run that stores gaps instead of positions. Draw pieces as copies of one picture or model |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Belt, seen from above | 2 pieces a second at the start | shapez, code read |
| Miner and first way, seen from above | one miner gives 1 piece a second, a piece rides 2 cells a second, the first ore lies about 6 cells from the delivery point | own judgement |
| Belt, by tier | 15, 30, 45, 60 pieces a second; 8 pieces on a cell; 60 steps a second | Factorio, measured by players for its wiki |
| Belt, in first person | 60, 120, 270, 480, 780, 1,200 pieces a minute | Satisfactory, wiki of its players |
| Machine as a share of a belt | turn 1/1, cut 1/4, mix 1/5, paint 1/6, stack 1/8: four cutters or eight stackers fill one belt | shapez, code read, before upgrades |
| First goals | 30, 40, 70, 70, 170, 270, 300, 480, 600, 800, 1,000 pieces; the 14th is the first by speed, 8 a second | shapez, code read |
| Goals for "The whole small game" | 10, 20, 30, 40, 60, 80, 100 pieces, then one by speed, 4 a second. The amounts above belong to a game of many hours: one full belt needs over half an hour for them | own judgement |
| Upgrades, added to a speed of 1 | +0.5, +0.5, +1, +1, +2, +1, +1, then +0.1 and less | shapez, code read |
| Time to the first automation | 30 to 45 minutes was too slow | Factorio's old teaching part, published by its developer |
| How far owners get | shapez: 47 % stack, 33 % place a blueprint, 6 % finish level 26 | Steam achievement shares, read on 2026-12-31; owners who barely started count too |

## What players take for granted

- One key turns a building, one copies the building under the pointer, one undoes.
- Zooming out to a view of the whole factory.
- A list of what is made and what is used.
- A picture of the wanted piece beside the counter, with the number still missing and the machine that it brings.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| Stands still and makes things by hand | the first machine comes too late | a machine in the first minutes; ask for amounts that are tiresome by hand and easy with one line |
| Ticks off every lesson and is lost afterwards | small steps full of messages in a narrow level | one open task for each idea, with room to try; plain hints only for what is no fun to find out |
| "Nothing happens" | a machine faces the wrong way or is out of reach, and the reason hides in a corner | a short text at the place itself; while placing, light up what it will connect to |
| "It is jammed" on a belt with two goods | the machine is full of A and waits for B, which is stuck behind A | a filter, an overflow exit or a bin, and a sign on the piece that blocks |
| Is frightened by an attack while learning | it tests something the game was not about so far | danger later, and started by the player. Factorio took the timed defence out of its introduction |

## Tests

- Nothing lost: a random layout runs 100,000 steps. Mined = delivered + on belts + in machines, converted by recipe; the difference is zero.
- Saving: save and load in the middle of a recipe. The delivered numbers equal those of a run without it, step by step.
- Shown and real: a full belt runs for 10 minutes. The measured speed is within 1 % of the one the game shows.
- Goals in order: a script walks through all of them. Each needs only machines and goods that are already there.
- First line: five new testers. The first raw piece arrives within half a minute, the first piece made by a machine within two (own judgement).
- Bottleneck: stop a tester after 20 minutes and ask what limits the output now. They can say it.

## Not at the beginning

- Liquids and pipes: they flow both ways, mix and bring many special cases.
- Trains, robots and other planets: signals, traffic and the choice of routes are projects of their own.
- Several players: every computer has to run exactly the same steps, from the first day.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:save-systems` for the file with belts and machines in it,
`gamedev:performance-optimization` when step 10 fails, `perf-budget:draw-calls-and-instancing` for thousands of equal pieces, `gamedev:game-ui-ux`
for info boxes and menus, `gamedev:tower-defense` for waves and towers in a factory with danger, `gamedev:puzzle` for undo and checked boards.

## Sources

shapez, code: [belts, machines](https://raw.githubusercontent.com/tobspr-games/shapez.io/master/src/js/core/config.js), [goals](https://raw.githubusercontent.com/tobspr-games/shapez.io/master/src/js/game/modes/levels.js), upgrades in `regular.js` beside it.
Factorio's developer: [belts as gaps](https://www.factorio.com/blog/post/fff-176), [the slow start](https://factorio.com/blog/post/fff-241), [teaching, error texts](https://factorio.com/blog/post/fff-261), [the attack taken out](https://factorio.com/blog/post/fff-306),
[steps and order](https://softwareengineeringdaily.com/wp-content/uploads/2024/10/SED1762-Factorio.txt). Belt speeds: [Factorio](https://wiki.factorio.com/Transport_belts/Physics), [Satisfactory](https://satisfactory.wiki.gg/wiki/Conveyor_Belts).
[Full rings and splitters](http://pubby.games/factorio.html). [Shares of shapez](https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=1318690).
The order, the numbers under "The first version", step 7, the ratio limit in step 6 and the size in step 10 are this plugin's own judgement.
