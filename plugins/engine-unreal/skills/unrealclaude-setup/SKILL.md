---
name: unrealclaude-setup
description: >-
  For Unreal 5.7: states the security and licence facts of UnrealClaude and lists the build and install
  steps for the user to run. For 5.8 and later it points to the editor's own server. Writes no file.
disable-model-invocation: true
---

# UnrealClaude setup

The project's engine version is compared with the version UnrealClaude declares before anything is
built. The user then gets the security and licence facts, the steps for their platform and the
place to put the path. Every command here is for the user to run.

Unreal Engine has to be installed on the same machine, and the plugin is built there, so this runs on
the user's computer. In a cloud thread of a Claude Code project it is not there: do the part that
needs none of it and hand the rest over (`studio-core:where-work-runs`).

Source notes: post 16 (00:16.8), the tools-table row for UnrealClaude, and the version-mismatch
paragraph.

Upstream facts: read on 2026-12-28 from Natfii/UnrealClaude at commit
`1f978379f0ff9d3af2b3e4032131cc003fa04dcb` (plugin v1.5.1, MIT) and from its bridge submodule
Natfii/ue5-mcp-bridge at `e7c96c617143f43070d47e41d3783a449d2519a4` ("MIT License with Attribution
Requirement"). Nothing was cloned, built or run.

## What the user is installing

- A C++ Unreal Editor plugin. It docks a chat panel and runs an HTTP server inside the editor,
  on port 3000 by default.
- A Node bridge in `Resources/mcp-bridge`. It is the MCP server Claude Code talks to, and it
  forwards tool calls to that HTTP server.

This plugin ships neither. It starts the bridge from the user's own installed copy.

The bridge's licence is not plain MIT. It requires any project, product or derivative work that
uses the bridge to include clear and visible attribution (project "UE5 MCP Server", link
`https://github.com/Natfii/unrealclaude-mcp-bridge`, author Natali Caggiano (Natfii)), and it
requires that use as part of another MCP server, AI integration or similar tool be disclosed in the
project's documentation. These are requirements, not requests. Tell the user, and point them to
the bridge's LICENSE file for what the terms require of their own project. Do not interpret it
for them.

## Do this

1. Answer in the user's language. Read `EngineAssociation` from the project's `*.uproject`
   (`studio-core:engine-version-check`). UnrealClaude's `.uplugin` declares `"EngineVersion": "5.7.0"`
   and its README says to be on Unreal Engine 5.7. Upstream claims no other version.
   - 5.7: continue.
   - 5.8 or later: stop. The editor carries an MCP server of its own, and nothing has to be built. Show the
     user the steps in `${CLAUDE_PLUGIN_ROOT}/skills/unreal-editor-loop/references/epic-mcp.md`. `unrealclaude_dir` stays empty.
   - Older than 5.7: stop and say so. Do not propose changing the project's engine. A version
     difference is not a reason to upgrade. The user can skip the bridge, or try the build against
     their version knowing nobody claims it works.
   - Not a version number (a source-built engine uses an identifier): ask which version it is.
2. State the requirements: Unreal Engine with its `RunUAT` script and whatever that platform needs
   to compile C++, Node.js 18 or later with npm, git. Platforms upstream lists: Win64, Linux, Mac
   (its README says Apple Silicon). The engine plugin `EnhancedInput` is required.
3. State the security facts from the table below and the bridge's licence requirements from the
   section above. Ask whether to continue.
4. Give the clone command. It is shallow because the repository reports about 380 MB, most of it
   old Windows binaries in history; the current tree is about 1.4 MB.

   ```bash
   git clone --depth 1 --recurse-submodules --shallow-submodules https://github.com/Natfii/UnrealClaude.git
   ```

   A shallow clone takes the newest commit. If `git rev-parse HEAD` differs from the commit above,
   re-read `UnrealClaude/UnrealClaude.uplugin` in the clone; the facts here may be out of date.
5. Give the build line for the user's platform, run from the engine folder. Upstream's README says
   the plugin must be built from source for the platform and engine version.

   ```
   Engine\Build\BatchFiles\RunUAT.bat BuildPlugin -Plugin="PATH\TO\UnrealClaude\UnrealClaude\UnrealClaude.uplugin" -Package="OUTPUT\PATH" -TargetPlatforms=Win64
   Engine/Build/BatchFiles/RunUAT.sh BuildPlugin -Plugin="/path/to/UnrealClaude/UnrealClaude/UnrealClaude.uplugin" -Package="/output/path" -TargetPlatforms=Linux
   Engine/Build/BatchFiles/RunUAT.sh BuildPlugin -Plugin="/path/to/UnrealClaude/UnrealClaude/UnrealClaude.uplugin" -Package="/output/path" -TargetPlatforms=Mac
   ```

6. The user copies the output to `<Project>/Plugins/UnrealClaude/`, then installs the bridge's
   dependencies:

   ```bash
   cd <Project>/Plugins/UnrealClaude/Resources/mcp-bridge
   npm install
   ```

7. The user opens the project in the editor. The panel is under Tools, "Claude Assistant". With the
   editor open, `curl http://localhost:3000/mcp/status` is upstream's health check.
8. The value of `unrealclaude_dir` is the absolute path of `<Project>/Plugins/UnrealClaude`. Save it
   in a terminal with `claude plugin configure engine-unreal@claude-game-workshop --values-stdin` and a JSON object on
   stdin (without the flag the command only lists the options), or in a session through `/plugin`
   (choose engine-unreal, then its configure step). Leave `unreal_mcp_url` at its default unless
   the editor listens somewhere other than port 3000.
9. The user runs `/reload-plugins` or starts a new session. Tools appear as
   `mcp__plugin_engine-unreal_unrealclaude__<tool>`. With the editor closed only `unreal_status` is
   listed.

## Security facts to state

| Read in the source at the pinned commits | Tell the user |
| --- | --- |
| The in-editor chat panel starts Claude with permission prompts skipped by default, with Read, Write, Edit, Grep, Glob and Bash allowed. | Work from this Claude Code session, which keeps its prompts. Use the panel only knowing this. |
| The editor's HTTP server has no auth token. Any local process can call its tools. Its bind address was not confirmed; the code only logs `localhost`. | Run it only on a machine and network you trust. |
| `execute_script` and `run_console_command` are hidden from the tool list but callable by exact name. The console command can reach the Python interpreter. Script execution goes through a dialog that denies by default, unless "Auto-approve script execution" is on; that setting is off by default. | Leave auto-approve off. Claude calls neither tool unless you ask for that exact action. |
| Port 3000 is the default, and common web dev servers use it too. | Stop any other server on 3000 before starting the editor. |
| Upstream's README says Blueprint editing still has bugs and should not be relied on fully. | Check every Blueprint edit after it is made. |

## Verify

| Check | Expected |
| --- | --- |
| `EngineAssociation` in the `.uproject` | read, and compared with 5.7 in the reply |
| The bridge's attribution and disclosure requirements | stated to the user as requirements |
| `<unrealclaude_dir>/Resources/mcp-bridge/index.js` | exists, with `node_modules` beside it |
| `curl http://localhost:3000/mcp/status`, editor open | an answer from UnrealClaude. An answer from another program means a port collision. |
| Tool list, editor closed | `unreal_status` only |
| Tool list, editor open | 16 tools, and `unreal_status` reports a connection |

Report which checks were run, by whom, and which were not. If `index.js` is missing, say that either
the clone was made without submodules or the packaging step did not carry the folder. Do not guess
which.

## Common mistakes

- Building first and reading the engine version afterwards.
- Proposing an engine upgrade so that the bridge fits.
- A full clone, which downloads the old binaries in the repository's history.
- A clone without `--recurse-submodules`, which leaves the bridge folder empty.
- Pointing `unrealclaude_dir` at the clone or at `Resources/mcp-bridge` instead of the built copy in
  the project's `Plugins` folder.
- Skipping `npm install` in the bridge folder.
- Starting Claude Code inside the installed plugin folder. UnrealClaude's own `.mcp.json`, when it
  is present there, registers the same bridge a second time.
- Presenting a release zip as the documented path. The releases page carries Windows zips, but the
  README says to build from source, and the zips were not read.
