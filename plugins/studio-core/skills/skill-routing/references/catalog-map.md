# Catalog map: when this marketplace hands over to an upstream skill

All 83 skill names of the gamedev catalog (the router plus 82 skills in nine categories) and the 18
of threejs-skills, as read on 2026-12-28 at the commits this marketplace pins. Names are exact.

How to read a row: do the method step here first (fixed frame, one variable, the hit contract, a
measurement, a licence record). Hand over when the remaining question is the one in the row.

How far each row can be trusted:

- No mark: the skill's own description was read.
- "Named by ..." or "Other skills send ... here": the row rests on another skill's description,
  which points to this one for that topic.
- **(name)**: the row rests on the skill's name and its bundle description only.

For the last two kinds the skill's text was not read for this map. Open it before relying on it.

Write the prefix the session's skill listing shows: `gamedev:` for the full bundle, or the bundle
name (`godot:`, `disciplines:`, `workflows:` and so on) when a smaller upstream bundle is installed.

## Router and workflows (1 + 6)

| Skill | Hand over when |
| --- | --- |
| `router` | The task sits inside the catalog and no row below is an obvious match. It picks by engine and task. |
| `game-loop` | The user wants a whole playable game from a short idea, or repeated build, play and improve passes. Here first: `studio-core:playable-slice`; for a game that exists and a wish in everyday words `studio-core:make-it-better`. |
| `prototype-fast` | One question needs a throwaway trial. Its output is a decision: keep, kill or retune. |
| `game-jam` | There is a jam deadline. **(name)** |
| `steam-publish` | The game is being shipped to Steam. **(name)** |
| `itch-publish` | The game is being shipped to itch.io. **(name)** |
| `game-docs` | Design documents are needed. **(name)** |

## Disciplines (16)

| Skill | Hand over when |
| --- | --- |
| `game-feel` | `hit-feel:hit-event-contract` holds and the question is how to build shake, hit-stop, tweens, squash and stretch or knockback. |
| `audio-design` | `game-audio:loudness-measurement` has given numbers and the question is bus layout, loudness, ducking or sound variation. |
| `camera-systems` | The frame is fixed in `game-records/baseline.json` and the question is follow, deadzone, look-ahead, orbit or bounds. Here first: `render-pipeline:follow-camera-readability` for what is seen in time, `render-pipeline:camera-faults` for walls, jumps, trembling, lock-on and cuts. |
| `level-design` | A layout needs a pacing list, a graph of keys or a jump measured in Godot. Here first: `level-building:level-building`, which walks the level by script. Second skill of the "turn cannot be seen" row. |
| `performance-optimization` | A run measured with `perf-budget:benchmark-route` shows a miss and the engine is Godot, Unity, Unreal or Roblox. It carries no browser tooling. |
| `procedural-gen` | Generated content must come out the same for the same seed, so a before and after can be compared. Its grid with random offsets keeps no least distance unless the offset is limited, and child seeds come from the place, not from the order of the visit. |
| `create-game-assets` | Art has to be planned, generated or sourced. The record that is checked afterwards is `game-records/asset-ledger.json`. |
| `game-visuals` | `studio-core:make-it-better` or `studio-core:technique-vocabulary` has named the techniques and the question is lighting, material, particle or rendering choices for a look. |
| `input-systems` | Named actions, deadzones, buffered presses or rebinding. First skill of the "command is lost" row. |
| `physics-tuning` | Bodies jitter or tunnel: fixed timestep, continuous collision, damping, layer matrices, engine-neutral. |
| `shader-programming` | A shader has to be written. Other skills send shader math and custom shaders here. |
| `game-ui-ux` | HUD and menu layout, and moving through menus with a controller. Other skills send layout questions here. Here first: `game-interface:screens-and-settings` for what screens and settings there are, `game-interface:play-display` for the HUD. |
| `game-ai` | Game AI in general. **(name)** |
| `ai-behavior-trees-utility-ai` | Behaviour trees or utility AI. **(name)** |
| `dialogue-systems` | Dialogue. **(name)** |
| `save-systems` | Saving and loading. **(name)** |

## Genres (9)

The catalog has no racing, flight or fighting genre skill, so the document's own examples are
routed by discipline, not by genre.

| Skill | Hand over when |
| --- | --- |
| `platformer` | Jump feel, jump tuning or coyote time. Other skills send those here. |
| `roguelike` | Run structure of a roguelike. Named by `procedural-gen`. |
| `card-game` | A deckbuilder or card game. Named by `procedural-gen`. |
| `rpg` | The game is an RPG and its structure is the question. **(name)** |
| `fps-shooter` | The game is a first-person shooter. **(name)** |
| `tower-defense` | The game is a tower defence. **(name)** |
| `visual-novel` | The game is a visual novel. **(name)** |
| `survival-crafting` | The game is a survival or crafting game. **(name)** |
| `puzzle` | The game is a puzzle game. **(name)** |

## Godot (16)

| Skill | Hand over when |
| --- | --- |
| `godot-physics` | Damage is applied twice or `body_entered` never fires: body and Area types, layers and masks, Area signals for hurtboxes. Here first: `engine-godot:godot-hit-signals`. |
| `godot-nodes-scenes` | The scene tree or a hand-edited `.tscn` is in question. Named by `godot-physics`, which uses its project check script. |
| `godot-2d-movement` | CharacterBody movement. Named by `godot-physics`. |
| `godot-tilemap` | Painting tiles. Named by `level-design`. |
| `godot-animation` | Bringing animations into the engine. Named by `create-game-assets`. |
| `godot-audio` | The Godot audio API. Named by `audio-design`. |
| `godot-multiplayer` | Networking and network lag. Named by `performance-optimization`. |
| `godot-signals-groups` | One hit event has to reach several listeners through signals. **(name)** |
| `godot-gdscript-headless-testing` | The hit counts or other checks should run as headless tests. **(name)** |
| `godot-gdscript` | A GDScript language question. **(name)** |
| `godot-csharp` | The project uses C# in Godot. **(name)** |
| `godot-ui-control` | Godot UI nodes. **(name)** |
| `godot-shaders` | A Godot shader. **(name)** |
| `godot-3d-essentials` | Godot 3D scene basics. **(name)** |
| `godot-resources` | Godot resources. **(name)** |
| `godot-export` | Exporting a build. **(name)** |

## Unity (9)

| Skill | Hand over when |
| --- | --- |
| `unity-physics` | Damage is applied twice or `OnTriggerEnter` never fires: Rigidbody forces, the layer collision matrix, raycasts, in 3D and 2D. Here first: `engine-unity:unity-hit-triggers`. |
| `unity-tilemap-2d` | Tilemaps, including a TilemapCollider2D problem. Named by `unity-physics`. |
| `unity-navmesh` | Pathfinding. Named by `unity-physics`. |
| `unity-input-system` | Unity input assets. Named by `input-systems`. |
| `unity-build-size` | Build size. Named by `performance-optimization`. |
| `unity-csharp-scripting` | A Unity C# scripting question. **(name)** |
| `unity-animation` | Unity animation. **(name)** |
| `unity-scriptableobjects` | ScriptableObjects. **(name)** |
| `unity-build-pipeline` | Making a build. **(name)** |

## Unreal (6)

| Skill | Hand over when |
| --- | --- |
| `unreal-niagara` | Damage is right and the spark is in the wrong place: contact point, effect direction, User parameters, spawning, bounds. Here first: `engine-unreal:unreal-hit-overlaps`. |
| `unreal-enhanced-input` | Unreal input assets. Named by `input-systems`. |
| `unreal-blueprints` | Blueprint logic. **(name)** |
| `unreal-cpp-gameplay` | Gameplay code in C++. **(name)** |
| `unreal-behavior-trees` | Behaviour Trees, with EQS and StateTree per the bundle description. **(name)** |
| `unreal-packaging` | Packaging a build. **(name)** |

## Web engines (7)

| Skill | Hand over when |
| --- | --- |
| `web-game-playtest` | A browser build must be driven by real keys, clicks or taps and judged by state, screenshots and browser errors. The restart row. Here first: `studio-core:restart-and-state-reset`, then `engine-web:web-real-input-playtest`. |
| `threejs-scene-setup` | A plain three.js scene shows a black canvas, nothing animates or a module specifier fails. Targets r188. |
| `threejs-materials-lighting` | A mesh renders black or washed out, shadows are missing, or the composer darkens the image. Targets r188. |
| `threejs-gltf-loading` | Loading a GLB or glTF model. Named by `threejs-scene-setup`. |
| `phaser-arcade-physics` | Phaser physics. Named by `physics-tuning` and `web-game-playtest`. |
| `phaser-core` | The project uses Phaser. **(name)** |
| `pixijs-rendering` | The project renders with PixiJS. **(name)** |

## Ebitengine and other engines (1 + 12)

| Skill | Hand over when |
| --- | --- |
| `ebitengine-game` | A 2D game in Go with Ebitengine: input, rendering, text, audio, testing and builds, per the bundle description. **(name)** |
| `bevy-ecs` | The project uses Bevy. **(name)** |
| `pygame-core` | The project uses pygame. **(name)** |
| `love2d-core` | The project uses Love2D. **(name)** |
| `defold-core` | The project uses Defold. **(name)** |
| `roblox-physics` | The Roblox physics API. Named by `physics-tuning`. |
| `roblox-networking` | Roblox networking and network lag. Named by `performance-optimization`. |
| `roblox-luau` | A Luau language question. **(name)** |
| `roblox-datastores` | Roblox DataStores. **(name)** |
| `roblox-ui` | Roblox UI. **(name)** |
| `roblox-characters` | Roblox characters. **(name)** |
| `roblox-studio-workflow` | Working in Roblox Studio. **(name)** |
| `roblox-simulator-economy` | The economy of a Roblox simulator game. **(name)** |

## threejs-skills (18, prefix `threejs-skills:`)

All eighteen state that they target three.js r188. They are a separate plugin from the three
`threejs-*` skills above. For one question, start with one of the two.

| Skill | Hand over when |
| --- | --- |
| `threejs-fundamentals` | A new 3D page: imports, scene, camera, renderer, animation loop, cleanup. |
| `threejs-geometry` | Custom vertex data, merging, instancing, batching. After `perf-budget:draw-calls-and-instancing` says instancing is worth trying. |
| `threejs-materials` | Choosing and configuring a material, PBR included. After `render-pipeline:surface-detail`. |
| `threejs-lighting` | Light types, shadow maps, HDR environment lighting, shadow acne. After `render-pipeline:light-and-grounding`. |
| `threejs-postprocessing` | Bloom, depth of field, ambient occlusion, colour grading, custom screen effects. After `render-pipeline:finishing-pass`. |
| `threejs-performance` | Render statistics, draw calls, level of detail, memory. After a run measured with `perf-budget:benchmark-route` shows a miss. |
| `threejs-physics` | Rapier bodies, colliders, fixed-step loop, collision events. Here first: `engine-web:web-physics`, which also lists the faults of its walking figure. For hits after `hit-feel:hit-event-contract` and `engine-web:web-hit-events`. |
| `threejs-interaction` | Raycast picking, camera controls, mouse, touch and keyboard input. |
| `threejs-animation` | Keyframe, skeletal and morph-target animation, clip blending. |
| `threejs-audio` | Music, positional audio, the browser autoplay rule, overlapping effects. After `game-audio:impact-sound-layers`. |
| `threejs-textures` | Colour spaces, UVs, render targets, texture memory. |
| `threejs-shaders` | A custom GLSL or TSL shader. |
| `threejs-loaders` | Loading glTF, textures and HDR environments, with caching and disposal. |
| `threejs-asset-pipeline` | Shrinking glTF assets with gltf-transform before loading. After `asset-pipeline:import-checklist`. |
| `threejs-exporters` | Saving a model or a screenshot from the browser. |
| `threejs-labels` | Labels, tooltips and name tags over the scene. |
| `threejs-react-three-fiber` | The project uses React Three Fiber. The gamedev catalog has no skill for it. |
| `threejs-webxr` | VR or AR. |

## Commands the user can run

Quoted from the upstream installation guide. They were not run for this map. Show them when the
user asks how to add a bundle; do not run them.

```bash
claude plugin marketplace add gamedev-skills/awesome-gamedev-agent-skills
claude plugin install router@awesome-gamedev-agent-skills
claude plugin install godot@awesome-gamedev-agent-skills
claude plugin install disciplines@awesome-gamedev-agent-skills
```

The engine bundle in the third line can be `godot`, `unity`, `unreal`, `ebitengine`, `web-engines`
or `other-engines`. The full bundle and threejs-skills are entries of this marketplace:
`/plugin install gamedev --marketplace UmutKDev/claude-game-workshop` and
`/plugin install threejs-skills --marketplace UmutKDev/claude-game-workshop`.
