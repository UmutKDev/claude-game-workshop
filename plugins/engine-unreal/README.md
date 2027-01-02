# engine-unreal

The home of everything about Unreal Engine in this marketplace: a one-change editor loop over MCP, and
the Unreal side of each discipline, which is the hit contract, frame capture, the switches of the visual layers
and cutscenes, and physics that a script can try without a window.

| Your engine | The way to the editor | What you do |
| --- | --- | --- |
| 5.9 | the MCP server that the editor carries itself | open the project, run one console command, approve the server: [epic-mcp.md](skills/unreal-editor-loop/references/epic-mcp.md) |
| 5.8 (read, not run) | the same | before that, switch on two plugins of the editor and start the server, as the same page says |
| 5.7 | the bridge of [UnrealClaude](https://github.com/Natfii/UnrealClaude) | build and install it as described below. This plugin ships none of it |
| 5.6 and older | none that anybody claims works | nothing. The skills work without it, and the user does the editor's part |

Install it. For 5.7 build UnrealClaude first, the dialog asks for its folder:

```
/plugin install engine-unreal --marketplace UmutKDev/claude-game-workshop
```

For every other version install from a terminal: the dialog does not accept an empty folder, and there is none to give. The
note that a required option is not set is expected.

```bash
claude plugin marketplace add UmutKDev/claude-game-workshop
claude plugin install engine-unreal@claude-game-workshop
```

Either way `studio-core` comes with it: every skill here starts from `studio-core:engine-version-check`.

## What it holds

| Part | Where |
| --- | --- |
| Editor bridge (MCP) | the `unrealclaude` server, configured in `plugin.json` |
| Editor loop | `unreal-editor-loop` |
| Physics | `unreal-physics`: the same behaviour at every frame rate, fast balls, crates, restart, the settings that nothing reads, and `kit/physics_trial.py`, which ran in 5.9.0 on macOS |
| Unreal side of `hit-feel` | `unreal-hit-overlaps`, with the weapon component and the hit point and normal |
| Unreal side of `perf-budget` | `unreal-frame-capture` |
| Unreal side of `render-pipeline` | `unreal-layer-switches`; `references/camera.md` of `unreal-editor-loop` for cameras. What ran is marked |
| Unreal side of `cutscenes` | `references/cutscene.md` of `unreal-editor-loop`, with three scripts that ran in 5.9.0 |
| Unreal side of `game-interface` | `references/interface.md` of `unreal-editor-loop`: UMG and Common UI, widgets built by Claude, selection, pause, settings in 5.9; ten of its statements were tried in the engine, the page says which |
| Talk and quests in Unreal | `references/talk.md` of `unreal-editor-loop`: what 5.9.0 brings for them, the talk key, two plugins, read and not run |
| Unreal side of `game-genres` | `references/voxels.md` of `unreal-editor-loop`: games made of cubes, with a fault of 5.9.0 that lets players fall through drawn ground, and its cure. What ran is marked |
| Unreal side of `character-motion` | `references/animation.md` of `unreal-editor-loop`: figures that move, read in the source of 5.9.0 and not run |

None of the discipline plugins is needed for these skills. When one is installed, the skill loads
its engine-neutral method; when it is not, the skill names it as a suggestion and continues.

## Attribution and disclosure

This plugin uses **UE5 MCP Server** as its MCP bridge to the Unreal Editor 5.7.

- Project: UE5 MCP Server
- Link: https://github.com/Natfii/unrealclaude-mcp-bridge
- Author: Natali Caggiano (Natfii)

The bridge's licence is titled "MIT License with Attribution Requirement". It requires any project,
product or derivative work that uses the software to include clear and visible attribution, and it
requires that use as part of another MCP server, AI integration or similar tool be disclosed in the
project's documentation. This section is both. If a project of yours uses the bridge, read its
LICENSE file to see what these terms require of you. The bridge was read as the submodule
Natfii/ue5-mcp-bridge at commit `e7c96c617143f43070d47e41d3783a449d2519a4`. The UnrealClaude editor
plugin itself is MIT, copyright Natali Caggiano, read at commit
`1f978379f0ff9d3af2b3e4032131cc003fa04dcb` (v1.5.1).

This plugin only points at your own installed copy. It includes, copies and downloads no file of either.

## Setup for 5.7

UnrealClaude's `.uplugin` declares `"EngineVersion": "5.7.0"`, and upstream claims no other version. Check
`EngineAssociation` in your `.uproject` first; another version is not a reason to change the project's engine.

You run every command. The plugin must be built from source. That needs Unreal Engine 5.7 with what it needs to
compile C++ on your platform (Win64, Linux or Mac), Node.js 18 or later with npm, and git.

```bash
# 1. Clone with the submodule. Shallow: the repository reports about 380 MB, mostly old binaries in its history.
git clone --depth 1 --recurse-submodules --shallow-submodules https://github.com/Natfii/UnrealClaude.git
# 2. Build from the engine folder. RunUAT.bat on Windows; the target platform is Win64, Linux or Mac.
Engine/Build/BatchFiles/RunUAT.sh BuildPlugin -Plugin="/path/to/UnrealClaude/UnrealClaude/UnrealClaude.uplugin" -Package="/output/path" -TargetPlatforms=Linux
# 3. Copy the output to <Project>/Plugins/UnrealClaude/, then install the bridge's dependencies there.
cd <Project>/Plugins/UnrealClaude/Resources/mcp-bridge
npm install
```

Then install this plugin and give the absolute path of `<Project>/Plugins/UnrealClaude` when asked. After the install,
`/engine-unreal:unrealclaude-setup` repeats these steps with the reasons and the checks. The editor must be running for the tools to
appear; with the editor closed the bridge lists `unreal_status` only.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `unrealclaude-setup` | you (`/engine-unreal:unrealclaude-setup`) | Checks the engine version against the `.uproject`, states the security and licence facts, lists the build and install steps for you to run. |
| `unreal-editor-loop` | Claude or you | Takes the editor's own server or UnrealClaude, then makes one editor change at a time with a viewport capture before and after and a read of the output log. Its `references/language-server.md` says how to add a language server for C++ errors after an edit, `references/epic-mcp.md` describes the editor's own server, and `references/cutscene.md` how a cutscene is built, left and tried. |
| `unreal-hit-overlaps` | Claude or you | The Unreal form of the hit contract, with the weapon component: begin-overlap with a per-swing set of hit actors, one delegate, effects spawned at the hit point along the hit normal. |
| `unreal-frame-capture` | Claude or you | Captures frame times and draw calls with console commands only: `stat unit`, `stat scenerendering` and the CSV profiler. |
| `unreal-layer-switches` | Claude or you | Where the on and off switch of each visual layer lives in Unreal Engine 5, for the off and on capture of the same frame. Its pages say how about 75 graphics techniques are built in Unreal Engine 5, read in documentation and source and not run. |

The three discipline skills were written against Unreal Engine 5 and were not compiled or run; each tells the reader to
confirm its names against the engine version. They point to `hit-feel:hit-event-contract`, `perf-budget:benchmark-route` and
`render-pipeline:staged-scene-build` for the engine-neutral method, and to the Unreal skills of the linked `gamedev` plugin for
engine detail, when those plugins are installed. Agents: none. Hooks: none.

## Settings

| Option | Type | Required | Meaning |
| --- | --- | --- | --- |
| `unrealclaude_dir` | directory | for UnrealClaude | `<Project>/Plugins/UnrealClaude`, the built copy inside your project. Left empty, no bridge is started, `claude plugin install` says that a required option is not set, and everything else works. |
| `unreal_mcp_url` | string | no, default `http://localhost:3000` | Address of the HTTP server UnrealClaude runs inside the editor. |

## MCP server

One server, `unrealclaude`, started as `node <unrealclaude_dir>/Resources/mcp-bridge/index.js` with
`UNREAL_MCP_URL` set from `unreal_mcp_url`. Its tools appear as
`mcp__plugin_engine-unreal_unrealclaude__<tool>`. Sixteen are listed when the editor runs; the
`unreal-editor-loop` skill names them by group. The list was read from the source at the pinned
commit, not from a running editor. The plugin declares one network host, `localhost`.

## Security facts

Of UnrealClaude; those of the editor's own server stand in `epic-mcp.md`.

- Its in-editor chat panel starts Claude with permission prompts skipped by default. This plugin does not use that panel.
- The HTTP server inside the editor has no auth token. Any local process can call its tools. Its bind address was not confirmed.
- `execute_script` and `run_console_command` are hidden from the tool list but can be called by name, and they run arbitrary
  code. A dialog in the editor denies scripts by default, unless "Auto-approve script execution" is on. Leave it off.
- Port 3000 is the default and is also used by common web dev servers.
- Upstream's README says Blueprint editing still has bugs and should not be relied on fully.

## What it deliberately does not do

- It does not clone, build or install UnrealClaude, and it does not run `npm install` for you.
- It does not propose an engine upgrade to match the bridge.
- It does not call the hidden script tools unless you ask for that exact action. The console
  commands of `unreal-frame-capture` are yours to type.
- It does not replace the Unreal skills of the linked `gamedev` plugin; it points to them.
- It does not hold engine-neutral rules. Those stay in `hit-feel`, `perf-budget`, `render-pipeline` and `cutscenes`.

## What was run, and what was not

On 2026-12-31 the editor of Unreal 5.9.0 was driven through its own server on one Mac, without a window: the facts in `epic-mcp.md` and
`cutscene.md` come from that unless they say "read", and the three scripts ran there. For `camera.md` the stock spring arm was run at a wall and at three frame rates, and its C++ was compiled and run at the same wall. UnrealClaude was not built or started. The C++ in `unreal-hit-overlaps` was not compiled, and the
console commands and column names in `unreal-frame-capture` were not run in an editor. Source
document basis: post 16 (00:16.8) and the version-mismatch paragraph.
