# level-building

Levels made by code or by somebody's first try fail in ways a picture does not show: a pit without a way out, a gap one falls through, a
jump that works on paper only, a crate in the air. And they look empty although nothing is wrong in them. With this plugin Claude measures the
figure first, builds from a list in which every thing has a reason, lets a script walk the whole level, and dresses it from the ground up.

Install:

```
/plugin install level-building --marketplace UmutKDev/claude-game-workshop
```

Installing it also installs `studio-core`, which it depends on: the skill starts by reading the engine version with
`studio-core:engine-version-check`, and changes are recorded as `studio-core:one-variable-iteration` describes.

## Skill

Claude loads it on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `level-building` | The way from the wish to a level that was walked: grey boxes or one finished corner, twelve numbers of the figure, by hand or by rule, a list of things, the level file and its check, stills, dressing, one silent player. |

Its reference files:

| File | Holds |
| --- | --- |
| `references/level-file.md` | The format of the level file, what the check calls an error and what a note, how a game hands in its own movement, what the check cannot see |
| `references/measures.md` | Five starter figures compared, the twelve numbers to measure, sizes of doors, corridors, ceilings, stairs, cover and arenas |
| `references/finding-the-way.md` | What was counted with players about light, landmarks, loops and rewards, apart from what makers say; hiding, side view, view from above, races, puzzles, towns |
| `references/living-place.md` | Seven causes of a place that looks bare, in order; woods, rock, water, ruins, rooms, streets, the end of the world, places that differ |
| `references/ready-pieces.md` | Free packs with their terms on 2026-12-31, how packs are made to match, the test of a kit, hiding repetition |
| `references/by-hand-or-by-rule.md` | When a generator pays, what goes wrong with rules, seeds, who owns the file, editors in which the user can move things |

## Script

`scripts/level-check.mjs` runs on Node 18 or later, with no dependencies and no network.

```bash
node scripts/level-check.mjs level.json
node scripts/level-check.mjs plan level.json plan.svg
```

It walks half a metre at a time from the start into every direction, steps, falls and jumps with the numbers of the figure, opens doors whose key it
got to, and then looks backwards from the goal. Errors, with exit code 1, are what breaks a level: the goal out of reach, no way on and no way back, a way out of the
world, a thing in the air, a key nobody gets to, a gap that was meant to be jumped and cannot be. A jump with less than 0.2 s to spare, a narrow way, 20 s without a landmark or an event, stairs that miss
their floor, a lock one can walk round, things in one another, one of a set that is unlike the rest and rows of twins are notes. `plan` draws the same walk from above.

It gives no mark. A level without an error can still be dull.

## Agents, hooks and settings

None. The plan of a level as a document belongs to `studio-team:level-designer`.

## What must be installed

Nothing beyond Node. The file, the plan and the check run in a cloud thread. Whether a place is beautiful or fun needs the running game and a person.

## With other plugins

| Plugin | What it adds, if installed |
| --- | --- |
| `studio-team` | the level plan `design/levels.md` with its list of things, and the `level` flow of a work order |
| `render-pipeline` | where plants stand by rule, light that leads, the camera behind the figure |
| `game-genres` | rooms, tracks and arenas of a genre |
| `asset-pipeline` | the licence record of every pack |
| `perf-budget` | the cost of grass and many copies |
| `gamedev` (linked) | the pacing list, the graph of keys, code for rooms and noise, the solver for puzzles |

## What the trials showed

**The script, on 2026-12-31.** An agent that did not know the script built three small levels of 120 to 147 things, each once sound and once with ten hidden faults. For the
second and third it was asked for new kinds of faults. After each level the script was corrected, so the next one was new to it.

| Level | Script, the first time it saw it | False alarms in the sound level | Another agent, by playing and looking only |
| --- | --- | --- | --- |
| mill and garden | 6 of 10 | 6 errors, 3 notes | 8 of 10, no false report |
| harbour village | 5 of 10 | 4 errors, 1 note | 7 of 10, no false report |
| old foundry | 5 of 10 | 2 notes | not tried |

In the second and third count the script only hinted at two faults each (a coin out of reach, a jump without time, a sunk well that was said to hang) and named the cause of three. The aim was eight of ten, and it was missed each time. In the first two levels script and player together had nine. So the script takes seconds, finds about half, and does not
replace playing; the player took about 13 minutes. Corrected since, it shows ten, eight and six of them. That says little about the next level.

**The text, on the same day.** The same wish, a small valley with something big to walk to and three different places, was built once with the skill and once without. Two agents who
did not know which was which got both in opposite order. Each kept the one it was given second, by a slight margin: one for each side, so no preference was shown.

| Both readers agreed | Better |
| --- | --- |
| looks lived in, walking feels solid, the edge of the world, the arrival | with the skill |
| the first view, the big thing seen from far | without it |
| the three places differ | equal |
| not agreed: the ground at the feet (one for each side), finding the way (with the skill, equal) | open |

The advice on the first view and the arrival was written after that and has not been tried again. No person has played either valley.

## What it does not do

- It holds no generator, no editor and no models.
- The check sees a level at rest: no lifts, no enemies, no moving doors.
- It holds no page for one engine. How an engine stores a level is not covered yet.

## Tests

```bash
node --test tests/level-building/level-check.test.mjs
```
