# workshop-godot

A bundle for Godot projects. It installs the engine-neutral core of the claude-game-workshop
marketplace and the Godot plugin in one step. It has no skills, agents, hooks or scripts of its own.

| Installed by this bundle | What it adds |
| --- | --- |
| `game-workshop` | the engine-neutral core: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres`, `character-motion`, `level-building`, `game-interface` |
| `engine-godot` | everything about Godot: the editor bridge through godot-mcp, the run-and-fix loop, and the Godot side of hit events, frame capture, visual layers and cutscenes |
| `gdscript-lsp` | the GDScript language server of the open Godot editor, linked from CDickensonGMaker/gdscript-lsp (MIT) |

## Before you install

`engine-godot` asks for a required path when it is installed: the absolute path of `build/index.js`
of [godot-mcp](https://github.com/Coding-Solo/godot-mcp), built by you from source at commit
`1209744fad78f3998f98c7394fd0f6ef50da5281`. Build it first.

```bash
git clone https://github.com/Coding-Solo/godot-mcp.git
cd godot-mcp
git checkout 1209744fad78f3998f98c7394fd0f6ef50da5281
npm install
npm run build
```

The build needs Node.js 18 or later with npm, and git. The plugin starts `node` on that file and
never uses `npx`, because the package published on npm predates a security fix. The reason, the
Godot versions the server targets and what the source build still leaves open are in the README of
`engine-godot`. Read it before you run the server on a project.

## Install

```
/plugin install workshop-godot --marketplace UmutKDev/claude-game-workshop
```

Give the path of `build/index.js` when the install asks for it. After the install,
`/engine-godot:godot-mcp-setup` repeats the build steps with reasons and checks.

## The language server

`gdscript-lsp` needs Node 18 or later on PATH and asks for nothing. It works while the Godot 4 editor
is open on your project; with no editor open it stays silent. The conditions are in
[language-server.md](../engine-godot/skills/godot-run-fix-loop/references/language-server.md) of
`engine-godot`. If you update this bundle with a Claude Code older than 2.1.319, install it yourself:
`claude plugin install gdscript-lsp@claude-game-workshop`.

## Not tested

How Claude Code asks for the required path when `engine-godot` arrives as a dependency of this
bundle was not observed. If the install does not ask, set `godot_mcp_entry` with the configure step
under `/plugin`, or install `engine-godot` by itself as its README describes.

## What it leaves out

The other engine plugins, the tools (`blender-bridge`, `gen-media`) and the linked catalogs
(`gamedev`, `threejs-skills`). Install the ones you use, one by one.
