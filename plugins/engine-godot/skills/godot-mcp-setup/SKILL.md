---
name: godot-mcp-setup
description: >-
  Explains why godot-mcp is built from source instead of run from npm, lists the build steps for the
  user to run and shows where the resulting path is saved. Writes no file.
disable-model-invocation: true
---

# godot-mcp setup

This plugin starts godot-mcp from a `build/index.js` that the user built from source at a pinned
commit. After this skill the user knows why the npm package is not used, which commands to run, and
where the path goes. Claude runs none of the build commands unless the user asks for it.

Godot has to be installed on the same machine, and the bridge is built there, so this runs on the
user's computer. In a cloud thread of a Claude Code project it is not there: do the part that needs
none of it and hand the rest over (`studio-core:where-work-runs`).

Source notes: post 16 (00:08.6) and the tools-table row for Godot MCP.

Upstream facts: read from Coding-Solo/godot-mcp (MIT) at commit
`1209744fad78f3998f98c7394fd0f6ef50da5281` (2026-04-16) and from the npm registry on 2026-12-28.
Nothing was cloned, built or run.

## Why the npm package is not used

| Fact | Consequence |
| --- | --- |
| npm has one published version, `@coding-solo/godot-mcp` 0.1.1, published 2026-02-03. | It is what `npx @coding-solo/godot-mcp` runs. |
| The fix for arbitrary GDScript instantiation through `add_node` and `create_scene` (PR #99) was merged on 2026-04-16, at the pinned commit. | The published build predates the fix. |
| In the published build a node type such as `res://some_script.gd` is loaded as a script and its `_init()` runs. | A tool that looks like scene editing can execute a script file from the project. |
| The unscoped npm package `godot-mcp` is a different project. | Never suggest it. |

The upstream README's quick start is `claude mcp add godot -- npx @coding-solo/godot-mcp`. That line
starts the unpatched build. Building from source at the pinned commit is the only fix known today,
and it is narrow: it refuses a node type that is not a plain identifier, so a path no longer loads.
A node type equal to a `class_name` registered in the project is still looked up in the project's
global class list, loaded and instantiated, so that script's `_init()` still runs.

## Do this

1. Answer in the user's language. Say in two or three sentences why a build is needed, using the
   table above, and what the build leaves open (the paragraph above). Do not soften it and do not
   dramatise it.
2. State the prerequisites: Godot installed, Node.js 18 or later with npm, and git.
3. Give these commands for the user to run, in a folder outside the game project:

   ```bash
   git clone https://github.com/Coding-Solo/godot-mcp.git
   cd godot-mcp
   git checkout 1209744fad78f3998f98c7394fd0f6ef50da5281
   npm install
   npm run build
   ```

   Say what each does: clone the repository, switch to the reviewed commit, download the npm
   dependencies, compile to `build/index.js`. Add that an open upstream issue (#118) reports known
   CVEs in the `axios` and `@modelcontextprotocol/sdk` versions it depends on. Whether to proceed is
   the user's decision.
4. Do not run these commands yourself. If the user asks you to run them, repeat which commands
   download code and from where, and run only the ones they name.
5. Ask for the absolute path of `build/index.js` in the clone. That path is the value of
   `godot_mcp_entry`. Show the three ways to save it:
   - In a terminal: `claude plugin configure engine-godot@claude-game-workshop` shows the options and which are unset.
     With `--values-stdin` it saves a JSON object read from stdin, for example
     `{"godot_mcp_entry": "/abs/path/godot-mcp/build/index.js"}`.
   - In a session: open `/plugin`, choose engine-godot, and use its configure step.
   - At install time, in a terminal: `claude plugin marketplace add UmutKDev/claude-game-workshop`, then
     `claude plugin install engine-godot@claude-game-workshop --config godot_mcp_entry=/abs/path/godot-mcp/build/index.js`.
6. Set `godot_path` only when Godot is not on PATH and not in a standard location. The server looks
   at `GODOT_PATH` first, then `godot` on PATH, then the usual install folders for the operating
   system. When it finds nothing it falls back to a default path without an error, so step 8 matters.
7. Tell the user to run `/reload-plugins` or start a new session. The tools then appear as
   `mcp__plugin_engine-godot_godot__<tool>`.
8. Once the tools are listed, call `get_godot_version` and show the result to the user.
9. If the user added godot-mcp by hand earlier, ask them to remove that entry from their MCP
   configuration. It runs the npm build, and the same tools would be listed twice.

## Verify

| Check | Expected |
| --- | --- |
| `git -C <clone> rev-parse HEAD` | `1209744fad78f3998f98c7394fd0f6ef50da5281` |
| The file given as `godot_mcp_entry` | exists and ends in `build/index.js` |
| `grep -c validateClassName <clone>/build/index.js` | more than 0. The published 0.1.1 build has 0. The expectation for a source build is inferred, not observed. |
| Tools after reload | 14 tools under `mcp__plugin_engine-godot_godot__` |
| `get_godot_version` | the Godot version the user expects for this project |

Report which of these were run, by whom, and which were not. A build you did not see finish is not
a finished build.

## Common mistakes

- Suggesting `npx @coding-solo/godot-mcp` because the upstream README does.
- Skipping the `git checkout`. Commits after the pinned one were not read.
- Pointing `godot_mcp_entry` at the clone folder or at `src/index.ts` instead of `build/index.js`.
- Cloning into the game project. Keep the tool outside the game's tree so it is not committed with it.
- Treating the build as a general safety guarantee. It closes one hole: path-like node types.
  `add_node` and `create_scene` still instantiate a project script whose `class_name` is passed as
  the node type, and `run_project` executes the project's own scripts by design.
- Installing Node, Godot or the server for the user without being asked.
