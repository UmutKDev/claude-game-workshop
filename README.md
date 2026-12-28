# Claude Game Workshop

A Claude Code plugin marketplace for making games. It gives Claude the method to follow when it turns a game idea into a playable prototype or solves one specific problem in an existing game. It also contains the hooks that enforce the method and the tools that measure the result.

[Architecture](docs/ARCHITECTURE.md) · [Catalog](docs/CATALOG.md) · [Source map](docs/SOURCE-MAP.md) · [Source notes](docs/source/source-notes.md)

## What does it provide?

- **A working method.** Start from the player's problem. Pick two or three techniques by name. Change one thing at a time and compare the result in the same fixed frame. Report what you tested and what you could not test, separately.
- **Hooks that enforce the method.** They read the engine and its version from the project files. They remind Claude to turn a general request such as "make it realistic" into named techniques. They ask you before a version upgrade and before a commit adds an asset that has no licence record. If game files changed and the reply mentions no check, they stop Claude once and ask for a report.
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

`game-workshop` installs the seven core plugins together. By the estimate of `claude plugin details`, this bundle adds about 4,900 tokens of skill and agent descriptions to every session. If you also want the linked catalogs, install `game-workshop-full`. Install the editor bridges and the `gen-media` plugin one by one, according to the tool you use.

## Plugins

| Plugin | What is it for? | Hooks | Scripts |
| --- | --- | --- | --- |
| `studio-core` | The method, the symptom table, version checking, the verification report | 5 | `engine-detect` |
| `render-pipeline` | Adding visual layers in order: boxes, models, material, light, atmosphere, finishing pass | 1 | none |
| `hit-feel` | One swing, one damage; impact layers; hit stop and slow motion | 1 | `hit-kit` |
| `game-audio` | Impact sound layers, loudness measurement, comparison at equal level | none | `audio-measure` |
| `asset-pipeline` | Asset sources, the licence record, the import check | 2 | `asset-ledger` |
| `perf-budget` | The frame budget, repeatable measurement, comparison under the same conditions | 1 | `perf-log`, `frame-probe` |
| `browser-game` | A three.js starter template, restart, playtesting with real input | none | the template and its self-test |
| `godot-bridge` | The Godot editor, through godot-mcp | none | none |
| `unreal-bridge` | The Unreal editor, through UnrealClaude | none | none |
| `unity-bridge` | The Unity editor, through MCP for Unity | none | none |
| `blender-bridge` | Export checks from Blender to a game engine | none | none |
| `gen-media` | Music with ACE-Step, motion with MotionBricks, a hardware preflight | none | `gpu-preflight` |
| `game-workshop` | Bundle: the seven core plugins | none | none |
| `game-workshop-full` | Bundle: the core plugins and the two linked catalogs | none | none |

The list of each plugin's skills, agents and settings is in [docs/CATALOG.md](docs/CATALOG.md).

## Linked repositories

| Repository | How is it linked? | Licence |
| --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Marketplace entry `gamedev`, pinned commit | Apache-2.0 |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Marketplace entry `threejs-skills`, pinned commit | MIT |
| [Coding-Solo/godot-mcp](https://github.com/Coding-Solo/godot-mcp) | The `godot-bridge` plugin | MIT |
| [Natfii/UnrealClaude](https://github.com/Natfii/UnrealClaude) | The `unreal-bridge` plugin | MIT; its bridge has an attribution condition |
| [CoplayDev/unity-mcp](https://github.com/CoplayDev/unity-mcp) | The `unity-bridge` plugin. Not in the source notes; added on request. | MIT |
| [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | Reference. A project template, not a plugin. | MIT |
| [NVlabs/motionbricks](https://github.com/NVlabs/motionbricks) | Reference, `gen-media` | Code Apache-2.0; models and sample clips under separate terms |
| [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Reference, `gen-media` | MIT |

The pinned commit ids, the dates and each repository's known caveats are in [references/registry.json](references/registry.json). The reasons for the linking decisions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

You need to know three things. `gamedev` adds 83 descriptions to the skill list of every session. The `claude plugin details gamedev` command estimates that load at about 8,200 tokens. The `@coding-solo/godot-mcp` 0.1.1 package on npm still carries a vulnerability that has been fixed in the repository. For that reason `godot-bridge` asks for the path of the file built from source. `godot-bridge` and `unreal-bridge` ask for a required path when they are installed. First prepare the server with the steps in the plugin's README, then install.

## First use

Open Claude Code in the folder of a game project. At session start `studio-core` reads the engine and its version from the files and tells Claude. Then:

| What do you want to do? | Type |
| --- | --- |
| See the state of the installation | `/studio-core:doctor` |
| Record the fixed test conditions | `/studio-core:baseline` |
| Fix the single most visible problem in an existing game | `/studio-core:fix-one-thing` |
| Set up a small playable slice in the browser | `/browser-game:new-slice` |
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
- For the bridge plugins, the editor in question and the server the user installs

## Developing the repository

```bash
npm run check
```

This command checks that the shared files are in sync, that the manifests and skills follow the rules, that the catalog is up to date, and that the tests pass. The rules for adding a new skill, hook or plugin are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence and attribution

The original content in this repository is licensed under [MIT](LICENSE). The linked repositories keep their own licences, and their content has not been copied into this repository. The method is distilled from [docs/source/source-notes.md](docs/source/source-notes.md). That document is a review of twelve social media posts about game development, and it names the owners of the posts. It is an English translation of a Turkish original that is not in this repository.
