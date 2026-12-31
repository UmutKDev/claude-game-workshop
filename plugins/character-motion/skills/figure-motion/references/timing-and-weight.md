# Timing, weight and life

Starting values with their origin. Each is the taste of one game or the result of one small test, not a law. Try two values side by side and let the user choose.

## The answer to a press

- The rules answer in the next step, and the pose changes in that step. The facing changes at once; the turn or the skid is
  [played over it](https://raw.githubusercontent.com/NoelFB/Celeste/master/Source/Player/Player.cs).
- **A wait that changes is worse than a longer one that does not.** In one platform game 4 of 9 players noticed a steady 300 ms, and all 10 noticed 200 ms on average
  with a [spread of 150](https://repository.upenn.edu/bitstreams/a439e51b-65d2-4c7f-a7c4-cd752502f092/download). An action that waits for the end of a clip waits a different
  time at every press (conclusion). So press at ten moments of the clip and compare the waits, not only their mean.
- Players seldom say "it answers late". In one test of 9 many [blamed the controls and none named the delay](https://repository.upenn.edu/bitstreams/2c3b0af3-d6dc-46a8-be5e-0f2f5974ebd2/download).
- Lifelike turns cost control: captured turning clips made a quarter turn 1.41 s long, and players
  [found the figure harder to steer](https://repository.upenn.edu/bitstreams/08e58bda-d09d-4750-adf8-3cffedbd1232/download) than one that switches clips at once (13 to 18 people for each version).
- Wind-up of the player's own blow: 0 to 3 steps (judgement; the fist of Doom takes 7). Put the weight [behind the blow](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games), and mark
  the step from which the player may act again while the rest plays on. A jump can show its crouch
  [while the body already rises](https://www.gamedeveloper.com/game-platforms/12-principles-for-game-animation).

## Length of a change

| Into | Start with | From |
| --- | --- | --- |
| own blow, block, being hit, jump | 0.05 s; none, straight into the strongest pose, where the wind-up is 3 steps or fewer | [Overgrowth's code](https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Source/Graphics/animationclient.cpp) |
| dodge, landing | 0.1 s | the same |
| standing, walking, running | 0.2 s | the same. Unreal's preset for a change of state is 0.2 too |

Never longer than the movement it leads into, and always possible to break off. One way for all changes: keep the pose that was shown last, let it fade out while the new
clip already runs ([dead blending](https://theorangeduck.com/page/dead-blending) lets it coast on a little). It needs one stored pose and no knowledge of the old clip.
A fighting game with drawn frames has no blend: change at a frame that fits the next action.

## The warning before an enemy's blow

From the first changed pose to the step that hurts, at least: **0.3 to 0.35 s to see it and press + the time until the answer takes effect.** One studio works with 0.3; people in a
[web test](https://web.cs.wpi.edu/~claypool/papers/reaction-time/paper.pdf) needed 0.325 to 0.35 on average for one key and half as much again to choose between two. In Ghost of Tsushima only the first blow of a series is that slow, because the
[later ones are expected](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/).

| Read in a game | Warning |
| --- | --- |
| [Doom](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/info.c): the soldier's shot, the imp's claw | 0.29 s, 0.46 s |
| Hollow Knight, Hornet's quickest attack, [counted by a designer](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/) | 0.5 s |

The side effect, seen in the same game: hammering the attack button beat most enemies. Faster blows inside a series, and one enemy that winds up while another strikes, were the way out.

## Weight without more clips

| Wish | Recipe | From |
| --- | --- | --- |
| It leans into the run | angle from half the speed plus a smoothed acceleration, in degrees, smoothed once more, about the middle of the body | Overgrowth |
| It lands | a crouch at full strength that springs back, half gone after 0.16 s; the player moves meanwhile, speeding up at half the rate | Overgrowth |
| It lands, drawn or made of few parts | wider and lower with the falling speed, at most 1.6 by 0.4, gone within 0.34 s. The body that collides keeps its size | Celeste |
| A turn | the body looks the other way at once; the picture of skidding is played while it still slides | Celeste |
| A blow arrives | the one who is hit is in its strongest pose in that very step, and both hold it for a moment. This is the one change that does not begin at the pose on the screen. Many hit clips begin in a neutral pose: start them at their strongest one | [God of War, seen by another studio's designer](https://blog.playstation.com/2022/10/04/game-developers-explain-what-makes-god-of-war-2018s-combat-tick/) |

Set three or four poses with their times, play them, and only then smooth. Dead Cells adds frames
[before and after the key poses, never between them](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-).
Judge the key poses filled in black, from the game's camera, at the size they have in the game: what is it doing, and which way does it look?

## Life at rest

- **A look.** Eyes first, then the head, then the body: in standing turns the [gaze leads](https://doi.org/10.1007/s002210000533). Up to about 15 degrees to each side the eyes go alone (ten people,
  [large differences](https://doi.org/10.1007/s002210000593)); beyond, the head takes most of it. Spread the turn over head, neck and chest, and give it a limit.
- **A blink**, at random every 2 to 6 s, [a quarter to a third of a second](https://pubmed.ncbi.nlm.nih.gov/19157026/) long: people blink about [17 times a minute](https://pubmed.ncbi.nlm.nih.gov/9399231/) at rest and
  26 times when they talk. The eye can be a shifted texture.
- **A second idle** now and then, and no two figures at the same moment of it.
- **Hair and capes are a choice, not a duty.** In the only test that was found a cape made a game
  [less liked](https://repository.upenn.edu/bitstreams/08e58bda-d09d-4750-adf8-3cffedbd1232/download) (10 against 13 people, no reason known). Springs run at a fixed step and are
  reset when the figure is put somewhere else.

## Poses that are held on purpose

The look of stop motion or of a drawn film: a pose stays for several frames. By judgement it suits surroundings, idle figures and a view from the side; the game South of Midnight keeps it
smallest on its heroine. On a running figure the foot slides by
speed divided by poses a second, 33 cm at 4 m/s and 12 poses, because the pose stands and the place does not. Hold it less while the figure moves, give it a switch in the
settings, and keep the game at a steady 60: with too much of it [some people felt sick](https://blog.siggraph.org/2026/04/stop-motion-southern-gothic-and-games-the-visual-language-of-south-of-midnight.html/).

## Left out on purpose

Motion matching picks the best moment out of thousands of captured frames. Memory is no obstacle (25 minutes take
[52 MB](https://theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf)); a small team lacks the 25 clean minutes. A ragdoll is for bodies that stay down; one that
gets up again needs the stored pose from above and a clip for getting up, by judgement one for each side it can lie on.
