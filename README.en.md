# Oyun Atölyesi (Game Workshop)

A Claude Code plugin marketplace for making games. It gives Claude a working method for turning a game idea into a playable prototype or fixing one specific problem in an existing game, hooks that enforce the method, and tools that measure the result.

[Türkçe](README.md) · [Architecture (Turkish)](docs/MIMARI.md) · [Catalog](docs/KATALOG.md)

## What it provides

- **A method.** Start from the player's problem. Name two or three techniques. Change one thing at a time against a fixed frame. Report separately what was actually verified.
- **Hooks that back it.** They read engine and version from project files, remind Claude to turn a request such as "make it realistic" into named techniques, ask you before an engine upgrade or a commit that adds assets with no licence record, and hold a stop once when game files changed and the reply reports no check.
- **Runnable tools.** A tested reference for "one swing, one damage", a frame-time log, audio measurement, a licence checker, and a three.js starter slice that runs in the browser.
- **Linked catalogs.** It does not rewrite broad engine knowledge. It links `gamedev` (83 skills for 12 engines) and `threejs-skills` (18 three.js skills) at pinned commits.

## Install

Once the repository is published as `UmutKDev/oyun-atolyesi`:

```
/plugin marketplace add UmutKDev/oyun-atolyesi
/plugin install atolye@oyun-atolyesi
```

From a local checkout, in the repository directory:

```bash
claude plugin marketplace add ./
```

```bash
claude plugin install atolye@oyun-atolyesi
```

`atolye` installs the seven core plugins; `claude plugin details` estimates that they add about 5,900 tokens of skill and agent descriptions to every session. `atolye-full` adds the two linked catalogs. Install the editor bridges and `gen-media` one by one, according to the tools you use.

## First use

Open Claude Code in a game project folder. At session start `studio-core` reads engine and version from the project files and tells Claude.

| What you want | Type |
| --- | --- |
| See what is set up | `/studio-core:doctor` |
| Record the fixed test conditions | `/studio-core:baseline` |
| Fix the single most visible problem in an existing game | `/studio-core:fix-one-thing` |
| Start a playable slice in the browser | `/browser-game:new-slice` |
| Check whether hits deal damage twice | `/hit-feel:hit-audit` |
| Add one visual layer | `/render-pipeline:add-layer` |
| Record a measurement and compare it | `/perf-budget:record-run`, `/perf-budget:compare-runs` |
| Check the licence records of your assets | `/asset-pipeline:ledger-check` |
| Audit the project against every contract | `/studio-core:audit-game` |

Only you can start the commands in this table. You can also work without them: say "the sword sometimes deals damage twice" or "the car looks like it floats" and Claude loads the matching knowledge skill itself.

## Plugins

| Plugin | Purpose |
| --- | --- |
| `studio-core` | The method, symptom triage, version facts, the verification report |
| `render-pipeline` | Visual layers added one at a time |
| `hit-feel` | The hit-event contract, impact layers, hit stop and slow motion |
| `game-audio` | Impact sound layers, loudness measurement, level-matched comparison |
| `asset-pipeline` | Asset sourcing, the licence ledger, import checks |
| `perf-budget` | Frame budgets, repeatable runs, like-for-like comparison |
| `browser-game` | A three.js playable slice, restart correctness, real-input playtests |
| `godot-bridge` | Godot editor through godot-mcp |
| `unreal-bridge` | Unreal Editor through UnrealClaude |
| `blender-bridge` | Blender to engine export checks |
| `gen-media` | ACE-Step music, MotionBricks motion, hardware preflight |
| `atolye`, `atolye-full` | Bundles |

## Linked repositories

| Repository | How it is linked | Licence |
| --- | --- | --- |
| gamedev-skills/awesome-gamedev-agent-skills | marketplace entry `gamedev`, pinned commit | Apache-2.0 |
| CloudAI-X/threejs-skills | marketplace entry `threejs-skills`, pinned commit | MIT |
| Coding-Solo/godot-mcp | `godot-bridge` plugin | MIT |
| Natfii/UnrealClaude | `unreal-bridge` plugin | MIT; its bridge adds an attribution requirement |
| Donchitos/Claude-Code-Game-Studios | reference only: it is a project template, not a plugin | MIT |
| NVlabs/motionbricks | reference only, `gen-media` | code Apache-2.0; models and sample clips under separate terms |
| ACE-Music/ACE-Step-1.5 | reference only, `gen-media` | MIT |

Pins, dates and known caveats are in [references/registry.json](references/registry.json).

Three facts worth knowing. Installing `gamedev` adds 83 skill descriptions to every session's skill listing; `claude plugin details gamedev` estimates the cost at roughly 8,200 tokens. The published npm package, `@coding-solo/godot-mcp` 0.1.1, still carries a vulnerability that the repository has fixed, so `godot-bridge` asks for the path of a server you build from source. `godot-bridge` and `unreal-bridge` ask for a required path at install time, so prepare the server with the steps in the plugin's README first.

## Requirements

- Claude Code 2.1.275 or later
- Node 18 or later for hooks and scripts, which have no other dependencies
- FFmpeg for audio measurement
- For the bridges: the editor itself and the server you install

## Development

```bash
npm run check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) (Turkish) for the authoring rules.

## Licence

Original content in this repository is [MIT](LICENSE). Linked repositories keep their own licences and none of their content is copied here. The method is distilled from the source notes in `docs/kaynak/`, a Turkish review of twelve social posts about making games with AI.
