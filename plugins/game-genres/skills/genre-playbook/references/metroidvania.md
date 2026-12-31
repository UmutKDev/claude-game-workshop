# Metroidvania

The player sees a place that cannot be reached, finds the ability that reaches it and remembers where to go back. It stays good because every
new ability changes how the whole known map feels.

**Ask once:** should we see the hero from the side, like Hollow Knight, or from behind in 3D? Without an answer: from the side, guided, with about twelve
rooms, one new ability and one kind of enemy, because that shows the idea soonest.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Guided | The game quietly closes the way back, so few directions are open. Hard to get lost in, easier to test. | Metroid Dread, Metroid Fusion |
| Open web | Many regions open early, in several orders. Needs a strong map and a reward in every direction. | Hollow Knight, the middle act of Silksong |
| Movement first | Abilities are mostly ways to move. Fights are light; chases and jump courses take the place of bosses. | Ori and the Blind Forest, Ori and the Will of the Wisps |
| Role-playing mix | Levels, weapons and drops beside the abilities, so a stuck player can also grow stronger. | Castlevania: Symphony of the Night, Bloodstained |
| 3D | The same idea seen from behind. Judging heights and drawing the map are much harder. | Metroid Prime, Jedi: Survivor |

## The first version

- **Has:** 8 to 12 rooms of plain blocks with at least one loop; a good jump, one attack, one kind of enemy; one ability, such as a dash, and three places
  that need it: seen before it is found, right after it, and far back near the start; a save point; a map that draws visited rooms;
  a door at the end, in sight from the first room.
- **Leaves out:** a second ability, bosses, shops, levels, money, fast travel, story, final art, hidden rooms except one small one.
- **Is good when:** a tester who gets the ability says, without being asked, where they want to go back to.
- **The whole small game:** about twenty rooms in two regions that look and play differently, two or three abilities, three kinds of enemy, a boss at
  the end of each region, hidden rooms; about twenty minutes. The last door stands near the start and carries a sign for each
  boss, which lights up when that boss is beaten.

## Order of building

It can be played after step 4 (a death leads back to the start); the first version is complete after step 6. Guided: in step 5 the way back closes for a while
after each new ability. Open web: from step 5 on at least two directions stay open. Movement first: a chase or a jump course in place of the boss.
Role-playing mix: levels and drops after step 7. 3D: for step 1 take steps 1 to 5 of `souls-like-and-adventure.md`.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | A hero that moves well, and one attack on one enemy | Running, jumping and striking are pleasant in an empty room. | The jump reaches farther at 120 frames a second than at 30, or the farthest gap and the highest ledge are written down nowhere. | Fix run speed, jump height, jump length and the reach of the attack first: every room and gate is measured in them. Write down what the hero can reach with no ability. |
| 2 | On paper: what each ability opens (lock and key graph) | Nothing yet, but it decides whether the game holds together. | Pick a closed way: the plan does not say what opens it. Or an ability has only one use in the whole plan. | Draw boxes for abilities, closed ways, bosses and the end, with arrows from what is needed to what it opens. Leave out rooms. Give each ability a use in moving and, if possible, one in fighting. |
| 3 | Rooms, doors, and a list of what was taken and opened | The world is one place: coming back, they stand at the door they left by. | Go through every door and back: the hero stands elsewhere, the camera shows what lies outside the room, or a thing taken for good is back. | A room is data: its size and named doors, each with the room and door it leads to. Stop the camera at the edges. Keep the list outside the rooms, with a fixed name for each thing. |
| 4 | The first ability and its three gates | They saw a gap, found the dash, used it at once to get out, and remember the gap. | A tester leaves the room of the first ability without having used it, cannot name a place that it opens, or needs clearly more than two minutes to reach it. | Show a closed place first. Put the ability in a room whose exit needs it, tell its key there and not on the start screen, and put the next gate close by. One look for one kind of gate. Without the ability the hero misses by far, not by a few pixels. |
| 5 | A new way back (loops, shortcuts) | They enter a known room by a new door and understand how the places fit. | From the ability back to the middle of the map, the shortest way is the same corridor in reverse with nothing changed. | Let the way end above or beside an earlier room and open a one-way door or a breakable wall there. Put something new in the old room. If a way closes behind the hero, what they carry must open one ahead. |
| 6 | Map and saving | One look tells where they are, where they have been and what is still open. | With the map open, a tester cannot name one place to try next. Or a loaded game starts in a place that cannot be left. | Draw the boxes from the room data. Mark visited rooms, save points, unused exits and closed places already seen, these with the look of their gate; let the player add marks. Save abilities, the list of step 3, visited rooms and the name of the save point. What was found is kept from the moment it is taken: a death costs only the way from the last save point (own judgement). |
| 7 | Rewards off the main way, and one boss | Side ways pay off, and the boss asks for the ability just learned. | A dead end holds nothing to take, see or learn. Or the new ability makes no old enemy quicker to pass or beat. | Give each dead end health, a tool, a view or a secret. Try each enemy against everything the hero can do, because every ability changes the fight. The boss announces each blow with its body and a sound, at least half a second ahead (own judgement). |
| 8 | Can it always be finished? (reachability check) | They never have to start over because of an odd order. | At 15 rooms or more, no script says whether the end can be reached from every room, with every set of abilities the hero can have there. | Write what each passage needs as data. Start with nothing, mark every room in reach, take what lies there, repeat until nothing changes: this shows that the end can be reached, but misses traps. For traps list, move by move, every pair of room and abilities the hero can arrive with; the same search from each pair must still reach the end. Below about 15 rooms the plan on paper is enough. |
| 9 | A second region in blocks, then art | The new place has its own colour, shape and danger, and joins the first in two places. | A tester who saw both large regions cannot say which one a picture shows. | Play the whole small world in plain blocks from start to end before anybody decorates. Hollow Knight was playable as black blocks first, and Ori's levels were approved in blocks. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Pace of the whole small game | an enemy and something to pick up in the first room; the first ability within 2 minutes, in room 3 or 4; the next ones 4 to 6 minutes apart; a room takes 20 to 40 s | own judgement; far shorter than in the known games |
| A larger game after it | 30 to 60 rooms, 3 or 4 abilities, 2 or 3 regions with a boss each, 1 to 2 hours | own judgement |
| Rooms in a full game | 255; 362 | Super Metroid; Hollow Knight; both counted in data collected by players |
| Doors, dead ends | about 2.5 doors for each room; 3 rooms in 10 have only one neighbour | Hollow Knight, same data; dead ends in Super Metroid 26 percent |
| Doors to the nearest save point | half of all rooms within 2 to 3, nine in ten within 3 to 5 | Hollow Knight the lower, Super Metroid the higher values; same data, gates and one-way drops ignored |
| Gates an ability opens at first | 1 or 2, the needed one around the corner; a later ability opens many at once | Silksong, analysis by Game Maker's Toolkit |
| For each ability, in the whole small game | at least 4 places that need it (the first version has 3), not all in one region, each missed without it by a full block | own judgement |
| Fast travel | usual in larger games, where a way back can take 10 minutes or more; a small game does without | an observation in an article on Game Developer, no rule |

## What players take for granted

- Closed places that can be recognised again hours later.
- A map, or a clear reason in the game why it is not there yet.
- Abilities that are fun in open space and not only keys; old enemies and jumps become easy.
- A death does not cost a long walk.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "I do not know where to go" | the open area grows with every ability, and nothing says which edge is new | close the way back for a while, place the next gate nearby. Lost with a plan is fine, lost without one is not |
| Thinks the game is broken and stops | the only way on is a breakable wall that looks like all the others; reported by players of Metroid Dread | on the main way a crack, a sound or an enemy that shows it. Walls without a sign only for optional secrets |
| Is shut in (softlock) | a one-way drop or a closing door can be entered without the ability that leads out | put the ability inside or add a way out; as a safety net, a jump back to the last save |
| Skips a gate, and the story or a boss breaks | the gate is missed only barely, and later events assume an order | decide for each skip: allow it and let events check what has happened, or widen the margin. Let fast players test |
| "It is just a coloured key" | the ability works only on its own kind of door | a use in ordinary moving or in a fight, or drop it |
| Runs into the same boss again and again | what they lost at death lies in front of it | drop nothing, or let it be fetched from another road |

## Tests

- **Finish, and no traps.** The script of step 8 reaches everything from the start, and the end from every room with every set of abilities possible there.
- **Doors.** Every door leads to one that leads back or is marked one-way, no room is missing, no name exists twice.
- **Gates.** A bot with the best run-up tries each gate 100 times without its ability: no success, except at skips marked as allowed.
- **Save and load in every room.** Abilities, taken things, opened doors and the place are the same afterwards.

## Not at the beginning

- A large world: Hollow Knight's team still had to cut a whole region, and Axiom Verge took one person about 5 years, the first ones in the evenings.
- Maps made by chance: Hollow Knight's team tried shuffled rooms and gave them up as messy and dull.
- Every order of play: events may then never assume what came before. Begin with one or two allowed skips.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:platformer` for run, jump and dash from the side, `gamedev:level-design`
for gates and a check for traps, `gamedev:save-systems` for what is saved and how, `gamedev:camera-systems` for a camera that stops at the edge of a room,
`hit-feel:hit-event-contract` for one swing that hits once.

## Sources

Hollow Knight: [how its map was planned](https://habr.com/ru/articles/339554/), a Russian translation from PC Gamer; [rooms and doors](https://github.com/homothetyhk/RandomizerMod) and
[the check of what can be reached](https://homothetyhk.github.io/RandomizerCore), by players. [Silksong's world](https://gmtk.substack.com/p/the-world-design-of-hollow-knight). Super Metroid:
[rooms](https://github.com/vg-json-data/sm-json-data), by players; [how it guides](https://gamedeveloper.com/design/the-invisible-hand-of-super-metroid).
[Uses of abilities, fast travel](https://www.gamedeveloper.com/design/the-foundation-of-metroidvania-design). [Ori](https://www.gamedeveloper.com/design/q-a-designing-the-gorgeous-metroidvania-i-ori-and-the-will-of-the-wisps-i-).
[Lock and key graphs](https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons). [Metroid Dread's hidden wall](https://kotaku.com/you-re-probably-not-actually-stuck-in-metroid-dread-1847918773).
[Axiom Verge](https://blog.playstation.com/2015/03/31/the-development-of-axiom-verge-a-5-year-retrospective/). The first version, the order, the forks, the check for traps and most "Missing when" tests are this plugin's own judgement.
