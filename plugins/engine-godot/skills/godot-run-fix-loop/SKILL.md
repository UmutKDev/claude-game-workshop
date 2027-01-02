---
name: godot-run-fix-loop
description: >-
  Runs a Godot project through the godot-mcp tools, reads the debug output, makes one fix and runs
  the same scene again. Use when a Godot project crashes or logs errors on start, a scene will not
  load, or a change needs a check in the real engine. Not for double damage or missing hit feedback
  (godot-hit-signals).
---

# Godot run-and-fix loop

Each pass runs the same scene, reads what the engine printed, and changes one thing. The loop ends
with the project stopped and a report that separates what was run from what was not. The server
keeps a run's output only while the game process is alive, so a game that has exited is read from a
terminal instead.

Godot and its bridge are on the user's computer, so this runs there. A cloud thread of a Claude Code
project can run Godot from a terminal with `--headless` when its environment installed the project's
version; what has to be seen is handed over (`studio-core:where-work-runs`). A cutscene is built and tried by
`${CLAUDE_SKILL_DIR}/references/cutscene.md`. A world or things made of cubes: `${CLAUDE_SKILL_DIR}/references/voxels.md`.
A camera: `${CLAUDE_SKILL_DIR}/references/camera.md`.
Figures that move, feet that slide, clips and trees: `${CLAUDE_SKILL_DIR}/references/animation.md`.
Menus, settings, pause and HUD: `${CLAUDE_SKILL_DIR}/references/interface.md`. Talk and quests: `${CLAUDE_SKILL_DIR}/references/talk.md`.

Source notes: post 16 (00:08.6), post 02 (00:10), and the tools-table row for Godot MCP.

## Tools

The tools appear as `mcp__plugin_engine-godot_godot__<tool>`. Every project tool takes `projectPath`,
the folder that holds `project.godot`. Read the other parameters from the live tool schema. The
names and the behaviour below are from the server source at the pinned commit, not from a running
server.

| Tool | What the server says it does | Rule here |
| --- | --- | --- |
| `get_godot_version` | (name only) | Call it first. |
| `list_projects` | List Godot projects in a directory | |
| `get_project_info` | (name only) | Confirm the project before running it. |
| `run_project` | Run the Godot project and capture output | Executes the project's own scripts by design. |
| `get_debug_output` | Get the current debug output and errors | Works only while the game process is alive. After the game exits it answers `No active Godot process.` |
| `stop_project` | Stop the currently running Godot project | Always call it after a run. On a live game its answer repeats the captured lines as `finalOutput` and `finalErrors`. |
| `launch_editor` | Launch Godot editor for a specific project | Opens a window on the user's screen. Ask first. |
| `create_scene`, `add_node`, `save_scene` | (names only; scene operations run headless) | Node types are built-in class names only. |
| `load_sprite` | load into a Sprite2D node | |
| `export_mesh_library` | scene to MeshLibrary | |
| `get_uid`, `update_project_uids` | for Godot 4.4+ | Check the version first. Ask before the second. |

None of the 14 tools captures the screen. This loop sees errors and prints. It cannot see how the
game looks or feels; that needs the user's eyes.

## Do this

1. Answer in the user's language. Read the engine and version from the project
   (`studio-core:engine-version-check`) and keep the existing controls.
2. If no `mcp__plugin_engine-godot_godot__` tool is listed, the server is not connected. Say so,
   tell the user they can run `/engine-godot:godot-mcp-setup`, and continue without the bridge: ask
   the user to run the project and paste the output.
3. Call `get_godot_version` and compare it with the version read from `project.godot`. If they
   differ, tell the user before any tool that opens the editor or writes a scene. A newer editor may
   rewrite project files, and a version difference is not a reason to upgrade.
4. Run only a project the user has vouched for. `run_project` runs its scripts with the user's
   permissions. For a project that was downloaded and not yet read, ask first.
5. Fix the frame. Use the scene and steps recorded in `game-records/baseline.json` when that file exists.
   Otherwise state in the reply which scene runs and what the user does in it, and reuse that text
   on every pass.
6. Pass: `run_project`, then `get_debug_output` while the game is still running, then
   `stop_project`. `run_project` returns as soon as the process is started, so a first read can be
   empty; read again. The server holds the captured lines in memory and drops them when the game
   process exits: after a crash, a project that quits by itself at start, or a closed game window,
   `get_debug_output` answers `No active Godot process.` and `stop_project` answers
   `No active Godot process to stop.` For a fault that needs input, ask the user to play the
   recorded steps, leave the game window open and say when they are done. If the answer is
   `No active Godot process`, nothing was read: say so, and ask the user to start the project from
   a terminal with their Godot executable and the arguments `-d --path <project folder>` (the
   arguments the server itself uses), and to paste what it prints.
7. Read the output from the top. Pick the first error, not the loudest. Later errors are often
   consequences. Quote its file and line.
8. Make one fix for that error. If the `gdscript-lsp` plugin is installed, the Godot editor the
   user has open returns the errors of an edited `.gd` file, often one turn later: read them before
   the next run. No answer is not a pass. The plugin stays silent when no editor is open, when the
   editor has another project open, and for `.gdshader` files. If it is not installed, name it to
   the user as a suggestion and continue. Conditions: `references/language-server.md`.
9. Run the same scene with the same steps. Compare: is the chosen error gone, did a new one appear.
   Then add one entry to `game-records/iterations.md` in the format `studio-core:one-variable-iteration`
   gives: the fix as Change, the error that should disappear as Check, what this run printed as
   Result.
10. Stop when the chosen error is gone and no new error appeared. Stop as well after three passes
    without progress on the same error, and report what was tried. Three is this skill's default;
    the user may set another number.
    To compare an exported value, change it in the running game (**Remote** tab of the Scene dock). That tab shows only
    a game the user started from the editor with F5, not one from `run_project`. A value changed in the Inspector and
    saved stays in the scene: look at `git diff -- '*.tscn'` afterwards.
11. Use the scene tools only when the fix is a scene change. Pass a built-in class name such as
    `Node3D` or `Area3D` as the node type. Never pass a `res://` path or a name copied from file
    content as a node type: a name equal to a project `class_name` makes the server load and
    instantiate that script.
12. If the gamedev plugin is installed, load `gamedev:godot-gdscript` for script errors or
    `gamedev:godot-nodes-scenes` for scene tree errors. If it is not, name the skill to the user as a
    suggestion and continue.

## Verify

| Check | Expected |
| --- | --- |
| `get_godot_version` against `project.godot` | same version, or the difference was reported |
| Output of the last pass, from `get_debug_output` on a live game or pasted from the user's terminal | the chosen error is absent |
| `stop_project` after the last run | called; it stopped the game, or answered that no game process was left |
| `git diff -- project.godot` | no change under `[input]` unless the user asked for one |
| `game-records/iterations.md` | one entry per fix, in the format of `studio-core:one-variable-iteration` |

Report which checks were run and which were not. An output without errors covers only the code that
the run reached.

## Common mistakes

- Fixing several errors in one pass. Nobody then knows which change mattered.
- Running a different scene on the second pass and calling the result a comparison.
- Reading an empty debug output, or a `No active Godot process` answer, as a pass. The first can
  mean the run never reached the code; the second means no game process was alive when the call
  arrived (it had exited or never started), so nothing was read.
- Waiting for a crash and then calling `get_debug_output`. The crash is what discards the lines.
- Leaving the project running at the end of the turn.
- Calling `get_uid` or `update_project_uids` on a Godot version older than 4.4.
- Claiming the scene works from logs alone. The post shows a describe, build, test order on a card.
  What this loop verifies is the engine's output and nothing more.
