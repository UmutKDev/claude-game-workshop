# Endless runner and one-button game

The game runs by itself and the player decides only when to press. It stays good because the pace climbs until they fail, the failure is plainly
their own, and the next try starts before they can put the phone down.

**Ask once:** seen from the side with one button to jump, or from behind with three lanes and swiping? Without an answer: from the side with one button.
It needs little art and works with key, mouse and touch alike.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Side runner | One action, the jump. The tension comes from gaps and speed. The smallest to build. | Canabalt, Chrome's dinosaur game, Alto's Adventure |
| Three lanes, seen from behind | Swipe left, right, up and down on a track of ready pieces; coins show the way. Needs far more art. | Subway Surfers, Temple Run |
| One press, one result | A press flaps, turns, or lifts while it is held. No landing place to reach. Runs may last seconds. | Flappy Bird, Jetpack Joyride, Super Hexagon |
| Step by step | The player sets the pace, and a slow threat pushes from behind. | Crossy Road |

## The first version

- **Has:** a figure that runs by itself; one press to jump, a longer press to jump higher; ground made ahead and removed behind; one obstacle to jump and one
  gap; speed that grows up to a limit; distance as score, the best one kept; death and a new start with the same button. Other kinds: their action from step 1.
- **Leaves out:** coins, shop, figures to buy, missions, advertising, power-ups, a second world, an online board. Tries that run out and
  refill with time stay out for good.
- **Is good when:** testers start again and again without being asked (last test below). If not, coins and skins will not repair it.
- **The whole small game:** about 15 pieces of way in three surroundings, the second after about 25 seconds of a run and the third after about 60, so that a
  beginner sees both within a few runs (own judgement); two powers that last a few seconds, coins with a use, a best distance to beat, music that grows
  with the speed; three small tasks at a time, one of which succeeds in the first run. Every three finished tasks open a power, a figure or a new
  kind of piece. Coins and finished tasks stay after a death.

## Order of building

It can be played after step 3. The kinds part in step 1. One-press games may leave out the growth in step 2, as Flappy Bird does, and need no pieces (step 5).
Step by step: in step 2 a threat from behind takes the place of the running speed. Coins (step 6) belong to three lanes; the others can do without.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | The one action, alone on flat ground | It answers at the press, every time. | Starts when the finger lifts, or over 2 frames late. Side runner: a 50 ms press jumps as high as a long one. Lanes: swipes in mid-jump are lost. | Side runner: keep the upward speed only while the button is held, up to a limit. Lanes: change lane, jump and slide, each by a swipe that may cut the last one short. One press, step by step: one result, always the same. |
| 2 | Forward by itself, faster up to a limit (speed curve) | A slow start that everybody survives, clearly faster after half a minute. | After two minutes nothing is harder than at the start: not the speed, not the gaps, no new pieces. | Multiply the growth by the frame time. Rise quickly at first and slowly later. Bring the world back to zero at intervals, so that positions do not grow without end. |
| 3 | Obstacles spaced by speed, death and a new start (instant restart) | Hard, but there is always a way through. One press and it runs again. | A simulated perfect player dies. Or more than 2 s pass between the press for a new run and the first movement. | Smallest distance = present speed x (jump time + reaction time) + width of the obstacle; largest about 1.5 times that. Without jumps: the next opening can be reached in time. On death reset speed, pieces, score and random numbers; load nothing. |
| 4 | Forgiving edges and hit areas (coyote time, small hitbox) | Last-moment jumps work, and grazing something is fine. | The hit area is as large as the picture. With edges to fall from: at the start speed a press 50 ms after the edge never jumps. | Set the allowance after the edge as a time and not as a length, or it vanishes at high speed. Make the hit area clearly smaller than the picture, and low obstacles very flat. |
| 5 | Pieces made by hand, chosen by rules (chunks, budget) | It looks designed, and new tricks come one after another. | Log the pieces of a 2 minute run: the same one three times running, or a hard one in the first 10 seconds. | Give each piece a cost and a lowest speed. A growing budget decides what may come. Forbid repeats and bad pairs. After a hard stretch comes an easy one. A new kind of piece comes alone at first, and it or a sign for it is seen a full second ahead (own judgement). |
| 6 | Coins that show the way and tempt off it | The arc of coins teaches the jump; the greedy line is riskier. | A bot that takes every coin lives as long as one that takes none. | Put most coins on the path of a good jump and a few on the harder line (own judgement). |
| 7 | Goals beyond distance (missions, a mark at the record) | A reason for one more run on a bad day. | After three runs a tester cannot name anything they were working towards. | A flag in the track where the own record was; on the first run it stands where the next surroundings begin. Then three small open tasks at a time, an easy, a middling and a hard one, shown after each death with what is still missing. Before a task is dealt, ask whether this player can do it now, with the figure, the powers and the distance they have. One may be swapped without paying. That comes first, and only then things to buy (own judgement). |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Speed, side runner | from 100 to at most 800 pixels a second on a picture 480 wide, about 50 s from one to the other | Canabalt, published by its maker; the 50 s are a sum of his steps |
| Speed, three lanes | from 5 to 10 units a second, 0.2 more each second; 10 pieces ready ahead | Unity's public sample runner, code read |
| Time to see what comes | never under 0.6 s; people need about 0.3 s to react | Canabalt, published. Chrome's dinosaur game ends at 0.65 s, calculated from its code |
| Largest gap | 0.7 x speed x the time your own full jump stays in the air, so that it still works after one stumble | own formula after Canabalt. There it is two thirds of the distance run in one second, which takes a jump of about 0.95 s to cross after a stumble (calculated) |
| Jump | upward for at most 0.35 s while held; under 0.08 s counts as a tap | Canabalt, published. In the air 0.57 s in the dinosaur game, 0.4 s in the lane sample, both calculated from code; with these jumps Canabalt's gap cannot be crossed |
| Hit area | 12 x 14 of a figure of 24 x 24 pixels | Canabalt, published |
| Late jump after the edge | 50 to 80 ms at every speed | own judgement, more generous than Canabalt: its 8 extra pixels are 80 ms at the start and 10 ms at top speed |
| Stumble instead of death | 30 percent of the speed is lost, so a mistake also makes it easier; once there are coins or powers, let it cost some of them too, or stumbling on purpose pays | Canabalt, published; the second cost is own judgement |
| Quiet start | no obstacle for 3 s; a new kind, the flying one, after about 42 s | the dinosaur game, code read |
| Swipe | counts after 1 percent of the screen width, while the finger is still down; the longer direction decides | Unity's sample, code read |

## What players take for granted

- One thumb is enough, and it runs within seconds of opening, also without internet.
- The own best score is always in sight, and a new start needs no menu.
- A call pauses the game, and a short countdown leads back in.
- With the sound off nothing is lost.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "Nobody can get past that" | pieces come by chance, without a look at speed and jump | the distance rule of step 3, and the perfect player of the tests |
| Says it is faster on a phone with 120 pictures a second | the speed grows by a fixed amount in each frame | multiply by the frame time, or run the rules in fixed steps |
| Flies over the landing place at high speed | the jump always lasts the same time while the speed rises | widen the pieces with the speed, or fix the length of the jump and let it grow gently |
| "I pressed and it did not jump" | a press just before landing is dropped, or a swipe is read when the finger lifts | remember a press for about 0.1 s (jump buffer, own judgement); read the swipe while the finger moves |
| Feels a hitch every few seconds | a whole piece is built in one frame | build ahead, spread over frames, and use pieces and coins again |
| Nothing moves on, the same three tasks again and again | none of the three can be done just now, and none can be swapped. [A player of Ski Safari](https://apps.apple.com/us/app/id503092422) was stuck like that: two needed what was not there yet, the third was too hard | ask before dealing whether it can be done; one free swap |
| Never sees the result | the jump pressed in panic starts the next run | ignore the button for 0.3 to 1.2 s; a tap on the restart button counts at once. The dinosaur game does this with 1.2 s |

## Tests

- **Perfect player.** A bot that knows jump and speed plays 10,000 seeds of 3 minutes, rules only and no picture: no death. Print the seed of any.
- **Clumsy player.** The same bot with a random error on each press (begin with a spread of 0.08 s, from a rough model) plays 1,000 seeds for up to
  10 minutes: its median time of death shows the difficulty; 30 to 60 s suit a first-time player (own judgement). Keep the spread and compare after
  each change. A fixed delay shows nothing: that bot dies at the first obstacle or never.
- **Same seed, same presses** at 30, 60 and 120 frames a second: the distance at the end differs by less than 1 percent.
- **Every task can be done.** Deal each one to a beginner's record and to one in the middle of the game, and let the bot play 200 runs for it: a task that is never finished, or already finished when it is dealt, is mended or left out.
- **30 minutes without death,** with a switch for testing: memory stays flat and the picture steady.
- **Three people, ten minutes, no word said.** Each starts again at least 5 times (own judgement). Fewer: work on steps 1 to 3, not on coins.

## Not at the beginning

- Three lanes with a city, figures and trains: the code is small, the art is the project.
- Advertising, purchases and consent windows: weeks of work and rules, worthless before people start again on their own.
- Tracks with real curves: camera, pieces and hits all have to follow. Keep it straight and bend only the picture.
- A daily run with a board for everybody: it needs a server and checks against cheating.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:platformer` for the feel of the jump, remembered presses and late jumps,
`gamedev:procedural-gen` for random numbers from a seed and a test over many seeds, `studio-core:restart-and-state-reset` for a new start that carries nothing
over, `gamedev:save-systems` for the best score, `render-pipeline:follow-camera-readability` when obstacles are seen too late from behind.

## Sources

[Canabalt's numbers, by its maker](https://gamedeveloper.com/design/tuning-canabalt). [Chrome's dinosaur game](https://github.com/chromium/chromium/tree/main/components/neterror/resources/dino_game), public code: speed, distances, quiet
start, ignored press. [Unity's sample runner](https://github.com/Unity-Technologies/EndlessRunnerSampleGame), public code: lanes, swipes, the world moved back to zero; its scene may override these values.
[Pieces and budgets in Sure Footing](https://gamedeveloper.com/design/keep-running-procedural-level-generation-in-sure-footing), [how runners grow harder](https://gamedeveloper.com/design/studying-gameplay-progression-on-runners).
No numbers worth trusting were found for Subway Surfers, Temple Run and Flappy Bird. The forks, step 3 and most tests are this plugin's own judgement.
