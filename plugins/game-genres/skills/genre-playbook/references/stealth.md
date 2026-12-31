# Stealth

The player watches people who do not know they are being watched, makes a plan, and slips through the gap. It stays good because the guards are
predictable enough to plan for and quick enough to punish a sloppy plan.

**Ask once:** do you look at the scene from above, where each guard's sight is painted on the floor, or through the character's eyes, where you peek
and listen (C)? Without an answer: from above (A). It is quicker to build, and people understand at once why they were caught.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| A. From above, often several characters (real-time tactics) | the whole scene and each guard's sight are visible; guards run like clockwork; players save all the time | Commandos, Shadow Tactics, Desperados III |
| B. From the side, in two dimensions | light, sight and noise can be shown exactly. The cheapest kind that still feels complete | Mark of the Ninja, Gunpoint |
| C. Through the character's eyes | nobody sees what a guard sees, so sound and one sign for "how visible am I" carry it | Thief, The Dark Mod, Dishonored |
| D. Over the shoulder, with a fight | being seen leads into a second game, the fight, and both have to work | Splinter Cell: Blacklist, Metal Gear Solid V, The Last of Us |
| E. In turns | no reflexes; the game shows exactly what each guard will see, and an alarm climbs every turn | Invisible, Inc. |

## The first version

- **Has:** one closed courtyard with an entrance, one thing to take that is seen from there, and an exit; cover; two guards on fixed rounds;
  quick loud and slow quiet walking; being noticed takes a moment and shows; a stone to throw; a guard who comes to look, finds nothing and goes back; a retry in about a second.
- **Leaves out:** fighting, disguises, an alarm for the whole map, bodies to drag, upgrades, a second floor, light and shadow as a rule.
- **Is good when:** a stranger stops, watches a guard's full round, goes through the gap, and after being caught says "I went too early", not "unfair".
- **The whole small game:** three places that get harder, all shown at the start, with two or three ways through each. Each place brings a guard or a tool the
  one before did not have: two kinds of guard, one watcher that does not walk, two tools. A line on the screen names the next aim; a goal in each place that
  is more than the exit; a mark for whoever was never seen; an ending after the third.

## Order of building

It can be played after step 1, and step 3 completes the first version. A and B draw sight on the screen; C and D use a mark that points at the guard, and C
one more sign for how visible the player is. D builds its fight after step 7; until then being seen means being caught, and from step 7 on running and hiding.
E shows in place of step 2 the cells each guard will see next turn, lets an alarm climb every turn, leaves out step 4, and counts in cells and turns, so the
numbers below are not for E.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | A way past one guard, with quick and quiet walking (route, goal, fail, restart) | There is a gap, and I have to wait for it | Record the guard for two rounds. No stretch from cover to cover is free long enough to cross quietly, or the room can be crossed without waiting once | Gap = distance divided by quiet speed, plus about a second. The whole round can be watched from a safe place; the guard stops at two points. Quick steps are heard inside a small circle. Until step 2, seen or heard means caught |
| 2 | Being seen takes a moment, and shows (detection meter) | He noticed something. I still have time | Step into the middle of his view, close by, for a fifth of a second and back. The player is caught, or the warning is missing on the screen or in the sound | Test distance, then angle, then one ray to the chest. Seen: a value fills by elapsed time; unseen: it falls. Faster when near, central, standing or already suspected. A mark fills and points at him, a sound starts with it. Until step 7 a full mark means caught: back to the entrance of this place, and what was taken is back in its old place. From step 7 on only a guard who reaches the player catches him |
| 3 | One way to make a gap (distraction) | I made that gap myself | Throw a stone behind him. He stays where he is, or walks to the player and not to the stone | The noise is an event with a place. He goes to that place, looks round, finds nothing, returns to his round. Aiming is easy: the plan is the skill, not the hand |
| 4 | A sensible shape for what he sees (view shape) | He saw me right beside him, and not when I was a speck far to the side | Stand 1 m beside his shoulder: missed. Or stand at the far end of his reach and at the edge of his view (25 m in C, about 10 m from above): caught as fast as in the middle | Two shapes: wide for the first metres, narrow beyond, each with its own time to fill; the first that holds the player counts. At touching distance no angle test. Picture and rule come from one function |
| 5 | Noise that goes round walls, not through them (hearing) | I ran, and he turned his head | Run behind a thick wall with a long way round. He reacts as if the player stood beside him | Give each noise a place, a reach and a kind. Measure the reach through doors and windows, not in a straight line. Reach of steps grows with speed. Show it as a ring, or in C and D by his turning head |
| 6 | Suspicion in clear stages (calm, curious, searching, alarmed) | He is only curious. He goes to where I was, not to where I am | Log the stages for ten minutes. A guard goes up a stage and back down again within a second, or goes from calm to alarmed with neither player nor body in plain view | Up quickly, down slowly through each stage; entering takes a higher value than leaving. After a rise ignore small new signs for 2 to 3 s (The Dark Mod). Send guards to the last seen place, and mark it, for example with a pale outline |
| 7 | Searching, and giving up | They look in the wrong corner. I can move | Testers sit still until the search is over, because there is nothing they could do meanwhile | Take places near the last seen point that cannot be seen from it, for two guards at most. After a set time one says that he gives up, and all return a little more watchful |
| 8 | Guards one can read without a mark (posture, voice) | I heard why he stopped | Turn all marks off. At 15 m a calm guard and a searching one look and sound the same | Each stage has its own walk, its own way of moving the head, and a short spoken line that names the cause: a step, an open door, a missing friend. The head turns before the body |
| 9 | More tools (quiet takedown, hiding places) | There was another way, and I found it | Watch three people in one room. All take the same way at the same moment | A quiet takedown from behind, paid for with a body others find or a friend who is missed. Add a tool only if it opens a new way through a room that exists |
| 10 | Saving that invites trying things | Let me see what happens if I throw it there | Fail at the last guard: rooms already solved come again. Or save during a search and load: he stands at his post | Save at the start of each room and on a key; keep several, and mark those made during a chase. From step 1 on hold each guard's state in one record: position, place on the round, stage, meter, last seen place, timers, random seed |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Guard's round in the first place | 12 to 16 s with two stops of about 2 s, so that the first gap is crossed after about half a minute; a stone keeps him away about 8 s | own judgement |
| Time in view until noticed | 1 to 2 s; much shorter in a fight, longer while never seen | The Last of Us, published by its makers |
| How far and how wide he sees in full light | certain below 15 m, fading out to 40 m, known as an enemy only below 20 m; 150 degrees wide, 120 high | The Dark Mod (C), code read and project wiki. From above 8 to 12 m (own judgement) |
| Loudness against walking | running +8, crouched -2, creeping -5, creeping crouched -7, in units like decibels | The Dark Mod, code read |
| Five stages: where they begin, how long they cool | at 1.5, 6, 10, 18, 23; about 5, 8, 25 and 65 s, so about 100 s from top to calm | The Dark Mod, project wiki, a slow game; the sum is ours |
| From being seen until the search begins | about 30 s, down from 2 minutes: one guard goes as soon as the player is over 5 m from the supposed place, otherwise after 10 s or more without sight | The Last of Us, tests with players by its makers. The search itself: 20 to 40 s in a fast game, up to two minutes in a slow one (own judgement) |
| Alarm in the whole small game | the search begins 5 s after sight is lost and lasts 10 to 15 s; all are calm after about 25 s | own judgement; the times in the two rows above belong to games of many hours |
| Hearing of guards off screen and far enough away | half, for certain noises only: a deaf guard is unfair too | Splinter Cell: Blacklist, published by its makers |
| When a silent friend is missed | in earshot for 10 s, then 5 s of silence, then one goes to look; a long pause before the next time | Splinter Cell: Blacklist, published by its makers |

## What players take for granted

- Crouching, and more than one way through each room. Going round a corner hides the player only if the lead is more than twice the width of the corridor (calculated, both in the middle of it).
- Being seen is not the end at once: there is a way to run and hide again (from step 7 on).
- A guard can be taken out quietly from behind.
- Guards notice bodies, open doors and missing friends.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "I was caught by nobody" | sight or hearing was right, but nothing told the player | halve hearing off screen as above, let the guard say what he heard, point the mark at him |
| "This low wall was safe a moment ago" | many points on the body, so one shoulder decides | one point at chest height while hidden (The Last of Us), or 8 points and a fixed count for each posture (Splinter Cell: Blacklist) |
| Sits in a corner after every alarm | from alarm to search takes too long, or the search leaves no gaps | send one guard early to check; two searchers at most, and a time after which they give up |
| Loads a save the moment anybody notices | being noticed is as bad as having failed | more time to break off. Shadow Tactics slows the game down while the view fills |
| Laughs at the last guard, who strolls through an empty yard | guards react to bodies and not to absence | the missing friend from the numbers above |

## Tests

- **Price list:** time a dummy at 2 to 20 m and 0 to 90 degrees. Nearer is never slower, crouched never faster, and the time at
  30 and at 144 frames a second differs by less than a tenth of a second.
- **Picture is rule (A, B):** 1,000 random points round a guard. "Inside the drawn shape" and "he can see it" agree at every one.
- **Gap finder:** note for three rounds of all guards which places are seen when. A quiet way from entrance to exit exists, and it has to wait at least once.
- **Three scripts:** one runs straight for the thing and the exit, one waits for the gaps, one also throws the stone. The first is caught nearly every time,
  the second gets through, the third is quicker (own judgement). If running wins, keep the exit shut during an alarm or let guards chase faster.
- **Saving:** save at 30 random moments, play 10 s with recorded input, load, play the same input. In nearly all of them every guard is in the
  same stage and within about a metre of the same place; an exact match each time can be expected only if the rules run in fixed steps.
- **Why:** after each time a stranger is caught, ask who saw or heard them. At least four of five answers are right (own judgement).

## Not at the beginning

- A fight as the answer to being seen: a second game with weapons, cover and balance.
- Light and shadow that decide: the rule has to match what the eye sees, on every screen. In C begin with marked dark zones that are on or off.
- Hiding in plain sight as in Hitman: crowds, disguises and rules for each room. This page has no steps for it; say so and offer A.
- Large open maps: the lead designer of Mark of the Ninja found them terrible in two dimensions. Build small rooms with two or three ways.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:game-ai` for rounds, senses and finding a way,
`gamedev:ai-behavior-trees-utility-ai` when stages flip or a guard chases on after losing sight, `gamedev:level-design` for rooms and their order,
`gamedev:dialogue-systems` for what triggers a guard's line, `gamedev:camera-systems` for C and D, `gamedev:save-systems` for step 10.

## Sources

[The Last of Us, guards](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf) and [noise](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter33_Infected_AI_in_The_Last_of_Us.pdf). [Splinter Cell: Blacklist, senses](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter28_Modeling_Perception_and_Awareness_in_Tom_Clancy's_Splinter_Cell_Blacklist.pdf). The Dark Mod, [stages](https://wiki.thedarkmod.com/index.php/AI_stats) and
[code](https://raw.githubusercontent.com/stgatilov/darkmod_src/master/game/gamesys/SysCvar.cpp). Thief, [view shapes](https://www.gamedeveloper.com/programming/building-an-ai-sensory-system-examining-the-design-of-i-thief-the-dark-project-i-) and [sign for visibility](https://www.gamedeveloper.com/design/building-the-original-i-thief-s-i-revolutionary-stealth-system). [Mark of the Ninja, feedback and rooms](https://www.gamedeveloper.com/design/-i-mark-of-the-ninja-i-s-five-stealth-design-rules).
[Shadow Tactics, noticing](https://www.gamedeveloper.com/design/game-design-deep-dive-dynamic-detection-in-i-shadow-tactics-i-), [Desperados III, routes](https://gamedeveloper.com/design/designing-the-real-time-stealth-and-combat-of-i-desperados-iii-i-), [Shadow Gambit, saving](https://www.gamedeveloper.com/design/how-shadow-gambit-the-cursed-crew-was-able-to-make-save-scumming-a-central-mechanic).
The order, kind E's changes, the "Missing when" column and the rule about saving during a chase are this plugin's own judgement.
