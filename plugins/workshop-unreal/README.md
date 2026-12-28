# workshop-unreal

A bundle for Unreal Engine projects. It installs the engine-neutral core of the claude-game-workshop
marketplace and the Unreal plugin in one step. It has no skills, agents, hooks or scripts of its
own.

| Installed by this bundle | What it adds |
| --- | --- |
| `game-workshop` | the engine-neutral core: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget` |
| `engine-unreal` | everything about Unreal: the editor bridge through UnrealClaude, the editor loop, and the Unreal side of hit events, frame capture and visual layers |

## Before you install

`engine-unreal` asks for a required path when it is installed: the absolute path of
`<Project>/Plugins/UnrealClaude`, the copy of [UnrealClaude](https://github.com/Natfii/UnrealClaude)
that you built and placed in your own Unreal project. Prepare it first. You run every step:

1. Check `EngineAssociation` in your `.uproject`. UnrealClaude declares Unreal Engine 5.7 and claims
   no other version. A project on another version is not a reason to change the project's engine.
2. Clone UnrealClaude with its submodule and build it from the engine folder with `RunUAT`
   `BuildPlugin` for your platform.
3. Copy the output to `<Project>/Plugins/UnrealClaude` and run `npm install` in its
   `Resources/mcp-bridge` folder.

The exact commands are in the README of `engine-unreal` under Setup. They need Unreal Engine 5.7
with what it needs to compile C++ on your platform, Node.js 18 or later with npm, and git. The same
README carries the attribution that the bridge's licence requires and the security facts of the
editor's HTTP server. Read it before you use the bridge.

## Install

```
/plugin install workshop-unreal --marketplace UmutKDev/claude-game-workshop
```

Give the path of `<Project>/Plugins/UnrealClaude` when the install asks for it. The editor must be
running for the editor tools to appear. After the install,
`/engine-unreal:unrealclaude-setup` repeats the steps with reasons and checks.

## Not tested

How Claude Code asks for the required path when `engine-unreal` arrives as a dependency of this
bundle was not observed. If the install does not ask, set `unrealclaude_dir` with the configure step
under `/plugin`, or install `engine-unreal` by itself as its README describes.

## What it leaves out

The other engine plugins, the tools (`blender-bridge`, `gen-media`) and the linked catalogs
(`gamedev`, `threejs-skills`). Install the ones you use, one by one.
