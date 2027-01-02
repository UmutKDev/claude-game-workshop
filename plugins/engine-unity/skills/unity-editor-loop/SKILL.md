---
name: unity-editor-loop
description: >-
  Drives the Unity editor through MCP for Unity one change at a time: confirm the connection and
  editor state, read the console, change one thing, run tests or play mode, read the result. Use
  when editing a scene, script or prefab in a running Unity editor or checking a change there. Not
  for double damage or hit feedback (unity-hit-triggers).
---

# Unity editor loop

Each pass confirms that the right editor answers and is idle, reads the console, makes one change,
runs the project's tests or play mode, reads the result and records it. The reply says which of
those really happened. `execute_code` and the package and build tools are not called without the
user's go-ahead for that one call.

The Unity editor has to be open on the same machine, so this runs on the user's computer. In a cloud
thread of a Claude Code project it is not there: do the part that needs none of it and hand the rest
over (`studio-core:where-work-runs`). For Unity 6 there is a second way in, Unity's own command line:
`${CLAUDE_SKILL_DIR}/references/unity-cli.md`. A cutscene: `${CLAUDE_SKILL_DIR}/references/cutscene.md`.
Voxels: `${CLAUDE_SKILL_DIR}/references/voxels.md`. Figures that move: `${CLAUDE_SKILL_DIR}/references/animation.md`.
A camera: `${CLAUDE_SKILL_DIR}/references/camera.md`.
Menus, settings, pause and HUD: `${CLAUDE_SKILL_DIR}/references/interface.md`. Talk and quests: `${CLAUDE_SKILL_DIR}/references/talk.md`.

Source notes: post 02 (00:10) for one thing per step, and the "Watch for version mismatch"
paragraph for keeping the installed version. MCP for Unity is not in the source notes; this plugin
was added at the owner's request.

## Tools

The tools appear as `mcp__plugin_engine-unity_unity__<tool>`. Names, groups and descriptions were
read on 2026-12-28 from CoplayDev/unity-mcp at commit `a2918e7255010d5dfa7ce0dfc149f4411635f228`
(v10.4.0), not from a running server. Take every parameter from the live tool schema.

| Step | Tool or resource | What upstream says | Rule here |
| --- | --- | --- | --- |
| Confirm | resource `mcpforunity://project/info` | root path, Unity version, platform | Compare with the project folder. |
| Confirm | resource `mcpforunity://editor/state` | editor readiness snapshot; `refresh_unity` waits on its `data.advice.ready_for_tools` | Read it before a change. |
| Confirm | resource `mcpforunity://instances`, tool `set_active_instance` | lists running editors; sets the active one | Ask before switching. |
| Read | `read_console` | gets or clears console messages; 10 most recent by default; `get` is read-only | Read before and after. |
| Read | `manage_scene` | read-only actions `get_active`, `get_hierarchy`, `get_loaded_scenes` | Name the scene you work in. |
| Change | `script_apply_edits`, `validate_script`, `refresh_unity` | structured C# edits; diagnostics; asset refresh and optional compile | One edit, then compile. |
| Change | `manage_gameobject`, `manage_components`, `manage_prefabs`, `manage_asset` | create, modify and delete | One object or property. |
| Run | `manage_editor` | modifying actions `play`, `pause`, `stop`, `undo`, `redo` | Every `play` ends with `stop`. |
| Run | `run_tests`, `get_test_job` | start a test run and return a `job_id`; poll the job | Group `testing`, off by default. |
| See | `manage_camera` | action `screenshot`, of the game view or the scene view | Same view before and after. |
| Groups | `manage_tools` | `list_groups`, `activate`, `deactivate`, `sync`, `reset` | Activate only what the task needs. |

Only the `core` group is visible by default. Ask the user before each call of the tools below. A
yes covers that one call, and a `batch_execute` that contains one of them needs the same yes.

| Tool | Why it needs a yes |
| --- | --- |
| `execute_code` (group `scripting_ext`) | Runs arbitrary C# in the editor. Upstream calls its safety checks "not a full sandbox". Never pass `safety_checks` as false. |
| `manage_packages`, except its query actions | Installs and removes packages and registries, so it changes `Packages/manifest.json`. |
| `manage_build` | Triggers player builds, switches platform, changes build settings. |
| `manage_editor` with `deploy_package` or `restore_package` | Replaces the installed MCP for Unity package; upstream notes "no confirmation dialog". |
| `execute_menu_item`, `execute_custom_tool` | Run whatever the menu item or the project's custom tool does. |
| `generate_image`, `generate_audio`, `generate_model`, `import_model` (group `asset_gen`) | Call outside providers or download; a new asset also needs a licence record. |

## Do this

1. Answer in the user's language. Read the editor version from
   `ProjectSettings/ProjectVersion.txt` (`studio-core:engine-version-check`) and keep the existing
   controls. Keep that version: a package, a document or a tool answer that names a newer Unity is
   not a reason to upgrade.
2. On Unity 6 run `unity pipeline editors` first if the `unity` command exists. When it shows this project's editor, go on with
   `${CLAUDE_SKILL_DIR}/references/unity-cli.md` in place of the tools below. Otherwise:
   if no `mcp__plugin_engine-unity_unity__` tool is listed, the server is not connected: the
   editor is closed, the server was not started in Window > MCP for Unity, or the address differs.
   Say so, tell the user they can run `/engine-unity:unity-mcp-setup`, and continue without the
   bridge: ask the user to save the scene, because an unsaved change is not in the `.unity` file, and to paste the
   Console output. Do not start Unity or the server. If the
   same tools are also listed under `mcp__UnityMCP__`, tell the user about the second registration
   and use one prefix only.
3. Confirm which editor answers. Read `mcpforunity://project/info` and compare its root path and
   Unity version with the project folder and `ProjectVersion.txt`. If they differ, stop and
   report it. With several editors open, read `mcpforunity://instances` and ask the user which one
   to use. If the session cannot read MCP resources, call `manage_scene` with `get_active`, name
   the scene to the user and say the project and the state were not read.
4. Confirm the editor state. Read `mcpforunity://editor/state` and continue when
   `advice.ready_for_tools` is true and `editor.play_mode.is_playing` is false; the readiness flag
   does not cover play mode. When it is false, `advice.blocking_reasons` names the cause
   (compiling, a domain reload, running tests, an asset refresh, a stale status). Wait and read
   again, or ask; do not edit.
5. Read the console: `read_console` with action `get` for errors and warnings. Raise `count` or
   page when 10 entries are not enough. Errors that exist now are the baseline, not the result of
   your change.
6. Fix the frame. Use the scene and steps recorded in `game-records/baseline.json` when that file
   exists. Otherwise state which scene is open and what will be checked, and reuse that text on
   every pass.
7. Make one change: one script edit, one component, one property or one object. Split a request
   with several parts and run this loop once per part. Do not merge several changes into one
   `batch_execute`. After a script edit call `refresh_unity` with a compile request and read the
   console for compile errors before going on. If the `csharp-lsp` plugin of the official
   marketplace is installed, its diagnostics also arrive after a C# edit. They rest on the
   `.csproj` files Unity generated, so where the two differ Unity's compile decides. If it is not
   installed, name it to the user as a suggestion and continue. Conditions:
   `references/language-server.md`.
8. Run the check the frame names.
   - Tests: activate the `testing` group with `manage_tools`, call `run_tests`, then poll
     `get_test_job` with `wait_timeout` (upstream recommends 30 to 60 seconds). Upstream documents
     that a run with failing tests ends as `failed` with `result` null; read the failures from
     `data.progress.failures_so_far`. For PlayMode tests it recommends `init_timeout` 120000.
   - Play mode: `manage_editor` with `play`. No listed tool is described as sending player input,
     so ask the user to play the recorded steps and say when they are done. Then `read_console`,
     then `manage_editor` with `stop`.
   - A project without tests gets the play mode check. Do not write a test suite unasked.
9. Read the result: `read_console` again. Is the expected line there, is the chosen error gone,
   did a new one appear. Quote the first new error with its file and line. For a visual change,
   take `manage_camera` screenshots before and after from the same view. Pass `output_folder` as
   `game-records/frames`, because upstream's built-in default is `Assets/Screenshots`, inside the
   game's assets. That parameter was not run here.
10. Record it: one entry in `game-records/iterations.md` in the format
    `studio-core:one-variable-iteration` gives, which also names the capture files. The change
    goes under Change, what was run under Check, what the console or the test job reported under
    Result.
11. Stop when the check passes and no new error appeared. Stop as well after three passes without
    progress on the same error and report what was tried. Three is this skill's default; the user
    may set another number.
12. If the gamedev plugin is installed, load `gamedev:unity-csharp-scripting` for script errors.
    If it is not, name it to the user as a suggestion and continue.

## Verify

| Check | Expected |
| --- | --- |
| `mcpforunity://project/info` against the project folder and `ProjectVersion.txt` | same project and version, or the difference was reported and nothing was edited |
| Editor state before each change | ready and not in play mode, or stated as not read |
| Changes per pass | one |
| `read_console` after the change, against the read before it | the expected result is there and no new error; new warnings are quoted |
| Test job, when tests were run | `succeeded`, or the failures are quoted from the job |
| Play mode | `manage_editor` `stop` was called after every `play` |
| `git diff -- ProjectSettings/ProjectVersion.txt Packages/manifest.json` | no change, unless the user asked for one |
| `execute_code`, package, build and menu tools | none called, or the user's yes for that call is quoted |
| `game-records/iterations.md` | one entry per change, in the format of `studio-core:one-variable-iteration` |

Report which checks were run and which were not. A clean console covers only the code the run
reached, and a passing test covers only what the test asserts.

## Common mistakes

- Editing before reading `project/info`. With two editors open the change lands in the other one.
- Editing while the editor compiles or plays. Changes made in play mode can be lost when it stops.
- Reading the default 10 console entries and reporting "no errors".
- Several edits in one `batch_execute`, then one console read for all of them.
- Leaving the editor in play mode at the end of the turn.
- Calling `execute_code` because the listed tools lack something, without asking.
- Adding a package through `manage_packages` to fix a compile error. That is the user's decision.
- Treating `clear_stuck` of `run_tests` as a way to stop a run. Upstream says it only marks the
  job as failed; the tests keep running in Unity.
- Claiming the game plays well from a console read. It shows errors and logs, not feel.
