# Finding the way, and wanting to go on

Much advice on levels has never been tested. This page keeps what was counted with players apart from what makers say about their own games.

## What was counted

| Finding | With whom | So |
| --- | --- | --- |
| A goal 9 to 11 points lighter than what is round it (of 100) was found in half the time of one 5 or 6 points lighter | 36 people, a grey island without shadows | aim for 10 and look again below 6. No pass mark: in another study (79 and 75 people) with eight equal exits brightness did not change the choice, so light helps those who already look for something |
| Of two equal doorways the one with a flickering torch was taken in 57 of 76 choices | 38 people | one moving thing at the way on, none beside it |
| Maps with more loops and more junctions made people wander more | 10,626 players of a boat game who finished all 45 maps, map shown before | loops save the walk back and help the hunted. That they help to find the way was not shown: one large loop rather than a net of small ones (own judgement) |
| Pictures at the junctions reduced wrong turns, towers seen from everywhere did not | 56 people | something at each junction that stands nowhere else, first of all where the way turns. The commonest error was to walk straight on |
| Things out of place, hills easy to see and a patch of fog drew most visitors, dense woods fewest | 184 people in a valley | hide secrets behind something odd, high, or plainly walkable. The authors guess that a thicket reads as the border |
| Coins away from the path made people finish fewer levels; the same coins on the path did not | 27,000 players, two small web games | coins show the way. Secrets are few and lie off it |
| Texts that teach brought no more play in two simple games | over 45,000 players, three games | for walking and jumping build a safe spot that needs it |
| The easier version was played longer; where players chose for themselves, the middle one | a maths game for children | err on easy at first |
| Glass round the stairs saved 65 m of walking for each task; holes in the floor did nothing clear | 149 people, virtual buildings | from where one arrives on a floor, the next stairs are in sight |

We found no measured answer to: how long a rest should be, how many places a small game needs, whether seeing the lock before the key helps.

## What makers say

- **Teach in four steps:** alone and safe, a little harder, in a way nobody expected, then show that you can (the director of Super Mario 3D Land). Portal and Braid bring each
  new skill alone, in a puzzle with few actions.
- **Rest begins when the fight is over,** not when the last enemy was sent: Left 4 Dead holds the peak 3 to 5 s, then leaves 30 to 45 s, in a fast shooter for four.
- **Pull from many sides.** With towers and events between them, testers of Breath of the Wild either felt led by the nose or met nothing. Places that are useful to the
  player were added, and from one the next is seen. Hills hide what is behind them bit by bit; a box shows it all at once.
- **Close what has to come first,** and show the closed way early: in a Zelda dungeon one tool opens many locks seen from the start.

## The first look and the arrival

From a blind trial of two valleys with two AI readers (the README of the plugin tells it), so a hint and no proof.

- **In the first view the landmark stands free against the sky,** all of it. Both readers preferred the view with such a tree to one with a ship whose hull was hidden by a wood; one of them named the wood as the reason. Look at the first still before the wood is planted.
- **What one walked to can be entered, climbed or used,** and from there one sees the way one came. Both preferred the ship one boards to the tree with a hollow that looks like a door and is a wall.

## A budget for a small game

This plugin's own starting values, not tried. A place one only walks through: 1 to 2 minutes. A game with something to do: 5 to 8 minutes, 3 to 5 places, one new idea for each place, something new to see or do every 10 to 20 s of walking, 10 to 15 s
of calm after each peak. Two free web games were played for 8 to 20 minutes in all, about a minute for each level.

## Kinds of levels

- **Hunted, hiding:** give the check the rooms and ways. A room that every way passes is a trap for the hunted, and so is a room with one door unless it is marked as safe. Going round a corner
  breaks sight only when the lead is more than twice the width of the corridor (calculated, both in the middle of it). Between two dangerous areas lies a quiet one.
- **From the side:** in 15 levels of Super Mario Bros. there are about 1.5 challenges for each screen and 5 tiles of plain ground between two of them, half a second at a run. For comparing, not for copying.
  Count the longest stretch with nothing, and how much play a death costs.
- **From above or at a slant:** a wall 3 m high hides 3 m of floor behind it when the walls run at 45 degrees to an isometric view, 4.2 m when they run across it. Lower the walls on the side of the camera and put tall
  things beyond the path before anything is made transparent. On the main way nothing is hidden.
- **Races:** three tracks with the same length, width and longest straight are one track in three coats. In SuperTuxKart they lie between 495 and 2,521 m, 8 and 17 m, 38 and 236 m. A bend is announced by road that
  differs from the ground beside it and by an empty inside, then by a sign.
- **Puzzles on a grid:** the solver is in `gamedev:puzzle`, if that plugin is installed. Ask it two more things. Take away one wall or object and solve again: if nothing changes, it is noise and may go; then
  try the next one, for two pieces of noise can need each other. Forbid the move the level is about: if it can still be solved, there is a way round the idea.
- **Towns and hubs:** list what one does there first, then what belongs side by side. Sizes made for fights turn a shop into a stadium: a calm place has its own.

## How to check it

| Question | By |
| --- | --- |
| Is the next goal in sight, and how long is it not? | `markInSight` and `longestBlind` of the check, with `marks` in the file |
| Is there a stretch with nothing? | `longestQuiet`, with `events` in the file |
| Is the goal light enough? | on a still: mean lightness of the goal less that of a ring round it. It says where to look and decides nothing |
| Can two junctions be told apart? | for each one name the nearest thing that stands only there. Twice the same answer, or none, fails |
| Do people get lost? | one person, no help: the way they walked divided by the shortest one |

Light that leads, seen as light, belongs to `render-pipeline:light-and-grounding`, and what a pursuer does to `gamedev:game-ai`, each if installed.

## Sources

Counted: [light on an island](https://www.iccs-meeting.org/archive/iccs2025/papers/159120061.pdf), [torches, corridors, rooms](https://eprints.hud.ac.uk/id/eprint/34448/1/FINAL%20THESIS%20-%20Marples.pdf),
[loops](https://eprints.bournemouth.ac.uk/38434/3/SHQ%20%26%20spatial%20metrics_Manuscript_July2022_accepted_version.pdf), [landmarks](https://eprints.whiterose.ac.uk/74325/6/ruddler1.pdf),
[the valley](https://liacs.leidenuniv.nl/~plaata1/papers/_CHIPlay21__Shinobi_Valley.pdf), [coins](https://grail.cs.washington.edu/projects/game-abtesting/fdg2011/fdg2011.pdf),
[texts](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf), [difficulty](https://www.stat.cmu.edu/~brian/463-663/project-part-one/Optimizing%20Challenge.pdf),
[stairs](https://www.nature.com/articles/s41598-024-53420-6.pdf), levels of [Mario](https://github.com/TheVGLC/TheVGLC) and tracks of [SuperTuxKart](https://supertuxkart.net/Making_Tracks:_Gameplay_Fundamentals), counted for this page.
Said: [four steps](https://www.gamedeveloper.com/design/the-structure-of-fun-learning-from-i-super-mario-3d-land-i-s-director),
[Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf), [Breath of the Wild](https://www.famitsu.com/news/201708/31140870.html),
[locks](https://www.pcgworkshop.com/archive/dormans2010adventures.pdf), [a hub](https://gamedeveloper.com/design/level-design-postmortem-sixth-street-zenless-zone-zero-),
[quiet between dangers](https://www.blog.radiator.debacle.us/2011/07/dark-past-part-4-useful-post-or-randy.html).
