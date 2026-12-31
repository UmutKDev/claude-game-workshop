# Fighting game, one against one

Two players keep guessing the right distance and the right moment for the next blow. It stays good because every choice loses to another one:
a blow beats a grab, a block beats a blow, a grab beats a block, a blow upwards beats a jump.

**Ask once:** will two people play on one screen, one person against the computer, or must it work over the internet? Without an answer: two people
on one screen, a simple computer opponent later, and the first kind of the table.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Few moves, one button each | nothing to learn by heart; the smallest one, good for a first project | FOOTSIES (its code is public), Fantasy Strike |
| On the ground, seen from the side | walking, quick blows and punishing a miss decide; a jump is slow and risky | Street Fighter 6, Samurai Shodown |
| Running and dashing through the air | long combos; needs more ways to defend before it is fair | Guilty Gear Strive, BlazBlue |
| With a step to the side (3D) | each blow either follows such a step or misses: note it for each one; long lists of moves | Tekken 8, Virtua Fighter, Soulcalibur |
| Teams of two or three | helpers on call; multiplies all work on balance and animation | Marvel vs. Capcom, Skullgirls, Dragon Ball FighterZ |
| Knocking the other off the stage (platform fighter) | damage makes hits throw further. Steps 1, 3, 4, 5, 9 and 10 fit; in step 4 a life is lost by leaving the stage. Movement from `gamedev:platformer` | Super Smash Bros., Rivals of Aether |

## The first version

- **Has:** a flat stage with two walls, one character for both sides, drawn as a box, that walks, blocks, has a quick and a strong blow, and rounds.
- **Leaves out:** a second character, jumping, crouching, turning the stick for a move, a power bar, long combos, menus, story, online play.
- **Is good when:** two people who have finished a match start the next one without being asked.
- **The whole small game:** two characters who fight differently, each with five or six blows, a jump, a crouch and a throw; three computer opponents in a
  row, all shown from the start: the first can be beaten with walking, blocking and the two blows, the second blocks most blows and has to be grabbed, the
  third often jumps in. A win opens the next one, and a lost match repeats only that opponent. Best of three rounds with a clock; freeze, spark and sound on
  each hit; a stage with depth. The start screen names six keys at most; the grab and the upward blow are told when the opponent that asks for them comes.

## Order of building

It can be played after step 4, and the first version is complete after step 7. Until step 9 the opponent is a second person at the same screen, or a dummy
that blocks or repeats a recording. Online, if wanted, comes right after step 6, while the fight is small; dashes through the air in step 8; a team after it.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | The fight advances in equal steps, apart from the drawing (fixed tick, deterministic) | the same press at the same moment gives the same result | the same recorded buttons, played twice, end in different positions or life | 60 steps a second, all times counted in steps. Each reads only the last state and both sides' buttons, stored as left and right. One structure that can be copied holds the whole fight, also the seed of chance. Drawing only reads it |
| 2 | Two bodies that walk, face each other and stay apart (push boxes) | both feel solid and are always in the picture | walked into each other or a wall they tremble, stand inside each other or get through | A box only for pushing: on overlap move both by half of it, then keep them on the stage. Turn round only while free to act. The camera looks at the middle between the two; where one can step aside it turns with them |
| 3 | One quick blow as a table of steps (startup, active, recovery) | a blow has a beginning, a moment that hurts and one in which it can be punished | pressed 3 steps before the fighter is free it does not come, or its areas cannot be shown step by step | For each step an area that hurts (hitbox) and one that can be hurt (hurtbox); an arm stays open to hits a little after it stops hurting. One swing counts once. An early press is remembered for a few steps (input buffer) |
| 4 | Life, rounds, rematch (round loop) | there is something to win, and it goes on at once | after a loss a rematch takes more than one press, or something of the old match is left over | States: intro, fight, knock-out, result, again. One function resets the whole structure. Both falling in the same step is a draw. Until step 7 one clean hit may win the round |
| 5 | What a hit does: freeze, stagger, push (hitstop, hitstun, pushback) | the blow has weight, and one sees that it landed | a tester with the sound off cannot say which hits connected | The table of the blow says how long both freeze, how long the victim staggers and how far he slides. The freeze is a count inside the fight and no slower clock of the engine. Buttons are read on during it |
| 6 | Blocking, and what beats it (guard; throw or guard limit) | one can defend, but not for ever | one side only blocks for a whole round, and the other has no way to win it | Holding away from the opponent blocks; the stagger is shorter than after a hit. Against it a grab at short range, which the same buttons pressed within a few steps undo, or a few blocks after which the guard breaks |
| 7 | A strong blow, and one blow that follows from another (cancel, combo limit) | a clean quick hit can become a big one | no strong blow can be punished when it was blocked, the same hits repeat without end, or one opening takes more life than you decided | A second table says from which steps of which blow one may go into which other, normally only after touching the opponent. Later hits in a row do less damage, and the stagger shrinks or a count of air hits runs out |
| 8 | A jump, and one blow that beats it (anti-air) | jumping over a blow works, and is a risk | a player who only jumps in and strikes wins most rounds against one who knows the answer | Long enough to be answered: about 45 steps, says an article by a community expert. One blow from the ground hits above the head and beats a body in the air. No jump at all is a fair choice, as in FOOTSIES: then skip this |
| 9 | A computer opponent that can be fooled | one can practise alone, and it makes human mistakes | stand still at three distances: it always does the same, or it blocks everything. Or somebody who only walks, blocks and uses the two blows cannot beat the first opponent | It presses buttons like a player: a short list for each band of distance, picked by chance, every so many steps. It sees the fight of 12 to 20 steps ago (own judgement). Difficulty changes timing and chances, not damage: the first opponent sees latest and holds a clear pose for half a second before its strong blow (own judgement) |
| 10 | Online play that guesses and corrects (rollback netcode), only if wanted | a friend far away feels close; now and then a fighter jumps a little | going back one step and computing it again gives another state (sync test) | Save each step and guess that the other side keeps holding its buttons. After a wrong guess load the old state and compute up to now before drawing. Sounds and sparks start only after that. Libraries for this exist |

## Numbers to begin with

| Value | Start (a step is 1/60 s; FOOTSIES counts in 1/50 s, so take its steps times 1.2) | From |
| --- | --- | --- |
| Freeze on contact | light 9, medium 11, heavy 13 steps; projectiles freeze only the victim | several games compared by a community writer, Street Fighter 6 on a community page; Ultimate Mortal Kombat 3 has none |
| Early press that still counts | 4 steps, 5 when getting up | Street Fighter 6, community page |
| Grab | takes hold on step 5, lasts 30; escape within 9 steps after the opponent's press | Street Fighter 6, community page |
| Quick blow | hits on step 5, hurts for 2, lasts 22; the victim staggers 17, after a block 15; freeze 12 | FOOTSIES, code read. About even on hit, 2 behind when blocked (own arithmetic) |
| Strong blow | hits on step 12, hurts for 4, lasts 44; the victim staggers 23 after a block | FOOTSIES, code read. About 9 behind when blocked: the quick blow punishes it (own arithmetic) |
| Stage and rounds | 10 units wide, start 4 apart, forward 2.2 and back 1.8 a second; 3 blocks; first to 3 rounds | FOOTSIES, code read. Its quick blow never wins, it opens the way for the strong one |
| Life and clock, once a strong blow no longer wins the round | a round is about 10 quick or 4 strong clean hits long; clock 60 s; first to 2 rounds, so a match takes 1 to 3 minutes | own judgement; the 3 rounds above belong to rounds that one blow decides |
| Damage of later hits in a row | 100, 80, 80, 60, 60 %; after a light start 100, 90, 80, 70 % | Street Fighter 6, guide site; another source counts 100, 100, 80, 70 % |
| From press to picture | 5 pictures at 60 a second or fewer (own judgement) | a testing site filmed games on PS4: 4.2 (Guilty Gear Xrd) to 8.0 (Dead or Alive 6) |

## What players take for granted

- No chance in damage or reach, and the same rules for the player on the left and on the right.
- A clock for the round, and buttons that can be changed, on gamepad and arcade stick too.
- A practice room: endless life, visible hit areas, a dummy that blocks or repeats what it was shown.
- Online play of the kind in step 10, if online is offered at all.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "The special move comes only sometimes after a hit" | presses during the freeze, or just before the fighter is free, are thrown away | keep the press and carry it out on the first step after the freeze |
| A dash comes by itself when the two change sides | forward and back are stored, so a held direction turns into a new press | store left and right, translate when the command is checked |
| "It hit on my screen and not on yours" | hit areas follow the animated skeleton, or walls follow the camera: both depend on the speed of drawing | areas from the table of step 3, walls from the state of the fight; the sync test on every build |
| In the corner the same blows repeat without end | the victim cannot slide back at the wall, so the distance never grows | the push that the wall swallows goes to the attacker (own judgement) |
| "The computer cheats" | it reads the button before the first picture of the blow, as in Street Fighter II, and never fails | the late view of step 9, and some blows let through on purpose |

## Tests

- **Replay:** 60 seconds of buttons, run twice without drawing: the same checksum on each step. With left and right swapped: the same hits and damage.
- **Table:** a script lets each blow hit and be blocked and prints who is free first. When the strong blow is blocked, the quick blow lands in return.
- **Loop search:** a script tries all follow-ups for 10 seconds after every hit: no row repeats without end, and the longest takes no more life than you
  decided in step 7 (half of it is a start, own judgement). Where one strong blow wins the round, as in FOOTSIES, look only for rows without end.
- **Three scripts** against each opponent, 100 matches: one hammers the quick blow, one walks into reach, blocks and answers, one also grabs, strikes upwards
  and lets blows follow. Over all opponents each wins more than the one before; the second wins most matches against the first opponent, the hammering one few
  against the other two (own judgement).
- **Computer against itself,** 1,000 rounds, same character: the left side wins 45 to 55 %, and no round lasts longer than the clock.

## Not at the beginning

- A second character: own animations, and a trial against all others. Finish one first, then change reach, speed and recovery, not only damage.
- Turning the stick for a move (motion inputs): needs tolerance and care at every change of sides. One button and a direction do.
- Online play added late: about 8 person-years for the released Mortal Kombat X, about 2 weeks for Skullgirls early on. Decide in the first week.
- Drawn or filmed animation: one developer alone ended with just over 3,500 pictures of figures for the whole game, those in the background included;
  each main character has 40 actions.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `hit-feel:hit-event-contract` when one blow counts several times,
`hit-feel:impact-layers` for sparks and flash, `hit-feel:input-through-freeze` for lost presses, `gamedev:input-systems` for gamepads and changing buttons.

## Sources

[FOOTSIES](https://github.com/hifight/Footsies), read and not run (GPL-3: take ideas and numbers, no code into a closed project). [Freeze](https://sonichurricane.com/?p=1043).
Street Fighter 6: [steps](https://scrapbox.io/1cc/%E9%81%8A%E6%88%B2%E6%A9%9F%E5%88%B6(%E5%BF%AB%E6%89%93%E6%97%8B%E9%A2%A86)), [damage](https://diamondlobby.com/street-fighter-6/how-scaling-works-sf6/).
Online: [GGPO's guide](https://raw.githubusercontent.com/pond3r/ggpo/master/doc/DeveloperGuide.md), [how it works, with the jump](https://words.infil.net/w02-netcode-p4.html),
[what it cost others](https://words.infil.net/w02-netcode-p5.html). [Delay in shipped games](https://displaylag.com/video-game-input-lag-database/).
[Street Fighter II's opponent](https://sf2platinum.wordpress.com/2017/01/20/the-ai-engine/). [Change of sides and drawing speed](https://haihala.github.io/blog/wag-playtest-1).
[A game made alone](https://www.gamedeveloper.com/design/-rage---development-postmortem). The order, step 8, "Missing when" and the limits in the tests are this plugin's own judgement.
