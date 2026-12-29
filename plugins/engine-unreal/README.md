# engine-unreal

The home of everything about Unreal Engine in this marketplace. It connects Claude Code to the
Unreal Editor through the MCP bridge of [UnrealClaude](https://github.com/Natfii/UnrealClaude),
started from the copy you built and installed in your own project, and adds a one-change editor
loop. It also holds the Unreal side of each discipline: the hit contract, frame capture and the
switches of the visual layers. It ships none of UnrealClaude.

## What it holds

| Part | Where |
| --- | --- |
| Editor bridge (MCP) | the `unrealclaude` server, configured in `plugin.json` |
| Editor loop | `unreal-editor-loop` |
| Unreal side of `hit-feel` | `unreal-hit-overlaps`, with the weapon component and the hit point and normal |
| Unreal side of `perf-budget` | `unreal-frame-capture` |
| Unreal side of `render-pipeline` | `unreal-layer-switches` |

None of the discipline plugins is needed for these skills. When one is installed, the skill loads
its engine-neutral method; when it is not, the skill names it as a suggestion and continues.

## Attribution and disclosure

This plugin uses **UE5 MCP Server** as its MCP bridge to the Unreal Editor.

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

This plugin only points at your own installed copy. No file of UnrealClaude or of the bridge is
included here, copied here or downloaded by this plugin.

## Engine version

UnrealClaude's `.uplugin` declares `"EngineVersion": "5.7.0"` and its README says to be on Unreal
Engine 5.7. Upstream claims no other version. Check `EngineAssociation` in your `.uproject` before
building anything. If your project is on another version, that is not a reason to change the
project's engine.

## Setup

Build and install UnrealClaude first, because the install of this plugin asks for its folder. You
run every command; upstream's README says the plugin must be built from source. It needs Unreal
Engine 5.7 with what that needs to compile C++ on your platform (Win64, Linux or Mac), Node.js 18 or
later with npm, and git.

```bash
# 1. Clone with the submodule. Shallow: the repository reports about 380 MB, mostly old binaries in its history.
git clone --depth 1 --recurse-submodules --shallow-submodules https://github.com/Natfii/UnrealClaude.git
# 2. Build from the engine folder. RunUAT.bat on Windows; the target platform is Win64, Linux or Mac.
Engine/Build/BatchFiles/RunUAT.sh BuildPlugin -Plugin="/path/to/UnrealClaude/UnrealClaude/UnrealClaude.uplugin" -Package="/output/path" -TargetPlatforms=Linux
# 3. Copy the output to <Project>/Plugins/UnrealClaude/, then install the bridge's dependencies there.
cd <Project>/Plugins/UnrealClaude/Resources/mcp-bridge
npm install
```

Then install this plugin and give the absolute path of `<Project>/Plugins/UnrealClaude` when asked:

```
/plugin install engine-unreal --marketplace UmutKDev/claude-game-workshop
```

After the install, `/engine-unreal:unrealclaude-setup` repeats these steps with the reasons and the
checks. The editor must be running for the tools to appear; with the editor closed the bridge lists
`unreal_status` only. Installing this plugin installs `studio-core` too: every skill here starts
from `studio-core:engine-version-check`, and the editor loop logs its changes in the format
`studio-core` gives.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `unrealclaude-setup` | you (`/engine-unreal:unrealclaude-setup`) | Checks the engine version against the `.uproject`, states the security and licence facts, lists the build and install steps for you to run. |
| `unreal-editor-loop` | Claude or you | Checks `unreal_status`, then makes one editor change at a time with a viewport capture before and after and a read of the output log. Its `references/language-server.md` says how to add a language server for C++ errors after an edit. |
| `unreal-hit-overlaps` | Claude or you | The Unreal form of the hit contract, with the weapon component: begin-overlap with a per-swing set of hit actors, one delegate, effects spawned at the hit point along the hit normal. |
| `unreal-frame-capture` | Claude or you | Captures frame times and draw calls with console commands only: `stat unit`, `stat scenerendering` and the CSV profiler. |
| `unreal-layer-switches` | Claude or you | Where the on and off switch of each visual layer lives in Unreal Engine 5, for the off and on capture of the same frame. |

The three discipline skills were written against Unreal Engine 5 and were not compiled or run; each
tells the reader to confirm its names against the engine version in the `.uproject`. They point to
`hit-feel:hit-event-contract`, `perf-budget:benchmark-route` and
`render-pipeline:staged-scene-build` for the engine-neutral method, and to the Unreal skills of the
linked `gamedev` plugin for engine detail, when those plugins are installed. Agents: none. Hooks:
none.

## Settings

| Option | Type | Required | Meaning |
| --- | --- | --- | --- |
| `unrealclaude_dir` | directory | yes | `<Project>/Plugins/UnrealClaude`, the built copy inside your project. |
| `unreal_mcp_url` | string | no, default `http://localhost:3000` | Address of the HTTP server UnrealClaude runs inside the editor. |

## MCP server

One server, `unrealclaude`, started as `node <unrealclaude_dir>/Resources/mcp-bridge/index.js` with
`UNREAL_MCP_URL` set from `unreal_mcp_url`. Its tools appear as
`mcp__plugin_engine-unreal_unrealclaude__<tool>`. Sixteen are listed when the editor runs; the
`unreal-editor-loop` skill names them by group. The list was read from the source at the pinned
commit, not from a running editor. The plugin declares one network host, `localhost`.

## Security facts

- UnrealClaude's in-editor chat panel starts Claude with permission prompts skipped by default. This
  plugin does not use that panel. Working from your Claude Code session keeps your prompts.
- The HTTP server inside the editor has no auth token. Any local process can call its tools. Its
  bind address was not confirmed.
- `execute_script` and `run_console_command` are hidden from the tool list but can be called by
  name, and they run arbitrary code. Script execution goes through a dialog in the editor that
  denies by default, unless "Auto-approve script execution" is on. Leave it off.
- Port 3000 is the default and is also used by common web dev servers.
- Upstream's README says Blueprint editing still has bugs and should not be relied on fully.

## What it deliberately does not do

- It does not clone, build or install UnrealClaude, and it does not run `npm install` for you.
- It does not vendor the bridge, and it does not propose an engine upgrade to match the bridge.
- It does not call the hidden script tools unless you ask for that exact action. The console
  commands of `unreal-frame-capture` are yours to type.
- It does not replace the Unreal skills of the linked `gamedev` plugin; it points to them.
- It does not hold engine-neutral rules. The hit contract itself, the benchmark route and its log,
  and the order of visual layers stay in `hit-feel`, `perf-budget` and `render-pipeline`.

## Not verified, and another plugin you may prefer

Nothing here was built or started. The C++ in `unreal-hit-overlaps` was not compiled, and the
console commands and column names in `unreal-frame-capture` were not run in an editor. Source
document basis: post 16 (00:16.8) and the version-mismatch paragraph.

A fact from outside the source document: the official marketplace `claude-plugins-official` lists a
plugin by Epic Games, `unreal-engine-skills-for-claude-code`, which controls the Unreal Editor over
MCP. You may prefer it to this community bridge. Its engine version support was not checked here.
