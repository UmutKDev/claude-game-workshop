# Many figures that move

Instancing as in this skill does not fit a figure with a skeleton: each one has a pose of its own. What it costs, and what to take away first.

## A yardstick

Measured on 2026-12-31 in a muted Chromium on an Apple M5 Max, three.js r188 with WebGL: figures of two skinned parts and 23 moving joints, each at its own
moment of the same walk, one light with a shadow map of 2048. Milliseconds for a frame, graphics card included. The second row is the same with the processor slowed down six times, which is
closer to a weak laptop. They belong to that machine: measure your own with `perf-budget:benchmark-route`.

| Figures | 10 | 50 | 100 | 200 | 400 |
| --- | --- | --- | --- | --- | --- |
| Frame | 1.2 | 3.3 | 5.7 | 10.5 | 21.4 |
| Processor slowed down six times | 2.1 | 7.9 | 19.7 | 37.4 | not measured |

At 100 figures the processor needed 0.5 ms to work out the clips, 0.4 ms for the joints and 1.3 ms to hand out the draws. So the draws are the largest part of it: two
parts with a shadow are 4 draw calls for each figure.

Others report: Unity's Animator (beta of 7000.0) took [2.2 ms](https://qiita.com/UnagiHuman/items/8e067f8cd350b1cf870e) of the main thread for 1,000 drawn figures. A stadium of 6,072 figures in
Unreal took [34 ms of game thread with skeletons and 0.7 ms with baked clips](https://80.lv/articles/6-000-agents-on-one-game-thread-novel-high-performance-framework-for-gpu-driven-crowd-systems/).

**Look for another cause first.** A developer who blamed the skinned figures of a slow game found out that it was
[physics](https://discourse.threejs.org/t/tips-for-optimizing-skinned-boned-characters/47326): a test for each of them whether it stands on the ground.

## What to take away, in this order

| # | Step | What the player may notice |
| --- | --- | --- |
| 1 | One part for each figure: join meshes that share a material. Unity says that two parts can double the drawing time of a figure | nothing |
| 2 | Joints on which no vertex hangs: leave them out. In the worked example 18 of 41 were helpers of the rig | nothing |
| 3 | No shadow, or a plain blob, for small and far figures. A lamp that shines in all directions can draw each of them six more times | shadows that appear |
| 4 | Fewer updates of the pose far away: 15 a second and less is what Epic recommends for most figures at a distance | stop motion, if it comes too near |
| 5 | Nothing outside the picture, except for figures that can hit or are heard (`character-motion:figure-motion`, if installed) | blows out of nowhere, if the exception is forgotten |
| 6 | Fewer joints and triangles far away | a change of shape |
| 7 | Baked clips: the pose comes from a picture, and thousands are drawn at once. Little or no blending. One baked clip of 5,000 vertices and 100 frames takes [6 MB](https://unity.com/resources/zugalu-entertainment-thrive-heavy-lies-the-crown); baked joints take far less | crowds that change movement at once |

The order is this page's judgement. One step at a time, with the same count, places and route, as this skill does it for trees: `--content "figures=<count>"`.

## In the engine

| Engine | Know |
| --- | --- |
| three.js | clips and joints are worked out for figures nobody sees. `SkeletonUtils.clone` gives every part a skeleton of its own, and each one is sent to the graphics card. With WebGL each shadow view bends the figure again |
| Godot 4.8 | the figure is bent once and all passes draw the result. Joints are worked out off the screen too |
| Unity 6 | `CullCompletely` saves most and also stops root motion and the weapon of a figure behind the camera |
| Unreal 5.9 | the Animation Budget Allocator is off three times over: the plugin, `a.Budget.Enabled`, and a switch for each world (read in the source; Epic's page says that it is on). Its plan is 1.0 ms |

If the plugin of the engine is installed, `references/animation.md` of `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop` or
`engine-web:web-real-input-playtest` says more; if it is not, name it to the user as a suggestion.

## Sources

[three.js: when a skeleton is updated](https://github.com/mrdoob/three.js/blob/r188/src/renderers/webgl/WebGLObjects.js), [one skeleton for each part, before and after](https://github.com/mrdoob/three.js/pull/35965),
[Godot](https://github.com/godotengine/godot/blob/4.8-stable/servers/rendering/renderer_rd/storage_rd/mesh_storage.cpp), [Unity on figures](https://docs.unity3d.com/Manual/ModelingOptimizedCharacters.html),
[Unreal on rates](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-optimization-in-unreal-engine), [its budget](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-budget-allocator-in-unreal-engine).
