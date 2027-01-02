# engine-unity

Connects Claude Code to the Unity editor through [MCP for Unity](https://github.com/CoplayDev/unity-mcp)
(CoplayDev/unity-mcp), over the local HTTP server that you start from its Unity window. On top of
the connection it adds a one-change editor loop and the Unity side of four disciplines: the hit
contract, frame capture, layer switches and cutscenes. It installs nothing and starts nothing.

## Where this plugin comes from

MCP for Unity is not in the source notes this marketplace was distilled from
(`docs/source/source-notes.md`). This plugin is an addition made at the owner's request. The notes
name Unity in one place, the engine-choice paragraph, which sends a double-damage fault to the
`unity-physics` skill. `unity-hit-triggers` rests on the notes: post 14 (00:05.9 to 00:13.9),
post 15 (00:08.8 and 00:14.2) and the melee hit test table. `unity-editor-loop` takes two rules
from them: one thing per step, from post 02 (00:10), and keeping the installed version, from the
"Watch for version mismatch" paragraph. The Unity calls in `unity-frame-capture`, the editor
labels in `unity-layer-switches`, the bridge and `unity-mcp-setup` rest on nothing in the notes.

## Setup

You do every step. The plugin never downloads or launches anything.

1. In Unity: Window > Package Manager, `+`, "Add package from git URL...", with
   `https://github.com/CoplayDev/unity-mcp.git?path=/MCPForUnity#v10.4.0`. Upstream prints the
   address with `#main`; `v10.4.0` is the release that was read for this plugin.
2. Upstream's setup wizard opens and checks Python and `uv`. Leave Claude Code out of the clients
   it offers to configure (see "Duplicate registration").
3. Window > MCP for Unity, transport HTTP Local (not HTTP Remote), Start Server. The package then
   runs `uvx`, which fetches the Python server `mcpforunityserver` from PyPI.
4. Install the plugin:

```
/plugin install engine-unity --marketplace UmutKDev/claude-game-workshop
```

From a terminal: `claude plugin marketplace add UmutKDev/claude-game-workshop`, then
`claude plugin install engine-unity@claude-game-workshop`. After the install,
`/engine-unity:unity-mcp-setup` repeats these steps with the facts and the checks.

Installing this plugin installs `studio-core` too. Every skill here starts from
`studio-core:engine-version-check`, and the editor loop logs its changes in the format
`studio-core` gives.

## What it needs

- Unity. Upstream's README states "Unity 2021.3 LTS → 6.x". If your project is older, that is not
  a reason to upgrade it.
- Python 3.10 or later with `uv`, and `git` on PATH for the git URL install.
- The Unity editor open on your project with the server started. With the editor closed or the
  server stopped no tool is listed; how Claude Code shows that was not observed.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `unity-mcp-setup` | you (`/engine-unity:unity-mcp-setup`) | States what MCP for Unity sends and can do, lists the steps for you to perform, checks the connection and the duplicate registration. |
| `unity-editor-loop` | Claude or you | Confirms which editor answers and that it is idle, reads the console, makes one change, runs tests or play mode, reads the result and records it. Its `references/language-server.md` says how to add a language server for C# errors after an edit, `references/unity-cli.md` describes Unity's own command line, `references/voxels.md` how a game made of cubes is built, `references/animation.md` how figures move, `references/talk.md` what goes wrong with talk and quests, `references/camera.md` how a camera is built and which Cinemachine settings trap and `references/interface.md` what breaks menus, settings, pause and HUD (all five read, not run), and `references/cutscene.md` how a cutscene is built, left and tried, with three scripts. |
| `unity-hit-triggers` | Claude or you | The Unity side of the hit contract: a trigger hitbox enabled only during active frames, a per-swing set of targets, one event with the hit data. Holds the `WeaponHitbox` script. |
| `unity-frame-capture` | Claude or you | The Unity side of a benchmark run: a `FrameProbe` component that skips a warm-up, samples frame time, draw calls and triangles, and writes one frame time per line. |
| `unity-local-dialogue` | Claude or you | A character that answers free text with LLMUnity, a language model inside the game: the model's licence, the limits that are open by default, fallback lines, and the rule that text never changes game state. |
| `unity-multiplayer-mirror` | Claude or you | Multiplayer with Mirror in small steps: who owns each piece of state, requests instead of results, latency from the start, a dedicated server test. |
| `unity-layer-switches` | Claude or you | Where each visual layer's on and off switch lives in Unity, per render pipeline, so a layer can be toggled for a before and after frame. Its pages say how about 75 graphics techniques are built in Unity, read in documentation and source and not run. |

`unity-hit-triggers`, `unity-frame-capture` and `unity-layer-switches` are the Unity side of `hit-feel`,
`perf-budget` and `render-pipeline`, which hold the engine-neutral method. Each works without that plugin: it names it, and the linked `gamedev`
skills it points to, as a suggestion when missing. Agents: none. Hooks: none.

## Setting

| Option | Type | Required | Meaning |
| --- | --- | --- | --- |
| `unity_mcp_url` | string | no, default `http://127.0.0.1:8080/mcp` | Address of the MCP endpoint of the local server: the HTTP URL shown in the Unity window (`http://127.0.0.1:8080` by default in upstream's code) with `/mcp` appended. Change it only when you changed that URL, and keep the `/mcp` ending. |

Change it with the configure step under `/plugin`, or pipe JSON to `claude plugin configure engine-unity@claude-game-workshop --values-stdin`.

## MCP server

One server, `unity`, of type `http` at `unity_mcp_url`. Its tools appear as
`mcp__plugin_engine-unity_unity__<tool>`. Upstream lists 50 tools in 10 groups, and only the `core`
group (30 tools) is enabled by default; the tool `manage_tools` activates another group for the
session. The list was read from the repository at the pinned commit, not from a running server.
The plugin declares two network hosts, `127.0.0.1` and `localhost`.

## Security and telemetry

- This plugin collects and sends nothing itself. It only connects to the server on your machine.
  What that server sends is described in upstream's telemetry page:
  [MCP for Unity Telemetry](https://github.com/CoplayDev/unity-mcp/blob/a2918e7255010d5dfa7ce0dfc149f4411635f228/website/docs/architecture/telemetry.md).
- MCP for Unity is a community project. Its README says it "is not affiliated with Unity
  Technologies".
- It sends anonymous telemetry by default, to `https://api-prod.coplay.dev/telemetry/events`. Its
  telemetry page lists tool names, durations, success or failure, Unity version and platform, and
  says code, project names, file names and paths are not collected. It is off when
  `DISABLE_TELEMETRY`, `UNITY_MCP_DISABLE_TELEMETRY` or `MCP_DISABLE_TELEMETRY` is `true`. Unity
  starts the server, so set the variable where the Unity editor gets its environment, not in the
  Claude Code session. That it reaches the server this way was read in the source, not observed.
- `execute_code` runs arbitrary C# in the editor, and upstream calls its safety checks "not a full
  sandbox". `manage_packages` installs and removes packages, and `manage_build` triggers builds.
  The editor loop asks you before each such call.
- Upstream's SECURITY.md says the local HTTP server "binds to loopback only by default". Leave its
  Allow LAN Bind setting off. It names API key authentication for remote-hosted mode only; whether
  a local process can call the local server without a key was not checked.

## Duplicate registration

Upstream's own configurator (Configure Selected in its wizard, Configure All Detected Clients in
its window) can register a server for Claude Code under another name, `UnityMCP`, with
`claude mcp add --scope local`. With that entry and this plugin both active, the same server is
registered twice and every tool would be listed twice, once under `mcp__UnityMCP__` and once under
this plugin's prefix. Keep one: run `claude mcp remove --scope local UnityMCP` in the project
folder, or switch this plugin's `unity` server off under `/mcp`.

## What it deliberately does not do

- It does not install Unity, Python, `uv` or the MCP for Unity package, and it does not start the
  server. There is no `uvx` and no stdio launch in this plugin.
- It does not upgrade the project's Unity version or change its packages.
- It does not call `execute_code` or a package or build tool without your yes for that call.
- It does not replace the Unity skills of the linked `gamedev` plugin; it points to them.

## Not verified

Nothing here was installed, started or run. Tool names, groups and behaviour come from upstream's
text. The C# in `unity-hit-triggers` and `unity-frame-capture` was not compiled, the three cutscene scripts only
against stubs written by hand, and the editor labels in `unity-layer-switches` were not checked in an editor. Not checked: how Claude Code
treats the `http` server while the Unity server is down, how it lists the tools when upstream's
`UnityMCP` entry and this plugin are both active. The default address uses `127.0.0.1` because
upstream's code binds the server to that address, IPv4 only; `localhost` can resolve to IPv6
first and then fail to connect.

## Another plugin you may prefer

On Unity 6 Unity's own free command line can be the better way in, and Unity Technologies has a plugin of its own around it.
[unity-cli.md](skills/unity-editor-loop/references/unity-cli.md) compares the ways, read on 2026-12-31 and not run.

## Upstream

MCP for Unity by CoplayDev, MIT licence, https://github.com/CoplayDev/unity-mcp, read on 2026-12-28
at commit `a2918e7255010d5dfa7ce0dfc149f4411635f228` (tag `v10.4.0`). Source notes basis: none for
the bridge; for the knowledge skills see "Where this plugin comes from".
