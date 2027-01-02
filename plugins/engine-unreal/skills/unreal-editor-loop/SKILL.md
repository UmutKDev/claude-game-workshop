---
name: unreal-editor-loop
description: >-
  Drives the Unreal Editor over MCP one change at a time, through Epic's own server (5.8 and later)
  or UnrealClaude (5.7), with a capture before and after and a read of the log. Use when placing
  actors, opening a level, building a sequence, or inspecting assets or a Blueprint. Not for double
  damage or misplaced sparks (unreal-hit-overlaps).
---

# Unreal editor loop

Every editor change is one edit between two viewport captures taken from the same view, followed by
a look at the output log. The reply says which captures and log reads really happened.

The Unreal Editor has to be open on the same machine, so this runs on the user's computer. In a
cloud thread of a Claude Code project it is not there: do the part that needs none of it and hand
the rest over (`studio-core:where-work-runs`).

**Which way in.** Unreal 5.8 and later carry an MCP server of their own that reaches further: read
`${CLAUDE_SKILL_DIR}/references/epic-mcp.md` and run this loop with its tools. The tool table and the steps that name
`unreal_` tools below are for 5.7 with UnrealClaude. A cutscene: `${CLAUDE_SKILL_DIR}/references/cutscene.md`.
Voxels: `${CLAUDE_SKILL_DIR}/references/voxels.md`. Figures that move: `${CLAUDE_SKILL_DIR}/references/animation.md`.
A camera: `${CLAUDE_SKILL_DIR}/references/camera.md`.
Menus, settings, pause and HUD: `${CLAUDE_SKILL_DIR}/references/interface.md`. Talk and quests: `${CLAUDE_SKILL_DIR}/references/talk.md`.

Source notes: post 16 (00:16.8), post 02 (00:10), and the tools-table row for UnrealClaude.

## Tools

The tools appear as `mcp__plugin_engine-unreal_unrealclaude__<tool>`. The names below are from the
bridge source at the pinned commit, not from a running editor. The groups are read from the names.
Take each tool's parameters and description from the live tool list.

| Group | Tools |
| --- | --- |
| Connection | `unreal_status` |
| Level and actors | `unreal_get_level_actors`, `unreal_spawn_actor`, `unreal_move_actor`, `unreal_set_property`, `unreal_delete_actors`, `unreal_open_level` |
| Assets | `unreal_asset_search`, `unreal_asset_dependencies`, `unreal_asset_referencers` |
| Observation | `unreal_capture_viewport`, `unreal_get_output_log`, `unreal_blueprint_query` |
| Router | `unreal_ue`, with the domains `blueprint`, `anim`, `character`, `enhanced_input`, `material`, `asset` |
| Context | `unreal_get_ue_context`, `unreal_get_project_context` |

None of these plays or builds the project. The user presses Play or builds; this loop then reads the output log and
fixes one error at a time. Never report the project as run after reading the log alone.

When the editor is not running, the bridge lists `unreal_status` and nothing else.

Nine more tools are hidden from the list but answer to their exact names: `task_submit`,
`task_status`, `task_result`, `task_list`, `task_cancel`, `execute_script`, `cleanup_scripts`,
`get_script_history`, `run_console_command`. `execute_script` and `run_console_command` run
arbitrary code in the editor. Do not call any hidden tool unless the user asks for that exact
action in this conversation.

## Do this

1. Answer in the user's language. Read the engine version from the project's `.uproject`
   (`studio-core:engine-version-check`) and keep the existing controls. UnrealClaude declares
   engine 5.7.0. For 5.8 and later take the editor's own server; for an older one say that nobody claims it works.
2. Call `unreal_status`. If it is the only tool listed, or it reports no connection, the editor is
   not running or the bridge cannot reach it. Tell the user. When the tools are missing altogether,
   say they can run `/engine-unreal:unrealclaude-setup`. Stop editing, and do not start the editor
   yourself.
3. Read before writing: `unreal_get_project_context`, then `unreal_get_level_actors`. Name the
   actors you will touch.
4. Fix the frame. Use the view recorded in `game-records/baseline.json` when that file exists. Otherwise
   ask the user to set the viewport and leave it alone until the pass is over.
5. Capture before: `unreal_capture_viewport`.
6. Make one change: one spawn, one move, one property, or one router call. For a request with
   several parts, split it and run this loop once per part.
7. Capture after from the same view, then read `unreal_get_output_log` for new warnings and errors.
8. Compare the two captures and say what changed where. Add one entry to `game-records/iterations.md` in
   the format `studio-core:one-variable-iteration` gives; the two captures go under Check and
   Result. Captures saved as files go in `game-records/frames/` under the names that skill gives.
9. Ask before these: `unreal_delete_actors` on anything this session did not spawn, and
   `unreal_open_level`, because this skill does not know how the tool treats unsaved changes in the
   level that is open.
10. After a Blueprint edit through `unreal_ue`, read the result back with `unreal_blueprint_query`.
    Upstream's README says Blueprint editing still has bugs and should not be relied on fully.
11. For a C++ edit, if the `clangd-lsp` plugin of the official marketplace is installed, look for
    `compile_commands.json` in the folders above the edited file and in the `build/` subfolder of
    each. With it, read the diagnostics. Without it, clangd does not know Unreal's include paths and
    reports errors that are not real: do not act on them, and tell the user. The engine's own build
    decides in both cases. If the plugin is not installed, name it to the user as a suggestion and
    continue. Conditions: `references/language-server.md`.
12. If the gamedev plugin is installed, load `gamedev:unreal-blueprints` or
    `gamedev:unreal-cpp-gameplay` for API detail. If it is not, name the skill to the user as a
    suggestion and continue.

## Verify

| Check | Expected |
| --- | --- |
| `unreal_status` before the first edit | connected |
| Captures | one before and one after each change, same view |
| `game-records/iterations.md` | one entry per change, in the format of `studio-core:one-variable-iteration` |
| `unreal_get_level_actors` after a spawn, move or delete | the actor list matches the intended change, nothing else differs |
| `unreal_get_output_log` after the change | no new error; new warnings are quoted |
| Blueprint edit | `unreal_blueprint_query` shows the edit |
| Hidden tools | none called, or the user's request for it is quoted |

Report which checks were run and which were not. A capture shows one view at one moment. It does
not show that the level plays correctly.

## Common mistakes

- Spawning five actors and moving three in one step, then comparing a single pair of captures.
- Moving the viewport between the two captures. The pictures then differ for two reasons.
- Editing while `unreal_status` is the only tool listed.
- Guessing a tool's parameters from its name instead of reading the live schema.
- Calling `run_console_command` or `execute_script` because the listed tools lack something.
- Treating "placed objects and opened a level", which the post describes, as proof that a level was
  built well. Judge the result in the captures and in play.
