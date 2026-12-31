# Enemies and NPCs

Two wishes that sound alike. An enemy is better when the player reads it and respects it. An NPC is better when it seems to notice
the world. "Better AI" in a game with both means the one the player meets more often: say which you took.

**Often the cause is elsewhere.** An enemy looks stupid when it is too weak to matter, when nothing shows what it is about to do, or when it
stands in a corridor where nothing clever can be done. In one playtest of Halo with weak enemies 8 percent of the players called the AI very
intelligent; with more health and damage it was 43 percent, and the notes name [no other change](https://halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=16)
(25 to 35 players each). Work the player cannot notice [is wasted](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter02_Combat_Dialogue_in_FEAR_The_Illusion_of_Communication.pdf).

## Look like this

A still shows no behaviour. Make a table of the states in the code and tick what the player gets of each one:

| State or event in the code | Pose or movement | Sound or words | Mark on the screen |
| --- | --- | --- | --- |
| sees the player | | | |
| is about to attack | | | |
| is hit | | | |
| loses the player | | | |
| cannot reach the player | | | |

An empty row is the reason why nobody notices the state. Then play these situations, or let a script play them, and write down what the
enemy does: the player stands still; walks straight past; hides; shoots from far away; comes from behind; meets two at once. Count
what matters: how many enemies can be passed without a touch, how long a careless player lives.

## Enemies

| # | Step | The player sees | Missing when | Do |
| --- | --- | --- | --- | --- |
| 1 | It is a threat (tuning) | an enemy worth thinking about | most of them can be ignored; standing still costs nothing | a few numbers: damage, health, speed, reach. For a human enemy danger with each hit rather than more health |
| 2 | It says what it will do (telegraph, barks) | "it saw me", "it is about to jump" | rows of the table above are empty | a wind-up, a turn of the head, a sound, two words. Make it plainer than seems needed: small signs are not seen |
| 3 | It answers what the player does (reactions) | a flinch, a surprise, a search | a hit, a noise or a sudden meeting changes nothing | the big actions of the player first; a strong event gets a strong answer |
| 4 | Nothing looks broken | no walls stared at | it runs against things, sees through walls, flips between two states, or all do the same in the same frame | the fault first, then different start times for each |
| 5 | A place that lets it be clever | it comes round the side, and was seen going there: one who turns up behind them unseen looks as if the game had put them there | the fight happens in a corridor or from very far | two ways in, cover, a distance that suits it: `world-and-unfinished.md` |
| 6 | They act together (roles) | one holds, one goes round | several attack at once and rows 1 to 5 are there | one small object that hands out roles and turns |
| 7 | Deeper decisions (behaviour tree, planner) | rarely anything new | a state machine has become unreadable, for you and not for the player | last, and for the code's sake |

- Keep behaviour the same in the same situation. Chance makes an enemy unreadable, not clever. The surprise is the player.
- A pause before an enemy notices the player looks like a fault in an open fight. In a hiding game it works when something shows
  it filling up.
- A harder enemy changes the game. Say it in the answer, and check that the game can still be won.

## NPCs

Settle first which kind is meant: somebody who comes along, somebody who lives in the place, or somebody to talk to.

| # | Step | The player sees | Missing when |
| --- | --- | --- | --- |
| 1 | It is not in the way and moves sensibly | a person, not an obstacle | it blocks doors, pushes, runs across the player, faces a wall, teleports in view |
| 2 | It notices the player | a look, a turn of the head, one greeting | walking up to it changes nothing |
| 3 | It has something to do | a smith at the anvil, somebody who sits down | it stands on one spot in one pose. Two or three places with an activity each are enough |
| 4 | It speaks of what happened | "you are hurt", "the gate is open" | it says the same line every time. A wrong line costs more than none: give each a condition and a memory, so that nothing heard lately comes back before the rest was said |
| 5 | It is of use, now and then | a find, a warning, a helping hand | a companion never matters. Rare help is noticed, constant help is not |
| 6 | It remembers | yesterday's deed in today's words | rows 1 to 4 are there |
| 7 | It answers freely (language model) | any question gets an answer | only as the user's own wish: it needs a model on the player's machine, or a paid service and a connection; and it can say wrong things |

The team that rebuilt [Ellie in The Last of Us](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter35_Ellie_Buddy_AI_in_The_Last_of_Us.pdf)
began with row 1 and says she felt great before she could do anything in a fight, by moving well and keeping out of the way. For a
companion they went on with row 5 and added speech and idle life last. The system that let her look at things took about a day.

## Goes on in

If the plugin is installed, load it, else name it as a suggestion: `gamedev:game-ai` for sight, states and paths;
`gamedev:ai-behavior-trees-utility-ai` for row 7 of the enemies; `gamedev:unity-navmesh` and `gamedev:unreal-behavior-trees` for those engines;
`gamedev:dialogue-systems` for talk; `engine-unity:unity-local-dialogue` for free answers. A blow and its reaction:
`hit-feel:hit-event-contract`. A voice: `asset-pipeline:asset-sourcing`.

## How to check a row

Run the same situations with the same start and seed before and after. Row 1: the count of enemies that can be ignored, and a win that is still
possible. Rows 2 and 3: the table of signs has no empty row for what can happen in the first minute. Then let somebody who has not seen the code play one
fight and say what the enemy was doing. Their words are the result.

## More sources

[Halo on signs nobody saw](https://halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=19),
[Sergio Ocio on reactions](https://gamedeveloper.com/design/you-had-me-at-aaaahhh-on-the-importance-of-reactions-in-game-ai),
[The Last of Us on human enemies](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf). The order of the
enemy table and, after row 1, of the NPC table is this plugin's own.
