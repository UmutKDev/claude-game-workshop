# A figure on foot

Read this when a figure walks, jumps, climbs stairs, rides a lift or pushes crates in Rapier 3D.
`kit/walker.mjs` holds the code. It imports nothing and takes the `RAPIER` module the game already loads.
It passed 39 cases of its author and then those of a second reader who tried to break it, in Node with
0.19.3, 0.20.0 and 0.21.0. It was not judged by a player.

```js
import { createWalker } from './walker.mjs'
const walker = createWalker(RAPIER, world, { position: { x: 0, y: 0.95, z: 0 }, height: 1.8, jumpHeight: 1.2 })
// one step of the game, in this order
lift.setNextKinematicTranslation(liftPlace(time))
walker.move({ x: wish.x * 5, z: wish.z * 5 }, jumpPressed) // metres a second; make the wish no longer than 1
world.step(events)
crushedFor = walker.crushed ? crushedFor + 1 : 0
if (crushedFor > 2) loseALife()
```

`position()` is the middle of the capsule: the feet are `height / 2 + gap` below it. `place(p)` is for a
teleport. `crushed` can be true for a step or two when a door brushes the figure: count three steps in a
row before it costs a life. Draw the height with a short smoothing of about 0.1 s, or stairs look like jolts.
`standing` and `rising` choose the animation. If the `character-motion` plugin is installed, load
`character-motion:figure-motion` for it; if it is not, name it to the user as a suggestion.

## What it takes care of, and why it is there

| What the player would meet | Cause | In the kit |
| --- | --- | --- |
| An invisible wall in front of a coin | The query counts trigger zones as walls | `EXCLUDE_SENSORS` |
| A coin or a door that does not notice the figure | A body moved by code sets off no fixed zone by default | `setActiveCollisionTypes` on the figure |
| A held jump climbs any cliff | "On the ground" is also said of a slope of 89 degrees | A jump needs ground no steeper than `maxSlope` |
| The figure hangs under a ceiling | The upward speed is kept | It is dropped when the head is stopped |
| A jump is lost while walking uphill | One step later the figure still counts as standing | While it rises it stands on nothing |
| It trips on flat ground (0.20.0 and later), or floats down slopes (0.19.3) | The downward pull costs about one step in thirty; without it 0.19.3 loses the ground | No pull at all: the height is measured and set |
| It cannot walk on a lift, and beside a lift or a door it hardly walks and hardly jumps | Open fault [1072](https://github.com/dimforge/rapier/issues/1072) | Exactly the collider under the feet is left out, its motion is added, the height is set on its top. Beside one it slides by the kit's own measure. A loose crate or raft carries it the same way |
| A door or a moving wall goes through it, or a press lifts it onto its back | The engine does not push a figure that code moves | It is pushed out sideways |
| A lift or a press squeezes it and nothing happens | The engine does not report it | `crushed` |

The short cut for lifts, leaving out everything that code moves, also lets the figure walk through closed
doors. The kit leaves out only what is under the feet.

## Numbers to start with

They are a start and not a target; change them with the user playing.

| Option | Start | Notes |
| --- | --- | --- |
| `gravity`, `jumpHeight` | 20, 1.2 m | Real gravity of 9.81 feels slow for a figure that jumps. The world's own gravity for crates may stay 9.81 |
| `maxSlope` | 50 degrees | Steeper ground is slid down and cannot be jumped from |
| `stepHeight` | 0.4 m | Set it about 5 cm above the tallest stair. Steps over 0.3 m still stopped it in 1 of 24 tries: for a stairway draw the steps and let it walk on an unseen ramp along their edges, which is smoother too. A single step needs `height + stepHeight` of free height |
| `groups` | none | Collision groups, so that splinters and small rubble are no walls to it |
| `mass` | 80 | Changes little: a pushed crate moves at about half the wish, one of 1,000 kg too. What must not move is a fixed body |

Allow a jump for about 0.1 s after the figure walked off an edge, and keep a press that came 0.1 s too
early. Both belong to the game's input, not to the kit; the presses are counted in steps.

## Limits

- Upright figures on a floor below, no walking on walls. To crouch, note the place, call `remove()`, and
  make a smaller figure there; before standing up check that there is room above.
- The figure has no weight: a see-saw does not tip and a raft does not sink under it.
- A platform driven by velocity and a loose body carry it along their way, not around. Drive a turning
  platform by position: `setNextKinematicTranslation` and `setNextKinematicRotation`.
- Floor and walls of a cabin or a boat are separate colliders on one body. In one mesh the walls are left
  out together with the floor, and the figure walks through them.
- A press that goes on after `crushed` leaves the figure somewhere, sometimes on top. End the life there.
- A hollow whose sides are all steeper than `maxSlope` holds the figure for good. Do not build one, or let
  it out with a rule of the game.
- With a wish of 4 m/s it goes 2.8 m/s up a slope of 45 degrees and 5.7 m/s down.
- At the first touch of a crate it stops for one step, which is hardly seen.
- A conveyor belt is not felt. Add its speed to the wish.
- Two walkers block each other like walls. A crowd needs own circles, not walkers.
- One figure costs about 0.03 ms a step on an Apple M5 Max; no phone was measured.
