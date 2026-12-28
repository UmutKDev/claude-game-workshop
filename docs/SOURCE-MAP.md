# From the source notes to components

This table shows what each section of the source notes became in the marketplace. Where a section did not stay knowledge only, the hook that enforces it or the script that tests it is listed too. The source notes are in [source/source-notes.md](source/source-notes.md). They are an English translation of a Turkish original that is not in this repository.

Skill names have the form `plugin:skill`. The ones in italics are actions that the user starts with `/`.

## Rules of use

| Rule in the notes | Skill | Enforced or tested by |
| --- | --- | --- |
| The user's goal and the existing project come first. Do not derive the engine, the genre, the platform or the frame rate from an example. | `studio-core:gamedev-method` | The SessionStart hook reads the engine and its version from the files and reports them. |
| If project information is missing, ask only about the point that changes the solution. | `studio-core:gamedev-method` | none |
| Pick two or three techniques that fit the goal. For each one: what the player will notice, how to apply it, how to test it. | `studio-core:technique-vocabulary` | The UserPromptSubmit hook reminds Claude of this on a general request. |
| First set up a small slice that can be tried from start to finish. Keep the existing controls. | `studio-core:playable-slice`, *`browser-game:new-slice`* | The template's own test and the `?selftest=1` check |
| Report the tests you ran and the checks you could not try, separately. | `studio-core:verification-report` | The Stop hook, the `studio-core` agent `evidence-auditor` |
| Use the catalog when you choose a skill. Separate the ones you can reach from the ones you suggest. | `studio-core:skill-routing` | *`studio-core:doctor`* lists the ones that can be reached. |
| Do not combine the examples in one game unless the user chooses to. | `studio-core:technique-vocabulary`, `studio-core:one-variable-iteration` | The `render-pipeline` hook warns Claude when effects pile up in a single edit. |
| This file contains no request to install anything or to send data to an outside service. | All skills: Claude installs nothing on the user's behalf. | The bridge plugins do not download the server themselves. The `asset-pipeline` agent and the `asset-sourcing` skill do not search online unless the user approves that search. |

## Starting point by goal

| The player's problem | Skill | Tool |
| --- | --- | --- |
| The car looks like it floats above the ground | `render-pipeline:light-and-grounding`, *`render-pipeline:grounding-check`* | none |
| The corners are hard to read | `browser-game:follow-camera-readability`, `render-pipeline:atmosphere-depth` | none |
| The forest is sparse or slow | `render-pipeline:procedural-worlds`, `perf-budget:draw-calls-and-instancing` | `perf-log.mjs`, `frame-probe.mjs` |
| Speed and depth cannot be read in flight | `render-pipeline:atmosphere-depth` | none |
| It is unclear whether a hit landed | `hit-feel:hit-event-contract` | `hit-kit.mjs` and its test, the `hit-feel` hook |
| The impact is strong but control breaks down | `hit-feel:hitstop-and-time`, `hit-feel:input-through-freeze` | `TimeScale` and `InputBuffer` in `hit-kit.mjs` |
| A model, texture or sound is missing | `asset-pipeline:asset-sourcing`, `asset-pipeline:import-checklist` | `asset-ledger.mjs`, the commit gate |

The whole table is in the `studio-core:symptom-triage` skill.

## Worked examples

| Example in the notes | Skill | Tool |
| --- | --- | --- |
| The driving and flight test route, step 1: set up the controls | `studio-core:playable-slice` | The `browser-game` template |
| Step 2: fix the frame | `studio-core:one-variable-iteration`, *`studio-core:baseline`* | `game-records/baseline.json` |
| Step 3: separate shape from material | `render-pipeline:surface-detail` | none |
| Step 4: check visibility | `render-pipeline:finishing-pass` | The `render-pipeline` agent `frame-reviewer` |
| Step 5: measure the cost | `perf-budget:frame-budget`, `perf-budget:benchmark-route` | `perf-log.mjs` |
| The melee hit test table | `hit-feel:melee-hit-test` | `hit-kit.test.mjs`, which tests the logic of four of the table's rows. The wall row is tested in the engine. |
| The example decision for sound | `game-audio:ab-listening` | `audio-measure.mjs match` |

## Engine and tool choice

| Source in the notes | How it is linked | Skill |
| --- | --- | --- |
| Awesome GameDev Agent Skills | Marketplace entry `gamedev` | `studio-core:skill-routing` |
| Three.js Skills | Marketplace entry `threejs-skills` | `browser-game:web-version-facts` |
| Godot MCP | The `godot-bridge` plugin | *`godot-bridge:godot-mcp-setup`*, `godot-bridge:godot-run-fix-loop` |
| UnrealClaude | The `unreal-bridge` plugin | *`unreal-bridge:unrealclaude-setup`*, `unreal-bridge:unreal-editor-loop` |
| Poly Haven, Freesound, itch.io | Reference | `asset-pipeline:asset-sourcing`, `asset-pipeline:license-ledger` |
| MotionBricks | Reference | `gen-media:motion-with-motionbricks` |
| ACE-Step 1.5 | Reference | `gen-media:music-with-ace-step` |
| Claude Code Game Studios | Reference | `studio-core:studio-roles` |
| Watch for a version mismatch | none | `studio-core:engine-version-check`, `engine-detect.mjs`, the version guard hook |

## Other sections

| Section in the notes | Skill | Tool |
| --- | --- | --- |
| Sprite stacking (05) | `render-pipeline:sprite-stacking` | none |
| Blender and MCP (06) | `blender-bridge:blender-mcp-options`, `blender-bridge:blender-export-check` | none |
| Three example tasks that can be given to Claude | *`studio-core:fix-one-thing`*, `studio-core:skill-routing`, `studio-core:playable-slice` | none |
| The same technique, two separate paths | `render-pipeline:staged-scene-build`, the source index of `studio-core:technique-vocabulary` | none |
| When does the impact sound come forward? | `game-audio:impact-sound-layers`, `game-audio:loudness-measurement` | `audio-measure.mjs measure --segments` |
| The audio measurements of the recordings | `game-audio:loudness-measurement` | `audio-measure.mjs` |
| The scope of the claims in the posts | `studio-core:claim-check` | The `gen-media` script `gpu-preflight.mjs` |
| Prompts actually seen in the source | The `studio-core:technique-vocabulary` reference `prompt-patterns.md` | none |
| The detailed review of the posts | The `studio-core:technique-vocabulary` reference `source-index.md` | none |
| The glossary | The `studio-core:technique-vocabulary` references, four glossary files | none |

## Added although not in the notes

During the research, sources turned up that the notes do not name but that do the same job. They are in `references/registry.json` with the value `"in_source_document": false`, and none of them is a marketplace entry.

- Blender Lab's official MCP server and the community-developed mcp-for-blender
- Natfii/ue5-mcp-bridge, the MCP bridge of UnrealClaude
- The official Claude Code plugins of Epic Games and Unity Technologies

One source outside the notes was added later at the owner's request and does have a plugin: CoplayDev/unity-mcp (MCP for Unity), through the `unity-bridge` plugin. That plugin connects to the existing server and ships none of its code.
