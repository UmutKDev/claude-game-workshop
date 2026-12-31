# Unity's own command line, for Unity 6

Since 2026 Unity ships a free command line, and the package `com.unity.pipeline` lets it drive an open editor. It is a second way to the
editor beside MCP for Unity, which this plugin connects to. Read on 2026-12-31 from Unity's documentation: CLI 1.4.0, package
1.2.0. Nothing was installed or run here.

## Which one

| The project | Take |
| --- | --- |
| Unity 6.0 or later, and Claude Code can run shell commands | Unity's command line: scripts with arguments and a dry run, held keys, stills at a given time, tests that run on their own |
| Unity 2021.3 to 2022.3 | MCP for Unity |
| MCP for Unity already runs and does the job | stay with it. Its camera tool makes Cinemachine cameras and blends |

Both need the editor open. The MCP server inside Unity's AI Assistant package is deprecated. For a client without a shell
`unity mcp` serves the same commands.

## The user sets it up

1. The user installs the command line: `curl -fsSL https://unity.com/install.sh | UNITY_CLI_SKIP_SETUP=1 bash` on macOS and Linux,
   `winget install Unity.CLI` on Windows. The variable keeps the installer from writing Unity's skills into every agent it finds.
2. In the project folder, with the editor open: `unity pipeline install`. It changes `Packages/manifest.json` and writes a skill
   into the project's `.claude/skills`. `unity pipeline editors` shows the connection.
3. Signing in and accepting a licence are the user's own steps.

Say before step 1 what it sends: usage counts, analytics and crash reports are on by default. Unity says that project names, paths and
contents are not sent. `unity analytics opt-out` and `DO_NOT_TRACK=1` switch it off.

## Commands the loop needs

| Step of the loop | Command |
| --- | --- |
| What there is | `unity command --query <word>`; a project can add commands of its own |
| Run a script | `unity command script run --file AgentScripts/X.cs --entry X.Run --args '["..."]'`, first with `--dry-run true` |
| Save the scene | `unity command scene save` |
| Play mode | `unity command editor.playmode start`, `... stop` |
| A key | `unity command runtime simulate_key --key Enter --action down`, then `--action up` |
| A still | `unity command capture game_view --output-path game-records/frames/x.png`. Overlay UI is in it only in play mode |
| Clips and controllers | the `animation.clip` and `animation.animator` commands read and write both. None for blend trees, masks, IK Pass or Write Defaults (`animation.md`) |
| Tests | `unity command test run --mode playmode --async-tests true --wait`. The project needs the Test Framework |

A still at a scene time, put together from the parameter tables and not run:

```bash
unity command job wait --condition '{"find-type":"UnityEngine.Playables.PlayableDirector","member":"time","op":"greaterThan","value":2.5}' --on-met '{"capture":{"view":"game","source":"screen","output-path":"game-records/frames/guard.png"},"pause":true}'
```

`animation.timeline create`, `add_track`, `add_clip` and `get` exist. They have no binding, no signal, no Cinemachine track and no
evaluate, so a cutscene is built by a script (`references/cutscene.md`).

## Rules

- `script eval` and `script run` run C# with all of the user's rights and cannot be switched off. Ask before each, as this
  skill does for `execute_code`. The user commits first.
- One change for each pass, and the same reads before and after, as in the loop.
- The server listens on this machine only and wants a token that lies in the project's `Library` folder. Do not print it.

## Unity's own plugin

`Unity-Technologies/unity-agent-plugin` is Unity's official plugin for Claude Code (0.1.12-beta, Unity Companion License, Unity 6 or
later). It carries Unity's 38 skills for the command line and more, no server and no tools, and adds one sentence to every
session. None of its skills is about Timeline. The user may add it with `/plugin marketplace add Unity-Technologies/unity-agent-plugin`.
