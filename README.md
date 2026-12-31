# Claude Game Workshop

A Claude Code plugin marketplace for making games. It gives Claude the method to follow when it turns a game idea into a playable prototype or solves one specific problem in an existing game. It also contains the hooks that enforce the method and the tools that measure the result.

[Architecture](docs/ARCHITECTURE.md) · [Catalog](docs/CATALOG.md) · [Source map](docs/SOURCE-MAP.md) · [Source notes](docs/source/source-notes.md) · [Worked example](examples/duskway/README.md)

## What does it provide?

- **A working method.** Start from the player's problem. Pick two or three techniques by name. Change one thing at a time and compare the result in the same fixed frame. Report what you tested and what you could not test, separately.
- **An answer for people who do not know the terms.** Write "better animations, better graphics, smarter enemies". Claude looks at the running game, finds what each area is missing, tells you in a few lines and in your words what you will see, and asks only what is yours to decide.
- **Hooks that enforce the method.** They read the engine and its version from the project files. They point Claude at the right skill when a request is a wish in everyday words. They ask you before a version upgrade and before a commit adds an asset that has no licence record. If game files changed and the reply mentions no check, they stop Claude once and ask for a report.
- **One plugin per engine.** Everything about Godot, Unity, Unreal or three.js in the browser lives in that engine's plugin: the editor bridge and the editor loop where the engine has an editor, and the engine side of hit events, frame capture, visual layers and cutscenes. The method and the disciplines stay engine-neutral and work without an engine plugin.
- **A studio roster.** Ten roles in three tiers, each keeping one design document in the game project.
- **A studio that runs in threads.** In a Claude Code project a coordinator splits your request into work orders, cloud threads build and check them, and your computer gets one list of what only it and you can do. See [Run a game as a studio](#run-a-game-as-a-studio-a-claude-code-project).
- **Runnable tools.** Reference code that tests that one swing deals damage once, a frame-time log, audio measurement, a licence checker, and a three.js starter template that runs in the browser.
- **Linked catalogs.** It does not rewrite broad engine knowledge. It links the `gamedev` plugin, which carries 83 skills for 12 engines, and the `threejs-skills` plugin, which carries 18 three.js skills, each at a pinned commit.
- **Language servers.** Each engine bundle also installs an existing language server plugin, which shows Claude the errors in a file after an edit. Three of the four need a server program that you install. The table is under [Language servers](#language-servers).

## A worked example: Duskway

![The title screen of Duskway: the warden before a closed gate in an autumn wood at dusk](docs/media/duskway/title.jpg)

[Duskway](examples/duskway/README.md) is a small finished three.js game in `examples/duskway/`. The dead are walking again: a warden runs along an old road, through an autumn wood, a graveyard and a ruined court, strikes what gets up and opens the gate behind the keeper. It has rigged characters, enemies that leap, dodge, shoot and raise a shield, three regions with their own light, checkpoints, a boss, a full set of menus and music.

![A stretch of the finished run in each of the three regions, and the keeper's fall](docs/media/duskway/run.webp)

**From skeleton to finished game.** The keys 1 to 8 switch the running game through the stages it was built in: blockout, light, surface, characters and animation, world, atmosphere, hit feel and sound, finishing. A stage changes how the run looks and sounds, never what happens: the scripted demo raises the same events at the same steps at all eight.

![The same moment at the eight stages, from a cone and boxes on a gray plane to the finished game](docs/media/duskway/stages.gif)

The eight stills are also [one sheet](docs/media/duskway/stages.jpg).

![The final blow on the keeper twice, side by side: without hit feel, and with trail, flash, sparks, hit stop and slow motion](docs/media/duskway/final-blow.webp)

The final blow without the last two stages on the left and with them on the right. The rules raise the same hit event on both sides.

| Plugin | What it did in this build | Shown in `examples/duskway/` |
| --- | --- | --- |
| `studio-team` | The design documents the builders worked from, and the page that says what a finished game still needed | [design/finished-game.md](examples/duskway/design/finished-game.md) |
| `studio-core` | The smallest playable loop first, then one change per entry: 67 entries with their check, result and decision | [game-records/iterations.md](examples/duskway/game-records/iterations.md) |
| `engine-web` | The page started from the `new-slice` template, three.js stays pinned at 0.188.0, and every layer has an enter and an exit switch | [src/stages.js](examples/duskway/src/stages.js) |
| `render-pipeline` | The scene as layers added one at a time and compared on the same frame, a mood for each region, and the follow camera | [src/stages/](examples/duskway/src/stages), [src/visual/moods.js](examples/duskway/src/visual/moods.js) |
| `hit-feel` | One swing gives one hit event, and damage, trail, flash, sparks, shake, hit stop and sound all read it. One module owns the time scale, the freeze and the input buffer | [src/state.js](examples/duskway/src/state.js), [src/stages/7-feel.js](examples/duskway/src/stages/7-feel.js) |
| `game-audio` | The contact sound in layers, steps, wind and music, all synthesised and measured for loudness | [src/audio.js](examples/duskway/src/audio.js) |
| `perf-budget` | Rigged models merged into two meshes each and repeated pieces instanced: 152 draw calls at the median of the whole run, shadows included | [tools/pack-assets.mjs](examples/duskway/tools/pack-assets.mjs) |
| `cutscenes` | The opening: four shots in one plan file that is checked and that the game plays, with one way out for watching and skipping | [cutscenes/opening.json](examples/duskway/cutscenes/opening.json), [src/cutscene.js](examples/duskway/src/cutscene.js) |
| `asset-pipeline` | Three CC0 packs, their licences read first, and a ledger entry for each file | [game-records/asset-ledger.json](examples/duskway/game-records/asset-ledger.json) |

- **Checked.** `npm run check` passes with the example's 349 tests in it. In one browser on one machine the scripted demo wins with the same events at all eight stages, and four independent reviews were worked through.
- **Not checked.** No person has reported playing it from start to gate in real time, and nobody has judged the sound by ear. The full lists are in the [example's README](examples/duskway/README.md#what-was-verified-and-what-was-not).
- **Findings.** Building it produced [40 findings about the plugins](examples/duskway/plugin-findings.md): gaps and unclear lines in skills, the template and the hit kit, and what was changed afterwards.

The characters and the pieces of the world are by [Kay Lousberg](https://www.kaylousberg.com) (KayKit, CC0).

## Installation

Once the repository is published on GitHub as `UmutKDev/claude-game-workshop`:

```
/plugin marketplace add UmutKDev/claude-game-workshop
/plugin install game-workshop@claude-game-workshop
```

To try it from a local folder, in the repository directory:

```bash
claude plugin marketplace add ./
```

```bash
claude plugin install game-workshop@claude-game-workshop
```

`game-workshop` installs the engine-neutral core: the two base plugins and the ten disciplines. It installs no engine plugin. To get the core and everything about your engine in one step, install an engine bundle instead; see [Install by engine](#install-by-engine). If you also want the linked catalogs, install `game-workshop-full`. Install the tools (`blender-bridge`, `gen-media`) one by one, according to the tool you use.

Every installed skill and agent adds its description to every session. Before the layer restructure `claude plugin details` estimated about 4,900 tokens for `game-workshop`. The bundle's contents changed in the restructure and the estimate has not been measured again.

## Install by engine

Each engine bundle installs `game-workshop`, the one plugin that holds everything about that engine, and a [language server plugin](#language-servers).

| Engine | Bundle | Installs | Prepare first |
| --- | --- | --- | --- |
| Godot | `workshop-godot` | `game-workshop`, `engine-godot`, `gdscript-lsp` | Build godot-mcp from source. `engine-godot` asks for the path of its `build/index.js` when it is installed. |
| Unity | `workshop-unity` | `game-workshop`, `engine-unity`, `csharp-lsp` | Nothing at install time. Before use, add MCP for Unity to the Unity project and start its local server from the Unity window. On Unity 6 Unity's own command line can take its place. |
| Unreal Engine | `workshop-unreal` | `game-workshop`, `engine-unreal`, `clangd-lsp` | 5.7: build UnrealClaude, copy it into your Unreal project and give its folder when asked. Every other version: nothing to build. Install from a terminal with `claude plugin install workshop-unreal@claude-game-workshop`; a note about a missing option is expected. From 5.8 on the editor carries its own MCP server; up to 5.6 there is no way to the editor, and the skills work without it. |
| three.js in the browser | `workshop-web` | `game-workshop`, `engine-web`, `typescript-lsp` | Nothing. |

```
/plugin install workshop-godot@claude-game-workshop
```

The steps to prepare are in each bundle's README and, in full, in the README of the engine plugin. How Claude Code asks for the required path when an engine plugin arrives as a dependency of a bundle was not observed; the bundle READMEs say what to do if it does not ask.

## Plugins

A plugin belongs to exactly one layer. Content that is about one engine lives in that engine's plugin. Content that is the same in every engine lives in the base or in a discipline.

| Layer | Plugin | What is it for? | Hooks | Scripts |
| --- | --- | --- | --- | --- |
| Base | `studio-core` | The method, the answer to a wish in everyday words, the symptom table, version checking, restart correctness, the verification report | 5 | `engine-detect` |
| Base | `studio-team` | The studio roster: ten roles in three tiers, the design documents they keep under `design/`, and how a thread carries out a work order | none | none |
| Base | `studio-coordinator` | For the project conversation of a Claude Code project: it splits the work and sends it to threads. Turn it on for your claude.ai account; see [Run a game as a studio](#run-a-game-as-a-studio-a-claude-code-project) | none | none |
| Disciplines | `render-pipeline` | Adding visual layers in order: boxes, models, material, light, atmosphere, finishing pass; the camera: what it shows in time, and what goes wrong with it; light and dark around a figure, measured in a screenshot | 1 | `frame-values`, `camera-log` |
| Disciplines | `hit-feel` | One swing, one damage; impact layers; hit stop and slow motion | 1 | `hit-kit` |
| Disciplines | `game-audio` | Impact sound layers, loudness measurement, broken sound files, blind comparison at equal loudness | none | `audio-measure`, `audio-check`, `blind-listen` |
| Disciplines | `asset-pipeline` | Asset sources, the licence record, the import check | 2 | `asset-ledger` |
| Disciplines | `perf-budget` | The frame budget, repeatable measurement, comparison under the same conditions | 1 | `perf-log` |
| Disciplines | `cutscenes` | Whether a scene is needed and in which form, one plan file per scene, one finish step for watching, skipping and loading, stills held against the plan | none | `scene-check` |
| Disciplines | `game-genres` | What 22 genres need first: racing, horror, stealth, strategy, city, farming, rhythm and more; voxel games from chunks to breaking walls | none | `voxels` |
| Disciplines | `character-motion` | Figures whose feet hold the ground and whose moves flow into each other: rates, changes, warnings, weight, and movement without clips | none | `motion-check` |
| Disciplines | `level-building` | Levels and places: sizes from the figure, a way that can be read, a place that looks lived in, ready pieces, and a script that walks the level | none | `level-check` |
| Disciplines | `game-interface` | Menus, settings and the display in play: which screens and options, hints and warnings, a look that belongs to the game, and a check that walks it all | none | none |
| Engines | `engine-godot` | Everything about Godot: the editor through godot-mcp, the run-and-fix loop, and the Godot side of hit events, frame capture, visual layers, cutscenes, moving figures and menus | none | none |
| Engines | `engine-unity` | Everything about Unity: the editor through MCP for Unity, the editor loop, and the Unity side of hit events, frame capture, visual layers, cutscenes, moving figures and menus | none | none |
| Engines | `engine-unreal` | Everything about Unreal: the editor through its own MCP server or UnrealClaude, the editor loop, physics, and the Unreal side of hit events, frame capture, visual layers, cutscenes, moving figures and menus | none | `physics_trial` |
| Engines | `engine-web` | Everything about three.js in the browser: a starter template, playtesting with real input, physics, and the web side of hit events, frame capture, visual layers, sound, cutscenes, moving figures and menus | none | the template and its self-test, `frame-probe`, `draw-count`, `wav`, `scene`, `browser`, `rapier-card`, `play-check`, `walker`, `interface-check` |
| Tools | `blender-bridge` | Export checks from Blender to a game engine, and props from rules with Infinigen | none | none |
| Tools | `gen-media` | Music, motion, a model from a picture, a rig, voices and trailers with tools you install, and a hardware preflight | none | `gpu-preflight` |
| Bundles | `game-workshop` | The engine-neutral core: the two base plugins and the ten disciplines | none | none |
| Bundles | `game-workshop-full` | `game-workshop`, `engine-web`, the two linked catalogs and `typescript-lsp` | none | none |
| Bundles | `workshop-godot` | `game-workshop`, `engine-godot` and `gdscript-lsp` | none | none |
| Bundles | `workshop-unity` | `game-workshop`, `engine-unity` and `csharp-lsp` | none | none |
| Bundles | `workshop-unreal` | `game-workshop`, `engine-unreal` and `clangd-lsp` | none | none |
| Bundles | `workshop-web` | `game-workshop`, `engine-web` and `typescript-lsp` | none | none |
| Linked | `gamedev` | 83 skills for 12 engines, from its own repository at a pinned commit | none; upstream's session-start hook is left out | none of ours |
| Linked | `threejs-skills` | 18 three.js skills, from its own repository at a pinned commit | none | none of ours |
| Linked | `gdscript-lsp` | The GDScript language server of the open Godot editor, from its own repository at a pinned commit | none | none of ours |
| Linked | `find-skills` | Vercel's skill for finding other skills in the open directory skills.sh, from its own repository at a pinned commit. Optional; no bundle installs it | none | none of ours |

A discipline works with no engine plugin installed. Where an engine has its own form of a rule, the discipline skill points at the engine plugin's skill if that plugin is installed, and names it as a suggestion if it is not. The list of each plugin's skills, agents and settings is in [docs/CATALOG.md](docs/CATALOG.md). The rule for where content goes is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run a game as a studio: a Claude Code project

In a [Claude Code project](https://code.claude.com/docs/en/claude-projects) you write to one conversation and Claude starts a thread for each piece of work. This marketplace turns that into a small studio:

```text
you                      the goal, every merge, and whether it looks, feels and sounds right
`-- coordinator          the project conversation, with studio-coordinator: waves, work orders, one owner per file, the board
    |-- cloud threads    one work order each, with every role, specialist, hook and script: code, data, tests, design, research
    `-- your computer    one queue: the engine's editor, Blender, frame times, and what a person has to judge
```

| Part | What it does |
| --- | --- |
| `studio-coordinator:dispatch-game-work` | Splits what you ask into work orders. A new game goes through five waves: facts, direction, one playable slice, building out in parallel, proving. Two threads never own the same file, scene or system |
| `studio-team:thread-work-order` | What a thread does with an order: a flow such as `fix`, `feel`, `look`, `sound` or `level`, its skills, the agent that builds and another agent that checks |
| `studio-core:where-work-runs` | What runs in the cloud and what on your computer, and the hand-over between them through a pushed branch. On your computer it never stashes, resets or commits files that you left open |
| `scripts/cloud/setup.mjs` | Written into your game's repository. It gives each cloud thread the plugins, FFmpeg and Godot when you want them, and with `--check` it says what a thread really got |
| The hooks | They follow a thread into its own worktree and into each clone of a session with several repositories |

Set it up once:

1. In the game's repository run `/studio-core:project-setup`. It writes a block into `CLAUDE.md` and the setup script, and prints every text the next steps need. Merge both files into the default branch, because threads start from there.
2. On claude.ai create the project, and paste the short setup text into its environment.
3. At [claude.ai/customize/plugins](https://claude.ai/customize/plugins) add the marketplace `UmutKDev/claude-game-workshop` and turn on `studio-coordinator`, and no other plugin of it. The threads get theirs from step 2, and a plugin that arrives by two ways hides its own skills.
4. In the Claude desktop app turn on Remote Control and add the game's folder, so that a thread can use your editor. The thread pauses while the computer sleeps.
5. Send the test message that step 1 printed. It starts one thread in each place and shows what arrived.

Each running thread uses your plan. The coordinator starts with two or three, and you set the limit.

**What is not known.** The parts were tried on one computer: the setup script installed into a separate configuration, and agents stood in for the coordinator and three threads that changed a copy of Duskway. Nobody has run a real project with them yet. An open report, [anthropics/claude-code#114226](https://github.com/anthropics/claude-code/issues/114226), says that cloud threads refused the skills of plugins with hooks from Claude Code 2.1.337 on. The owner's notes on another project, made with 2.1.358, say that such plugins loaded there. That the project conversation loads a plugin of the account is not documented either. Step 5 shows what is true for you; the block in `CLAUDE.md` holds without any plugin.

## Language servers

A language server gives Claude the errors and warnings of a file after an edit, and lets it go to the definition of a name. This repository writes none. Each engine bundle installs an existing plugin:

| Bundle | Language | Plugin | What you install yourself | Conditions |
| --- | --- | --- | --- | --- |
| `workshop-godot` | GDScript | `gdscript-lsp`, linked here | Nothing beyond Node 18. The Godot 4 editor must be open on the project. | [GDScript](plugins/engine-godot/skills/godot-run-fix-loop/references/language-server.md) |
| `workshop-unity` | C# | `csharp-lsp`, from Anthropic's official marketplace | `csharp-ls`, with the .NET 11 SDK | [C#](plugins/engine-unity/skills/unity-editor-loop/references/language-server.md) |
| `workshop-unreal` | C++ | `clangd-lsp`, from Anthropic's official marketplace | `clangd`, and a `compile_commands.json` for the project | [C++](plugins/engine-unreal/skills/unreal-editor-loop/references/language-server.md) |
| `workshop-web`, `game-workshop-full` | TypeScript and JavaScript | `typescript-lsp`, from Anthropic's official marketplace | `typescript-language-server` with TypeScript 6 | [TypeScript](plugins/engine-web/skills/web-version-facts/references/language-server.md) |

A language server reads code; it does not run the game, and the engine's own compiler has the last word. Claude Code does not start language servers in cloud sessions.

## The studio team

`studio-team` adds a studio roster to the base: ten roles in three tiers, shaped like a small game company. Each role is an agent that owns one document under `design/` in the game project and one kind of decision. A role writes its own document and no game code.

| Tier | Role | Document it owns | Decides |
| --- | --- | --- | --- |
| Directors | `game-director` | `design/vision.md` | The direction; settles conflicts between departments |
| Directors | `producer` | `design/production-plan.md` | The order of work, what is cut, which roles are used |
| Directors | `technical-director` | `design/tdd.md`, the technical design document, also called a software design document or SDD | Architecture, data, who owns time and input |
| Directors | `art-director` | `design/art-bible.md` | The look, and the order of visual layers |
| Directors | `audio-director` | `design/audio-direction.md` | The sound, and how loudness is checked |
| Designers | `game-designer` | `design/gdd.md`, the game design document or GDD | The core loop, mechanics, tunable values |
| Designers | `level-designer` | `design/levels.md` | Blockout, readability, the test route |
| Designers | `narrative-designer` | `design/narrative.md` | The story, only when the game has one |
| Designers | `ux-designer` | `design/ux.md` | Controls, HUD, menus, accessibility options |
| Quality | `qa-lead` | `design/test-plan.md` | What "works" means, and what counts as evidence |

`/studio-team:kickoff [idea]` starts the team. It takes a game idea through seven of the documents in a fixed order (vision, GDD, TDD, art bible, audio direction, production plan, test plan), each scoped to the first playable slice, and stops before any game code is written. The engine, the platform, the genre and the target frame rate stay your choice: a document marks them as decided by you or the project, or as open. For a smaller task Claude loads `studio-team:team-roster`, which picks the smallest set of roles. For a single bug that set is empty. `/studio-team:preproduction` is the multi-agent version of the kickoff: the game director writes the vision, the game designer writes the GDD from it, three leads then work in parallel, and the producer and the QA lead list where two documents disagree. It runs only when you ask for it.

The documents under `design/` are plans. They are separate from the records in `game-records/`, which hold what was measured and tested. A document never holds a result; it names the record.

The roster is an addition made at the owner's request. It is not in the source notes. The notes name one role template, Claude Code Game Studios in post 16, and attach two cautions to it. Both apply to this roster:

1. A number of roles does not measure work done. Ten roles are not ten workers, and not ten jobs running at the same time.
2. Consider only the roles a real task needs. Start from the task, not from the roster.

## Tools from other repositories, and what they run on

The plugins describe these tools, check their licences and say how the result is judged. You install them. Hardware is no reason to leave one out: what needs an NVIDIA card says so.

| Tool | For | Runs on | Where |
| --- | --- | --- | --- |
| [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | A template with 49 role agents | any computer | `studio-core:studio-roles` |
| [MCP for Unity](https://github.com/CoplayDev/unity-mcp) | The Unity editor | any computer with Unity | `engine-unity` |
| [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) | Blender | any computer with Blender | `blender-bridge:blender-mcp-options` |
| [Infinigen](https://github.com/princeton-vl/infinigen) | Props and rocks from rules | Linux, macOS; Windows experimental | `blender-bridge:prop-with-infinigen` |
| [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | A model from one picture | **NVIDIA**, 24 GB, Linux | `gen-media:model-from-image-with-trellis` |
| [UniRig](https://github.com/VAST-AI-Research/UniRig) | A skeleton and skin weights | **NVIDIA**, 8 GB | `gen-media:rig-with-unirig` |
| [MotionBricks](https://github.com/NVlabs/motionbricks) | Motion between poses | **NVIDIA** (RTX) | `gen-media:motion-with-motionbricks` |
| [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Music | NVIDIA, AMD, Intel, Apple Silicon, CPU | `gen-media:music-with-ace-step` |
| [Kokoro](https://github.com/hexgrad/kokoro) | Spoken lines | Windows, Linux, Apple Silicon; no graphics card needed | `gen-media:voice-with-kokoro` |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Trailers | Windows, Linux, macOS 13 or newer; no graphics card needed | `gen-media:trailer-with-hyperframes` |
| [LLMUnity](https://github.com/undreamai/LLMUnity) | Characters that answer free text | Windows, Linux, macOS; no browser build | `engine-unity:unity-local-dialogue` |
| [Mirror](https://github.com/MirrorNetworking/Mirror) | Multiplayer in Unity | any computer with Unity, plus a server or a relay | `engine-unity:unity-multiplayer-mirror` |
| [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | Mouth shapes for a recorded line | Windows, macOS, Linux; no graphics card needed | `cutscenes:cutscene-contract` |
| [IRIS](https://github.com/electronicarts/IRIS) | Flashes in a recording, and stripes with an option of its Python port | Windows, Linux; on a Mac its Python port; no graphics card needed | `cutscenes:cutscene-contract` |
| [GameDirector](https://github.com/Sttrevens/GameDirector) | Trying several cameras on one moment | Windows, macOS, Linux, with Unity, Godot or three.js | `cutscenes:cutscene-contract` |
| [Phantom Camera](https://github.com/ramokz/phantom-camera) and [Dialogue Manager 4](https://github.com/nathanhoad/godot_dialogue_manager) | Cameras and talk in Godot | any computer with Godot | `engine-godot` |
| [ue-mcp](https://github.com/db-lyon/ue-mcp) | Sequencer in Unreal 5.4 to 5.9 | Windows with 5.7 to 5.9; everything else with a C++ compiler | `engine-unreal` |
| [Aura Autopilot](https://github.com/ramenvr/autopilot) | Playing and checking the game | Windows, macOS, plus a paid cloud model | `studio-core:playtest-with-autopilot` |

Two licences decide more than the hardware. The documented export of TRELLIS.2 uses parts that are not cleared for a game that is sold. [HY-Motion 1.0](https://github.com/Tencent-Hunyuan/HY-Motion-1.0) and [HunyuanVideo-Foley](https://github.com/Tencent-Hunyuan/HunyuanVideo-Foley), both for NVIDIA cards, exclude the European Union, the United Kingdom and South Korea, also for what they generate. They are recorded in the registry and have no skill.

## Linked repositories

| Repository | How is it linked? | Licence |
| --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Marketplace entry `gamedev`, pinned commit | Apache-2.0 |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Marketplace entry `threejs-skills`, pinned commit | MIT |
| [CDickensonGMaker/gdscript-lsp](https://github.com/CDickensonGMaker/gdscript-lsp) | Marketplace entry `gdscript-lsp`, pinned commit. Not in the source notes; added on request. | MIT |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | Marketplace entry `find-skills`, pinned commit. Not in the source notes; added on request. | MIT |
| [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Three language server plugins, installed by the engine bundles. Not in the source notes; added on request. | Apache-2.0 |
| [Coding-Solo/godot-mcp](https://github.com/Coding-Solo/godot-mcp) | The `engine-godot` plugin | MIT |
| [Natfii/UnrealClaude](https://github.com/Natfii/UnrealClaude) | The `engine-unreal` plugin | MIT; its bridge has an attribution condition |
| [CoplayDev/unity-mcp](https://github.com/CoplayDev/unity-mcp) | The `engine-unity` plugin. Not in the source notes; added on request. | MIT |
| [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | Reference. A project template, not a plugin. | MIT |
| [NVlabs/motionbricks](https://github.com/NVlabs/motionbricks) | Reference, `gen-media` | Code Apache-2.0; models and sample clips under separate terms |
| [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Reference, `gen-media` | MIT |

The pinned commit ids, the dates and each repository's known caveats are in [references/registry.json](references/registry.json). The reasons for the linking decisions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

You need to know three things. `gamedev` adds 83 descriptions to the skill list of every session. The `claude plugin details gamedev` command estimates that load at about 8,200 tokens. The `@coding-solo/godot-mcp` 0.1.1 package on npm still carries a vulnerability that has been fixed in the repository. For that reason `engine-godot` asks for the path of the file built from source. `engine-godot`, and `engine-unreal` for Unreal 5.7, need a path when they are installed: first prepare the server with the steps in the plugin's README. For other versions of Unreal see the table above.

With many plugins installed Claude Code shows only the names of most skills: descriptions share 1 percent of the context, and what does not fit is left out. The skills here can work by name. At session start Claude is told to load `studio-core:gamedev-method`, whose table names the skill for each situation, and work orders name theirs. To let more skills show their description, install only the plugins of your engine, or raise [`skillListingBudgetFraction`](https://code.claude.com/docs/en/skills) in your settings, for example to `0.03`. That uses more of every session's context.

## First use

Open Claude Code in the folder of a game project. At session start `studio-core` reads the engine and its version from the files and tells Claude. Then:

| What do you want to do? | Type |
| --- | --- |
| See the state of the installation | `/studio-core:doctor` |
| Record the fixed test conditions | `/studio-core:baseline` |
| Fix the single most visible problem in an existing game | `/studio-core:fix-one-thing` |
| Start the studio team on a game idea | `/studio-team:kickoff` |
| Run the game with threads in the cloud and on this computer | `/studio-core:project-setup` |
| Set up a small playable slice in the browser (needs `engine-web`: install `workshop-web` or `game-workshop-full`) | `/engine-web:new-slice` |
| Check whether hits deal damage twice | `/hit-feel:hit-audit` |
| Add a single visual layer | `/render-pipeline:add-layer` |
| Record a measurement and compare it with the previous one | `/perf-budget:record-run`, `/perf-budget:compare-runs` |
| Check the licence records of the assets | `/asset-pipeline:ledger-check` |
| Audit the project against every contract | `/studio-core:audit-game` |

Only you can start the commands in the table. You can also work without typing a command. When you say "the sword sometimes deals damage twice" or "the car looks like it floats above the ground", Claude loads the matching knowledge skill itself.

## Requirements

- Claude Code 2.1.275 or later; 2.1.319 or later for an update to install a plugin that a bundle has added
- Node 18 or later for the hooks and scripts. The scripts have no other dependency.
- FFmpeg for audio measurement
- For `engine-godot`, `engine-unity` and `engine-unreal`, the editor in question and, where the table of the engines asks for one, the server the user installs

## Developing the repository

```bash
npm run check
```

This command checks that the shared files are in sync, that the manifests and skills follow the rules, that the catalog is up to date, and that the tests pass, the tests of the worked example under `examples/` included. The rules for adding a new skill, hook, plugin or example are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence and attribution

The original content in this repository is licensed under [MIT](LICENSE). The linked repositories keep their own licences, and their content has not been copied into this repository. The method is distilled from [docs/source/source-notes.md](docs/source/source-notes.md). That document is a review of twelve social media posts about game development, and it names the owners of the posts. It is an English translation of a Turkish original that is not in this repository.
