# game-workshop

A bundle. It installs the seven core plugins of the claude-game-workshop marketplace in one step and has no
skills, hooks or scripts of its own.

| Installed by this bundle | What it adds |
| --- | --- |
| `studio-core` | the working method, engine and version facts, the verification report check |
| `render-pipeline` | visual layers added one at a time |
| `hit-feel` | the hit-event contract and impact layers |
| `game-audio` | impact sound layering and loudness measurement |
| `asset-pipeline` | the licence ledger and its commit gate |
| `perf-budget` | frame-time records and like-for-like comparison |
| `browser-game` | a three.js playable slice and playtesting |

Install:

```
/plugin install game-workshop --marketplace UmutKDev/claude-game-workshop
```

The editor bridges (`godot-bridge`, `unreal-bridge`, `blender-bridge`) and `gen-media` are not part of
this bundle, because each depends on software you install yourself. Install the ones you use.
For the linked skill catalogs as well, install `game-workshop-full` instead.
