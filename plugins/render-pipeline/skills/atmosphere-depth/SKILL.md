---
name: atmosphere-depth
description: >-
  Adds depth with air (scattering, haze, fog, volumetric clouds, god rays) and tests after each
  layer that the route still reads. Use when distance or speed cannot be felt in flight or driving,
  or fog or cloud hides the next turn. Not for a turn that is hard to read before any fog exists
  (follow-camera-readability).
---

# Atmosphere and depth

Air is used as a depth cue: near things stay sharp, far things lose contrast and colour, and a
layer the camera passes through shows movement. Readability is tested before and after every
layer, so atmosphere never costs the player the next decision.

Source notes: post 01 (00:24.3, 00:26.5), post 04 (00:23.1), post 03 (00:37.6, 00:41.1), post 02
(00:05.4), and the symptom table rows for turns that are hard to read and for speed and depth in flight.

## The cues

| Cue | What it is | What the player notices | Limit to test |
| --- | --- | --- | --- |
| Atmospheric scattering | Light scattering in the air. It sets the colour of sun and sky and the look of distant haze. | Time of day, warm or cool air | Follow the colour change on distant objects, not on near ones |
| Aerial perspective | Far surfaces lose contrast and colour saturation | Distance: the street seems to run to the horizon | The near vehicle stays sharp (post 01, 00:26.5) |
| Fog and haze | Air that fades the scene with distance. In post 04's Atmospheric Scattering step the far mountains fade while contrast on the road ahead is kept (00:23.1). | Depth in layers, weather | The next turn is still visible before the decision point |
| Volumetric clouds | Clouds that have density in space. The view closes gradually as the camera enters the layer. | Passing through something | In post 03 the jet partly disappears in the layer (00:37.6). Direction and obstacle must stay readable. |
| God rays | Visible beams where light is partly blocked | Depth between the cloud openings (post 03, 00:41.1) | The beams do not wash out the target's silhouette |

**Flight: three bands.** The source notes give one recipe for a flight scene where speed and
depth cannot be felt.

| Band | Add | It gives |
| --- | --- | --- |
| Near | Rocks close to the flight path | Scale |
| Far | Haze | Distance |
| In passing | A cloud layer the route crosses | A transition the player flies through |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Layout before air. For driving, get the road width and the follow camera right with plain
   volumes first. Fog and particles come afterwards. If the turn cannot be read in the blockout, no
   atmosphere setting will fix it: at the same speed change the follow distance first, and if the
   turn is still hidden, test the roadside object that blocks the view on its own. Load
   `render-pipeline:follow-camera-readability` for that work. If the gamedev plugin is installed,
   also load `gamedev:camera-systems` and `gamedev:level-design`; if it is not, name them to the
   user as suggestions and continue.
3. Mark the decision point on the baseline route: the place where the driver must brake or turn,
   or where the pilot must steer around the obstacle. Capture the frame there before adding anything.
4. Add one cue per step, in this order: sky and scattering, aerial perspective or haze, fog, cloud
   layer, god rays. Each one is a step of its own in the loop of
   `studio-core:one-variable-iteration`.
5. After each step capture the frame at the decision point again and apply the test in the table.
6. Tune from far to near. Let the fade begin behind everything the player still has to read, and
   keep the contrast on the road directly ahead.
7. For flight, fill the three bands one at a time. Place the near rocks first: they are what gives
   scale. Haze then adds distance, and the cloud layer adds something to fly through.
8. Volumetric clouds and god rays can cost noticeable frame time (general knowledge; the source
   gives no cost figures). Measure before and after on the same route. If the perf-budget plugin is
   installed, load `perf-budget:benchmark-route`; if it is not, name it as a suggestion and report
   the cost as not measured.
9. For the switch names in the project's engine, use the engine plugin for it. If it is
   installed, load `engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`,
   `engine-unreal:unreal-layer-switches` or `engine-web:web-layer-switches`. If it is not, name
   it as a suggestion and find the switch in the project's own code.
   For choosing an engine's atmosphere features: if the gamedev plugin is installed, load
   `gamedev:game-visuals`; for volumetric shader work, `gamedev:shader-programming` or, with the
   threejs-skills plugin, `threejs-skills:threejs-shaders`. If they are not installed, name them
   as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Driving, decision point, same speed and camera | The next turn is visible before the driver must decide |
| Flight, inside the cloud layer | Flight direction and the approaching obstacle can both be read |
| Near against far in one frame | The player's vehicle keeps its contrast; far objects are paler |
| Layer switched off, same frame | Everything readable with the layer on was also readable without it. The layer added depth and removed nothing. |
| Two follow distances at the same turn | State at which one the turn is seen earlier. This is the comparison the source notes suggest for a quick prototype. |

Replay the route for these checks. Depth and speed are complaints about motion, and a single still
does not answer them. Report which checks you ran and which you could not.

## Common mistakes

- Adding fog or particles before road width and follow camera are right.
- Fading the player's vehicle together with the far scene.
- Tuning cloud density from outside the cloud. Test from inside, where the jet partly disappears.
- Judging scattering on near objects. The source notes put sky colour and distant haze under one
  technique, atmospheric scattering, and say to follow the colour change on distant objects. That
  an engine may expose them as separate settings is general knowledge, not from the source notes.
- Reading game speed from a source video. The video's frame rate does not show how fast the game ran.
