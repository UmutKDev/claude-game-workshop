---
name: particles-and-water
description: >-
  Sets particle direction and lifetime so smoke, mud and sparks read as what they are, and weighs
  screen-space reflections, a wave spectrum and ray-marched vapour by their limits. Use when smoke
  or mud flies the wrong way, water reflects nothing, or a reflection vanishes when the camera
  turns. Türkçe: duman oyuncak gibi duruyor, çamur sıçramıyor, suda yansıma yok. Not for sparks
  tied to a hit (hit-feel:impact-layers).
---

# Particles and water

A particle effect is defined by where its particles go and how they end, because that is what
tells smoke from mud from sparks. Water and vapour are built from techniques that each know only
part of the scene, and each is tested at the point where its knowledge runs out.

Source notes: post 01 (00:32,6), post 04 (00:28,4), post 03 (00:18,7, 00:26,7, 00:30,1, 00:33,2),
post 15 (00:14,2), and the comparison table row Particle system.

## Particles: direction and lifetime carry the meaning

| Effect | Where the particles go | How they end | What it shows the player | Source |
| --- | --- | --- | --- | --- |
| Exhaust smoke | Out of the pipe, then spreading in the air | In the air | Dust and smoke hang in the air; the exhaust's orange shapes can be told apart from the small pieces around them | post 01 |
| Mud from the wheel | Thrown back from the tyre | They fall back to the ground | Acceleration: the small dark pieces make it visible | post 04 |
| Sparks | The way the blade is travelling | Quickly; they are short-lived | Where the force came from | post 15 |
| Fire and smoke | Together, as a soft cloud | Not described in the source | An explosion that is a cloud of flame and smoke, not a block | post 03 |

A particle system manages start direction, speed, lifetime and size. What counts is the look of
the group, not of one particle. Exhaust and mud are the same technique with different direction
and lifetime, and that difference is the whole effect.

## Water and vapour: what each technique knows

| Technique | What it does | Limit | Test at the limit |
| --- | --- | --- | --- |
| Screen-space reflections | Derive the reflection from the colour and depth already in the frame | They only know what is on screen. The reflection of an object that leaves the view can go missing. | Turn the camera until the reflected bridge or shore leaves the frame and watch its reflection |
| Ocean wave spectrum | A distribution of waves with different direction, amplitude and frequency | It shapes the surface. It does not decide what is reflected. The card in post 03 says 32 waves layered and shows no coefficients, so the count is not a recipe. | Change the waves with the reflection fixed, then the reflection with the waves fixed |
| Ray-marched vapour | Step along a ray and sample the density of a volume at each step | The work repeats per step on every pixel the volume covers (general knowledge, not from the source notes; the source gives no cost figure). The video credits its vapour cone to ray marching; the frame cannot confirm the technique. | Measure frame time with the cone filling the view and with it off |

The reflection decides what is seen in the water. The waves decide how the surface changes. Still
water with a reflection is a mirror, and waves break that mirror up (post 03, 00:30,1).

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Say what the effect must tell the player: engine running, wheel spin, direction of a blow,
   weather. Then write its direction and its ending in words before opening any editor or code.
3. Set start direction and speed from the cause: the exhaust pipe's axis, the tyre's spin, the
   blade's travel. Set lifetime from the ending: mud ends at the ground, smoke ends in the air.
4. Judge the group from the baseline camera at play speed. Do not tune from a close-up of one particle.
5. If flames or sparks look like toys after this, the missing part is usually the glow, not the
   particles. Post 01 says so at its particle step and fixes it with bloom at the next (00:32,6,
   00:38). That is a separate step: `finishing-pass`.
6. For water, add the reflection and the waves as two steps. Start with the reflection and test
   its limit. Then add waves and check that the reflection still reads.
7. For vapour or any volume effect, measure the cost on the same route before keeping it. If the
   perf-budget plugin is installed, load `perf-budget:benchmark-route`; if it is not, name it as a
   suggestion and report the cost as not measured. If a cheaper method gives the same read at play
   speed, use it.
8. Add one effect per step and capture the frame after each, with the loop in
   `studio-core:one-variable-iteration`.
9. Sparks, flashes and trails that belong to a hit must be driven by the hit event, not by an
   emitter that runs on its own. If the hit-feel plugin is installed, load
   `hit-feel:hit-event-contract`; if it is not, name it as a suggestion and continue.
10. For engine detail: if the gamedev plugin is installed, load `gamedev:unreal-niagara` for
    Unreal effects and `gamedev:game-visuals` for choosing an engine's water and particle features.
    If the threejs-skills plugin is installed, load `threejs-skills:threejs-postprocessing` and
    `threejs-skills:threejs-shaders`. If they are not installed, name them as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Mud, side view at play speed | The pieces leave the tyre backwards and return to the ground |
| Exhaust, same view | The smoke leaves the pipe and spreads; it does not fall like mud |
| Sparks | They travel the way the blade travelled |
| Emitter off, same frame | The road edge and the target's silhouette are as visible as with it on |
| Camera turned until the reflected object is off screen | Its reflection disappears or thins. State whether the game's camera can ever reach this view. |
| Waves on, reflection unchanged | The mirror image breaks up; the reflected objects are still recognisable |
| Volume effect on and off, same route | Two frame-time numbers, taken under the same conditions |

Report which of these you ran and which you could not. Cost that was not measured is not a result.

## Common mistakes

- Giving every effect the same lifetime and gravity. Smoke then falls and mud floats.
- Tuning one particle in close-up while the player only ever sees the group.
- Expecting screen-space reflections to show what the camera cannot see.
- Copying a wave count from a video. No coefficients were shown.
- Naming a technique from its look. A term on screen does not prove the code uses it.
- Letting particles hide the road. Fog and particles come after road width and follow camera are right.
