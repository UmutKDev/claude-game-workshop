# engine-godot

The home of everything about Godot in this marketplace. It connects Claude Code to the Godot editor
through [godot-mcp](https://github.com/Coding-Solo/godot-mcp), started from a copy that you build
from source, and adds a run-and-fix loop. It also holds the Godot side of each discipline: the hit
contract, frame capture, the switches of the visual layers and cutscenes. It ships no server code.

## What it holds

| Part | Where |
| --- | --- |
| Editor bridge (MCP) | the `godot` server, configured in `plugin.json` |
| Editor loop | `godot-run-fix-loop` |
| Godot side of `hit-feel` | `godot-hit-signals`, with the hitbox script |
| Godot side of `perf-budget` | `godot-frame-capture`, with the frame probe script |
| Godot side of `render-pipeline` | `godot-layer-switches`; `references/camera.md` of `godot-run-fix-loop` for cameras, read and not run |
| Godot side of `cutscenes` | `references/cutscene.md` of `godot-run-fix-loop`, with a scene player and a skip test in GDScript |
| Godot side of `game-interface` | `references/interface.md` of `godot-run-fix-loop`: what breaks menus, settings, pause and HUD in 4.8, read in the source and not run |
| Talk and quests in Godot | `references/talk.md` of `godot-run-fix-loop`: the talk key, pause and letters, Dialogue Manager 4.3.0 and QuestSystem 2.0.3, read in the source and not run |
| Godot side of `game-genres` | `references/voxels.md` of `godot-run-fix-loop`: games made of cubes, read in the documentation and not run |
| Godot side of `character-motion` | `references/animation.md` of `godot-run-fix-loop`: figures that move, read in the source of 4.8 and not run |

None of the discipline plugins is needed for these skills. When one is installed, the skill loads
its engine-neutral method; when it is not, the skill names it as a suggestion and continues.

## Why you build the server yourself

The package on npm, `@coding-solo/godot-mcp` 0.1.1, was published on 2026-02-03. The fix for
arbitrary GDScript instantiation through the `add_node` and `create_scene` tools (upstream PR #99)
was merged on 2026-04-16. The published build predates it: a node type such as `res://some_script.gd`
is loaded as a script and its `_init()` runs. This plugin therefore never starts the server with
`npx`. It starts `node` on the `build/index.js` you give it. The source build refuses path-like node
types and nothing more. What it leaves open is listed under "Things to know before use".

## Setup

Build first, then install, because the install asks for the path.

```bash
git clone https://github.com/Coding-Solo/godot-mcp.git
cd godot-mcp
git checkout 1209744fad78f3998f98c7394fd0f6ef50da5281
npm install
npm run build
```

Then install the plugin and give the absolute path of `build/index.js` when asked:

```
/plugin install engine-godot --marketplace UmutKDev/claude-game-workshop
```

From a terminal: `claude plugin marketplace add UmutKDev/claude-game-workshop`, then
`claude plugin install engine-godot@claude-game-workshop --config godot_mcp_entry=/abs/path/godot-mcp/build/index.js`.
To change it later, pipe a JSON object to `claude plugin configure engine-godot@claude-game-workshop --values-stdin`
(without the flag the command only lists the options), or use the configure step under `/plugin`.
After the install, `/engine-godot:godot-mcp-setup` repeats these steps with reasons and checks.

Installing this plugin installs `studio-core` too. Every skill here starts from
`studio-core:engine-version-check`, and the run-and-fix loop logs its fixes in the format
`studio-core` gives.

## What it needs installed

- Godot. The server source targets the Godot 4 API; the two UID tools need Godot 4.4 or later.
  Upstream publishes no supported-version list, and Godot 3 support is unverified.
- Node.js 18 or later with npm, and git, for the build.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `godot-mcp-setup` | you (`/engine-godot:godot-mcp-setup`) | Explains the vulnerability, lists the build steps for you to run, shows where the path goes. |
| `godot-run-fix-loop` | Claude or you | Runs the project, reads the debug output, makes one fix, runs the same scene again, stops the project. Its `references/language-server.md` says how to add a language server for GDScript errors after an edit. |
| `godot-hit-signals` | Claude or you | The Godot form of the hit contract, with the hitbox script: a hitbox that monitors only during active frames, a per-swing set of hit targets, one signal with the hit data. |
| `godot-frame-capture` | Claude or you | Captures frame times and draw calls with a GDScript probe that skips a warm-up and writes one millisecond value per line. |
| `godot-layer-switches` | Claude or you | Where the on and off switch of each visual layer lives in Godot 4, for the off and on capture of the same frame. Its pages say how about 75 graphics techniques are built in Godot 4, read in documentation and source and not run. |

The three discipline skills were written against Godot 4 and were not run in an editor; each tells
the reader to confirm its names against the installed version. They point to
`hit-feel:hit-event-contract`, `perf-budget:benchmark-route` and
`render-pipeline:staged-scene-build` for the engine-neutral method, and to the Godot skills of the
linked `gamedev` plugin for engine detail, when those plugins are installed. Agents: none. Hooks:
none.

## Settings

| Option | Type | Required | Meaning |
| --- | --- | --- | --- |
| `godot_mcp_entry` | file | yes | `build/index.js` of godot-mcp, built at commit `1209744fad78f3998f98c7394fd0f6ef50da5281`. |
| `godot_path` | file | no | The Godot executable, when it is not on PATH and not in a standard install location. |

## MCP server

One server, `godot`, started as `node <godot_mcp_entry>` with `GODOT_PATH` set from `godot_path`. Its
14 tools appear as `mcp__plugin_engine-godot_godot__<tool>`: `launch_editor`, `run_project`,
`get_debug_output`, `stop_project`, `get_godot_version`, `list_projects`, `get_project_info`,
`create_scene`, `add_node`, `load_sprite`, `export_mesh_library`, `save_scene`, `get_uid`,
`update_project_uids`. The list was read from the source at the pinned commit, not from a running server.

## Things to know before use

- `run_project` executes the project's own scripts. That is its purpose. Run only projects you trust.
- `add_node` and `create_scene` can still run a project script in the source build: a node type equal
  to a `class_name` the project registers is loaded and instantiated, so its `_init()` runs. Pass
  built-in class names, and use these tools only on projects you trust.
- The server keeps a run's output only while the game runs. After a crash or a closed game window,
  `get_debug_output` answers `No active Godot process.`; run the project from a terminal instead.
- `launch_editor` opens the Godot editor on your screen.
- None of the tools captures the screen. Claude sees errors and prints, not how the game looks.
- Open upstream issues: #118 reports known CVEs in the `axios` and `@modelcontextprotocol/sdk`
  versions godot-mcp depends on; #119 asks whether the project is still active (last commit read:
  2026-04-16).
- No network call was found in the server source. This plugin declares no network hosts.

## What it deliberately does not do

- It does not download, build or install godot-mcp, Godot or Node for you.
- It does not use `npx`, and it does not vendor godot-mcp.
- It does not upgrade the project's Godot version. A version difference is not a reason to upgrade.
- It does not replace the Godot skills of the linked `gamedev` plugin; it points to them.
- It does not hold engine-neutral rules. The hit contract itself, the benchmark route and its log,
  and the order of visual layers stay in `hit-feel`, `perf-budget` and `render-pipeline`.

## Not verified

- How Claude Code renders `${user_config.godot_path}` when the optional value is left empty. The
  server source logs an invalid `GODOT_PATH` and falls back to auto-detection. This was not run.
- What happens when the plugin is installed without a value for the required `godot_mcp_entry`.
- Nothing here was built or started. The GDScript in `godot-hit-signals`, `godot-frame-capture` and the
  two cutscene scripts was not run in an editor.

## Other plugins you may prefer

A fact from outside the source document: the official marketplace `claude-plugins-official` lists an
Epic Games plugin for Unreal (`unreal-engine-skills-for-claude-code`) and a Unity Technologies plugin
(`unity`). It listed no Godot plugin on 2026-12-29. For Unreal or Unity you may prefer those.

## Upstream

godot-mcp by Coding-Solo, MIT licence, https://github.com/Coding-Solo/godot-mcp, read at commit
`1209744fad78f3998f98c7394fd0f6ef50da5281`. Source document basis: post 16 (00:08.6).
