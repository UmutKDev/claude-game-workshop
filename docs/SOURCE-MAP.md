# From the source notes to components

This table shows what each section of the source notes became in the marketplace. Where a section did not stay knowledge only, the hook that enforces it or the script that tests it is listed too. The source notes are in [source/source-notes.md](source/source-notes.md). They are an English translation of a Turkish original that is not in this repository.

Skill names have the form `plugin:skill`. The ones in italics are actions that the user starts with `/`.

## Rules of use

| Rule in the notes | Skill | Enforced or tested by |
| --- | --- | --- |
| The user's goal and the existing project come first. Do not derive the engine, the genre, the platform or the frame rate from an example. | `studio-core:gamedev-method` | The SessionStart hook reads the engine and its version from the files and reports them. |
| If project information is missing, ask only about the point that changes the solution. | `studio-core:gamedev-method` | none |
| Pick two or three techniques that fit the goal. For each one: what the player will notice, how to apply it, how to test it. | `studio-core:technique-vocabulary`; for a user who names areas and no technique `studio-core:make-it-better`, which is not in the notes | The UserPromptSubmit hook points at the second one. |
| First set up a small slice that can be tried from start to finish. Keep the existing controls. | `studio-core:playable-slice`, *`engine-web:new-slice`* | The template's own test and the `?selftest=1` check |
| Report the tests you ran and the checks you could not try, separately. | `studio-core:verification-report` | The Stop hook, the `studio-core` agent `evidence-auditor` |
| Use the catalog when you choose a skill. Separate the ones you can reach from the ones you suggest. | `studio-core:skill-routing` | *`studio-core:doctor`* lists the ones that can be reached. |
| Do not combine the examples in one game unless the user chooses to. | `studio-core:technique-vocabulary`, `studio-core:one-variable-iteration` | The `render-pipeline` hook warns Claude when effects pile up in a single edit. |
| This file contains no request to install anything or to send data to an outside service. | All skills: Claude installs nothing on the user's behalf. | The engine plugins do not download the server they connect to. The `asset-pipeline` agent and the `asset-sourcing` skill do not search online unless the user approves that search. |

## Starting point by goal

| The player's problem | Skill | Tool |
| --- | --- | --- |
| The car looks like it floats above the ground | `render-pipeline:light-and-grounding`, *`render-pipeline:grounding-check`* | none |
| The corners are hard to read | `render-pipeline:follow-camera-readability`, `render-pipeline:atmosphere-depth` | none |
| The forest is sparse or slow | `render-pipeline:procedural-worlds`, `perf-budget:draw-calls-and-instancing` | `perf-log.mjs`; in the browser, `frame-probe.mjs` of `engine-web` |
| Speed and depth cannot be read in flight | `render-pipeline:atmosphere-depth` | none |
| It is unclear whether a hit landed | `hit-feel:hit-event-contract` | `hit-kit.mjs` and its test, the `hit-feel` hook |
| The impact is strong but control breaks down | `hit-feel:hitstop-and-time`, `hit-feel:input-through-freeze` | `TimeScale` and `InputBuffer` in `hit-kit.mjs` |
| A model, texture or sound is missing | `asset-pipeline:asset-sourcing`, `asset-pipeline:import-checklist` | `asset-ledger.mjs`, the commit gate |

The whole table is in the `studio-core:symptom-triage` skill.

## Worked examples

| Example in the notes | Skill | Tool |
| --- | --- | --- |
| The driving and flight test route, step 1: set up the controls | `studio-core:playable-slice`, `studio-core:restart-and-state-reset` | The `engine-web` template |
| Step 2: fix the frame | `studio-core:one-variable-iteration`, *`studio-core:baseline`* | `game-records/baseline.json` |
| Step 3: separate shape from material | `render-pipeline:surface-detail` | none |
| Step 4: check visibility | `render-pipeline:finishing-pass` | The `render-pipeline` agent `frame-reviewer` |
| Step 5: measure the cost | `perf-budget:frame-budget`, `perf-budget:benchmark-route` | `perf-log.mjs` |
| The melee hit test table | `hit-feel:melee-hit-test` | `hit-kit.test.mjs`, which tests the logic of four of the table's rows. The wall row is tested in the engine. |
| The example decision for sound | `game-audio:ab-listening` | `blind-listen.mjs` |

## Engine and tool choice

| Source in the notes | How it is linked | Skill |
| --- | --- | --- |
| Awesome GameDev Agent Skills | Marketplace entry `gamedev` | `studio-core:skill-routing` |
| Three.js Skills | Marketplace entry `threejs-skills` | `engine-web:web-version-facts` |
| Godot MCP | The editor bridge of the `engine-godot` plugin | *`engine-godot:godot-mcp-setup`*, `engine-godot:godot-run-fix-loop` |
| UnrealClaude | The editor bridge of the `engine-unreal` plugin | *`engine-unreal:unrealclaude-setup`*, `engine-unreal:unreal-editor-loop` |
| Poly Haven, Freesound, itch.io | Reference | `asset-pipeline:asset-sourcing`, `asset-pipeline:license-ledger` |
| MotionBricks | Reference | `gen-media:motion-with-motionbricks` |
| ACE-Step 1.5 | Reference | `gen-media:music-with-ace-step` |
| Claude Code Game Studios | Reference | `studio-core:studio-roles`. Its two cautions about role counts also bind `studio-team:team-roster`, a roster the notes do not have. |
| Watch for a version mismatch | none | `studio-core:engine-version-check`, `engine-detect.mjs`, the version guard hook |

## The engine side of a section

A section of the notes that is the same in every engine became a discipline skill. Where one engine has its own form of it, that form lives in the engine's plugin. The discipline skill points at it when the plugin is installed and names it as a suggestion when it is not.

| Section in the notes | Engine-neutral skill | Godot | Unity | Unreal | three.js in the browser |
| --- | --- | --- | --- | --- | --- |
| It is unclear whether a hit landed; the melee hit test; "The effect of the engine choice" | `hit-feel:hit-event-contract` | `engine-godot:godot-hit-signals` | `engine-unity:unity-hit-triggers` | `engine-unreal:unreal-hit-overlaps` | `engine-web:web-hit-events` |
| The test route, step 5: measure the cost | `perf-budget:benchmark-route` | `engine-godot:godot-frame-capture` | `engine-unity:unity-frame-capture` | `engine-unreal:unreal-frame-capture` | `engine-web:web-frame-capture`, with `frame-probe.mjs` |
| The same technique, two separate paths: layers added one at a time | `render-pipeline:staged-scene-build`, *`render-pipeline:add-layer`* | `engine-godot:godot-layer-switches` | `engine-unity:unity-layer-switches` | `engine-unreal:unreal-layer-switches` | `engine-web:web-layer-switches` |
| Restarting in the web version | `studio-core:restart-and-state-reset` | none | none | none | `engine-web:web-real-input-playtest`, *`engine-web:playtest`* |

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

These were added later at the owner's request, among others.

- The `cutscenes` plugin rests on nothing in the notes. Its sources were read on 2026-12-31 and are linked in its reference files.
- The `game-genres` plugin and the voxel page of each engine rest on nothing in the notes either. The same holds for their sources.
- `render-pipeline:camera-faults`, `camera-log.mjs`, the page `choose-the-view.md` and the camera page of each engine rest on nothing in the notes. Their sources were read on 2026-12-31 and are linked where they are used.
- The `character-motion` plugin, the page `animation.md` of each engine, `clips.md` of `blender-bridge` and `animated-figures.md` of `perf-budget` rest on nothing in the notes. Their sources were read on 2026-12-31 and are linked where they are used.
- The `level-building` plugin rests on nothing in the notes. Its sources were read on 2026-12-31 and are linked in its reference files.
- The section on quests and talk of `studio-core:make-it-better`, the page on talk of each engine and `engine-web:web-talk` rest on nothing in the notes. They come from trial games and a reading of sources on 2027-01-02.
- The `game-interface` plugin and the interface page of each engine rest on nothing in the notes either. The same holds for their sources.
- CoplayDev/unity-mcp (MCP for Unity) is the editor bridge of the `engine-unity` plugin. The plugin connects to the existing server and ships none of its code. The bridge and its setup rest on nothing in the notes.
- The studio roster of the `studio-team` plugin: ten roles in three tiers (five directors, four designers and a QA lead), each an agent that owns one document under `design/`. `studio-team:team-roster` maps a task to the smallest set of roles, `studio-team:design-documents` defines the ten documents, and *`studio-team:kickoff`* takes a game idea through seven of them. The notes have no roster. They name one role template, Claude Code Game Studios in post 16, and attach two cautions to it: the number of roles in a template does not measure workforce, and only the roles a real task needs are considered. The roster is held to both. Its documents also apply two rules of use from the notes: ask only about the point that changes the solution, and do not derive the engine, the genre, the platform or the frame rate from an example. `studio-core:studio-roles` still covers the template itself.
