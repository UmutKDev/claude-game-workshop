# The camera log

`${CLAUDE_PLUGIN_ROOT}/scripts/camera-log.mjs` reads what the camera did in each drawn frame and names what a player would stumble over. It needs Node 18 and no picture, so it runs
wherever the game's rules run, also without a window. It is made for a camera with perspective that shows the hero: not for first person, two-dimensional or orthographic pictures. A leaning horizon is
not in the log.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/camera-log.mjs" run-60.jsonl run-75.jsonl run-144.jsonl
```

With several files it also holds the runs against the first one: the same input at another frame rate has to give the same path. `--json` prints the numbers.

## One line for each drawn frame

```json
{"t":1.25,"eye":[0,2.5,5],"aim":[0,1.5,0],"fov":60,"aspect":1.778,"near":0.1,"hero":{"at":[0,0,0],"size":[0.7,1.8,0.7]},"things":[{"id":"rock-3","at":[1,0,-12],"size":[1,1,1],"must":true}]}
```

| Name | Meaning |
| --- | --- |
| `t` | seconds: the number of the drawn frame divided by the rate of the run. Not the game's clock, which stands in a hit stop or a pause. One run in one file |
| `eye`, `aim` | where the camera **is drawn from**, after every effect, and any point in front of it |
| `fov`, `aspect`, `near` | vertical angle in degrees, width through height, near distance (0.1 when it is missing) |
| `hero` | the place where the hero **is drawn**: `at` is the middle of the feet, `size` follows the axes of the log: width, height, depth with y up; width, depth, height with z up |
| `things` | boxes that can hide something or be run into: `id`, `at`, `size`, `yaw` in radians. `must: true` on what the player has to avoid or reach; a rock that is used again gets a new `id`. `soft: true` on what the camera may stand in: leaves, curtains, posts that fade when it is near. A gate is its posts and its beam, not one box |
| `seen` | share of the hero in sight, 0 to 1, when the engine counted it. It wins over the boxes |
| `look` | true while the player's hand turns the camera |
| `cut` | true in the first frame after a wanted cut, a teleport or a scene |
| `inside` | true when the engine found the camera inside something |

Metres and y up. For an engine with z up a first line says so: `{"up":"z","metres":0.01}` for Unreal. Leave out the ground, and what stands far away. Rounding to a millimetre is fine, coarser looks like
trembling. A log whose `things` are missing or empty in every frame, and without `seen`, gets the remark that sight was **not checked**; do not report such a run as clean.

## Making the runs

1. A fixed route with recorded or scripted input, a fixed seed, effects of the camera on as in play. Sound off. Trembling is judged in a second run with shake and sway off.
2. Game time from the script, not from the clock: 60, 75 and 144 frames a second, and 30 if the game is meant to reach that. **One of them must not be a multiple of the game's own step.** A camera that
   follows the step of 1/60 s is clean at 60 and trembles at 75.
3. Behind a switch for tests, so that the shipped game writes nothing. If the hand turns the camera in the route, log `look`.
4. Once with the hero behind a wall on purpose. The script has to say hidden; if it does not, the log is wrong and every other line of it too.

How a script drives the time is the engine's matter: `references/camera.md` in one skill of the engine's plugin has the lines for it.

## What it says

| Remark | Begins at | False alarms |
| --- | --- | --- |
| the hero is out of sight | 0.5 s in one piece with less than a third to be seen | wanted hiding, a scene |
| one near thing covers the picture | 35 percent for 0.5 s | a narrow doorway, a cockpit |
| the view jumps | 10 degrees or a tenth of the distance within 0.1 s, and nearly nothing just before and after | a cut without its mark, a dash |
| the camera leaps towards the hero again and again | more than 3 times in 10 s | a route through many doors |
| the hero trembles | more than 10 changes of direction in the worst second | a wanted shake; a hero whose logged place follows an animated bone: log the root |
| the view turns while the hero stands | 1 degree a second without a hand on it, from 1 s after the stop | an idle sway that is wanted |
| the camera is inside a thing | the first frame | boxes much larger than their thing |
| an obstacle is in sight too short | less than 1 s in all of the last 5 s before the hero is there | an ambush |
| the camera depends on the frame rate | 5 percent of its distance, or 3 degrees | |

One move **in** at a wall is counted and is no fault. **Every one of these limits is this plugin's own judgement**: no source was found that gives one for games. They are kept in one table at the top of the script. Run it on a
route that a person found good, and take those numbers as the measure.

It was tried on 2026-12-31 on two things. On this marketplace's example game, 72 s of play in under a second: no remark on the camera as it is, and six cameras bent on purpose were all named. A seventh, only closer and
lower, got a remark on one enemy of 35; the numbers of two logs say more: of the last 5 s before an obstacle it is in sight for 2.5 s in the middle case, against all 5 with the camera as it is. On a level with walls, a corner, a ceiling and posts in three.js: no
remark on a sound camera at four rates, and four faults put into it were named. A free camera moved by a person was not tried.

## What it cannot say

Whether the view is comfortable, fast, beautiful or fitting. A picture model is no substitute: the best of them judged 72 of 100 stills rightly on [things stuck in each other](https://arxiv.org/html/2607.25921),
where a coin gets 50, and was hardly better than a coin on [faults that run over several frames](https://arxiv.org/html/2605.21443). Neither study is about cameras. Give a person the stills of the first frame, of each decision point and of each fight, and let them play.
