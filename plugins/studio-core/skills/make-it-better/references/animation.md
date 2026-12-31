# Animation

Go down the table and mark every row whose "Missing when" is true. Begin with the first of them and go as far as the wish asks. More
clips come last: a few clips that blend and obey look better than one beautiful clip that does not. The order is put together from the sources below; none gives all of it.

**Often the cause is elsewhere.** "The animations are bad" is said when the feet slide, when a press is answered late, when the figure
turns or stops within one frame, or when a step makes no sound. In all four the clips themselves may be fine.

**Look like this.** Record a few seconds and go through them frame by frame: start to run, stop, turn round, attack, be hit, land.
Read from the project which clips exist, where they are changed and with which blend time, and whether anything ties the speed of a
clip to the speed of the figure.

| # | Step | The player sees | Missing when | Do |
| --- | --- | --- | --- | --- |
| 1 | A body that can move (rig, or a few parts) | arms, legs, a head | the figure is one rigid piece | a choice for the user: a ready-made model with clips, or a body of four to six simple parts moved by code. The second needs no artist and suits a programmer |
| 2 | It obeys at once (responsiveness, cancel) | the figure does what the thumb says | the new action waits until the running clip has ended; count the frames from the press to the first changed pose, against `feel-and-sound.md`. Press at several moments of the clip: a wait that differs each time is felt before a longer one that does not | let the player's own actions break off a clip; keep the blend into them short |
| 3 | Feet that hold the ground (foot sliding) | walking, not skating | the metres do not match: distance the feet cover in one cycle, times cycles a second, against the real speed. For a clip on the spot that distance is how fast a foot goes back while it is down, times the length of the cycle. Look at blows while walking too | playback rate = speed of the figure / speed of the clip; far from 1 (0.75 to 1.25 to start with) another clip. A blow while walking takes the arms, the legs walk on. Blend walk and run in the same step of the foot |
| 4 | No jumps between poses (blending) | one movement flows into the next | the change is a cut: blend time 0, or one frame shows the pose of the model | a short blend on every change, and one that can itself be broken off: about 0.05 s into a blow, a block or being hit, 0.1 s into a dodge or a landing, 0.2 s into walking or standing. A flash of the model's own pose means that a clip ended and nothing took over. Drawn frames have no blend: change over at a frame that fits the next action |
| 5 | You see it coming (anticipation) | an attack with weight, and time to answer | an enemy's damage comes sooner after its first movement than a person can see it (about 0.3 s) and answer it (as long as the answer takes); or enemy and player have the same wind-up | a longer wind-up for enemies, a short one for the player with the weight after the hit |
| 6 | It answers the world (hit reaction, landing, lean) | the blow arrives, the turn costs effort | a hit changes no pose; full speed or a full turn within one frame, and the body shows nothing of it | a flinch, a crouch on landing that springs back, a lean out of speed and acceleration: mend the pose and leave the speed |
| 7 | Life at rest and in cloth (idle, secondary motion) | somebody breathes | standing still, nothing moves; hair and cape are stiff | an idle clip, a second one now and then, a blink, a head that looks. Things that follow late are a try and not a duty: in the one test that was found people liked a game less with a cape |
| 8 | More clips | variety | rows 1 to 7 are there, and the same clip is seen many times in a row | two or three variants of the most seen action |

## What to say to the user

- Row 1 decides what all the others are worth. A cone can bob and lean; it has no arms. If the figure has no body, that is the one
  disappointment to name, or the body is part of the first round.
- Describe the movement, not the system: "he leans into the turn and needs a step to stop", not "a blend tree with additive layers".
- Quick and light, or heavy and slow, sets blend times, wind-up and landing in one go. Nobody can choose that from words: show both.

## Goes on in

- Clips and bodies from outside: `asset-pipeline:asset-sourcing`. Its page on motion says which sources a sold game may use.
- Rows 2 to 7 in full, with a script that measures every joint in every step and finds slides, jumps and odd frames, and with movement for a figure without clips:
  `character-motion:figure-motion`, if the `character-motion` plugin is installed; if it is not, name it to the user as a suggestion.
- The engine's own way, if the plugin is installed, else as a suggestion: `gamedev:godot-animation`, `gamedev:unity-animation`,
  `threejs-skills:threejs-animation`, and `references/animation.md` of `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`,
  `engine-unreal:unreal-editor-loop` and `engine-web:web-real-input-playtest`.
- The reaction to a hit: `hit-feel:hit-event-contract` first, then `hit-feel:impact-layers`.
- A skeleton for a model that has none: Mesh2Motion in the browser (`asset-pipeline:asset-sourcing`, page on motion), or `gen-media:rig-with-unirig`
  (NVIDIA).

## How to check a row

| Row | Same conditions before and after |
| --- | --- |
| 2 | the press at the same moment of the same clip; frames until the pose changes |
| 3 | a side view at two speeds; a mark on the ground under the planted foot stays under it. People who looked for it saw 5 to 21 mm for a step on a floor with a grid; on a plain one 84 mm when gliding forwards, 14 to 21 mm otherwise |
| 4 | the frames on both sides of each change, one by one |
| 5 | frames from the first movement to the damage, for the player and for each enemy |
| 6 | the same blow, with the effects off: is it still seen that it landed |

## Sources

[Jonathan Cooper](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games) on wind-up, weight and what
reads from the game's camera; [CryEngine](https://www.cryengine.com/docs/static/engines/cryengine-5/categories/23756816/pages/26873847) on
sliding feet; [the Bye Sweet Carole team](https://unity.com/blog/bye-sweet-carole-animation-fluidity-player-inputs) on beautiful clips that
felt slow; [a study of sliding feet](https://diglib.eg.org/handle/10.2312/SCA.SCA11.287-294); [Overgrowth's code](https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Source/Graphics/animationclient.cpp) for
the lengths of blends and [Sucker Punch](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/) for the 0.3 s, each one team's values; [David Rosen](https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation) on few poses and much code for
small teams. Rows 1, 7 and 8 stand where they do by this plugin's judgement.
