# Architecture and design decisions

This marketplace turns the working method in the source notes into a structure that Claude Code applies on its own. It does not rewrite broad engine knowledge; it links the repositories that carry that knowledge. It spends its own effort on the parts the linked repositories do not have: hooks that enforce the method, runnable measurement and test tools, the licence record, the hit contract and the editor bridges.

The source notes are in [docs/source/source-notes.md](source/source-notes.md). They are an English translation of a Turkish original that is not in this repository. [SOURCE-MAP.md](SOURCE-MAP.md) shows which section of the notes became which component. The full list of components is in [CATALOG.md](CATALOG.md), which a script generates.

## Three layers

| Layer | Contents | Where does it live? |
| --- | --- | --- |
| Our own plugins | The method, hooks, scripts, agents, bridges | Under `plugins/`, in this repository |
| Linked catalogs | `gamedev` and `threejs-skills` | In their own repositories. The marketplace points at them with a pinned commit. |
| Reference repositories | The servers the engine bridges rely on, generation tools, templates, asset sites | In the `references/registry.json` record |

## Why do we link instead of copying?

The repositories in the notes are already comprehensive. The `gamedev` plugin carries 83 skills for 12 engines, and `threejs-skills` carries 18 skills. Copying them here would have caused three problems. The content would have started to go stale the moment it was cut off from its source. Two different instructions on the same subject would have left Claude undecided. Someone else's work would have looked like this repository's content.

Linking has a cost too. Linked content is not under our control. For that reason every link is pinned with a full commit id and written to `references/registry.json` with its licence, its date and its known caveats.

## How were the repositories linked?

| Repository | Method | Reason |
| --- | --- | --- |
| gamedev-skills/awesome-gamedev-agent-skills | Marketplace entry, `github` source, pinned commit | The repository is already in the form of a Claude Code plugin. Upstream's own session-start hook was left out of the entry, because it runs in every session, even where there is no game project. |
| CloudAI-X/threejs-skills | Marketplace entry, `github` source, pinned commit | The repository has only a `skills/` directory. Claude Code recognises this layout on its own. In an isolated installation 18 skills were loaded. |
| Coding-Solo/godot-mcp | The `godot-bridge` plugin | An MCP server. The published npm version still carries a vulnerability that was fixed in the repository. For that reason the bridge does not start it with `npx`; it asks the user for the path of the file built from source. |
| Natfii/UnrealClaude | The `unreal-bridge` plugin | An Unreal editor plugin and a Node bridge attached to it. The plugin points at the user's own installation and carries none of its files. |
| CoplayDev/unity-mcp | The `unity-bridge` plugin | An existing MCP server for the Unity editor. The source notes do not name it; it was added at the owner's request. The plugin connects to the local server the user starts from the Unity window, and installs and starts nothing. |
| Donchitos/Claude-Code-Game-Studios | Reference only, the `studio-core:studio-roles` skill | Not a plugin but a project template that is cloned. Its skills and hooks are written relative to the project root and do not work in the plugin cache. |
| NVlabs/motionbricks, ACE-Music/ACE-Step-1.5 | Reference only, the `gen-media` plugin | Standalone tools that need a graphics card. The plugin installs neither of them; it explains their limits and how they are used. |
| Blender MCP servers | Reference only, the `blender-bridge` plugin | The notes give no repository name. There are two separate servers, and both use the same name and port. The user makes the choice. |

No git submodule was used. A submodule could have made everyone who installs the marketplace download the large repositories as well. The pinned commit in the marketplace entry gives the same traceability at a lower cost.

## Inside a plugin

```
plugins/<name>/
  .claude-plugin/plugin.json   name, version, settings (userConfig), the MCP server if there is one
  README.md                    what the plugin does and how to install and use it
  skills/<skill>/SKILL.md      the instructions; long detail goes under references/
  agents/<agent>.md            work that needs a separate context or restricted tools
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
| studio-core | UserPromptSubmit | Reminds Claude to turn a general request such as "make it realistic" into named techniques. | `prompt_coach` |
| studio-core | PreToolUse | Asks you before an edit or a package command that changes the version of an engine or a library. | `version_guard` |
| studio-core | PostToolUse | Notes, for the length of the session, the game files that were edited and the checks that were run. | none |
| studio-core | Stop | If game files changed, asks the final reply to say what was actually verified. | `evidence_gate` |
| render-pipeline | PostToolUse | In a game project, when a single edit contains the engine names of three or more visual layers that are not in the text it replaces, reminds Claude to split them. It does not count comment lines or lines that switch a layer off. | `layer_guard` |
| hit-feel | PostToolUse | In a game project, on an edit that writes the time scale or applies damage in a contact check that runs every frame, reminds Claude of the rule in question. | `feel_lint` |
| asset-pipeline | PreToolUse | Before `git commit`, asks you if there is a new asset with no record or with an incomplete record. | `license_gate` |
| asset-pipeline | PostToolUse | After a command that downloads or copies files, reports the assets that have no record. | `license_gate` |
| perf-budget | SessionStart | If there is a measurement log, reports the last measurement, its conditions and whether it met the budget. | none |

The Stop hook makes Claude continue at most once. Each group of edits is questioned only once, so the hook cannot put the session into a loop.

## Project records: the `game-records/` folder

The tools keep their records in the game project, in the `game-records/` folder. Commit these files together with the project. The licence checker does not count the files in this folder as assets.

| File | Contents | Written by |
| --- | --- | --- |
| `game-records/baseline.json` | The fixed test conditions: start position, camera, light, seed, route, resolution, device | `/studio-core:baseline` |
| `game-records/iterations.md` | One change per entry. `studio-core:one-variable-iteration` gives the format: what changed, what the player should notice, the check, the result, the decision | `/studio-core:fix-one-thing`, `/render-pipeline:add-layer`, `/hit-feel:add-juice`, `/game-audio:ab-compare` |
| `game-records/frames/` | Screenshots from before and after a change | `/studio-core:fix-one-thing`, `/render-pipeline:add-layer`, `/render-pipeline:grounding-check`, `/hit-feel:add-juice` |
| `game-records/perf-log.jsonl` | Frame-time and draw-call measurements, with their conditions | `perf-log.mjs` |
| `game-records/asset-ledger.json` | The source and licence of every asset | `/asset-pipeline:record-asset` |

## Runnable tools

All of them are Node scripts with no dependencies, and all of them have tests.

| Script | What does it do? |
| --- | --- |
| `studio-core/scripts/engine-detect.mjs` | Reads the engine and the installed version from the project files and the lock files. |
| `hit-feel/skills/hit-event-contract/kit/hit-kit.mjs` | The reference code of the hit contract: one swing, one damage; ownership of the time scale; the input buffer. |
| `game-audio/scripts/audio-measure.mjs` | Measures loudness, high-band energy and sudden level jumps with FFmpeg. |
| `asset-pipeline/scripts/asset-ledger.mjs` | Finds assets that have no record and records with missing licence information, and produces the credits list. |
| `perf-budget/scripts/perf-log.mjs` | Records a measurement. Refuses to compare two measurements whose device, resolution, route, seed or scene content differs. Judges the budget with a 3% tolerance. |
| `gen-media/scripts/gpu-preflight.mjs` | Reads the graphics card and its memory and compares them with the documented requirements of the two tools. |

## The language decision

Everything in this repository is English: skill, agent and code text, the READMEs and `docs/`. The linked catalogs are English, and Claude follows technical instructions more consistently in this language. Skill and agent descriptions carry no trigger phrases in a second language. Claude still answers the user in the user's own language.

Two things are kept on purpose. Input from people who type or measure in another locale is behaviour, not text: the vague-request patterns and the report patterns in the `studio-core` hooks also recognise Turkish wording, and `perf-log.mjs` reads decimal commas such as `16,7 16,6`. The author's name is spelt as the author writes it, in the manifests and the licence.

## What was tested?

This section describes the state on 28 December 2026.

The rename to claude-game-workshop and the translation of the repository into English ran after the two review rounds. After that pass these were run again, under the new names: the repository checks, the manifest validation, the isolated installation (with the description-token estimate in the README measured again) and the template self-test in a real browser. The workflow run and the two review rounds were not repeated, so the translated text has been through the repository's own checks only.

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
| The `unity-bridge` plugin, added after the rows above | Written from the pinned upstream commit, reviewed once against it (10 findings, all fixed), then `npm run check`, `claude plugin validate --strict` and an isolated installation | Installed with `studio-core`. 3 skills and 1 MCP server were recognised. The repository now holds 14 plugins and 72 skills. No Unity editor and no MCP for Unity server was started. |

## What was not tested?

- No skill, agent or hook was run in a real Claude Code session. The hooks passed unit tests that use the documented input format. Whether the skills are triggered by their descriptions was not observed.
- The fixes of the second round passed the tests and the linters, but they did not go through a third review.
- The engine code snippets were not run inside Godot, Unity or Unreal. Each one states the version it was written against and asks to be confirmed against the installed version.
- The MCP servers of the Godot and Unreal bridges were not started. The tool names were read from the source code.
- In the template, the failure and win paths were tested only by the self-test, that is, with synthetic input. Touch input was not tested at all.
- On a developer machine the tests ran only on Node 24. Node 18, 20 and 22 are covered by CI alone.

## Known limits

- The hooks and scripts need Node. Without Node a hook does not run, but the session goes on.
- The hooks read the records only from the `game-records/` folder in the folder where the session started. If the engine is in a subfolder, keep the `game-records/` folder in the session folder.
- The game-project test lives separately in four plugins, because plugins cannot take files from one another. Of those files, `scripts/sync-shared.mjs` syncs only `hook-io.mjs`.
- The linked catalogs stay at a pinned commit. To update them, `references/registry.json` and `.claude-plugin/marketplace.json` are changed together.
- `godot-bridge` and `unreal-bridge` cannot start the MCP server until the user gives the required path.
- The licence checker checks that a record exists and is complete. It cannot check that the record is correct.
- The version-information filter narrows the text that can enter the context from a project file. A value that passes the filter is still not treated as trusted.
