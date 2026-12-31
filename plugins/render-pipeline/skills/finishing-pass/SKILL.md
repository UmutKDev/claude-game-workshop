---
name: finishing-pass
description: >-
  Applies bloom, colour grading, anamorphic streaks and radial blur last, one at a time, and keeps
  each only if the road edge and the target stay visible. Use when flames or lights look like toys,
  a film look is wanted, or effects hide the road edge or the target. Not for a blur or flash fired
  by a hit (hit-feel:impact-layers).
---

# Finishing pass

Finishing effects work on the finished image, so they are applied last and one at a time. Each one
is kept only if the same frame, with the effect switched off and on, still shows the road edge and
the target's silhouette.

Source notes: post 01 (00:38, 00:40.3), post 04 (00:33.8), post 03 (00:44.7), post 14 (00:21.6),
the comparison table row Color grading, and step 4 of the driving and flight test route.

## The effects

| Effect | What it does | What the player notices | What it can cost |
| --- | --- | --- | --- |
| Bloom | Spreads a halo of light around very bright pixels | The exhaust's white core widens into a yellow halo; the flame stops looking like a toy (post 01, 00:38) | The halo mixes into the road's reflection and can cover the road edge |
| Colour grading | Adjusts colour, tone and contrast of the finished image | A warmer or cooler mood for the same road; in post 04 stronger separation between shadow, sun and green | Detail in the shadows. Watch the tones that stay in the shadows. |
| Anamorphic streaks | Horizontal streaks of light, here with black bands above and below. The look imitates a cinema lens and can be produced digitally. | A film look | The bands remove picture height; streaks cross the target |
| Radial blur | A blur that spreads outwards from a chosen centre | The eye is pulled to the centre for a very short moment | It covers the surrounding detail for as long as it lasts |

Where the engine uses a threshold, bloom acts only on pixels that are already very bright. Unreal and Unity's
HDRP have none by default: every pixel takes part, and the strength alone decides. Either way it needs the light,
the emissive surfaces and the particles to exist first. That is one reason this pass comes last.

A threshold compares brightness, not whether a surface emits light. A saturated ember can be darker
than sunlit stone, and then no threshold picks the ember alone. In that case set the threshold just
above the brightest lit surface, raise the emitters over it (emission above 1 in a floating-point
image) for as long as bloom is on, and bring their hue back after the bloom, in the grading step,
or they clip towards white or yellow.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Confirm the earlier stages are accepted (`staged-scene-build`). A finishing effect cannot repair
   a missing shadow or a flat material, and it makes both harder to see.
3. Mark what must stay readable in the baseline frame: the road edge, the target's silhouette, and
   any gauge the player steers by. Capture the frame before the effect.
4. Add one effect per step, with the loop in `studio-core:one-variable-iteration`. Start with the
   one the request names. If the request is a general "film look", name the candidates to the user
   and add them in this order: bloom, colour grading, lens streaks.
5. Give every effect a switch that can be flipped at run time. The check in this skill is a toggle
   on the same frame, and it is not possible without the switch.
6. Capture the frame with the effect on, from the same view, and compare the two.
7. Tune downwards. Lower the strength until the marked items are as readable as with the effect
   off, then stop.
8. Keep time-limited effects short. A radial blur is a brief accent. When it is tied to a hit, its
   trigger and length belong to the hit event, and this skill only checks that the frame stays
   readable around it. If the hit-feel plugin is installed, load `hit-feel:impact-layers` for the
   trigger; if it is not, name it as a suggestion and continue.
9. Measure the cost of each full-screen effect on the same route. If the perf-budget plugin is
   installed, load `perf-budget:benchmark-route`; if it is not, name it as a suggestion and report
   the cost as not measured.
10. For the switch names in the project's engine, use the engine plugin for it. If it is
    installed, load `engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`,
    `engine-unreal:unreal-layer-switches` or `engine-web:web-layer-switches`. If it is not, name
    it as a suggestion and find the switch in the project's own code.
    For pass order and colour handling: if the threejs-skills plugin is installed, load
    `threejs-skills:threejs-postprocessing`; if the gamedev plugin is installed, load
    `gamedev:game-visuals`, or `gamedev:threejs-materials-lighting` when the image gets darker
    after a post-processing chain is added. If they are not installed, name them as suggestions
    and continue.

## Verify

The question from the source notes: as shadow, fog, exhaust and glow are added, do the road edge
and the target's silhouette disappear? Switch the effect off and compare with the same frame.

| Check | Expected |
| --- | --- |
| Effect off and on, same frame | The road edge can be traced in both |
| Effect off and on, same frame | The target's silhouette separates from the background in both |
| Bloom, brightest moment on the route (exhaust flame, sun on a wet road) | The halo does not join the road reflection into one bright area over the lane |
| Bloom, a lit pale surface with no emitter near it | No halo on it |
| Grading, darkest area on the route | Shapes in the shadow can still be told apart |
| Streaks and bands | Nothing the player steers by lies under a band or a streak |
| Radial blur | After it ends the frame is as sharp as before it started |

Report which of these you ran and which you could not. If you did not see the two frames, say so.

## Common mistakes

- Adding a finishing effect to rescue a scene whose light or materials are not accepted yet.
- Adding bloom, grading and blur in one step. In post 01's graded shot the speed blur at the frame
  edges also affects the result, so the gain cannot be credited to grading alone (00:40.3).
- Comparing frames that differ in more than the effect. In post 01 the position and speed counters
  change too and add to the excitement.
- Judging by prettiness. The check is whether the road edge and the target can still be seen.
- Leaving an effect with no switch, so it can never be compared again.
