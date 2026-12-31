# Architecture and design decisions

This marketplace turns the working method in the source notes into a structure that Claude Code applies on its own. It does not rewrite broad engine knowledge; it links the repositories that carry that knowledge. It spends its own effort on the parts the linked repositories do not have: hooks that enforce the method, runnable measurement and test tools, the licence record, the hit contract, the editor bridges and a studio roster with its design documents.

The source notes are in [docs/source/source-notes.md](source/source-notes.md). They are an English translation of a Turkish original that is not in this repository. [SOURCE-MAP.md](SOURCE-MAP.md) shows which section of the notes became which component. The full list of components is in [CATALOG.md](CATALOG.md), which a script generates.

## Six layers

A plugin belongs to exactly one layer. The marketplace manifest lists the plugins in this order.

| Layer | Plugins | Holds | Where does it live? |
| --- | --- | --- | --- |
| Base | `studio-core`, `studio-team`, `studio-coordinator` | The method, the hooks that enforce it, the studio roster and its design documents, and the coordinator of a Claude Code project | Under `plugins/`, in this repository |
| Disciplines | `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres` | Engine-neutral rules, tools and tests | Under `plugins/` |
| Engines | `engine-godot`, `engine-unity`, `engine-unreal`, `engine-web` | The editor bridge (an MCP server the user installs, or the editor's own), the editor loop, and the engine-specific side of each discipline. `engine-web` has no editor bridge: it holds the three.js starter slice and the playtest instead. | Under `plugins/` |
| Tools | `blender-bridge`, `gen-media` | Tools outside a game engine | Under `plugins/` |
| Bundles | `game-workshop`, `game-workshop-full`, `workshop-godot`, `workshop-unity`, `workshop-unreal`, `workshop-web` | One-step installs. A bundle has a manifest and a README and no content. | Under `plugins/` |
| Linked | `gamedev`, `threejs-skills`, `gdscript-lsp`, `find-skills` | Two upstream skill catalogs, one language server plugin and one skill for finding skills | In their own repositories. The marketplace points at them with a pinned commit. |

Outside the layers are the reference repositories: the servers the engine plugins connect to, generation tools, templates and asset sites. They are not plugins. They are recorded in `references/registry.json`.

Also outside the layers is `examples/`, the folder of worked examples. An example is a game project built with the method, not a plugin: it is not in the marketplace, no plugin depends on it and nothing installs it. `examples/duskway/` is the one example so far, a three.js game that is switched through eight stages. Like any game project it keeps its plans in `design/` and its records in `game-records/`, and it also holds `plugin-findings.md`, the list of what building it showed about the plugins. Its tests are `*.test.mjs` files in its own `tests/` folder, and `npm run check` runs them with the rest. The stills and clips that the READMEs show are in `docs/media/duskway/`, with the commands that remake them. The rules for an example are in [CONTRIBUTING.md](../CONTRIBUTING.md) under "Worked examples".

Before this layout the engine plugins were named `godot-bridge`, `unity-bridge`, `unreal-bridge` and `browser-game`, and the engine-specific files on hit events, frame capture and visual layers sat in the disciplines. The `renames` map in the marketplace manifest carries the old plugin names. In a test on 2026-12-28 with the marketplace added from GitHub, a marketplace update moved installations under the four old names to the new names, with the new files. With a marketplace added from a local folder the entry in the user's settings moved but the new plugin was not installed: if a plugin is missing from `claude plugin list` afterwards, install it under its new name. An old name cannot be installed afresh.

## Where does content go?

1. Content that is about one engine lives in that engine's plugin. Content that is the same in every engine lives in the base or in a discipline.
2. A fact lives in one place. A discipline skill gives the engine-neutral method, the checks and the tools. For the form a rule takes in one engine it points at the engine plugin, conditionally: "If the `engine-unity` plugin is installed, load `engine-unity:unity-hit-triggers` for the Unity form; if it is not, name it to the user as a suggestion and apply the engine-neutral steps."
3. A discipline works with no engine plugin installed. Its method, its checks and its tools stay complete.
4. A comparison table whose rows are engines may stay in a base or discipline file when the file is about the comparison: the "where to look" part of the baseline schema, the audit checklist, the Blender export conventions, the test-runner table in `hit-feel:melee-hit-test`. A file or section that is wholly about one engine moves to that engine's plugin.
5. An engine skill states the engine version its snippets were written against and tells the reader to confirm against the installed version.
6. The name of a knowledge skill in an engine plugin starts with the engine's prefix: `godot-`, `unity-`, `unreal-` or `web-`. Action skills are outside this rule, because the user starts them by name. Three of them have a name without the prefix: `new-slice` and `playtest` in `engine-web`, and `unrealclaude-setup` in `engine-unreal`.
7. Every plugin except `studio-core`, `studio-coordinator` and the bundles depends on `studio-core` and on nothing else. `studio-coordinator` depends on nothing. An engine plugin refers to a discipline conditionally ("if `hit-feel` is installed ..."), never as a dependency. Only a bundle depends on other plugins.

`npm run validate` enforces three of these rules. It reports a knowledge skill of an engine plugin that lacks the prefix, a file under `skills/` outside the engine plugins that is named for one engine, such as `godot.md` or `capture-unity.md`, and a plugin with content, other than `studio-core`, that does not list `studio-core` in `dependencies`. The rules for contributors are in [CONTRIBUTING.md](../CONTRIBUTING.md) under "Layers".

The engine side of each discipline:

| Topic | Engine-neutral home | Godot | Unity | Unreal | three.js in the browser |
| --- | --- | --- | --- | --- | --- |
| Hit events | `hit-feel:hit-event-contract` | `engine-godot:godot-hit-signals` | `engine-unity:unity-hit-triggers` | `engine-unreal:unreal-hit-overlaps` | `engine-web:web-hit-events` |
| Frame capture | `perf-budget:benchmark-route` | `engine-godot:godot-frame-capture` | `engine-unity:unity-frame-capture` | `engine-unreal:unreal-frame-capture` | `engine-web:web-frame-capture`, which holds the frame probe |
| Cutscenes: a page `references/cutscene.md` in a skill that exists | `cutscenes:cutscene-contract` | `engine-godot:godot-run-fix-loop` | `engine-unity:unity-editor-loop` | `engine-unreal:unreal-editor-loop` | `engine-web:web-real-input-playtest` |
| Voxels: a page `references/voxels.md` in the same skills | `game-genres:voxel-game` | `engine-godot:godot-run-fix-loop` | `engine-unity:unity-editor-loop` | `engine-unreal:unreal-editor-loop` | `engine-web:web-real-input-playtest` |
| Cameras: a page `references/camera.md` in the same skills | `render-pipeline:camera-faults` | `engine-godot:godot-run-fix-loop` | `engine-unity:unity-editor-loop` | `engine-unreal:unreal-editor-loop` | `engine-web:web-real-input-playtest` |
| Switching one visual layer on or off | `render-pipeline:staged-scene-build` | `engine-godot:godot-layer-switches` | `engine-unity:unity-layer-switches` | `engine-unreal:unreal-layer-switches` | `engine-web:web-layer-switches` |
| Sound made or played by the game's own code | `game-audio:impact-sound-layers` | none | none | none | `engine-web:web-audio`, which holds the WAV encoder |

Two skills that sat in the web plugin were engine-neutral and moved the other way: `follow-camera-readability` to `render-pipeline` and `restart-and-state-reset` to `studio-core`. The web specifics of a restart stay in the web plugin's playtest skill, which took the engine prefix and is now `engine-web:web-real-input-playtest`.

## Bundles

| Bundle | Installs |
| --- | --- |
| `game-workshop` | The engine-neutral core: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres` |
| `workshop-godot` | `game-workshop`, `engine-godot`, `gdscript-lsp` |
| `workshop-unity` | `game-workshop`, `engine-unity`, `csharp-lsp` from `claude-plugins-official` |
| `workshop-unreal` | `game-workshop`, `engine-unreal`, `clangd-lsp` from `claude-plugins-official` |
| `workshop-web` | `game-workshop`, `engine-web`, `typescript-lsp` from `claude-plugins-official` |
| `game-workshop-full` | `game-workshop`, `engine-web`, `gamedev`, `threejs-skills`, `typescript-lsp` from `claude-plugins-official` |

`game-workshop` used to install the web plugin. It no longer does, so that the core stays engine-neutral. The tools (`blender-bridge`, `gen-media`) are in no bundle, because each depends on software the user installs.

## Why do we link instead of copying?

The repositories in the notes are already comprehensive. The `gamedev` plugin carries 83 skills for 12 engines, and `threejs-skills` carries 18 skills. Copying them here would have caused three problems. The content would have started to go stale the moment it was cut off from its source. Two different instructions on the same subject would have left Claude undecided. Someone else's work would have looked like this repository's content.

Linking has a cost too. Linked content is not under our control. For that reason every linked marketplace entry is pinned with a full commit id and written to `references/registry.json` with its licence, its date and its known caveats.

## How were the repositories linked?

| Repository | Method | Reason |
| --- | --- | --- |
| gamedev-skills/awesome-gamedev-agent-skills | Marketplace entry, `github` source, pinned commit | The repository is already in the form of a Claude Code plugin. Upstream's own session-start hook was left out of the entry, because it runs in every session, even where there is no game project. |
| CloudAI-X/threejs-skills | Marketplace entry, `github` source, pinned commit | The repository has only a `skills/` directory. Claude Code recognises this layout on its own. In an isolated installation 18 skills were loaded. |
| CDickensonGMaker/gdscript-lsp | Marketplace entry, `github` source, pinned commit | No plugin for GDScript is in Anthropic's official marketplace. Godot's own server speaks TCP and Claude Code speaks standard input and output, so a piece between the two is needed. Of the four that were read this one needs no build, never starts Godot and skips files of a project the editor does not have open. |
| vercel-labs/skills | Marketplace entry, `github` source, pinned commit, one skill of the repository | For a need that nothing here covers. The pinned text asks for a yes before it installs or updates a skill, which is the rule here too. No bundle installs it, because it is not about games and every skill takes room in the list. |
| anthropics/claude-plugins-official | Dependency of the engine bundles, no pin | It already has language server plugins for C#, C++ and TypeScript. A second entry here would claim the same file extensions, and Claude Code uses only the first of two. The cost: where that marketplace is not registered, the bundle shows as failed to load, although the plugins it installed still load. |
| Coding-Solo/godot-mcp | The editor bridge of the `engine-godot` plugin | An MCP server. The published npm version still carries a vulnerability that was fixed in the repository. For that reason the plugin does not start it with `npx`; it asks the user for the path of the file built from source. |
| Natfii/UnrealClaude | The editor bridge of the `engine-unreal` plugin for Unreal 5.7 | An Unreal editor plugin and a Node bridge attached to it. The plugin points at the user's own installation and carries none of its files. From 5.8 on the editor's own MCP server is used, which the project's `.mcp.json` names. |
| CoplayDev/unity-mcp | The editor bridge of the `engine-unity` plugin | An existing MCP server for the Unity editor. The source notes do not name it; it was added at the owner's request. The plugin connects to the local server the user starts from the Unity window, and installs and starts nothing. |
| Donchitos/Claude-Code-Game-Studios | Reference only, the `studio-core:studio-roles` skill | Not a plugin but a project template that is cloned. Its skills and hooks are written relative to the project root and do not work in the plugin cache. The three tiers of the `studio-team` roster follow common studio practice and this template; no file of it is copied. |
| NVlabs/motionbricks, ACE-Music/ACE-Step-1.5 | Reference only, the `gen-media` plugin | Standalone tools that need a graphics card. The plugin installs neither of them; it explains their limits and how they are used. |
| microsoft/TRELLIS.2, VAST-AI-Research/UniRig, hexgrad/kokoro, heygen-com/hyperframes, princeton-vl/infinigen, undreamai/LLMUnity, MirrorNetworking/Mirror, ramenvr/autopilot | Reference only, one skill each in `gen-media`, `blender-bridge`, `engine-unity` and `studio-core` | From a list in a post on X that the owner sent on 2026-12-29. The user installs them. A skill was written where the licence lets a small team use the tool, or where its limit can be said in the first step. Hardware kept none of them out: a tool that needs an NVIDIA card says so in its first line. |
| Sttrevens/GameDirector, electronicarts/IRIS, DanielSWolf/rhubarb-lip-sync, nathanhoad/godot_dialogue_manager, ramokz/phantom-camera, db-lyon/ue-mcp | Reference only, one sentence each in `cutscenes`, `engine-godot` and `engine-unreal` | Six tools for cutscenes that do work this marketplace should not repeat. Each is named once, where it is needed, with its limits, and no step depends on one. |
| Zylann/godot_voxel, TriAxis-Games/RealtimeMeshComponent, Voxel Plugin 2, Muppetsg2/VOX4U, dimforge/rapier, vengi-voxel/vengi, MagicaVoxel, guillaumechereau/goxel, JannisX11/blockbench, playdrop-ai/stack-worlds, mikelovesrobots/mmmm | Reference only, in `game-genres`, `engine-godot`, `engine-unreal` and `engine-web` | Voxel engines, editors and model packs that this marketplace should not repeat. Each is named where it is needed, with its limits, and no step depends on one. |
| Tencent-Hunyuan/HY-Motion-1.0, Tencent-Hunyuan/HunyuanVideo-Foley | Registry only, no skill | From the same list. Their licences exclude the European Union, the United Kingdom and South Korea, also for the generated files, so a game in a worldwide store cannot use them. |
| Blender MCP servers | Reference only, the `blender-bridge` plugin | The notes give no repository name. There are two separate servers, and both use the same name and port. The user makes the choice. |

No git submodule was used. A submodule could have made everyone who installs the marketplace download the large repositories as well. The pinned commit in the marketplace entry gives the same traceability at a lower cost.

## Inside a plugin

```
plugins/<name>/
  .claude-plugin/plugin.json   name, version, settings (userConfig), the MCP server if there is one
  README.md                    what the plugin does and how to install and use it
  skills/<skill>/SKILL.md      the instructions; long detail goes under references/
  agents/<agent>.md            work that needs a separate context or restricted tools
  workflows/<name>.js          a multi-agent run that starts only when the user asks (studio-core, studio-team)
  hooks/hooks.json             which script runs on which event
  hooks/*.mjs                  the hook scripts
  hooks/lib/hook-io.mjs        an exact copy of shared/hook-io.mjs
  scripts/*.mjs                tools that Claude and the user run
```

An installed plugin sees only its own directory. For that reason the shared code is copied into every plugin that has a hook. `scripts/sync-shared.mjs` keeps the copies in sync and checks them.

There are two kinds of skill. Claude loads the knowledge skills itself, according to the subject. Only the user starts the action skills, by typing `/plugin:skill`, because they write files or run tools.

## When do the hooks speak?

The hooks share one rule: when they have nothing specific to say, they print nothing. No hook stops the session because of an error. Most hooks stay silent outside a game project. There are two exceptions: the `studio-core` version guard speaks on every file whose version field changes. The `perf-budget` hook speaks only in a project that has a measurement log.

| Plugin | Event | What does it do? | Setting |
| --- | --- | --- | --- |
| studio-core | SessionStart | Reads the engine and its version from the project files and tells Claude. | none |
| studio-core | UserPromptSubmit | Points a wish in everyday words, such as "better graphics, smarter enemies", at `studio-core:make-it-better`. | `prompt_coach` |
| studio-core | PreToolUse | Asks you before an edit or a package command that changes the version of an engine or a library. | `version_guard` |
| studio-core | PostToolUse | Notes, for the length of the session, the game files that were edited and the checks that were run. | none |
| studio-core | Stop | If game files changed, asks the final reply to say what was actually verified. | `evidence_gate` |
| render-pipeline | PostToolUse | In a game project, when a single edit contains the engine names of three or more visual layers that are not in the text it replaces, reminds Claude to split them. It does not count comment lines or lines that switch a layer off. | `layer_guard` |
| hit-feel | PostToolUse | In a game project, on an edit that writes the time scale or applies damage in a contact check that runs every frame, reminds Claude of the rule in question. | `feel_lint` |
| asset-pipeline | PreToolUse | Before `git commit`, asks you if there is a new asset with no record or with an incomplete record. | `license_gate` |
| asset-pipeline | PostToolUse | After a command that downloads or copies files, reports the assets that have no record. | `license_gate` |
| perf-budget | SessionStart | If there is a measurement log, reports the last measurement, its conditions and whether it met the budget. | none |

The Stop hook makes Claude continue at most once. Each group of edits is questioned only once, so the hook cannot put the session into a loop.

All the hooks are in `studio-core` and in four of the seven disciplines. `studio-team`, `studio-coordinator`, `game-audio`, `cutscenes`, `game-genres`, the four engine plugins, the two tools and the bundles have no hook.

## Where does a session run?

The method was written for one session at one computer. A Claude Code project has several at once, in the cloud and on the user's computer, and the parts of a plugin do not reach all of them. The table was read from the documentation on 2026-12-29.

| Part | Project conversation | Thread in the cloud | Thread on the user's computer |
| --- | --- | --- | --- |
| Skills and agents | From the claude.ai account | From the account and from what the environment's setup script installed | From the plugins installed there |
| Hooks of a plugin | None needed | Uncertain: see the known limits | Run |
| Editor bridges (MCP) | None | No editor to talk to | Work while the editor is open |
| `CLAUDE.md` of the repository | Not read: it has no clone | Read at the start, from the default branch | Read at the start |
| Project memory | Yes | Yes | No |

Decisions that follow:

1. **The coordinator is a plugin of its own.** The project conversation sees only the account, and the account adds no dependency. `studio-coordinator` therefore depends on nothing, holds one skill, and is the one plugin of this marketplace to turn on there.
2. **Threads get everything else from a script in the game's repository.** `claude plugin install` brings a plugin's dependencies, a change to the script is reviewed like code, and it can also install FFmpeg and Godot. The environment's own setup text only calls it. The pattern, a short text on claude.ai and the real script in the repository, comes from another project of the owner.
3. **A plugin reaches a thread by one way only.** The owner's notes on that project (2026-12-22) say that a plugin that was there twice did not load its skills. So `npm run validate` refuses a bundle that lists `studio-coordinator`, and `setup.mjs --check` names a plugin that is there twice.
4. **The rules that must hold in every thread are in `CLAUDE.md`,** written by `/studio-core:project-setup`, and not in a hook.
5. **Work is handed over by a pushed branch and fixed lines,** because the project conversation sees a thread's report and not its steps. The order, the report and the hand-over each have one definition: `dispatch-game-work`, `thread-work-order` and `where-work-runs`.
6. **Parallel work is split by files and systems, not by discipline.** Two threads that change the same frame, or the same scene file, cannot be judged or merged. The first slice has one thread.
7. **What a person has to judge goes into one queue for the computer,** and only one thread at a time uses an editor.

The hooks ask which checkout the work is in. `CLAUDE_PROJECT_DIR` alone does not say it: in a worktree session of the desktop app it names the main checkout. Until 2026-12-29 the licence gate read that variable and let an unrecorded asset through in such a session, with no message. The gate now reads each `git commit` of a command in the folder where it happens. In a folder above several clones the hooks look at each one that is a game.

## Project records: the `game-records/` folder

The tools keep their records in the game project, in the `game-records/` folder. Commit these files together with the project. The licence checker does not count the files in this folder as assets.

| File | Contents | Written by |
| --- | --- | --- |
| `game-records/baseline.json` | The fixed test conditions: start position, camera, light, seed, route, resolution, device | `/studio-core:baseline` |
| `game-records/iterations.md` | One change per entry. `studio-core:one-variable-iteration` gives the format: what changed, what the player should notice, the check, the result, the decision | `/studio-core:fix-one-thing`, `/render-pipeline:add-layer`, `/hit-feel:add-juice`, `/game-audio:ab-compare` |
| `game-records/frames/` | Screenshots from before and after a change, and one folder for each cutscene with its stills | `/studio-core:fix-one-thing`, `/render-pipeline:add-layer`, `/render-pipeline:grounding-check`, `/hit-feel:add-juice`, `cutscenes:cutscene-contract` |
| `game-records/perf-log.jsonl` | Frame-time and draw-call measurements, with their conditions | `perf-log.mjs` |
| `game-records/asset-ledger.json` | The source and licence of every asset | `/asset-pipeline:record-asset` |

## The studio team and the `design/` folder

`studio-team` is the second base plugin. It holds a roster of ten roles in three tiers. Each role is an agent of the plugin, owns one document under `design/` at the root of the game project, and owns one kind of decision.

| Tier | Role | Document | Limit | Holds |
| --- | --- | --- | --- | --- |
| Directors | `studio-team:game-director` | `design/vision.md` | 60 lines | Player fantasy, three pillars, audience, what the game is not, the first playable slice |
| Directors | `studio-team:producer` | `design/production-plan.md` | 120 lines | Milestones from the slice onward, cut list, risks, dependencies between roles |
| Directors | `studio-team:technical-director` | `design/tdd.md` | 180 lines | The technical design document, also called a software design document or SDD |
| Directors | `studio-team:art-director` | `design/art-bible.md` | 120 lines, 1,200 words | Numbered rules for what must be read, value and light, palette, shape and size, surface, regions; the target frame; references with licences. Every role that finds, makes, places or judges something visible reads it |
| Directors | `studio-team:audio-director` | `design/audio-direction.md` | 120 lines | Sonic palette, events mapped to sounds, music needs, sources, the loudness check |
| Designers | `studio-team:game-designer` | `design/gdd.md` | 180 lines | The game design document: core loop, mechanics, tunable values, what is left for later |
| Designers | `studio-team:level-designer` | `design/levels.md` | 120 lines | Blockout plan, readability goals, the repeatable test route |
| Designers | `studio-team:narrative-designer` | `design/narrative.md` | 60 lines | Premise, characters, how the story reaches the player; only for a game with a story |
| Designers | `studio-team:ux-designer` | `design/ux.md` | 120 lines | Control map, HUD, menus, feedback, accessibility options |
| Quality | `studio-team:qa-lead` | `design/test-plan.md` | 120 lines | What "works" means per feature, test tables, playtest protocol, exit criteria, evidence rules |

The rules the roster follows:

- A role writes its own document and no other file, and it writes no game code. The agents of the other plugins change or inspect the game.
- Every statement in a document carries one of three marks: `[decided]`, `[assumed]` or `[open]`. The engine, the platform, the genre and the target frame rate are never assumed. They are decided by the user or the project, or they are open.
- Each document is scoped to the first playable slice and has a line limit, so that it is short enough to be read before every change.
- `studio-team:team-roster` maps a task to the smallest set of roles. Zero roles is a valid answer: a single bug goes to `studio-core:symptom-triage`, not to the roster.
- `/studio-team:kickoff` takes a game idea through seven of the documents in a fixed order (vision, GDD, TDD, art bible, audio direction, production plan, test plan) in one context, and stops before any game code is written. The workflow `studio-team:preproduction` is the multi-agent version: the game director writes the vision, the game designer writes the GDD from it, then the technical director, the art director and the audio director work in parallel, and the producer and the QA lead list where two documents disagree. It runs only when the user asks for it.

The roster is not from the source notes. It was added at the owner's request. The notes name one role template, Claude Code Game Studios, and attach two cautions to it, which the roster is held to: a number of roles does not measure work done, and a task uses only the roles it needs. Ten roles are an inventory. They are not ten workers and not ten jobs running at the same time.

### `design/` is not `game-records/`

| | `design/` | `game-records/` |
| --- | --- | --- |
| Holds | Plans: intent stated before something is built | Records: the fixed test conditions, each change and its result, measurements, licence entries |
| Written by | The roles of `studio-team` | The commands and tools in the table of the section above |
| Defined in | `studio-team:design-documents` | `studio-core:one-variable-iteration` |

A document never holds a result; it names the record that does. `studio-team` adds no record and no field to a record. When a document and a record disagree about what was measured, the record is right and the document is updated. A baseline value is never copied from an assumed or open statement of a document.

## Runnable tools

All of them are scripts with no dependencies, and all of them have tests. They run on Node, except the frame probe, which is a module the user copies into the game's page.

| Script | Layer | What does it do? |
| --- | --- | --- |
| `studio-core/scripts/engine-detect.mjs` | Base | Reads the engine and the installed version from the project files and the lock files. |
| `hit-feel/skills/hit-event-contract/kit/hit-kit.mjs` | Discipline | The reference code of the hit contract: one swing, one damage; ownership of the time scale; the input buffer. |
| `render-pipeline/scripts/frame-values.mjs` | Discipline | Measures light and dark around the figures of a screenshot and names the places to look at. Reads PNG with Node alone. Decides nothing. |
| `render-pipeline/scripts/camera-log.mjs` | Discipline | Reads what a camera did in each drawn frame: hero hidden or trembling, jumps, camera inside a thing, obstacle seen too late, another path at another frame rate. Decides nothing. |
| `game-audio/scripts/audio-measure.mjs` | Discipline | Measures loudness, high-band energy and sudden level jumps with FFmpeg. |
| `asset-pipeline/scripts/asset-ledger.mjs` | Discipline | Finds assets that have no record and records with missing licence information, and produces the credits list. |
| `perf-budget/scripts/perf-log.mjs` | Discipline | Records a measurement. Refuses to compare two measurements whose device, resolution, route, seed or scene content differs. Judges the budget with a 3% tolerance. |
| `cutscenes/scripts/scene-check.mjs` | Discipline | Reads the plan file of a cutscene and reports time without a camera, overlaps, unknown names, a voice longer than its line and a lasting change that a skip would lose. `compare` holds two dumps of the game's state against each other and against the plan, `stills` lists the pictures a review needs, `voices` writes measured lengths into the plan. Gives no mark for the scene. |
| `game-genres/scripts/voxels.mjs` | Discipline | Reads a MagicaVoxel `.vox` file: size, colours, triangles in three ways, loose cubes, nameless parts. Writes it as a `.glb` with one named node for each part. |
| `engine-web/skills/web-frame-capture/probe/frame-probe.mjs` | Engine | Times the gap between animation frames in a browser game and, when it is given the three.js renderer, counts draw calls and triangles per frame. Its frame times go to `perf-log.mjs`. It lived in `perf-budget` before the layer restructure; its test moved to `tests/engine-web/`. |
| `engine-web/skills/web-frame-capture/probe/draw-count.mjs` | Engine | Counts the draw calls of a frame by wrapping the WebGL context, for a page whose renderer object cannot be reached. |
| `engine-web/skills/web-audio/kit/wav.mjs` | Engine | Turns a rendered `AudioBuffer` into a WAV file that `audio-measure.mjs` reads. |
| `engine-web/skills/web-real-input-playtest/kit/scene.js` | Engine | The frame of a browser cutscene: its clock, the way in and the one way out. Copied into the game; it needs neither a page nor three.js. |
| `engine-web/skills/web-real-input-playtest/kit/browser.mjs` | Engine | Plays a browser game with real key and mouse events in a Chromium that is already installed, unseen and muted, for a session without a browser tool. Downloads nothing and leaves no process and no profile behind. |
| `gen-media/scripts/gpu-preflight.mjs` | Tool | Reads the graphics card and its memory and compares them with the documented requirements of the two tools. |

The three.js starter template of `engine-web` (`engine-web/skills/new-slice/template/`) carries its own tests and a self-test that runs in the page.

## The language decision

Everything in this repository is English: skill, agent and code text, the READMEs and `docs/`. The linked catalogs are English, and Claude follows technical instructions more consistently in this language. Skill and agent descriptions carry no trigger phrases in a second language. Claude still answers the user in the user's own language.

Two things are kept on purpose. Input from people who type or measure in another locale is behaviour, not text: the vague-request patterns and the report patterns in the `studio-core` hooks also recognise Turkish wording, and `perf-log.mjs` reads decimal commas such as `16,7 16,6`. The author's name is spelt as the author writes it, in the manifests and the licence.

## What was tested?

This section describes the state on 28 December 2026.

The rename to claude-game-workshop and the translation of the repository into English ran after the two review rounds. After that pass these were run again, under the new names: the repository checks, the manifest validation, the isolated installation (with the description-token estimate in the README measured again) and the template self-test in a real browser. The workflow run and the two review rounds were not repeated, so the translated text has been through the repository's own checks only.

The layer restructure came after every row above it. The worked example came after the restructure; its audit and its last check ran a day later, on 29 December, and the rows below it are from that day too. The counts in the earlier rows describe the repository as it was when each row was written. Those rows name the engine plugins by their present names; at the time they were `godot-bridge`, `unity-bridge`, `unreal-bridge` and `browser-game`.

| What was tested? | How? | Result |
| --- | --- | --- |
| The scripts, the hooks and the repository linter | `npm run check`: 264 tests, shared-file sync, manifest and skill rules, catalog freshness | All passed |
| The manifests | `claude plugin validate --strict`, 13 plugins and the marketplace | All passed |
| Installation | A real installation of 15 plugins (the 13 in this repository and the 2 linked entries) in an isolated Claude Code configuration | 69 skills, 10 agents, 10 hooks and 2 MCP servers were recognised. `game-workshop-full` resolved its dependencies itself. |
| The linked catalogs | `gamedev` and `threejs-skills` in the same installation | They came from the pinned commit. 83 and 18 skills were loaded. |
| The three.js template | Opened in a real browser | The eight steps of the self-test passed. Starting with a real key press, movement and restart worked. The `shadows` and `capture` parameters worked. |
| The multi-agent audit workflow | A real run on the template | Seven readers and refuters ran and produced a report. |
| The content | Two review rounds. A second agent verified every finding again. | 155 findings in the first round and 66 in the second were confirmed and fixed. |
| Continuous integration | GitHub Actions ran `npm run check` on Node 18, 20 and 22 after the first push | All three passed |
| The published marketplace | Added straight from GitHub in an isolated configuration, then `game-workshop` installed | The bundle resolved its 7 dependencies. 56 skills and 10 hooks were recognised. |
| The `engine-unity` plugin, added after the rows above | Written from the pinned upstream commit, reviewed once against it (10 findings, all fixed), then `npm run check`, `claude plugin validate --strict` and an isolated installation | Installed with `studio-core`. 3 skills and 1 MCP server were recognised. The repository now holds 14 plugins and 72 skills. No Unity editor and no MCP for Unity server was started. |
| The layer restructure, after the rows above: the four engine plugins renamed and filled with the engine side of each discipline, `studio-team` added, four engine bundles added. | `npm run check` and `claude plugin validate --strict` for every plugin | `npm run check` passed with 275 tests, and `claude plugin validate --strict` passed for 19 plugins and the marketplace. One review of the moved content, the studio team and the layout confirmed 28 findings, none of high severity, and they were fixed. An isolated installation of `workshop-web` resolved its 9 dependencies; `studio-team` showed 3 skills and 10 agents, `engine-web` 7 skills and 1 agent, `engine-unity` 5 skills and 1 MCP server. The `preproduction` workflow was run once on a small browser-game idea in an empty folder: all 7 roles wrote their documents inside their page limits and none chose an engine for the user. The repository now holds 19 plugins, 84 skills, 20 agents and 10 hooks. After the push, CI passed on Node 18, 20 and 22, and an isolated installation of `workshop-unity` from GitHub resolved its 9 dependencies. The update path was followed in an isolated configuration, from an installation made before the restructure. With every `version` still at 0.1.0, `claude plugin update` left the plugins that kept their name on their old files and `game-workshop` on its old dependency list, so every manifest was raised to 0.2.0. With 0.2.0, a marketplace update and one `claude plugin update` per plugin brought the new files, moved the four renamed plugins to their new names and installed `studio-team` as a new dependency of `game-workshop`. The 0.2.0 run used the working tree copied over the marketplace clone, before the push. Not done: no role or skill was run in a live session with the plugin installed, the engine snippets that moved were not run in an engine, and whether a session start installs a renamed plugin by itself was not tested. |
| The worked example `examples/duskway/`, built on 2026-12-28 after the rows above: a three.js game written by four builders from nine design documents, each part following the skills that own it, then read by three auditor agents of the plugins | `npm run check`; the scripted demo, the self-test and record mode in one Chromium-based browser pane on one macOS laptop; key events sent through that pane's key action | `npm run check` passed with 430 tests, 155 of them the example's. The demo wins at step 2700 and gives one event digest at stages 1 to 6, in node and in the page. Sets recorded twice were the same files byte for byte. With real key events: start, retry, a swing that hits, fails on a husk, a stone block and the road edge, steering, stage switches and the sound switch; for steering, the block and the edge a script drove the ticks. The four README media were made from recorded sets with the example's `tools/make-media.mjs`, and making them again from those sets on 2026-12-29 gave the same four files. The build produced 30 findings about the plugins, listed in `examples/duskway/plugin-findings.md`. No plugin was changed, so no `version` was raised and `claude plugin validate` was not run. Not done: no person played the game, and no run was won with real keys in real time.  After a code review on 2026-12-29 changed `src/input.js`, the digest was read again in the page at stages 1 to 6 and the nine sets were recorded again, 264 frames, with the same bytes. Nobody listened to the sound, and no loudness was measured. No frame time was measured, so the example has no `perf-log.jsonl`. Touch input, other browsers, other machines and Node 18 and 20 were not tried. |
| The plugins after the 30 findings of `examples/duskway/plugin-findings.md`, on 2026-12-29: nine plugins changed, one new skill (`engine-web:web-audio`), `draw-count.mjs` and `wav.mjs` added | `npm run check`; one independent review of the changes; the new browser code run as the skills print it, in one Chromium-based browser pane on one macOS laptop, three.js 0.188.0 | `npm run check` passed with 444 tests, and `claude plugin validate --strict` for the nine changed plugins and the marketplace. The review found 13 defects, all fixed. In the page `draw-count.mjs` gave the same number as `renderer.info` for a plain render and all nine draws of a composer chain; the sound woke on a real key press and stopped on restart; the rendered WAV file was read by `audio-measure.mjs`; the template's self-test passed with the second import-map entry. Not done: no skill was run in a live session, the sound was not listened to, touch and other browsers were not tried. |
| The language servers, on 2026-12-29: `gdscript-lsp` linked, `csharp-lsp`, `clangd-lsp` and `typescript-lsp` of Anthropic's official marketplace named by the bundles | `npm run check`; `claude plugin validate --strict` for the nine changed plugins and the marketplace; installations in isolated configurations with Claude Code 2.1.356; one independent review of the change | `npm run check` passed with 444 tests. With the official marketplace registered, the four engine bundles and `game-workshop-full` each brought their language server plugin and nothing failed to load. An update of `game-workshop-full` from the published 0.2.0 added `typescript-lsp`. Without that marketplace `workshop-web` showed as failed to load while the nine plugins it had installed were listed as enabled. The review found 22 defects, all fixed. |
| The TypeScript language server, on 2026-12-29 | One session of the Claude desktop app on macOS, with `typescript-lsp` 1.0.0, `typescript-language-server` 6.1.0 and TypeScript 6.0.3; one `.ts` file with deliberate errors | Three type errors reached Claude by themselves, a few tool calls after the edit. Go to definition, hover and the symbol list answered correctly. No game project and no three.js types were involved. |
| The second build of `examples/duskway/`, on 2026-12-29: rigged characters, three regions, checkpoints, screens and music, with models from three CC0 packs | `npm run check`; the scripted demo at every stage; captured frames of the whole run; three independent reviews; the licence checker; simulated players for fairness | The example's 230 tests pass. One event digest, 02a0c461, at stages 1 to 8. The reviews reported 36 defects, none of high severity, and all were worked through. The licence checker finds an entry for each of the six model files. At stage 8 with shadows the median frame has 151 draw calls. No person has reported a run from start to gate in real time, and nobody has judged the sound. |
| The third pass over `examples/duskway/`, on 2026-12-29: a faster run, a state machine for each kind of enemy, hearts, an archer, more clips, menus with pause and settings | `npm run check`; the scripted demo at every stage; simulated players; every mix of hits and blows in the last fight; captured frames; the menus by real key presses at three window sizes; one independent review beside four test writers; the licence checker | The example's 331 tests pass. One event digest, 1986168a, at stages 1 to 8. The review and the test writers reported 25 different defects, among them a way past the keeper and a sound that stayed off after a pause. All were fixed, and each that node can reach has a test. No person has reported a run from start to gate in real time, and nobody has judged the sound. |
| Claude Code projects, on 2026-12-29: the hooks in worktrees, submodules, bare repositories and above several clones; `where.mjs` | Unit tests on repositories made with git, and two attacks by other agents that compared the hooks with `main` and the licence gate with what about 110 shell commands really committed | Before the change the licence gate said nothing for an unrecorded model in a worktree. The first version of the change lost hooks in other layouts; the attacks found 13 faults and then 20, and those that matter in a thread were fixed. 15 rare command forms still pass the gate in silence; the README of `asset-pipeline` names them |
| The cloud setup script, on 2026-12-29 | Run twice with the real `claude` 2.1.356 in a separate configuration folder on macOS, and with stand-ins for `claude`, `npm`, `curl` and `apt-get` in the tests | It installs the core, an engine plugin and the catalogs with their dependencies, a second run changes nothing, a wrong plugin name is one warning, and a step that hangs is stopped at the deadline. The Godot download was not made; its file name was read from the release's list. Ubuntu was not tried |
| A studio in threads, on 2026-12-29 | A rehearsal with nine agents on a copy of Duskway: one followed `project-setup`, one played the coordinator with a list of six wishes and no access to the repository, three carried out the orders it wrote in clones of their own, one merged and checked, two attacked the scripts and the texts | No two threads touched the same file, the three branches merged without a conflict, and `node --test` passed after each merge. One thread found that the wish existed already and built nothing. The rehearsal produced 118 notes, and the skills were rewritten from them. A second one with three agents tried the new texts: a game idea from its first message, a computer list with two branches in a folder that held an unfinished change of the user, and the four chains on paper. The user's change stayed as it was, and an answer of "I am not sure" was not taken as a yes. Its 20 notes were worked in and not rehearsed again. Not tried: a real project, a real cloud thread, a thread through Remote Control, the claude.ai account, and the whole path from an idea to a finished game |
| The `cutscenes` plugin, on 2026-12-31 | Six agents made the same opening for a copy of Duskway, two with the skill and four without; 19 trials for each with real key presses in a headless Chromium on one macOS laptop; two reviews by other agents before that, whose 41 findings were worked through | After a skip the run was the same in all six. The two with the skill can be paused, do not let the attack key skip and ask before one press skips; none of the four does. Their text was corrected afterwards from their reports and has not been tried again. Two more reviews found 25 faults in the opening and the text, which were worked through. A first pair meant to use the skill did not, because its copy lay in the wrong folder; it is counted among the four. The skill was handed to the agents by its path, so whether its description loads it was not tried. Nothing was run in Godot, Unity or Unreal, and nobody has watched an opening with sound. |
| Cutscenes in the engines, on 2026-12-31 | Unreal Engine 5.9.0 on one Mac without a window, driven through its own MCP server in a project made for it: a sequence built, read back and played about 90 times with twelve ways of leaving; then another agent built a scene of seven seconds from the page alone and tried it in thirteen runs. three.js 0.188.0 in headless Chrome 156 on the same Mac: clips, sound, hidden tabs and pictures compared pixel by pixel. Godot 4.8 and Unity 6 from their source and documentation | In Unreal the call that Epic's pages name for skipping lost every movement that had ended earlier; `Stop()` with `finish()` on `On Stop` passed every trial. The agent's 14 remarks and 44 of three reviews were worked in; its scene actor became a script. A second check by three agents found one of the 58 half closed and 19 new faults, most of them in that script; they were fixed, and the script passed twelve trials. The corrected texts were not tried again. In three.js `setTime` showed a wrong pose after each clip that plays once. The Godot and Unity scripts were not run in their engines. Sound, skeletal animation and pictures were not tried in Unreal. |
| The answer to a wish in everyday words (`make-it-better`), on 2026-12-31 | Agents wrote the first reply to wishes such as "better animations, better graphics, better NPCs" for small browser games they could run, with the skill and without it. Two agents, told to read as a programmer without game knowledge and as a shop owner, chose blind; a third checked each statement against the game. First version: three wishes, and the reply with the skill lost all six choices: too long, a wish cut down to a repair, the wrong question. After the rewrite: four wishes, two of them new, and it won seven of eight choices. The short form costs accuracy: 4 wrong or misleading statements in 72 before, 11 in 56 after, mostly things left out; 4 in 24 with the rule on exceptions added. The hook was fed 565 made-up prompts, many of them tricky on purpose: it misses 39 of 294 wishes and speaks on 4 of 271 others; the version before it missed 163 and spoke on 52 | No person read the replies, no round was carried out after the reply, and no session with the plugin installed was run. Two of the replies without the skill were used in both trials. The rule that a number keeps its outcome came after the last check. The prompts for the hook come from one agent, and 485 of them were used to tune it; on the 80 written afterwards it misses 6 of 40 wishes and speaks on none of the others |
| Games made of cubes (`voxel-game` and `references/voxels.md` of the engines), on 2026-12-31 | 351 statements gathered from the web, 128 of them checked again at the source by two other agents who expected mistakes. Unreal Engine 5.9.0 without a window on one Mac: runtime meshes of 127 by 129 to 140 by 140 vertices, line traces, an imported `.glb`. Two wishes, a block world and a town whose buildings are shot to pieces, each built once with the skill and once without it, for the browser with three.js 0.186.0, and put through the same scripted trials | Of the 128 statements 102 were confirmed, 13 were wrong, 9 out of date, 3 not in the source they named, and for 1 the source did not open; these 26 are used in their corrected form. The others were not checked a second time. In Unreal a runtime mesh with 16,384 or more vertices in its collision, cooked at once, got the collision of another mesh, and the line in the page's `DefaultEngine.ini` cured it. In the browser the skill brought no measurable gain: both block worlds passed every trial, and both breaking games held 60 frames a second, the one with the skill with 0.7 to 2.3 s of computing in 3 s of breaking against 0.2 to 0.3 s, although its town had fewer cubes (119,000 against 204,000); it had a goal, a win and a loss, which the other lacked. Seven reviewers then found 89 faults in the texts of the plugin, which were worked through. The corrected texts were not tried again. The Godot and Unity pages come from their documentation and source and were not run. No person played, and a packaged Unreal game was not tried. |
| The pages for genres (`genre-playbook`), on 2026-12-31 | Wishes such as "I want to make a racing game, you decide" were built for the browser, once with the plugins and once without. Two agents, who were not told which was which, played each pair with real key presses and chose the one they would go on with. First trial: a race and a fight against a crowd. Second trial: the same two built anew with the corrected pages, against the winners of the first, and a horror game and a farm whose pages no trial had corrected yet, while the steps of the skill had been corrected after the first. Third trial: the farm built anew against the winner of the second, and a city and a horde game, whose pages had been read against the faults found so far and corrected but never built from | First trial: the games with the skill lost all four choices. The skill had told its builders to stop at the first version: a race against see-through rivals, and a fight that was over in about 75 seconds. Second trial: they won four of eight. The fight won both clearly, the race and the horror game one choice each, the farm lost both. So the two corrected pages won three of four and the two others one of four. The farm had taken its calendar from a game of many hours, and its first harvest came on day 4. The 18 other pages were then read for the same kinds of fault: 128 corrections, in which three reviewers found 60 faults. Third trial: four of six. The city won both choices clearly, the horde game both by a little, the farm lost both, this time by a little. The six pages were corrected once more after that, and nothing was built from them since. Sixteen pages were never tried on a game. One build for each side of a pair, so luck plays a part. The builders used other skills of the plugins too, so the results are not those of the pages alone. In the first trial a comment in the code of the fight named the playbook, and both players had read that file. Everything ran in a headless Chromium on one Mac without sound. No person played any of the games, and none was built in Godot, Unity or Unreal. The agents were handed the plugins by their path, so whether a wish loads the skill by itself was not tried |
| The stills of a cutscene and the lengths of its voices, on 2026-12-31 | `frame-reviewer` on Duskway's opening: 15 stills as they are, and the same 15 with seven faults put in; four agents, for each set one with the new text and one with the plan and the pictures alone, none told that faults were added. `voices` on lines spoken by the speech program of macOS; the FFmpeg line on a test film with numbered frames | With the text six of the seven were called faults and the seventh, black bars that stay on in the first frame of play, was asked about. Without it five were, the bars were asked about too, and a figure in its rest pose was missed. In the untouched stills the one with the text reported no fault, and asked about the title of the region that covers the first enemy for a moment; the one without it called that a fault. It is so in the game. One game, one run each. The usual FFmpeg command took the frame after the one that was asked for, the wrong side of a cut, and a second one did so in AVI files; the page gives one that was right in both. A review by three agents found 28 faults in the first version of the texts and the script, which were worked through; the changed text of the reviewer was given to two more agents with the same stills and came to the same result. Kokoro was not run. |
| The playtest driver of `engine-web` (`kit/browser.mjs`), on 2026-12-31 | Node 24.22.0 on one Mac with the two Chromium 156 builds of Playwright's cache, the small one without a window system and the full one: a page made for it, dialogs, a page that crashes, an endless loop, drawing without the graphics card, and scripts ended by an error, a signal and a hard kill. Then the slice template with three.js 0.188.0 and `examples/duskway/` with rows 1 to 9 of `web-real-input-playtest`, in both builds | All nine rows passed in both games, with real key events and a mouse on the buttons, and the console stayed empty. No browser process was left in any case; after a hard kill of the script its profile folder stayed in the temporary folder. The first run on GitHub (Linux, the Chrome installed there, Node 18, 20 and 22) played the template with a stand-in for three.js and found that the profile folder could come back when a script ended abruptly: the browser is now ended together with its helpers, and a test with a stand-in for the browser holds that. Windows and touch were not tried |

## What was not tested?

- No skill, agent or hook was run in a real Claude Code session. The hooks passed unit tests that use the documented input format. Whether the skills are triggered by their descriptions was not observed.
- The fixes of the second round passed the tests and the linters, but they did not go through a third review.
- The engine code snippets were not run inside Godot, Unity or Unreal, except the three cutscene scripts of `engine-unreal` and what its voxel page marks as run, both in 5.9.0. Each one states the version it was written against and asks to be confirmed against the installed version.
- The MCP servers that `engine-godot`, `engine-unreal` and `engine-unity` connect to were not started. The tool names were read from the source code. The server that Unreal 5.9 carries itself was run.
- Of the four language servers only the TypeScript one was run. `csharp-ls` and `clangd` were not started, and neither was the script of `gdscript-lsp`, which was read at the pinned commit. Whether errors reach Claude after an edit was not observed for C#, C++ and GDScript.
- How Claude Code asks for a required setting when `engine-godot` or `engine-unreal` is installed as a dependency of an engine bundle (`workshop-godot`, `workshop-unreal`) was not observed.
- In the template, the failure and win paths were tested only by the self-test, that is, with synthetic input. Touch input was not tested at all.
- On a developer machine the tests ran only on Node 24. Node 18, 20 and 22 are covered by CI alone.
- The worked example: no person has reported a run from start to gate in real time, nobody has judged its sound by ear, and it ran on one machine only. Its README lists what was run and what was not.

## Known limits

- The skills of the five plugins that have hooks may be refused in the cloud threads of a project. [anthropics/claude-code#114226](https://github.com/anthropics/claude-code/issues/114226), open on 2026-12-29, reports it for plugins that a setup script installed. Whether it also happens to plugins turned on for the account was not tried. If it does, the hooks can move into a plugin of their own.
- The hooks and scripts need Node. Without Node a hook does not run, but the session goes on.
- The hooks read the records only from the `game-records/` folder in the project's folder: the folder the session started in, the worktree of the same repository it works in, or each repository below a start folder that is none itself. If the engine is in a subfolder, keep `game-records/` in the project's folder.
- The game-project test lives separately in four plugins, because plugins cannot take files from one another. Of those files, `scripts/sync-shared.mjs` syncs only `hook-io.mjs`.
- The linked catalogs stay at a pinned commit. To update them, `references/registry.json` and `.claude-plugin/marketplace.json` are changed together.
- `engine-godot`, and `engine-unreal` for Unreal 5.7, cannot start the MCP server until the user gives the required path.
- The licence checker checks that a record exists and is complete. It cannot check that the record is correct.
- The version-information filter narrows the text that can enter the context from a project file. A value that passes the filter is still not treated as trusted.
