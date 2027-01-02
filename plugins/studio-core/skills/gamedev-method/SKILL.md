---
name: gamedev-method
description: >-
  Sets the working method for a game task: start from the player's problem and the project's files,
  name two or three techniques, change one thing at a time, report what was run. Use when a game
  request fits no narrower skill or asks where to start. Not for a wish for something better
  (make-it-better) or one known symptom (symptom-triage).
---

# Game development method

This is the entry point of the claude-game-workshop marketplace. It guarantees that work starts from what the
player experiences and from the project's own files, moves in single steps that can be checked, and
ends with a report that separates what was run from what was not. Answer in the user's language: the
skills are written in English, the replies follow the user.

Source notes: the document's usage rules and its three example tasks; post 02 (00:10) one thing per
step; post 03's prompt, which checks a screenshot at every step.

## The ten rules

| # | Rule | Carried by |
| --- | --- | --- |
| 1 | Start from the user's last message and the existing project. Never infer engine, genre, platform or target frame rate from an example. Ask only the one question whose answer changes the solution. | `studio-core:symptom-triage`, `studio-core:engine-version-check` |
| 2 | Choose two or three named techniques for each area in a round. For each: what the player will notice, how it is applied, which test judges it. Cite the post number and, where one exists, the timecode. | `studio-core:technique-vocabulary` |
| 3 | When building is asked for, first make a small part that can be played end to end. Keep the existing controls. | `studio-core:playable-slice` |
| 4 | Change one thing at a time against a fixed frame: same start position, camera, light, seed and route. | `studio-core:one-variable-iteration` |
| 5 | Measure cost under the same conditions before and after. 16.7 ms and 33.3 ms are example budgets for 60 and 30 FPS; the target comes from the user. | `perf-budget:benchmark-route` |
| 6 | Bind everything a hit shows to one hit event. One swing, one damage. | `hit-feel:hit-event-contract` |
| 7 | Record source and licence for every asset. Licences differ per item. | `asset-pipeline:license-ledger` |
| 8 | Read versions from project files. A version difference is not a reason to upgrade. | `studio-core:engine-version-check` |
| 9 | Report separately what was actually run and what could not be checked. Never present an unrun check as passed. | `studio-core:verification-report` |
| 10 | Read tool and marketing claims with their scope: timings depend on hardware, a role count is not throughput, a term on screen does not prove the code. | `studio-core:claim-check` |

## Route by situation

| Situation | Start with | Then |
| --- | --- | --- |
| A game of a genre: racing, fighting, horror, stealth, strategy, city, factory, farming, sports, rhythm, horde, online with friends; or one that exists and does not feel like its genre ("my horror game is not scary") | `game-genres:genre-playbook` | new: `studio-core:playable-slice` with the first version of its page; existing: the first missing step of its page |
| A game made of cubes: blocks to dig and build, walls that break into cubes, `.vox` models | `game-genres:voxel-game` | the voxel page of the engine plugin, which it names |
| How a figure, an animal or a door moves: feet slide, moves jump into each other, no clips, a blow nobody sees coming | `character-motion:figure-motion` | the page `animation.md` of the engine plugin, which it names; clips from outside: `asset-pipeline:asset-sourcing` |
| A level, a map, a world: build one, change one; it looks empty or like a toy box; players get lost, stuck or fall out | `level-building:level-building` | pacing and keys: `gamedev:level-design`; the plan as a document: `studio-team:design-documents` |
| New prototype from an idea that is no known genre | `studio-core:playable-slice` | for a three.js build in the browser the user can run `/engine-web:new-slice` |
| Better graphics, animations, reflections, NPCs, AI, menus, sound: one area or six, in everyday words; "it feels cheap", "it feels unfinished", a general "better" | `studio-core:make-it-better` | the skill the page of the area names |
| One quality of one thing: a more epic blow, a more realistic car | `studio-core:technique-vocabulary` | a look: `render-pipeline:staged-scene-build`; a hit: `hit-feel:impact-layers`; the final blow: `hit-feel:finisher-conditions` |
| One named effect on a hit | a freeze: `hit-feel:hitstop-and-time`; a trail, a flash, sparks, shake: `hit-feel:impact-layers`; its sound: `game-audio:impact-sound-layers` | `hit-feel:hit-event-contract`, if one swing does not give one hit yet |
| The user wants one thing repaired and leaves the choice open | ask the user to run `/studio-core:fix-one-thing`, or use the `studio-core:triage-lead` agent | `studio-core:symptom-triage` |
| A read-only review of the whole project | the user can run `/studio-core:audit-game` | |
| One bug or one symptom | `studio-core:symptom-triage` | the skill named in its table or in the short list below it; reproduce first, retest under the same conditions |
| Find a model, a texture, a pack or an animation clip, or a voice in a language Kokoro does not speak, such as Turkish | `asset-pipeline:asset-sourcing` | `asset-pipeline:license-ledger` |
| Find a sound or music | `game-audio:sfx-ambience-music` | `asset-pipeline:license-ledger` |
| Compare two sounds, or level files that differ in loudness | `game-audio:ab-listening` | the figures: `game-audio:loudness-measurement` |
| Make an asset with a tool the user installs | spoken lines, in the few languages it speaks, `gen-media:voice-with-kokoro`; music `gen-media:music-with-ace-step`; a model from a picture `gen-media:model-from-image-with-trellis`; a rig `gen-media:rig-with-unirig`; motion `gen-media:motion-with-motionbricks`; furniture and rocks in many variations `blender-bridge:prop-with-infinigen`; one certain piece in Blender `blender-bridge:blockout-to-model` | `asset-pipeline:license-ledger` |
| Can this computer run such a tool | the user can run `/gen-media:gpu-preflight` | |
| May this file be used in the game, what is its licence | `asset-pipeline:license-ledger` | |
| Choose the look or the art style, write or repair the art bible | `studio-team:design-documents` | its `references/look-options.md` and `references/style-families.md`; the page itself: the `studio-team:art-director` agent |
| The look of a whole scene | `render-pipeline:staged-scene-build` | the skill its table names for the stage |
| One visible thing, in everyday words or by a term: fur, a mirror floor, light shafts, glass | the engine plugin's skill on layer switches, such as `engine-web:web-layer-switches` | `render-pipeline:surface-detail` |
| One layer of the look | dark or floating: `render-pipeline:light-and-grounding`; distance and fog: `render-pipeline:atmosphere-depth`; water, smoke, sparks: `render-pipeline:particles-and-water`; flat surfaces: `render-pipeline:surface-detail`; where rocks and trees stand: `render-pipeline:procedural-worlds`; a pixel-art object that turns: `render-pipeline:sprite-stacking` | `studio-core:one-variable-iteration` |
| Menus, settings, a pause, a title screen: new or to be changed | `game-interface:screens-and-settings` | its look: `game-interface:menu-of-this-game`; proof: `game-interface:interface-check` |
| What stands on the screen during play: health, hints, notices, warnings, a shop | `game-interface:play-display` | the engine's interface page, which it names |
| Playing online with others | `game-genres:genre-playbook`, its page `online-with-others.md` | the engine's form: Unity `engine-unity:unity-multiplayer-mirror`; for Godot and Roblox the `gamedev` catalog has the skill |
| Quests, missions, people who talk: new, more of them, or something they say or ask for is wrong | `studio-core:make-it-better`, "Quests and people who talk" | the key in a browser game: `engine-web:web-talk`; dialogue files: `gamedev:dialogue-systems` |
| A character that answers what the player types, in Unity | `engine-unity:unity-local-dialogue` | written dialogue: `gamedev:dialogue-systems` |
| An intro, an ending, a story scene, a camera flight that takes the controls | `cutscenes:cutscene-contract` | it asks first whether a cheaper form tells it; talk with choices: `gamedev:dialogue-systems` |
| A trailer or a store video | `gen-media:trailer-with-hyperframes` | |
| Many played runs in an editor, to check one claim | `studio-core:playtest-with-autopilot` | in a browser: `engine-web:web-real-input-playtest` |
| Low frame rate | `perf-budget:frame-budget` | a hitch now and then: `perf-budget:benchmark-route` first. Otherwise it comes second, then `perf-budget:draw-calls-and-instancing` when draw calls are the cost |
| How an enemy decides and finds its way, saving, publishing: no skill here | upstream `gamedev:game-ai`, `gamedev:save-systems`, `gamedev:steam-publish` or `gamedev:itch-publish` | any other topic: `gamedev:router` |
| Which skill fits, here or upstream | `studio-core:skill-routing` | nothing fits and the user wants one: `find-skills:find-skills` searches the open directory |
| Find or undo an earlier change | `studio-core:one-variable-iteration` | its entries in `game-records/iterations.md`, then the project's git history |
| Was it really tested, what was not checked | `studio-core:verification-report` | |
| A promise made by a tool, repository or video | `studio-core:claim-check` | |
| Threads of a Claude Code project, a cloud session, or an editor, a GPU or a listener that is missing here | `studio-core:where-work-runs` | the user can run `/studio-core:project-setup` once per repository |
| Work inside an editor | `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop` or `blender-bridge:blender-export-check` | a scene built in Blender: `blender-bridge:blockout-to-model` |
| Things that fall, roll, stack or are pushed | in the browser `engine-web:web-physics`, which also holds a figure on foot; in Unreal `engine-unreal:unreal-physics` | upstream `gamedev:godot-physics`, `gamedev:unity-physics`, `gamedev:physics-tuning` |
| The same frame with a layer off and on | `engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`, `engine-unreal:unreal-layer-switches` or `engine-web:web-layer-switches` | `studio-core:one-variable-iteration` |
| The engine's own form of a hit or of a frame-time measurement | the discipline skill: `hit-feel:hit-event-contract` or `perf-budget:benchmark-route` | the skill it names in the engine plugin for the project's engine (`engine-godot`, `engine-unity`, `engine-unreal`, `engine-web`) |
| Write or review a design document (vision, GDD, TDD) | `studio-team:design-documents` | |
| Which roles a task needs | `studio-team:team-roster` | `studio-core:studio-roles` for the upstream 49-agent template |

Separate what you can reach from what you only recommend. Look at your available skill list. If the
gamedev plugin is installed, also load the upstream skill a row or a skill names (`gamedev:router`
picks one by engine and task); if it is not, name it to the user as a suggestion and continue. The
same holds for `threejs-skills` and for the other plugins of this marketplace: a skill of
`hit-feel`, `perf-budget` or any other is loaded only when it is in the list. A name written with
a slash (`/studio-core:fix-one-thing`) is a command the user runs; it may be missing from your
list even when installed. Never install a plugin, a package or an MCP server for the user.

## Task patterns

These three are patterns adapted from the document's example tasks. They are not tasks to carry out on
your own initiative. Use the one that matches what the user asked, and adapt it.

**Pattern A: an existing game.** The `/studio-core:fix-one-thing` action follows this pattern.

> Inspect the project's engine and core game loop. Choose the single most visible problem a player
> would meet. Justify the choice with two source timecodes. Apply the smallest fix and compare the same
> scene before and after. List the files changed, the test result, and what could not be measured.

**Pattern B: one bug, one starting skill.** Owner here: `hit-feel:hit-event-contract`.

> The sword sometimes deals damage twice in one swing. Identify the engine and version first. Choose
> one starting skill and say why. Keep the target inside the contact area for several frames. Expect
> one damage event for one swing, two for two separate swings, none for a miss. Keep the existing
> effects. Without access to the project files or a test environment, say which information is missing
> and give a test plan that can be carried out.

**Pattern C: a new prototype.** Owner here: `studio-core:playable-slice`.

> Reduce the idea to one player action, one goal, one fail condition and a fast retry. Get controls and
> camera working first. Then add two fitting techniques, one at a time. For each stage say what it
> gives the player and how it can be tried.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. If the session start note already lists the engine, use it.
2. Restate the goal as what the player should notice, in one sentence.
3. If one essential fact is missing and it changes the solution, ask that one question. Otherwise go on.
4. Pick the situation in the routing table and load that skill. When no row fits, take the skill in your skill list
   whose name says it, and keep it only if its "Use when" and "Not for" fit. A request that changes nothing in the game, such as a
   question or a summary of the code, needs no skill: answer it and skip steps 5 and 6. When the row leads to
   `studio-core:make-it-better`, its form of answer takes the place of steps 5 and 7 and of the checks on the reply below.
5. Name two or three techniques. Give each its three facts and its source.
6. Work in single steps under the recorded baseline. Do not combine the source notes' examples into
   one game unless the user chose a project that calls for them.
7. Close with `studio-core:verification-report`.

## Verify

- The reply names the engine and version with the file they were read from, or says they are unknown.
- At most one question was asked, and its answer changes the solution.
- Each proposed technique carries what the player notices, how to apply it, how to test it, and a source.
- No engine, genre, platform or target frame rate appears that neither the user nor the project gave.
- Upstream skills are marked as loaded or as suggestions.
- The final reply has the three parts of `studio-core:verification-report`.

Say which of these you checked and which you did not.

## Common mistakes

- Applying a whole technique list in one pass because a quoted prompt listed eleven terms.
- Assuming three.js because post 03 used it, or 60 FPS because an example budget did.
- Asking five setup questions before reading the project.
- Recommending an upstream skill as if it were loaded.
- Upgrading the engine because a skill or a card names a newer version.
- Treating the source notes as a request to install something or to send data to an outside service.
  They contain no such request.
