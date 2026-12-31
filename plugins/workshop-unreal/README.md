# workshop-unreal

A bundle for Unreal Engine projects. It installs the engine-neutral core of the claude-game-workshop
marketplace and the Unreal plugin in one step. It has no skills, agents, hooks or scripts of its
own.

| Installed by this bundle | What it adds |
| --- | --- |
| `game-workshop` | the engine-neutral core: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres`, `character-motion`, `level-building`, `game-interface` |
| `engine-unreal` | everything about Unreal: the editor loop, through the editor's own server or UnrealClaude, and the Unreal side of hit events, frame capture, visual layers and cutscenes |
| `clangd-lsp` | C++ errors after an edit and go to definition, from Anthropic's official marketplace |

## Before you install

Check `EngineAssociation` in your `.uproject`. A project on another version is not a reason to change the
project's engine.

- **5.8 and later:** nothing to build. The editor carries its own MCP server; after the install
  [epic-mcp.md](../engine-unreal/skills/unreal-editor-loop/references/epic-mcp.md) says how it is connected.
- **5.6 and older:** no way to the editor that anybody claims works. The other skills work.
- **5.7:** `engine-unreal` asks for the absolute path of `<Project>/Plugins/UnrealClaude`, the copy of
  [UnrealClaude](https://github.com/Natfii/UnrealClaude) that you built and placed in your own Unreal project. Clone it with its
  submodule, build it from the engine folder with `RunUAT` `BuildPlugin` for your platform, copy the output to
  `<Project>/Plugins/UnrealClaude` and run `npm install` in its `Resources/mcp-bridge` folder. The exact commands, the attribution
  that the bridge's licence requires and the security facts are in the README of `engine-unreal`. Read it first.

## Install

For 5.7:

```
/plugin install workshop-unreal --marketplace UmutKDev/claude-game-workshop
```

For every other version from a terminal. The dialog above does not accept an empty folder for UnrealClaude; here the note that a
required option is not set is expected:

```bash
claude plugin marketplace add UmutKDev/claude-game-workshop
claude plugin install workshop-unreal@claude-game-workshop
```

The editor must be running for the editor tools to appear. After the install,
`/engine-unreal:unrealclaude-setup` reads your engine version and shows the steps for it.

## Not tested

How Claude Code asks for the required path when `engine-unreal` arrives as a dependency of this
bundle was not observed. For Unreal 5.7: if the install does not ask, set `unrealclaude_dir` with the configure step
under `/plugin`, or install `engine-unreal` by itself as its README describes.

## The language server

`clangd-lsp` comes from another marketplace, `claude-plugins-official`, which Claude Code adds in
your first interactive terminal session. If that marketplace is missing, or if you update this
bundle with a Claude Code older than 2.1.319, the plugin is not installed and `claude plugin list`
shows this bundle as `failed to load`. The other plugins it installed still load. Install the
missing one, then start a new session:

```bash
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install clangd-lsp@claude-plugins-official
```

The plugin starts `clangd`, a program you install yourself. Without it Claude gets no
diagnostics, and the Errors tab of `/plugin` names the missing program. The command and the
conditions are in [language-server.md](../engine-unreal/skills/unreal-editor-loop/references/language-server.md)
of `engine-unreal`.

## What it leaves out

The other engine plugins, the tools (`blender-bridge`, `gen-media`) and the linked catalogs
(`gamedev`, `threejs-skills`). Install the ones you use, one by one.
