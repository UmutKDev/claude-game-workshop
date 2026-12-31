---
name: impact-layers
description: >-
  Adds impact feedback to a working hit one layer at a time (flash, reaction, knockback, sound,
  trail, sparks, hit stop, shake), each judged by its own test. Use when a hit lands but feels weak
  or unclear, or a whole list of effects was asked for at once. Not for the once-per-swing damage
  rule (hit-event-contract).
---

# Impact layers

Each layer is added alone, subscribes to the hit event, and is judged by its own test. A stack of
effects then never hides a broken hit, and every layer that stays has earned its place.

Source notes: post 14 (00:05.9, 00:08.6, 00:11.3, 00:13.9, 00:16.4, 00:19, 00:21.6, 00:24.2, 00:26.8, 00:30.9), post 15 (00:04.9, 00:08.8, 00:14.2, 00:18, 00:21.9, 00:26.9), the melee hit test table and the glossary group on hits.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and effects.
2. Confirm the hit contract first (`hit-event-contract`): one swing, one damage, zero on a miss.
   A layer added to a hit that fires twice fires twice as well, and its effect hides the fault.
3. Fix the frame: same attack, same target, same start positions, camera and light. Use
   `game-records/baseline.json` if it exists.
4. Choose two or three layers that answer what the player is missing. Do not apply the list. Post
   14's prompt names ten effects in one sentence; that prompt is source material, not the task.
5. Add one layer. Subscribe it to the hit event and read the contact point and direction from the
   event. Trail and swing sound subscribe to the swing start instead; slow motion and fracture to the
   finisher (`finisher-conditions`).
6. Compare before and after on the fixed frame, run the layer's test from the table, decide to
   keep or revert, and record the step as `studio-core:one-variable-iteration` defines it: one
   entry in `game-records/iterations.md`, captures in `game-records/frames/`. The user can run
   `/hit-feel:add-juice` for this whole step.
7. Only then add the next layer.

If the gamedev plugin is installed, also load `gamedev:game-feel` for shake and tween recipes and
`gamedev:audio-design` for the mix; if it is not, name them to the user as suggestions and continue.
Sizes and lengths to begin with, and what makes people sick: `render-pipeline:camera-faults`, page
`comfort-and-effects.md`, if the `render-pipeline` plugin is installed; if it is not, name it as a suggestion.

`game-audio` and `perf-budget` are separate plugins of this marketplace. If `game-audio` is
installed, load `game-audio:impact-sound-layers` to build the layered sound and
`game-audio:ab-listening` to compare two versions at close output levels. If `perf-budget` is
installed, load `perf-budget:benchmark-route` to measure the heavier layers. If one is not
installed, name it to the user as a suggestion and continue: compare by ear at close levels, and
report the cost as not measured.

## The layers

| Layer (source) | What the player notices | How to apply | How to test |
| --- | --- | --- | --- |
| Hit flash (15, 00:04.9) | The target turns white for an instant: the hit registered | On the hit event, change the target's colour or brightness for a moment, then restore it | One flash per hit event, none on a miss. Check it is not confused with a glowing weapon |
| Hit reaction (14, 00:05.9) | The target's upper body and head lean back. The pose is the first thing that tells contact | Play a reaction pose on the target from the event, its strongest pose at once or within 0.05 s: a longer blend swallows it. It works with the target staying in place | The reaction is visible with knockback turned off |
| Knockback (14, 00:08.6; 15, 00:18) | The target is pushed back across the play area | Move the target along the event's direction through the project's own movement or physics | Against a wall: the target does not pass through the surface |
| Impact sound (14, 00:11.3; 15, 00:08.8) | Weight. A thin metal sound suggests the surface, a low-bodied one suggests mass | Play it from the hit event, at the moment of contact. Layer it: first strike, bodied accent, tail | Silent on a miss. In one pass follow only the sound, in another only the screen: do sound and contact coincide (`game-audio:ab-listening`, if installed) |
| Weapon trail (14, 00:13.9) | The path of the blade. A fast swing becomes easier to follow | Show the weapon's recent positions as a strip. Start it with the swing, not with the hit | It also plays on a miss, and nothing reads it as contact |
| Spark particles (14, 00:16.4; 15, 00:14.2) | Where the hit landed and where the force came from | Emit short-lived particles at the event's contact point, moving along the event's direction | Swing left to right, then right to left: the sparks follow the blade both times |
| Hit stop (14, 00:19; 15, 00:21.9) | The contact pose is held for a moment | `hitstop-and-time` | Compare 0, 30 and 60 ms on the same attack. The next command is not lost |
| Camera shake (15, 00:21.9) | The force of the blow, through the camera | Offset the camera briefly. It moves the camera, not the characters' time. In 3D turn it instead: a shift moves near things only. Sizes: `render-pipeline:camera-faults`, if installed. Add it last, on a copy that aiming and the next frame do not read | Turn shake off: the hit must still read. Ten hits in one second: the sum has a top. Shots land where they do without it |
| Radial blur (14, 00:21.6) | The eye is drawn to the impact | A brief blur outward from the contact point on screen | It covers surrounding detail for a moment: the next threat stays readable. Measure its cost |
| Emissive weapon (14, 00:24.2) | The blade and its trail glow | Raise the weapon material's emission. It is a weapon state, not a hit result | Whether it lights other objects depends on the renderer: look, do not assume |
| Slow motion (14, 00:26.8) | The final blow lasts longer. Motion continues, unlike a freeze | `finisher-conditions`, through the time-scale owner in `hitstop-and-time` | Not on a normal hit. Time scale is 1 after restart |
| Fracture (14, 00:30.9) | The enemy breaks into pieces | Only on the finisher. Either a prepared break animation or simulated pieces | The enemy is whole again after restart. Measure its cost |

Three cautions for the weapon trail, met in a three.js 0.188.0 game with a fixed step and a follow
camera behind the character:

- A strip in the plane of the swing is seen edge on from there. Give the strip its width across the
  view.
- A strike that takes one fixed step gives two poses, which draw a straight chord. Interpolate the
  weapon's pose between them, along its turn, to get the curve.
- A slow follow-through leaves a stub on the weapon's tip. Stop the trace where the strike ends.

## Cautions from the source notes

- Reaction pose and physical push are tuned separately. Post 14 shows them as two steps; post 15 asks
  for both in one sentence. Changing the animation to fix the push distance couples them.
- Test knockback against a wall. Open ground hides a target that passes through geometry.
- Sparks fly the way the blade travels (post 15). A trail shows the path, sparks show the contact
  point (post 14). They answer different questions; do not use one for the other.
- Post 14's glowing weapon and post 15's white target are different layers.
- Post 15 asks for the sound exactly at contact and says a late sound loses the feel. The post does
  not measure the delay, so there is no number to copy.
- Fracture footage does not rule out a prepared animation. Choose by cost and by what the game
  needs, not by what the video seems to show.
- 60 ms is the value post 14's prompt asked for, and post 15 says only "a blink". Neither is a target.
- Do not copy loudness from the videos: music and, in post 15, the narrator are in the same
  recording. Build the sound in the project and compare versions at close output levels.
- Post 15's before-and-after also changes the camera distance, ground colour, fire and light. It does
  not isolate hit feel, which is the reason to add one layer at a time here.

## Verify

| Check | Expected |
| --- | --- |
| A swing that misses | Swing sound and trail may play. No contact sound, flash, sparks, reaction, hit stop or shake |
| One swing held inside the target for several frames | Every hit layer fires once |
| Shake turned off | The hit is still noticed |
| A command given right after contact | It is handled once (`input-through-freeze`) |
| Heavier layers (blur, fracture, many particles) | Frame time measured before and after under the same conditions (`perf-budget:benchmark-route`, if installed), or reported as not measured |
| `game-records/iterations.md` | One entry per layer, with the decision |

Report which of these checks were actually run and which were not. A layer that was added but not
looked at in the running game is unverified.

## Common mistakes

- Adding every layer in one pass. Nobody can then tell which one helps and which one hurts.
- Triggering a layer from the animation timeline or from its own overlap callback. It then plays on
  a miss, or twice.
- Using shake or blur to cover a hit that does not read without them.
- Spawning sparks at the weapon's origin instead of the contact point.
- Treating the order in the posts as a rule. The order here follows what the player is missing.
