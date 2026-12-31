# The editor's own MCP server, for Unreal 5.8 and later

Since 5.8 the Unreal Editor carries an MCP server and toolsets for agents. Epic marks them experimental. Nothing has to be built, and
they reach further than UnrealClaude, which is written for 5.7: Sequencer, play in the editor, the log, saving. From 5.8 on this is the
first way to the editor; for 5.7 the tools in `SKILL.md` stay.

Run on 2026-12-31 on 5.9.0, macOS. What was only read says so; that holds for everything about 5.8 and about an engine built from
source. In 5.8 the tools have other names.

## The user connects it

1. Open the project. In 5.9 the server is already running at `http://127.0.0.1:8000/mcp`. In 5.8 (read) switch on the plugins Unreal MCP
   and All Toolsets, restart the editor, and run the console command `ModelContextProtocol.StartServer`.
2. Run the console command `ModelContextProtocol.GenerateClientConfig ClaudeCode`. It writes `.mcp.json` beside the `.uproject`.
   With an engine built from source it writes to the engine's root folder instead (read): copy the entry `unreal-mcp` from there into a
   `.mcp.json` beside the `.uproject`.
3. Start Claude Code in that folder and approve the server `unreal-mcp`.

Two projects open at once need two ports: `ServerPortNumber=<n>` under `[/Script/ModelContextProtocol.ModelContextProtocolSettings]` in
`Config/DefaultEditorPerProjectUserSettings.ini`, in 5.8 under `[/Script/ModelContextProtocolEngine.ModelContextProtocolSettings]` (read).
Restart the editor, then step 2 again. A port given to `StartServer` does not reach `.mcp.json`.

The setting `unrealclaude_dir` of this plugin stays empty then. The install dialog of `/plugin` does not accept an empty folder (read),
so these users install from a terminal. The note that a required option is not set is expected; no UnrealClaude bridge is started, and
the skills work all the same:

```bash
claude plugin install engine-unreal@claude-game-workshop
```

## What to tell the user first

- The server has no login. It listens on this machine only, and any program on it can call every tool.
- Every tool runs through one, `call_tool`. A permission given to it for good also covers deleting assets and running Python (read). Approve
  call by call, or keep the project committed.
- `execute_python` runs code in the editor. Ask before each script, and say what it changes.

## Calls

In 5.9.0. In 5.8 (read) `describe_toolset` stands in place of `describe_tools`, and scripts run through
`ProgrammaticToolset.execute_tool_script`.

| Tool | For |
| --- | --- |
| `list_toolsets` | about 50 KB for 119 toolsets: once in a session at most |
| `describe_tools` (`tool_names`) | the arguments of one tool. Prefer it to a whole toolset with schemas, which can be over 100 KB |
| `call_tool` (`toolset_name`, `tool_name`, `arguments`) | the work |

The steps of the loop, each with its toolset:

| Step | Tool |
| --- | --- |
| Is the editor ready | `EditorToolset.LevelToolset` `GetCurrentLevel`. The port answers some seconds before the editor can work; until then a call says `Not run` and changes nothing |
| Actors | `EditorToolset.LevelToolset` `FindActors` |
| Before and after | `SceneCaptureToolset.SceneCaptureToolset` `CaptureEditorViewport`, in play `CaptureGameViewport` (listed; no picture was taken with them) |
| The log | `Engine.LogSubsystem` `GetLogEntries` (listed, not run) |
| A key press in play | `InputToolset.InputToolset` `ApplyInput`; its arguments stand in `cutscene.md` |
| Play and stop | `EditorToolset.EditorAppToolset` `StartPIE`, `StopPIE` |
| A menu or HUD widget | `UMGEditor.WidgetBlueprintEditorSubsystem` (read, not run); steps and traps in `interface.md` |
| Save | `EditorToolset.AssetToolset` `SaveAsset`, `EditorToolset.LevelToolset` `SaveCurrentLevel`. Nothing is saved by itself |
| Python | `editor_toolset.toolsets.python_scripting.PythonScriptingTools` `execute_python` with `{"script": {"content": "...", "language": "Python"}}`. Call `read_me` of the same toolset once before: it explains `await call_tool(...)` inside a script; `search_symbols` looks up the API |

- For figures: `AnimBlueprintToolset` reads and edits the graph of an Animation Blueprint, the IK Rig plugin has tools for retargeting.
  `AnimationAssistantToolset` is about Control Rig and Sequencer only (all read, not run; `animation.md`).
- An object is named as `{"refPath": "/Game/Dir/Name.Name"}`.
- Some calls fail as a success with an empty answer. Read back after writing.
- Send writes one after another. Epic's page says that calls must not overlap.
- Descriptions come in the editor's language. Look tools up by name.
- The engine carries its own skills for agents, 85 in 5.9.0. `ToolsetRegistry.AgentSkillToolset` `ListSkills` names them, `GetSkills` reads
  one by its full path. Read the one for the job in place of guessing.

The loop itself does not change: read, one change, look before and after, the log, one entry in `game-records/iterations.md`.

## Without a window

A test or an export needs no screen:

```bash
UnrealEditor-Cmd <project>.uproject -unattended -nullrhi -nosplash -NoSound -culture=en -ModelContextProtocolPort=<free port>
```

Give it a port of its own (that option is read, a port in the `.ini` file was run) and point the client at it. Without one the calls can
land in the editor the user has open. Before `ExitEditor`, ask for the current level and make sure that it is the editor you started.

On the Mac it was run on, the first start took a call after about a minute, later ones after 14 to 29 s. Nothing is drawn, so no
capture works, and joints of a figure are probably not refreshed either (`animation.md`; read in the source, not run).
Save, then leave with `ExitEditor`: the console command `QUIT_EDITOR` drops unsaved work without a word. Ask the user before you start an
editor, and never close one that you did not start.

## Epic's plugin for Claude Code

`unreal-engine-skills-for-claude-code` (3.1.2, MIT) is in Anthropic's official marketplace. The connection above works without it. It adds
three skills and a note at session start; its text describes 5.8 and names tools that 5.9.0 no longer has. Trust the names from the
server over it. The user may install it: `/plugin install unreal-engine-skills-for-claude-code@claude-plugins-official`. On Windows its
note can hold up the start for some seconds (read).
