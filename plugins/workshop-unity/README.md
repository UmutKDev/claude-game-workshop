# workshop-unity

A bundle for Unity projects. It installs the engine-neutral core of the claude-game-workshop
marketplace and the Unity plugin in one step. It has no skills, agents, hooks or scripts of its own.

| Installed by this bundle | What it adds |
| --- | --- |
| `game-workshop` | the engine-neutral core: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres`, `character-motion`, `level-building`, `game-interface` |
| `engine-unity` | everything about Unity: the editor bridge through MCP for Unity, the editor loop, and the Unity side of hit events, frame capture, visual layers and cutscenes |
| `csharp-lsp` | C# errors after an edit and go to definition, from Anthropic's official marketplace |

## Before you use it

`engine-unity` asks for nothing at install time. On Unity 6 there are two ways to the editor: Unity's own command line
([unity-cli.md](../engine-unity/skills/unity-editor-loop/references/unity-cli.md)), or the server below. The plugin connects to the local HTTP server of
[MCP for Unity](https://github.com/CoplayDev/unity-mcp), which you install and start yourself. Until
that server runs, the editor tools are not listed. You do every step:

1. In Unity, add the MCP for Unity package through the Package Manager, from the git URL the README
   of `engine-unity` gives.
2. When upstream's setup wizard offers clients to configure, leave Claude Code out. Otherwise the
   same server is registered twice.
3. Open Window > MCP for Unity, choose the transport HTTP Local and press Start Server.

This needs Unity, Python 3.10 or later with `uv`, and `git` on PATH. The plugin connects to
`http://127.0.0.1:8080/mcp` unless you change its one setting, `unity_mcp_url`.

Two facts to know first. MCP for Unity is a community project that sends anonymous telemetry by
default; the README of `engine-unity` says what it sends and how to switch it off. And MCP for Unity
is not in the source notes this marketplace was distilled from: `engine-unity` was added at the
owner's request.

## Install

```
/plugin install workshop-unity --marketplace UmutKDev/claude-game-workshop
```

After the install, `/engine-unity:unity-mcp-setup` repeats the steps with the facts and the checks.

## The language server

`csharp-lsp` comes from another marketplace, `claude-plugins-official`, which Claude Code adds in
your first interactive terminal session. If that marketplace is missing, or if you update this
bundle with a Claude Code older than 2.1.319, the plugin is not installed and `claude plugin list`
shows this bundle as `failed to load`. The other plugins it installed still load. Install the
missing one, then start a new session:

```bash
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install csharp-lsp@claude-plugins-official
```

The plugin starts `csharp-ls`, a program you install yourself. Without it Claude gets no
diagnostics, and the Errors tab of `/plugin` names the missing program. The command and the
conditions are in [language-server.md](../engine-unity/skills/unity-editor-loop/references/language-server.md)
of `engine-unity`.

## What it leaves out

The other engine plugins, the tools (`blender-bridge`, `gen-media`) and the linked catalogs
(`gamedev`, `threejs-skills`). Install the ones you use, one by one.
