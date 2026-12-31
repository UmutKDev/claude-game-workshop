---
name: genre-playbook
description: >-
  Holds what a game of a genre needs: first playable version, order of building, starting numbers,
  faults and tests. Use when someone wants a racing, fighting, souls-like, horror, stealth, detective,
  strategy, city, factory, farming, idle, sports, rhythm, horde or online co-op game, or one does not
  feel like its genre. Not for how cubes are built (voxel-game).
---

# Genre playbook

Each genre lives on one action that the player repeats. This skill finds that action, builds the smallest version in which it can be judged, and
then the game the user asked for. The first version is a stop on the way and never what is handed over as the game.

Source notes: none for this skill; it was added at the owner's request. The research of 2026-12-31 is linked at the foot of each page; what is
this plugin's own judgement says so there. The limits in this file (half a minute, six keys, five minutes) are own judgement. Six pages were tried on whole games in the browser, and corrected
since: racing, brawler, horror, farming, city and horde. The other sixteen were not tried.

## Find the page

The pages are in `${CLAUDE_SKILL_DIR}/references/`.

| The user speaks of | Page |
| --- | --- |
| cars, karts, drifting, lap times, a road trip | `racing.md` |
| football, basketball, tennis, a ball and two goals | `ball-sports.md` |
| playing with friends online, party game, battle royale, extraction, co-op | `online-with-others.md` |
| one against one, combos, blocking | `fighting.md` |
| one against many, streets, crowds, a sword or an axe | `brawler.md` |
| lock on, dodge and boss, a great adventure seen from behind | `souls-like-and-adventure.md` |
| a map that opens with new abilities | `metroidvania.md` |
| fear, a monster that hunts | `horror.md` |
| sneaking, guards, not being seen | `stealth.md` |
| base, workers, armies while the clock runs | `real-time-strategy.md` |
| squads, squares or hexes, my turn and your turn | `turn-based-tactics.md` |
| a team that fights by itself, lanes, heroes and towers | `auto-battler-and-lanes.md` |
| a city, a park, a hospital, a company | `city-and-management.md` |
| belts, machines, a line that runs by itself | `factory.md` |
| numbers that grow, clicking, going on while away | `idle.md` |
| a farm, neighbours, a calm life | `farming-and-cozy.md` |
| a story one walks through, a case to solve | `story-and-detective.md` |
| a job done by hand: washing, driving a truck, a shop | `job-simulator.md` |
| hundreds of enemies, weapons that fire by themselves | `horde-survival.md` |
| a ship and many bullets, two sticks | `shoot-em-up.md` |
| running by itself, one button, a phone | `endless-runner.md` |
| pressing to the music | `rhythm.md` |
| blocks, cubes, digging | the skill `game-genres:voxel-game` |

Nine genres have a skill in the linked catalog and therefore no page here: `gamedev:platformer`, `gamedev:roguelike`, `gamedev:rpg`,
`gamedev:fps-shooter`, `gamedev:tower-defense`, `gamedev:card-game`, `gamedev:visual-novel`, `gamedev:survival-crafting`, `gamedev:puzzle`. If the
`gamedev` plugin is installed, load it; if it is not, name it to the user as a suggestion and go on as without a page.

**The view is open** (from behind, from above, through the eyes, from the side): `choose-the-view.md` in the same folder. It is no genre and is read beside the page.

**No page fits** (chess, a quiz, fishing, flying): say so in one sentence. If a page has the same repeated action, read that one and say which. Otherwise go by your own knowledge, said as
such: name the one action, ask the one question whose answer changes the game, build the first version with `studio-core:playable-slice`, and keep the starting numbers in one place.

## Do this

1. Name the genre from what the player **does**, not from the setting: "zombies" is horror, a horde game, a shooter or a farm. Two genres in one
   wish are normal. Take the one whose action fills the first minute as the leading one, and read its page only. The second one lends one
   thing, later. One exception: playing online with others is not added later. If the wish names it, read `online-with-others.md` beside the leading page, settle its question and its first two
   steps before the first rule is written, and build the leading genre's first version for two players.
2. Ask the one question of the page, unless the user's words or the project answer it. Take its default if they do not care.
3. New game: build "The first version" of the page with steps 1 to 6 of `studio-core:playable-slice`, in plain shapes, down to the step where the page says that it can
   be played. If somebody can play it now, let them, and wait for their word. If the user left the deciding to you, or nobody answers, judge it with the page's tests and go on in one go to
   "The whole small game", with its look and its sound, and say in the report what no person has judged.
   While nobody judges in between, rules, look and sound are three steps, each checked as a whole; one change at a time begins with the first correction.
   The first minute decides: the one action has paid visibly once in the first half minute (in a slow genre in the first minute), the far goal is in sight from the first screen, and a
   limit does not ration the action while it is new. Numbers of a famous game belong to many hours; shorten its waiting times and costs.
   The words of the wish are promises and stand above every "Leaves out": a race has rivals one can touch, a crowd surrounds one, a city has people in it.
   Game that exists: go down "Order of building" and "What players take for granted" and mark what is missing in it, by reading and playing. Begin
   with the first missing step. Tell the user what you found in their words, in a few lines.
4. Take the starting numbers of the page into one place in the project where they can be changed, with their unit. They come from other games or are
   this plugin's own judgement: they save the first attempts and are no goal. Change one at a time (`studio-core:one-variable-iteration`).
5. Run the tests of the page after each step they belong to. What a script can play (a race by itself, a thousand fights, an hour of income), let it
   play.
6. Keep away from the list "Not at the beginning" until the whole small game stands. If the user orders something from it, say what it
   costs in one sentence and build it.
7. If the project keeps design documents, the genre, the one action, the numbers and the later list go into them
   (`studio-team:design-documents`, if installed).

## Verify

| Check | Expected |
| --- | --- |
| The first version | can be started, brought to its end and started again, and lost if the genre has losing. In a farm, a story walk or a calm job the next morning, the last scene or the pay is the end; no loss is invented. It was played with real input, by a person or a script |
| The one action pays | a script that holds one key, stands still or never uses it ends clearly worse, and one that uses it well ends clearly better |
| The first minute | a script that follows the hints on the screen has its first reward within half a minute, in a slow genre within a minute |
| The hints | a script that does only what they say reaches the ending and is never sent to something out of reach; they name what is missing and leave the choice to the player |
| For somebody new | the rule fits in one sentence, the start screen names at most six keys, and with the sound off every danger can still be seen in time |
| What was handed over | "The whole small game", or the report says which part of it is missing. Somebody new needs at least five minutes until everything was seen |
| "Missing when" of each step that is called done | false, and it is written down how that was seen |
| The numbers | in one place, with units, and the ones that were changed say why |
| The tests of the page | run, or named as not run |
| Things that only a person can judge: is the car fun, is it frightening, does the blow land | named as open until a person has said it |

## Common mistakes

- Handing over the first version as the game. In the first trial the race and the fight made with this skill lost all four choices: the race had ghosts for rivals, the fight was over in about 75 seconds.
- Taking the calendar of a long game for a small one. In the second trial the farm made with this skill had its first harvest on day 4 and lost both choices.
- Building the genre's trimmings first: a car list, a skill tree, a second map, an online lobby. The one action is judged without all of them.
- Taking all pages of a mixed wish at once. One leads.
- Copying a famous game's numbers without its speed, its camera and its size of figure. They belong together.
- Calling a genre finished because all steps are there. The steps make it complete; playing makes it good.
- Naming a genre word the user does not know. "Horde survival" means nothing to someone who said "like Vampire Survivors".
