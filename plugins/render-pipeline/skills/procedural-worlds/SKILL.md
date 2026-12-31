---
name: procedural-worlds
description: >-
  Fills a world by rule: noise as a placement mask, ridged terrain, foliage by slope and density, a
  rule-built city, and a fixed seed so runs repeat. Use when a forest is sparse, terrain is flat,
  trees stand on the road, or two runs never give the same scene. Not for a forest that is slow
  (perf-budget:draw-calls-and-instancing).
---

# Procedural worlds

Content is placed by rules from a recorded seed, so the same route shows the same world on every
run and a change in frame time can be traced to one change. Each rule is judged by what the player
sees from the baseline camera. Repeated geometry is drawn as instances only after a "before" run
is on record.

Source notes: post 03 (00:12, 00:15.8, 00:22.5), post 04 (00:10.7, 00:31.1), and the symptom table
row for the forest that is sparse or slow. This skill owns the sparse half of that row: placement.
A frame-rate complaint starts with a measurement (step 6).

## The techniques

| Technique | How it works | What the player notices | Limit |
| --- | --- | --- | --- |
| Noise as a placement mask | A numeric field that changes in a controlled way across space. It can be the mask that says where grass thickens. | Rock, grass and plants in uneven clusters instead of an even carpet | Noise says where, not what, and keeps nothing apart: give each kind a least distance too, and leave clearings on purpose |
| Ridged fractal terrain | Irregularities at several scales, combined so that sharp ridges form | The canyon's silhouette: sharp crests instead of flat brown slopes | It changes the outline, so collision must follow where the ground is driven on (`surface-detail`) |
| Procedural foliage | Plants placed by rules such as slope, height or density. The same method can mix tree species. | A dense forest with varied colour and height | Rules must keep the road and the sight line clear |
| Ground cover | Grass, leaves and patches of earth as a layer of their own, thick at the edge of the path and at the foot of trees and rocks, none on the path | A meadow instead of a green carpet, before one tree is added | It costs frames, most of all inside dense grass. Measure there |
| Procedural city | Roads, buildings, floors and windows derived from rules | Many different facades | Windows are not proof of interior rooms (see below) |
| Instancing | The same geometry and material drawn many times with different transforms | Nothing in the picture. The forest looks the same. | It can reduce draw calls for similar trees. The gain has to be measured. |
| Fixed seed | The start value of the random distribution is recorded | Nothing in the picture. Two runs become comparable. | Every random call used for placement must draw from it |

A forest and a city need different rule sets (glossary, Procedural). Do not stretch one generator over both.

**Windows and rooms.** Post 03's prompt asks for rooms behind the windows. The frame shows floors
and windows of different brightness. Whether a separate 3D room sits behind each window cannot be
told from the frame (00:22.5). An interior impression needs its own visual technique on top of the
facade rules. Decide which one the game needs: rooms the player can enter or look into (geometry),
or the impression of rooms from outside (a shader technique; interior mapping is one common name
for it. That name is general knowledge, not from the source notes, which only say a separate
visual technique is needed).

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Seed first. Record the seed in `game-records/baseline.json` and draw every random number used for
   placement from one seeded generator. The engine's default random function may not accept a seed
   (JavaScript's `Math.random` does not). Generate twice and compare positions before going on.
3. Shape the terrain if the complaint is the outline. A ridged pattern folds each noise layer
   around zero and sums the layers at rising frequency:

   ```text
   height = 0, amplitude = 1, frequency = 1
   repeat for each octave:
       n = 1 - abs(noise(x * frequency, z * frequency))   # noise in -1..1; the fold makes the crest
       height += n * n * amplitude
       amplitude *= 0.5
       frequency *= 2
   ```

   The numbers are a starting point, not values from the source notes. Tune them against the
   silhouette from the baseline camera.
4. Decide what is placed by hand: what the player steers by or remembers, and small numbers. Rules place what fills an
   area, and they keep clear of the pieces placed by hand. Write placement as rules, one per line, before writing code. Example: no tree above a slope
   limit, none inside the road corridor, density taken from the noise mask, species chosen by
   height, no trunk nearer to another than the least distance of its kind. A grid with random offsets keeps that distance only if
   the offset is limited. Each rule can then be checked by counting its violations.
5. Place the content and capture the frame from the baseline view. Add one rule or one content
   type per step, with the loop in `studio-core:one-variable-iteration`.
6. Record the "before" run first: frame time and draw calls on the baseline route. Write down the
   tree count. It is part of the test conditions. If the perf-budget plugin is installed, load
   `perf-budget:benchmark-route` and record the count with the run: its run log takes
   `--content "trees=<count>"`, and its comparison refuses two runs whose content differs or where
   only one states it. If it is not installed, name it as a suggestion and read both numbers from
   the engine's own counters.
7. Draw similar models as instances: one geometry, one material, many transforms. Record the
   "after" run on the same route, with the same seed and tree count. Whether the scene justifies
   instancing at all, and what instancing does not fix, is in
   `perf-budget:draw-calls-and-instancing`, under the same condition.
8. For generator code and engine detail: if the gamedev plugin is installed, load
   `gamedev:procedural-gen` (seeded random numbers, noise terrain) and, for Godot, Unity or Unreal
   profiling, `gamedev:performance-optimization`. If the threejs-skills plugin is installed, load
   `threejs-skills:threejs-geometry` for instanced meshes and `threejs-skills:threejs-performance`
   for render statistics. If they are not installed, name them as suggestions and continue.

Whether a rule or a hand should make it, how a wood's edge and a riverbank are built, and a script that says when a tree closes the way:
`level-building:level-building`, if that plugin is installed; if it is not, name it as a suggestion.

For the single pieces the rules place, such as boulders or furniture in many variations: if the `blender-bridge`
plugin is installed, load `blender-bridge:prop-with-infinigen`; if it is not, name it as a suggestion.

## Verify

| Check | Expected |
| --- | --- |
| Two runs with the same seed | The same positions. Compare a printed list of the first positions, or two captures from the baseline view. |
| Rule violations, counted in code | Zero trees inside the road corridor, zero above the slope limit |
| Baseline camera | The forest reads as dense at the distance the player sees it, and the next turn is still visible |
| Same route, seed and tree count, before and after instancing | Frame time and draw calls can be compared. State both numbers, whichever way they moved. |
| City | The report says whether rooms exist as geometry or as an impression. It does not infer rooms from lit windows. |

Report which of these you ran and which you could not. A frame time you did not measure is not a result.

## Common mistakes

- Comparing frame times from runs with different seeds or tree counts.
- Placing with an unseeded random function, so the scene cannot be produced again.
- Saying that instancing made the forest faster without a measurement. Post 04 does not show that
  its forest kept the frame rate.
- Scattering evenly at random. The result is a carpet. Use a mask, a least distance for each kind and clearings.
- Adding trees to a plain whose ground is bare. The ground comes first.
- Letting foliage rules ignore the route, so trees hide the next turn.
- Expecting noise or displacement to decide what stands where. They give a field of numbers. The
  rules give the meaning.
