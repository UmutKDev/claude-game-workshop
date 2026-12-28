# Claude Game Workshop

A Claude Code plugin marketplace for making games. It gives Claude the method to follow when it turns a game idea into a playable prototype or solves one specific problem in an existing game. It also contains the hooks that enforce the method and the tools that measure the result.

[Architecture](docs/ARCHITECTURE.md) · [Catalog](docs/CATALOG.md) · [Source map](docs/SOURCE-MAP.md) · [Source notes](docs/source/source-notes.md)

## What does it provide?

- **A working method.** Start from the player's problem. Pick two or three techniques by name. Change one thing at a time and compare the result in the same fixed frame. Report what you tested and what you could not test, separately.
- **Hooks that enforce the method.** They read the engine and its version from the project files. They remind Claude to turn a general request such as "make it realistic" into named techniques. They ask you before a version upgrade and before a commit adds an asset that has no licence record. If game files changed and the reply mentions no check, they stop Claude once and ask for a report.
- **One plugin per engine.** Everything about Godot, Unity, Unreal or three.js in the browser lives in that engine's plugin: the editor bridge and the editor loop where the engine has an editor, and the engine side of hit events, frame capture and visual layers. The method and the disciplines stay engine-neutral and work without an engine plugin.
- **A studio roster.** Ten roles in three tiers, each keeping one design document in the game project.
- **Runnable tools.** Reference code that tests that one swing deals damage once, a frame-time log, audio measurement, a licence checker, and a three.js starter template that runs in the browser.
- **Linked catalogs.** It does not rewrite broad engine knowledge. It links the `gamedev` plugin, which carries 83 skills for 12 engines, and the `threejs-skills` plugin, which carries 18 three.js skills, each at a pinned commit.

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

`game-workshop` installs the engine-neutral core: the two base plugins and the five disciplines. It installs no engine plugin. To get the core and everything about your engine in one step, install an engine bundle instead; see [Install by engine](#install-by-engine). If you also want the linked catalogs, install `game-workshop-full`. Install the tools (`blender-bridge`, `gen-media`) one by one, according to the tool you use.

Every installed skill and agent adds its description to every session. Before the layer restructure `claude plugin details` estimated about 4,900 tokens for `game-workshop`. The bundle's contents changed in the restructure and the estimate has not been measured again.

## Install by engine

Each engine bundle installs `game-workshop` and the one plugin that holds everything about that engine.

| Engine | Bundle | Installs | Prepare first |
| --- | --- | --- | --- |
| Godot | `workshop-godot` | `game-workshop`, `engine-godot` | Build godot-mcp from source. `engine-godot` asks for the path of its `build/index.js` when it is installed. |
| Unity | `workshop-unity` | `game-workshop`, `engine-unity` | Nothing at install time. Before use, add MCP for Unity to the Unity project and start its local server from the Unity window. |
| Unreal Engine | `workshop-unreal` | `game-workshop`, `engine-unreal` | Build UnrealClaude and copy it into your Unreal project. `engine-unreal` asks for that folder when it is installed. |
| three.js in the browser | `workshop-web` | `game-workshop`, `engine-web` | Nothing. |

```
/plugin install workshop-godot@claude-game-workshop
```

The steps to prepare are in each bundle's README and, in full, in the README of the engine plugin. How Claude Code asks for the required path when an engine plugin arrives as a dependency of a bundle was not observed; the bundle READMEs say what to do if it does not ask.

## Plugins

A plugin belongs to exactly one layer. Content that is about one engine lives in that engine's plugin. Content that is the same in every engine lives in the base or in a discipline.

| Layer | Plugin | What is it for? | Hooks | Scripts |
| --- | --- | --- | --- | --- |
| Base | `studio-core` | The method, the symptom table, version checking, restart correctness, the verification report | 5 | `engine-detect` |
| Base | `studio-team` | The studio roster: ten roles in three tiers, and the design documents they keep under `design/` | none | none |
| Disciplines | `render-pipeline` | Adding visual layers in order: boxes, models, material, light, atmosphere, finishing pass; follow-camera readability | 1 | none |
| Disciplines | `hit-feel` | One swing, one damage; impact layers; hit stop and slow motion | 1 | `hit-kit` |
| Disciplines | `game-audio` | Impact sound layers, loudness measurement, comparison at equal level | none | `audio-measure` |
| Disciplines | `asset-pipeline` | Asset sources, the licence record, the import check | 2 | `asset-ledger` |
| Disciplines | `perf-budget` | The frame budget, repeatable measurement, comparison under the same conditions | 1 | `perf-log` |
| Engines | `engine-godot` | Everything about Godot: the editor through godot-mcp, the run-and-fix loop, and the Godot side of hit events, frame capture and visual layers | none | none |
| Engines | `engine-unity` | Everything about Unity: the editor through MCP for Unity, the editor loop, and the Unity side of hit events, frame capture and visual layers | none | none |
| Engines | `engine-unreal` | Everything about Unreal: the editor through UnrealClaude, the editor loop, and the Unreal side of hit events, frame capture and visual layers | none | none |
| Engines | `engine-web` | Everything about three.js in the browser: a starter template, playtesting with real input, and the web side of hit events, frame capture and visual layers | none | the template and its self-test, `frame-probe` |
| Tools | `blender-bridge` | Export checks from Blender to a game engine | none | none |
| Tools | `gen-media` | Music with ACE-Step, motion with MotionBricks, a hardware preflight | none | `gpu-preflight` |
| Bundles | `game-workshop` | The engine-neutral core: the two base plugins and the five disciplines | none | none |
| Bundles | `game-workshop-full` | `game-workshop`, `engine-web` and the two linked catalogs | none | none |
| Bundles | `workshop-godot` | `game-workshop` and `engine-godot` | none | none |
| Bundles | `workshop-unity` | `game-workshop` and `engine-unity` | none | none |
| Bundles | `workshop-unreal` | `game-workshop` and `engine-unreal` | none | none |
| Bundles | `workshop-web` | `game-workshop` and `engine-web` | none | none |
| Linked | `gamedev` | 83 skills for 12 engines, from its own repository at a pinned commit | none; upstream's session-start hook is left out | none of ours |
| Linked | `threejs-skills` | 18 three.js skills, from its own repository at a pinned commit | none | none of ours |

A discipline works with no engine plugin installed. Where an engine has its own form of a rule, the discipline skill points at the engine plugin's skill if that plugin is installed, and names it as a suggestion if it is not. The list of each plugin's skills, agents and settings is in [docs/CATALOG.md](docs/CATALOG.md). The rule for where content goes is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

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

## Linked repositories

| Repository | How is it linked? | Licence |
| --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Marketplace entry `gamedev`, pinned commit | Apache-2.0 |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Marketplace entry `threejs-skills`, pinned commit | MIT |
| [Coding-Solo/godot-mcp](https://github.com/Coding-Solo/godot-mcp) | The `engine-godot` plugin | MIT |
| [Natfii/UnrealClaude](https://github.com/Natfii/UnrealClaude) | The `engine-unreal` plugin | MIT; its bridge has an attribution condition |
| [CoplayDev/unity-mcp](https://github.com/CoplayDev/unity-mcp) | The `engine-unity` plugin. Not in the source notes; added on request. | MIT |
| [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | Reference. A project template, not a plugin. | MIT |
| [NVlabs/motionbricks](https://github.com/NVlabs/motionbricks) | Reference, `gen-media` | Code Apache-2.0; models and sample clips under separate terms |
| [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Reference, `gen-media` | MIT |

The pinned commit ids, the dates and each repository's known caveats are in [references/registry.json](references/registry.json). The reasons for the linking decisions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

You need to know three things. `gamedev` adds 83 descriptions to the skill list of every session. The `claude plugin details gamedev` command estimates that load at about 8,200 tokens. The `@coding-solo/godot-mcp` 0.1.1 package on npm still carries a vulnerability that has been fixed in the repository. For that reason `engine-godot` asks for the path of the file built from source. `engine-godot` and `engine-unreal` ask for a required path when they are installed. First prepare the server with the steps in the plugin's README, then install.

## First use

Open Claude Code in the folder of a game project. At session start `studio-core` reads the engine and its version from the files and tells Claude. Then:

| What do you want to do? | Type |
| --- | --- |
| See the state of the installation | `/studio-core:doctor` |
| Record the fixed test conditions | `/studio-core:baseline` |
| Fix the single most visible problem in an existing game | `/studio-core:fix-one-thing` |
| Start the studio team on a game idea | `/studio-team:kickoff` |
| Set up a small playable slice in the browser (needs `engine-web`: install `workshop-web` or `game-workshop-full`) | `/engine-web:new-slice` |
| Check whether hits deal damage twice | `/hit-feel:hit-audit` |
| Add a single visual layer | `/render-pipeline:add-layer` |
| Record a measurement and compare it with the previous one | `/perf-budget:record-run`, `/perf-budget:compare-runs` |
| Check the licence records of the assets | `/asset-pipeline:ledger-check` |
| Audit the project against every contract | `/studio-core:audit-game` |

Only you can start the commands in the table. You can also work without typing a command. When you say "the sword sometimes deals damage twice" or "the car looks like it floats above the ground", Claude loads the matching knowledge skill itself.

## Requirements

- Claude Code 2.1.275 or later
- Node 18 or later for the hooks and scripts. The scripts have no other dependency.
- FFmpeg for audio measurement
- For `engine-godot`, `engine-unity` and `engine-unreal`, the editor in question and the server the user installs

## Developing the repository

```bash
npm run check
```

This command checks that the shared files are in sync, that the manifests and skills follow the rules, that the catalog is up to date, and that the tests pass. The rules for adding a new skill, hook or plugin are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence and attribution

The original content in this repository is licensed under [MIT](LICENSE). The linked repositories keep their own licences, and their content has not been copied into this repository. The method is distilled from [docs/source/source-notes.md](docs/source/source-notes.md). That document is a review of twelve social media posts about game development, and it names the owners of the posts. It is an English translation of a Turkish original that is not in this repository.
