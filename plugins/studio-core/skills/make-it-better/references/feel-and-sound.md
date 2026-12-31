# Feel, hits and sound

"Weak", "floaty", "sluggish", "it does not feel good": the player speaks of the time between the press and the answer, and of how much
answer there is. Sound is half of it, and the half that is most often missing.

**"Faster" is three wishes.** The pace of the game (less waiting, shorter ways), the speed of the figure, or the frame rate. The first is a
matter of level and rules, the second one number with consequences for every distance in the level, the third goes to
`perf-budget:frame-budget`. Take the likeliest from what you saw, say which, and name the other two in half a sentence.

**Look like this.** List what happens in the first minute of play and tick what the player gets of it:

| Event | Pose or movement | Effect | Sound | Number or bar |
| --- | --- | --- | --- | --- |
| attack, hit, miss | | | | |
| hurt, lost, won | | | | |
| jump, land, step | | | | |
| found, opened, bought | | | | |
| button pressed | | | | |

Count the empty rows. Then play once without sound and once without looking: what is missed first is the next step.

## Feel

| # | Step | The player notices | Missing when | Do |
| --- | --- | --- | --- | --- |
| 1 | No delay (input latency) | it obeys | counted in the code, more than 1 frame from the press to the changed state or pose; filmed from the screen, clearly more than 3. The usual causes: input read after the step, a wait for a clip, the drawing before the step | read input, step, draw, in this order; a programmer's job without any art |
| 2 | Movement that suits, and forgives (tuning, coyote time, input buffer) | it is fair | the figure slides past the place where it should stop, or its speed fits no distance in the level; a jump a moment too late is lost. Full speed at once is a choice, no fault | speed, acceleration, fall; accept a press a moment early or late |
| 3 | Every event has its sign | something happened | empty rows in the table | a pose and a sound first, for the events that happen most |
| 4 | Weight on the important ones (hit reaction, knockback, hit stop, small shake) | the blow lands | the hit has a sign and no force | one at a time: `hit-feel:impact-layers`. Shake is far down the list, not its beginning |
| 5 | Stop | the good hit stands out | everything shakes and glows | take away. Reward the good hit, not each one |

There is a ceiling. In a test of one game with 3,018 players both
[no effects and extreme effects](https://doi.org/10.1016/j.entcom.2020.100359) made the play worse than a middle amount. For players who get
sick or cannot take flashes, shake and flashes need a switch.

## Sound

| # | Step | The player hears | Missing when |
| --- | --- | --- | --- |
| 1 | A short sound for each frequent action and each warning | that it worked, that danger comes | the sound column above has gaps in the first minute |
| 2 | A balance (mix) | speech and danger over everything else | all sounds have the same level; the loudest one is a menu click |
| 3 | Variations of what repeats | steps, not a machine | the same file is heard more than three times in a row |
| 4 | A bed for each place (ambience) | where they are, also with closed eyes | silence between two actions |
| 5 | Music that knows the moment | calm, danger, victory | one loop runs through everything |
| 6 | A last balance over the whole game | nothing to turn down | 1 to 5 are there |

A slow, lonely game may begin with row 4. Sound also mends other wishes: an enemy that is heard seems cleverer, a hit that is heard is
stronger.

## What to say to the user

- Describe the moment, not the effect: "when you strike, the skeleton stops for a blink and staggers", not "hit stop and knockback".
- A change of feel cannot be judged from text or a still. Let them play the same ten seconds twice, or show both recordings.
- Light and quick, or heavy and slow, is a choice to be felt: let them play both.
- Claude does not hear. Say that nobody has listened, until somebody has.

## Goes on in

| For | Load, if installed, else name it |
| --- | --- |
| a hit: first one blow, one damage | `hit-feel:hit-event-contract`, then `hit-feel:impact-layers`, `hit-feel:hitstop-and-time` |
| running and jumping | `gamedev:platformer`, `gamedev:game-feel`, `gamedev:input-systems` |
| the camera | too close, too far, seen too late: `render-pipeline:follow-camera-readability`; everything else: `render-pipeline:camera-faults` |
| finding and placing sounds, music | `game-audio:sfx-ambience-music`, `gen-media:music-with-ace-step` |
| the sound of an impact, levels | `game-audio:impact-sound-layers`, `game-audio:loudness-measurement` |

## Sources

[Mick West](https://cowboyprogramming.com/2008/05/27/programming-responsiveness/comment-page-1) on frames between press and picture;
[Maddy Thorson](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) on forgiving jumps;
[Jan Willem Nijman](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games) on some thirty small changes;
[a study on feedback tied to success](https://doi.org/10.1145/3613904.3642656), read in a summary;
[Unity](https://unity.com/blog/game-audio-for-beginners) on sound for beginners and
[Rob Bridgett](https://gamedeveloper.com/audio/the-game-audio-mixing-revolution) on the mix. The orders are put together from them.
