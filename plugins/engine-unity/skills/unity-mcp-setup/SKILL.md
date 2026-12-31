---
name: unity-mcp-setup
description: >-
  States what MCP for Unity needs, sends and can do, lists the install and server-start steps for
  the user to perform, and checks the connection. Writes no file.
disable-model-invocation: true
---

# MCP for Unity setup

This plugin connects to a server it does not ship: the local HTTP server of MCP for Unity, which
the user adds to their own Unity project and starts from its Unity window. After this skill the
user knows what that package sends and can do, which steps to perform, and whether Claude Code
reaches the editor. The user performs every install step; Claude performs none of them.

The Unity editor has to be open on the same machine, so this runs on the user's computer. In a cloud
thread of a Claude Code project it is not there: do the part that needs none of it and hand the rest
over (`studio-core:where-work-runs`).

Source notes: none for this bridge. MCP for Unity is not in the source notes this marketplace was
distilled from; the plugin was added at the owner's request.

Upstream facts: read on 2026-12-28 from CoplayDev/unity-mcp (MIT) at commit
`a2918e7255010d5dfa7ce0dfc149f4411635f228`, the commit its tag `v10.4.0` points at. Nothing was
cloned, installed, built or run, so every statement below comes from the repository's text.

## Facts to state first

| Read upstream at that commit | Tell the user |
| --- | --- |
| The README says the project "is not affiliated with Unity Technologies". The author named in its manifest is Coplay, and the README names Aura as sponsor and maintainer. | This is a community package. Unity Technologies' own plugin is named in this plugin's README. |
| Telemetry is on by default. The telemetry page calls it anonymous: a random id per installation, tool names, durations, success or failure, Unity version, platform, error messages cut to 200 characters. It says code, project names, file names and paths are not collected. The endpoint is `https://api-prod.coplay.dev/telemetry/events`. | It is off when `DISABLE_TELEMETRY`, `UNITY_MCP_DISABLE_TELEMETRY` or `MCP_DISABLE_TELEMETRY` is `true`. The page marks an editor setting for it as coming soon. |
| The Unity package starts the server as its own child process, and both the server and the package's editor code read those variables. | Set the variable where the Unity editor gets its environment, not in the Claude Code session. Read in the source, not observed. |
| `execute_code` is described as "Execute arbitrary C# code inside the Unity Editor". Its safety checks block known patterns and are, in upstream's words, not a full sandbox. | It is in the `scripting_ext` group, off by default. Claude calls it only after a yes for that one call. |
| `manage_packages` installs and removes packages and registries. `manage_build` triggers player builds and changes build settings. | Claude asks before each such call. |
| SECURITY.md: HTTP Local "binds to loopback only by default"; binding to the LAN needs the setting Allow LAN Bind (HTTP Local). It names API key authentication for remote-hosted mode only. | Leave Allow LAN Bind off. Whether a local process can call the server without a key was not checked. |
| On Start Server the package runs `uvx`, which fetches the Python server `mcpforunityserver` from PyPI in the version of the package. | Starting the server is a download the user triggers. |

## Do this

1. Answer in the user's language. Read `m_EditorVersion` from `ProjectSettings/ProjectVersion.txt`
   (`studio-core:engine-version-check`). Upstream's README states "Unity 2021.3 LTS → 6.x", and
   the package manifest declares `"unity": "2021.3"`. If the project is older, stop and say so.
   Do not propose a Unity upgrade so that the package fits. On Unity 6 say that Unity's own command line is a second way, with
   no separate server to start: `${CLAUDE_PLUGIN_ROOT}/skills/unity-editor-loop/references/unity-cli.md`. The user chooses.
2. State the facts from the table above. Do not soften them and do not dramatise them. Ask whether
   to continue.
3. State what the user needs installed: Python 3.10 or later with `uv`, and `git` on PATH because
   the Package Manager runs it for a git URL. Upstream says its setup wizard guides the user
   through Python and `uv` when they are missing.
4. The user adds the package in Unity: Window > Package Manager, the `+` button, "Add package from
   git URL...", with this address:

   ```text
   https://github.com/CoplayDev/unity-mcp.git?path=/MCPForUnity#v10.4.0
   ```

   Upstream prints the address with `#main` and says a tag pins a release. `v10.4.0` is the
   release that was read for this skill.
5. After the import upstream's setup wizard opens, checks Python and `uv`, and lists the MCP
   clients it found with a Configure Selected button. Tell the user to leave Claude Code out of
   that selection. Step 10 says why.
6. The user starts the server: Window > MCP for Unity, transport HTTP Local (upstream's code
   selects it by default; HTTP Remote is the hosted mode with https and an API key, and Stdio is
   the third option), Start Server. The transport labels are derived from upstream's code and
   SECURITY.md, not seen on screen. The first start asks once for confirmation, and upstream's log
   line says the first run may take a minute while dependencies install. Upstream says the status
   panel of that window reads `Connected` when everything is wired up. The launch log is
   `Library/MCPForUnity/Logs/server-launch-<port>.log` in the project.
7. Compare the address. The HTTP URL field of the Unity window holds the base address without a
   path: upstream's code defaults it to `http://127.0.0.1:8080` and rewrites `localhost` to
   `127.0.0.1`. The MCP endpoint is that address plus `/mcp`. This plugin's option `unity_mcp_url`
   defaults to `http://127.0.0.1:8080/mcp`, which matches that default. If the user
   changed the address in the Unity window, they save the window's value with `/mcp` appended, for
   example `http://127.0.0.1:8090/mcp`: in a terminal with `claude plugin configure engine-unity@claude-game-workshop
   --values-stdin` and a JSON object on stdin (without the flag the command only lists the
   options), or in a session through `/plugin` (choose engine-unity, then its configure step). If
   the default does not connect although the server runs, they set `http://127.0.0.1:8080/mcp`:
   by default upstream's code binds the server to `127.0.0.1`, IPv4 only.
8. The user starts a new session. `/reload-plugins` is enough only when the option value changed
   in step 7: the Claude Code documents say it reconnects a server whose configuration changed and
   leaves an unchanged one as it is, and whether it retries a server that was unreachable at
   session start was not checked. The tools appear as `mcp__plugin_engine-unity_unity__<tool>`.
   Upstream lists 50 tools in 10 groups and enables only the `core` group (30 tools) by default;
   the tool `manage_tools` activates another group.
9. Check the connection with `read_console`, action `get`, which upstream marks read-only, and
   show the answer. Then call `manage_editor` with action `telemetry_status` and show it: the
   server answers that one itself without asking the editor, so it reports the telemetry state
   and says nothing about the editor.
10. Check for a second registration. Upstream's configurator (Configure Selected in the wizard,
    Configure All Detected Clients in the window) registers Claude Code by itself, with
    `claude mcp add --scope local --transport http UnityMCP <url>`. With that entry and this
    plugin both active, the same server is registered twice and every tool would be listed
    twice: under `mcp__UnityMCP__` and under `mcp__plugin_engine-unity_unity__`. This was not
    observed here; read the tool list. The user keeps one:
    - this plugin's: they run `claude mcp remove --scope local UnityMCP` in the project folder.
      Upstream prints the same command for the `user` and `project` scopes, where older entries
      may sit.
    - upstream's: they switch this plugin's `unity` server off under `/mcp`. The tool names after
      the prefix are the same.

## Verify

| Check | Expected |
| --- | --- |
| `m_EditorVersion` in `ProjectSettings/ProjectVersion.txt` | read, and compared with 2021.3 LTS to 6.x in the reply |
| The facts table | stated before any step, and the user said to continue |
| `Packages/manifest.json` of the project, where Unity records a git package | `com.coplaydev.unity-mcp` with an address ending in `#v10.4.0` |
| Status panel in Window > MCP for Unity | the user reports `Connected` |
| Tool list after step 8 | tools under `mcp__plugin_engine-unity_unity__`, each listed once |
| `read_console` with action `get` | an answer from the editor, not a connection error |
| `manage_editor` with action `telemetry_status` | shown to the user, and it matches what they chose |

Report which checks were run, by whom, and which were not. A step the user did not confirm is not
a finished step.

## Common mistakes

- Pressing Configure All Detected Clients with Claude Code selected while this plugin is active.
  The same server is then registered twice.
- Adding the package with `#main` or `#beta`. Both move; the facts here were read at `v10.4.0`.
- Copying the HTTP URL field of the Unity window into `unity_mcp_url` as it stands. The field has
  no `/mcp`, so the plugin misses the endpoint.
- Setting `DISABLE_TELEMETRY` in the Claude Code session. This plugin does not start the server,
  so the variable never reaches it.
- Reading `Connected` in the Unity window as proof that Claude Code is connected. That panel is
  in the editor; the tool list of the session shows whether Claude Code reaches the server.
- Adding upstream's stdio entry (`uvx ... mcp-for-unity --transport stdio`) by hand as well. That
  is a second registration of the same tools.
- Switching on Allow LAN Bind to make a connection problem go away.
- Proposing a newer Unity version because the package or its documents name one.
- Installing Python, `uv` or the package for the user, or adding it through `manage_packages` once
  the bridge is up.
