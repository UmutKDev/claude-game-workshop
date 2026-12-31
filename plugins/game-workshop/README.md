# game-workshop

A bundle. It installs the engine-neutral core of the claude-game-workshop marketplace in one step:
the two base plugins and the ten disciplines. It has no skills, agents, hooks or scripts of its
own.

| Installed by this bundle | Layer | What it adds |
| --- | --- | --- |
| `studio-core` | Base | the working method, engine and version facts, the verification report check |
| `studio-team` | Base | the studio roster and the design documents its roles keep under `design/` |
| `render-pipeline` | Discipline | visual layers added one at a time |
| `hit-feel` | Discipline | the hit-event contract and impact layers |
| `game-audio` | Discipline | impact sound layering and loudness measurement |
| `asset-pipeline` | Discipline | the licence ledger and its commit gate |
| `perf-budget` | Discipline | frame-time records and like-for-like comparison |
| `cutscenes` | Discipline | the cutscene contract, one plan file per scene and its check |
| `game-genres` | Discipline | what 22 genres need first, and voxel games |
| `character-motion` | Discipline | figures that move without sliding or jumping, and the script that checks it |
| `level-building` | Discipline | levels and places, and a script that walks them |
| `game-interface` | Discipline | screens and settings, the display in play, a menu that belongs to the game, and checks for all three |

Install:

```
/plugin install game-workshop --marketplace UmutKDev/claude-game-workshop
```

## What it leaves out

- **Engine plugins.** Nothing in this bundle is about one engine. The disciplines work without an
  engine plugin and hand the engine-specific form to one when it is installed. To get the core and
  one engine in one step, install the bundle for your engine instead: `workshop-godot`,
  `workshop-unity`, `workshop-unreal` or `workshop-web`. Each of them installs this bundle too.
- **`engine-web`.** Before the layer restructure this bundle installed the three.js plugin, then
  named `browser-game`. It no longer does. Install `workshop-web` or `engine-web` to keep it.
- **Tools.** `blender-bridge` and `gen-media` depend on software you install yourself. Install the
  ones you use, one by one.
- **Linked catalogs.** For `gamedev` and `threejs-skills` as well, install `game-workshop-full`.
