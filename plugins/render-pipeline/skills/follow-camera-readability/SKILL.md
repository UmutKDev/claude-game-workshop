---
name: follow-camera-readability
description: >-
  Tunes a follow camera's distance, height, look-ahead and field of view in any engine so the next
  turn or obstacle is on screen before the player must steer. Use when turns are read late, the vehicle hides the
  road ahead, or corners got harder to see after fog was added. Not for rig smoothing, shake or
  collision (gamedev:camera-systems).
---

# Follow camera readability

A follow camera is readable when the player sees the next decision before having to make it. This
skill reaches that with four numbers and plain volumes, one change at a time, and leaves fog and
particles for later. The method is the same in every engine; only the place where the four values
live differs. "Vehicle" stands for whatever the camera follows, a running character included.

Source notes: post 02 (00:05.4), post 04 (00:23.1), the task table row for posts 01 and 04 (the turn is not visible while driving), and the prototype-fast example (two camera distances on the same turn).

## The success test

Pick one turn or obstacle that is read late. Mark its **decision point**: the place where the player
must begin to steer for it at the speed in use. The camera passes when the turn or obstacle is
already on screen, and not hidden behind the vehicle or a roadside object, at the moment the vehicle
reaches that point.

When the player strikes or collects things on the vehicle's own line, there is a second test: at the
moment of the action the target still shows past the vehicle. A target close in front is covered
from behind, and more distance alone can cover it more, because the line of sight gets flatter.

Lead time makes two settings comparable: the distance to the obstacle when it first becomes visible,
divided by the speed. An obstacle first seen 14 units ahead at 7 units per second gives 2 seconds.
The numbers are an example; measure them in the project.

## The four values

| Value | What the player notices | How to apply | How to test |
| --- | --- | --- | --- |
| Follow distance | farther back: more road ahead and beside the vehicle, a smaller vehicle, less sense of speed. Closer: the reverse | change the distance and nothing else | the same turn at the same speed with two distances; compare lead time |
| Height | higher: the road is visible over the vehicle and over crests. Lower: the vehicle covers the road ahead | change the height and nothing else | same turn; is the turn's entry clear of the vehicle's silhouette? |
| Look-ahead | the camera aims at a point in front of the vehicle, so what comes next sits nearer the middle of the screen | move the aim point forward and nothing else | same turn; the vehicle must stay in frame with room to spare |
| Field of view | wider: more of the road's sides, a smaller target, more sense of speed. Narrower: the reverse | change it last and nothing else | same turn; compare lead time and whether the target still reads |

Find the four values in the project's own camera rig: a spring arm or boom length, an offset
vector, a script constant.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and the camera rig the project already uses; change its values, do not replace
   it.
2. Fix the frame: the same start position, seed, speed, route, light and resolution for every
   comparison (`studio-core:one-variable-iteration`). Record the current camera values first;
   all four belong in `game-records/baseline.json`.
3. Choose one late-read turn and mark its decision point.
4. Change the follow distance only. Try two values on that turn at the same speed and compare what
   is visible at the decision point. Keep the better one.
5. If the turn is still not visible in time, change the height, then the look-ahead, then the field
   of view, one at a time, with the same comparison. If the vehicle hides a target in reach, compare
   that moment too: raise the height first, or shorten the distance.
6. If it is still not visible, something is in the way. Hide or lower the roadside object that
   blocks the view and test that as its own change. Then check the road width with plain volumes.
7. Add fog, haze and particles only after the turn reads well without them
   (`render-pipeline:atmosphere-depth`). For each effect, switch it off and compare the same frame:
   the edge of the road and the silhouette of the target must stay visible with it on.
8. Write one entry per kept or reverted value in `game-records/iterations.md`, in the format of
   `studio-core:one-variable-iteration`, with the two lead times or the two frames
   (`game-records/frames/NN-<change>-before.png` and `NN-<change>-after.png`) under `Check` and `Result`.
   If someone else keeps the records, hand the entry over as that skill says.
9. Hand over what is outside these four values. If the gamedev plugin is installed, also load
   `gamedev:camera-systems` for the rig (smoothing, deadzone, eased look-ahead, clipping) and
   `gamedev:level-design` for the layout; if it is not, name them to the user as suggestions and
   continue.

## Verify

- Two observations of the same turn at the same speed exist, one per camera setting, taken at the
  decision point (screenshots, or lead times in seconds).
- With the chosen setting the next turn is visible before the decision point.
- The vehicle is still fully in frame, with a margin at every edge larger than the biggest camera
  shake or offset the game applies, and the controls are unchanged. State the margin.
- If targets are struck or collected on the vehicle's line, the target still shows at that moment.
- Only one camera value differs between the two observations.
- After an effect is added later, the road edge and the target's silhouette are still visible in the
  same frame.

Report which of these you observed yourself, which the user observed, and which were not checked. If
you could not see the running game, say so and give the user the comparison to make.

## Common mistakes

- Adding fog or particles to "add depth" while the turn is still read late.
- Changing distance and height in one step, so nobody knows which one helped.
- Comparing two settings on different turns, at different speeds or from different seeds.
- Pulling the camera so far back that the vehicle's own response becomes hard to read.
- Treating camera smoothing lag as a readability fix. It delays what the player sees; tune it as its
  own change with the rig skill.
- Widening the field of view in the same step as another value. It also changes the sense of speed.
