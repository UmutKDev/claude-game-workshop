# Turn-based tactics and strategy

The player reads the whole position, tries out moves in the head and commits to one, again and again. It stays good while a turn offers more useful
things to do than actions to do them with.

**Ask once:** When a soldier attacks, should the result be certain, or a chance such as 75 percent? Without an answer: certain, and the enemy shows
its next move. That needs no tuning of luck, and a wrong move is clearly the player's own.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Open information puzzle | the enemy shows its next move, little or no chance, very small maps | Into the Breach, Hoplite |
| Small squad with hit chances | 4 to 8 soldiers, cover, percentages; characters grow and can be lost | XCOM 2, Battle Brothers, Fire Emblem |
| Army on a map with income | captured buildings pay for new units; units are replaceable | Advance Wars, Wargroove, The Battle for Wesnoth (open source) |
| Stealth by turns | being seen is the danger, a rising alarm is the clock | Invisible, Inc. |
| Empire by turns (4X) | cities, research, diplomacy; by far the largest, so begin with the short form in step 10 | Civilization, The Battle of Polytopia, Old World |

## The first version

- **Has:** one hand-made map of 8 x 8 squares with three kinds of ground, three player units with different jobs, three to five enemies of two kinds,
  one of them in reach and weak enough to fall in the first turn, a move and one action for each unit, a goal other than killing
  (hold a building, survive five turns), a win, a loss, a restart.
- **Leaves out:** levels, equipment, a campaign, random maps, long animations, several players.
- **Is good when:** a tester thinks for about a minute over a turn with three units, and after a loss names the move that caused it.
- **The whole small game:** a row of five or six battles on maps that ask different questions, the same small squad kept and improved between them, a choice
  after each battle, five kinds of enemy, one enemy with a plan of its own at the end. The first screen shows the row as a path with that enemy at its end.
  The first battle has two of the units and three turns (own judgement) and is won with plain moves and attacks; each later one brings a new enemy, ground or goal.

## Order of building

It can be played after step 4. Try the rules with paper or plain cubes before that. Stealth: the enemies of step 4 walk a route and look, and being
seen raises the alarm of step 5. Army and empire put step 9, and empire also step 10, in the place of step 8, once a single battle is fun.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Board, turns and rules without a picture (state apart from display) | nothing yet; undo, saving, preview and the enemy's thinking become cheap | a script cannot run a whole battle without a window | The state is plain data: board, units, whose turn, random seed. An action takes a state and returns a new one and a list of events. The display only plays the events. |
| 2 | See where one can go, go there, take it back (movement range, undo) | lit squares, a path under the pointer, one click to walk, one key to undo | on ten random boards a lit square cannot be reached or a reachable one is dark, compared with a plain search of all paths | Spread out from the unit by cost until its movement is used up. Friends can be crossed, not stood upon. Undo goes back to the stored state, as long as nothing new was revealed and no attack was made. |
| 3 | Attack with a truthful preview (forecast) | before the click: damage, chance, who strikes back, who dies | compare 1,000 forecasts with results: a certain attack differs once, or a chance differs from the number shown and nobody wrote down why | The preview calls the same function as the attack, on a copy of the state. Mark the part of the life bar that will go. Small numbers can be added in the head: life 2 to 6, damage 1 to 3 (own judgement). |
| 4 | An enemy that takes its turn, and an end (scored moves, win and loss) | the enemy picks weak targets and uses the ground; the battle is won or lost | put a wounded unit in reach of two enemies: both leave it alone and gain nothing better, or each thinks longer than 2 s; or nothing says who won | Score each square and action: damage, kill, damage expected back, way to the goal, protection of the ground. Take the best. Each kind of enemy weighs them differently, so it can be learned. With open information, show the choice first. Say who won and why; one key starts the battle again. |
| 5 | A reason to act now (pressure) | waiting gets worse each turn | a script that only defends wins as often and as well as active play in most battles | Choose one: something to protect, a turn limit, reinforcements at a marked place, ground that is lost. Show a counter with its next effect written beside it. Few large steps read better than many small ones. |
| 6 | Units that need each other (roles) | two weak moves together do what neither can alone | let teams of equal cost fight: one kind alone beats the mixed teams | Each unit does one thing no other does: push, block, reach far, heal, hit an area. Moving an enemy opens more ideas than two more damage. A bonus tied to a place or a neighbour, as in Wargroove, makes position matter without luck. |
| 7 | Quick and clear display (pace) | turns snap, and it is clear what happened | an enemy turn with five units takes over 8 s (own judgement) and cannot be sped up | Short animations; overlap the moves that do not touch each other; a choice of speed and a skip from the first test on; one line in a log for each event. |
| 8 | What carries over to the next battle (progress) | a choice after each battle, a loss that hurts and does not end everything | lose the best unit in battle two on purpose: a normal player cannot win the next battle any more | Three rewards to pick from. Put the lasting penalty on something other than the squad: Into the Breach takes city power, seven points at most, and heals the squad after each battle. A lost battle is played again and then offers two rewards instead of three (own judgement). Let reserves gain experience too. |
| 9 | Army and empire: income that buys units (economy) | each turn: save, or one more unit now | play ten turns: there is never a choice between two things to buy | A sum for each turn and more for each building held. Start with three units to buy, each the answer to another one. The start money buys two at once, and the cheapest costs no more than two turns' income (own judgement): prices copied from a long game bring the next purchase far too late. |
| 10 | Empire: a city and unknown land (exploration) | a dark map, a neighbour somewhere, a last turn that comes closer | the whole map is known on the first turn, or no turn is the last | One city, one income, one thing to build, one neighbour, a fixed number of turns and a score. Research and diplomacy come when this is fun. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| A small battle | 8 x 8 squares, 3 player units, 5 turns | Into the Breach, its developers and a review in PC Gamer |
| Orders in a round | 5 for each side, however many units; an ordinary unit falls after 2 to 3 attacks | Skulls of the Shogun, its developer |
| Ground: cost to enter, chance to be hit there | open 1, 60 percent; forest and hills 2, 50; mountains 3, 40; shallow water 3, 80 | The Battle for Wesnoth, an ordinary foot soldier, read in its game data |
| Income, and a clock without a last turn | 2 gold a turn and 1 for each village; 25 percent more or less damage by day and by night | the same |
| Luck bent towards high chances | the average of two rolls turns 25, 50, 75, 90 percent into 13, 50, 88, 98 | Fire Emblem from The Binding Blade to Awakening, and Three Houses, computed by players; other parts use another rule |
| Quiet help after a miss | chance times 1.2 and 10 points for each miss on the easiest level, 10 less after hits; only from 50 percent on, 95 at most | XCOM 2, settings file pasted in a forum, version unknown; a producer called the shown numbers accurate |
| Steps of an alarm | 6 levels of 5 small steps; 20 to 30 levels were hard to read. In a battle of five turns a new level has to come every turn or two (own judgement) | Invisible, Inc., its designer |
| Length of a short empire game | 30 turns, the highest score wins | The Battle of Polytopia, not read at the source |

## What players take for granted

- The squares a unit could attack from are shown before it moves, and one key shows what the enemy can reach.
- A question before a turn ends with units that have not acted.
- Saving at any time, also in the middle of a battle.
- The same rules for both sides, or a clear sign where they differ.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| Creeps forward one square a turn and waits for the enemy | waiting costs nothing, moving uncovers danger | step 5; announce the clock early and give it a reason in the story, because many players of Invisible, Inc. felt it unfair |
| "The percentages are lies" | 90 is read as always. Yet 200 such shots hold two misses in a row with a probability of 84 percent (this plugin's simulation) | no chance at all, a chance for how much instead of whether, or quiet help after a miss. Bend only in the player's favour and write it down |
| Reads a weapon's text and still uses it wrongly | the effect does not follow from the picture | a small moving example when the pointer rests on it. If that does not help, drop the weapon |
| The battle is decided in turn four and lasts until turn fifteen | victory means removing the last enemy | end on a goal or after a fixed number of turns; let the rest flee |
| A new group of enemies appears in the middle of the turn and ruins the plan | groups wake when seen and move to cover at once | mark unknown squares as risky, wake one group at a time, or start them awake |
| Enemies come one by one and die | each picks its best square and ignores the others | let the most important one plan first and reserve its target; hold back until two can strike in the same turn |

## Tests

- Rules: 1,000 battles by script without a picture. No error, and each ends within the turn limit.
- Sides (army and empire, or two players): the same units on both sides, 500 battles. The side that moves first wins 45 to 55 percent
  (own judgement); if not, the second gets a bonus.
- Order of play: three scripts play the first and the last battle from 200 different starting positions: one moves at random, one takes the best score of step
  4, one also pushes and combines. In the last battle each wins more often than the one before, and the second wins the first battle in most cases (own
  judgement).
- Undo: act, undo, compare the whole state with the random seed. It is equal.
- After a defeat, ask five testers which move lost it. If three cannot say, information is missing.

## Not at the beginning

- Base, research and world map between battles: a second game.
- Heights, walls that break and lines of sight in 3D: preview, camera and the enemy's thinking all grow with them.
- Random maps: many come out dull. Make ten by hand first.
- Matches between people online: easy to send, but they need clocks, reconnecting and players who wait.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:game-ai` for the path search,
`gamedev:ai-behavior-trees-utility-ai` for scoring the enemy's choices, `gamedev:puzzle` for a board as data and exact undo,
`gamedev:save-systems` for saving in the middle of a battle, `gamedev:rpg` for levels and equipment.

## Sources

Into the Breach: [clear display](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-), [city power](https://gamedeveloper.com/design/reimagining-failure-in-strategy-game-design-in-i-into-the-breach-i-), [size of a battle](https://www.pcgamer.com/into-the-breach-review/).
[The alarm of Invisible, Inc.](https://gamedeveloper.com/design/game-design-deep-dive-alarm-systems-in-klei-s-i-invisible-inc-i-), [orders in Skulls of the Shogun](https://gamedeveloper.com/design/accessible-strategy-is-not-an-oxymoron-design-pillars-for-i-skulls-of-the-shogun-i-), [roles in Wargroove](https://gamedeveloper.com/design/an-inside-look-at-i-wargroove-s-i-wicked-design-choices).
XCOM: [groups and veterans](https://www.gamedeveloper.com/design/a-deep-dive-into-xcom-and-xcom-2), [the pasted settings](https://steamcommunity.com/app/268500/discussions/0/2944746708998250511), [its producer](https://www.pcgamesn.com/xcom-2/xcom-2-out-of-concealment-mission-timers-bugs-and-why-the-percentages-arent-lying-to-you). Fire Emblem: [two rolls](https://fireemblemwiki.org/wiki/True_hit). Wesnoth: [ground](https://github.com/wesnoth/wesnoth/blob/master/data/core/units.cfg), [income](https://github.com/wesnoth/wesnoth/blob/master/data/game_config.cfg), [day and night](https://github.com/wesnoth/wesnoth/blob/master/data/core/macros/schedules.cfg).
The order of the steps, the forks, steps 9 and 10, the limits in the tests and the cures without a game's name are this plugin's own judgement.
