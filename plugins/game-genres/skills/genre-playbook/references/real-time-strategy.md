# Real-time strategy

While the clock runs, the player decides again and again whether the next coin and the next second go into income, soldiers or an attack. It stays
good because the enemy does the same out of sight: every choice is a bet.

**Ask once:** Should the enemy be another side that also gathers and builds, or attack waves that come on a clock? Without an answer: waves. They
can be played much earlier, and the same units can fight a real opponent later.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Base and army (the classic) | workers gather, buildings make units, the enemy does the same; needs every step below | StarCraft II, Age of Empires II, Red Alert; open source: 0 A.D., OpenRA |
| Holding out against waves | attacks with a known clock stand in for the computer opponent | They Are Billions, the nights of Thronefall |
| Squads without a base (real-time tactics) | a handful of squads; place and ground decide; no income, far less to build | Bad North, battles of Total War, Company of Heroes (light base) |
| One hero who commands | the view follows one character who builds and leads; suits a gamepad | Thronefall, Tooth and Tail, Kingdom |
| Huge scale | hundreds to thousands of units; movement and frame time become the project | Supreme Commander 2, Planetary Annihilation, Beyond All Reason |

## The first version

- **Has:** one map larger than the screen, one resource, a main building for workers, a second one for a short-range and a long-range fighter,
  six workers who gather from the first second and three fighters as a gift, six growing waves 75 seconds apart (own judgement) of which these three
  beat the first, a win, a loss, a restart with one key.
- **Leaves out:** fog, upgrades, a second side with other units, several players, walls, formations that turn, a campaign.
- **Is good when:** a tester sends 20 units round a rock with a single order, and hesitates between worker and soldier in the first two minutes.
- **The whole small game:** a map with two ways and a second field to fight over; both sides with a base; four kinds of unit that beat each other in a
  circle; one building that improves them; fog in which the enemy's main building is marked from the start; an opponent that builds, scouts and attacks
  in two strengths, the second opened by the first win; something new to build or find about every minute in the first five; 10 to 15 minutes a match.

## Order of building

It can be played after step 5, with a few given fighters who guard the main building; after step 7 it is the first version. Squads without a base skip
6 and 7. With one hero, step 2 is a character the player steers and one key that calls or leaves the fighters near by, and 7 uses fixed building spots.
Huge scale needs the flow field of step 3 at once. Step 9 is for maps with something to scout, step 10 for whoever wants a real opponent.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Rules with a clock of their own (fixed step, orders as records) | nothing yet; later replays, tests by script and a network match without a rewrite | a unit gets further in ten seconds at 60 drawn frames a second than at 20, or the code for the mouse moves units directly | Rules run in equal steps, 10 to 20 a second (own judgement); the picture blends between them. Each order is a small record: who, what, where, when. One seeded random source for rules, another for effects. No engine physics in the rules. |
| 2 | Pick units, give orders, look round (selection, control groups) | a box marks units, a right click sends them, a marker flashes on the ground | order 12 units ten times in ten seconds: one order gets no sign or sound within a quarter of a second, or a unit finishes its old order first | The click asks what is under the pointer: move, attack, gather or repair. Each unit has a list of orders, so a held key can append. Move the view by keys, screen edge and a click on a small map. Groups on number keys. The start screen names only selecting, giving orders and moving the view; the other keys are told when the player has five fighters. |
| 3 | Move a crowd (one route, local avoidance) | twenty units arrive as a loose clump and stand still | send 30 units through a gap two units wide: one still moves 5 s after most have stopped, or never arrives | One route for the group, then an end spot for each unit. Units push idle friends aside. "Arrived" is near the spot, or when neighbours have stopped. Hundreds with one target share one map in which each cell says which way to go (flow field). |
| 4 | Units fight by themselves (target choice, attack-move) | a group sent across the map fights what it meets, then goes on | send a group past three enemies with "go and fight": it walks on under fire, chases one across the map, or shoots at a dead one | Look for a target a few times a second, not all units in the same step. First an enemy that can hurt, then a building; among equals the nearest. End a chase at a set distance. Keep all values in one table. |
| 5 | Something attacks, and the match ends (waves, win and loss) | a deadline: be ready or lose | give no order for as long as a match should last: the player is not beaten | A timetable of growing groups, shown as a row at the top of the screen. The side of the next wave is marked on the map, with a sound, 20 seconds ahead (own judgement). Lost: the main building falls, or the last squad. Won: the last wave is survived, or the enemy's main building falls. After a loss one key starts a new match, another goes back to one wave before the loss. |
| 6 | Gather and deliver (economy) | workers go back and forth alone, the number at the top climbs | leave 16 workers alone for five minutes on patches of the resource that cannot run dry: income per minute falls | Walk, gather for a fixed time, walk home, deliver. Workers on this trip pass through each other, as in StarCraft. From the third worker on one patch each brings less, which is the reason to expand. |
| 7 | Build and train (placement, production queue) | a ghost building is green or red, a bar fills, a soldier walks out to a flag | queue five soldiers, cancel two, block the door with a building: the money does not come back exactly, or a unit stands in a wall | Buildings snap to a grid coarser than the one for walking. Refuse a place that closes the last way out. Take the money when queued. Fixed spots, as in Thronefall, save this work if placing is not the subject. |
| 8 | A third fighter that upsets the first two (counters) | the biggest pile of one unit stops working | let types fight at equal cost: one wins against every other | Get counters from range, speed, area damage and price before any table of damage types. Each unit has one job a spectator can name and a shape of its own. |
| 9 | Hide what nobody sees (fog of war) | dark areas, a reason to scout | click an enemy unit in the dark: the attack is accepted; or units shoot at something their side does not see | One coarse grid per side: never seen, seen before, seen now. Target choice, clicks, sounds and the small map ask it too. Say openly whether the computer looks through it. |
| 10 | An enemy side of its own (computer opponent) | the enemy grows, and its army with it | let two of them play each other: most matches have no loser after twice the wanted length | Four parts share one purse: keep a number of workers, follow a list of buildings, spend the rest on a mix of units, send a squad when it is big enough. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Click until the unit moves | up to 250 ms is not noticed, up to 500 ms is playable; marker and sound come at once | Age of Empires, tested by its developers; marker and sound are own judgement |
| Delay in a network match | turns of 200 ms, orders carried out two turns later; an even 500 ms felt better than 80 to 500 | Age of Empires, its developers. 0 A.D. also has 200 ms, with four turns of delay online (code read) |
| Workers | 12 at the start, raised from 6 to shorten an opening with little to decide; 2 to 3 for each single patch of minerals, of which a base has 8 (worked out from the guide), so 16 to 24 for each base on one resource, plus 6 on the second one (gas) | StarCraft II, both published by Blizzard |
| Money in the first version | 200 at the start; a worker costs 50 and takes 8 seconds, a fighter 75 and 10, the fighters' building 150 and 15. Six workers on six patches bring 1 a second each; 12 to 18 fill the base. The larger numbers of StarCraft II above and Red Alert below belong to larger games | own judgement |
| Kinds of unit for each side | 12 to 15; in a first version 3 to 5 | StarCraft II, its lead designer as reported by Kotaku; 3 to 5 is own judgement |
| Prices in proportion | start 5000, refinery with a free harvester 1400, harvester 1100, medium tank 850, rifleman 100 | OpenRA's Red Alert rules, code read |
| Size of an attack by the computer | 20, 40 or 10 units, depending on the opponent chosen | the same |
| Waves in the first version | 2, 5, 8, 12, 16, 20 fighters, the first after 75 seconds. By a simple calculation with equal fighters and one building that trains them, giving no order loses to the second wave, training half of the time loses to the fourth or fifth, and training without a break wins | own judgement |
| A small lead in numbers | 10 against 8 equal units leave about 6 alive, 20 against 16 about 12 | this plugin's simulation, 400 runs each, everyone in range |
| Length of a match | under 20 minutes; in a first version 8 to 12 | Tooth and Tail, its developer; 8 to 12 is own judgement |

## What players take for granted

- A selection without an upper limit, a key that adds to it, a double click for all of one kind on the screen.
- Stop, hold position and patrol, and a key that finds idle workers.
- An alarm when something is attacked outside the view, seen on the small map and at the edge of the screen as well as heard.
- Pause, a choice of speed when playing alone, and levels of difficulty that say what they change.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| Whole columns stand where two groups cross | each unit follows its own fixed route and waits | let units push, give right of way by priority, mix a shared flow field with avoidance |
| Whoever wins the first fight wins the match | a lead in numbers grows with its square, and nothing slows the winner | shorter ways for the defender's new units, towers, healing at home, area damage against clumps; end a decided match early |
| Nobody can tell who shoots whom | too many kinds, too small, too alike | fewer kinds, drawn larger than true scale, the side's colour on a large area |
| Frame time explodes at 200 units, though drawing is cheap | every unit looks at every other in every frame | look up neighbours by grid cell, spread the search for targets |
| "I am exhausted, not challenged" | many small repeated clicks | automate or remove each chore; keep the orders that hold a decision |

## Tests

- Replay: same seed and recorded orders twice. Checksums are equal at every second; if not, frame time or a random call for an effect is in the rules.
- Duels: each type against each other for the same money, 200 runs a pair. None wins against all.
- Three plans on the easiest level: a script that gives no order loses early, one that makes workers for 1 minute and then only soldiers wins, one
  that also uses counters (step 8) wins with more units left.
- Computer against computer: 500 matches at high speed. Each start position wins 45 to 55 percent (own judgement); with only 100 matches a fair map
  misses this about one time in four.
- Load: 200 units in one battle. The 95th percentile of the frame time stays inside the budget.

## Not at the beginning

- Matches between people online: identical results on every machine, and enough players at the same hour. Step 1 keeps the way open.
- A second side with other rules: every fight has to be balanced again, and the computer needs a second plan.
- Walls, gates and formations that turn: they change route search, building and the opponent all at once.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:game-ai` for route search, avoidance and the flow field,
`gamedev:tower-defense` for waves that fit what the player can afford, `studio-core:restart-and-state-reset` for the restart in step 5,
`gamedev:performance-optimization` when a battle is slow, `perf-budget:draw-calls-and-instancing` when drawing the crowd is the reason.

## Sources

[Delay, turns and checksums in Age of Empires](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond), [turns in 0 A.D.](https://github.com/0ad/0ad/blob/master/source/simulation2/system/TurnManager.h), [end spots for a group](https://www.gamedeveloper.com/programming/implementing-coordinated-movement), [the flow field of Supreme Commander 2](https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf).
StarCraft: [workers without collision](https://www.codeofhonor.com/blog/the-starcraft-path-finding-hack); StarCraft II: [workers for each base](https://news.blizzard.com/en-us/article/4488900/game-guide-resources), [workers at the start](https://news.blizzard.com/en-us/starcraft2/18291111), [kinds of unit](https://kotaku.com/the-sacrifices-of-starcraft-ii-made-in-the-name-of-spor-5777029).
OpenRA: [size of attacks](https://github.com/OpenRA/OpenRA/blob/bleed/mods/ra/rules/ai.yaml), [prices](https://github.com/OpenRA/OpenRA/blob/bleed/mods/ra/rules/structures.yaml). Fixed spots: [Thronefall](https://gamedeveloper.com/design/mastering-minimalism-and-layering-complexity-with-strategy-game-thronefall). Length of a match and fewer chores: [Tooth and Tail](https://gamedeveloper.com/design/crafting-i-tooth-tail-i-a-gamepad-rts-that-aims-to-i-hearthstone-starcraft-i-).
The order of the steps, the forks, the numbers under "The first version", the limits in the tests and the cures without a
game's name are this plugin's own judgement.
