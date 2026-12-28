# workshop-web

A bundle for three.js games that run in the browser. It installs the engine-neutral core of the
claude-game-workshop marketplace and the web plugin in one step. It has no skills, agents, hooks or
scripts of its own.

| Installed by this bundle | What it adds |
| --- | --- |
| `game-workshop` | the engine-neutral core: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget` |
| `engine-web` | everything about three.js in the browser: the starter slice, playtesting with real input, and the web side of hit events, frame capture and visual layers |

## Before you use it

`engine-web` asks for nothing at install time and connects to no editor. There is no server to
build. To open a slice you need:

- a current browser, and a static file server to open the page over http (a `file://` address does
  not load module scripts)
- network access to `cdn.jsdelivr.net` when the page loads, because the starter template takes
  three.js from that CDN; Claude asks before it opens the page
- optionally Node 18 or later, for the template's own tests

## Install

```
/plugin install workshop-web --marketplace UmutKDev/claude-game-workshop
```

After the install, `/engine-web:new-slice` with a game idea sets up a small playable slice, and
`/engine-web:playtest` tries a build with real input. Only you can start these two commands.

## What it leaves out

The other engine plugins, the tools (`blender-bridge`, `gen-media`) and the linked catalogs. For
`gamedev` and `threejs-skills` as well, install `game-workshop-full`, which installs everything this
bundle installs.
