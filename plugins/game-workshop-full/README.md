# game-workshop-full

A bundle. It installs everything `game-workshop` installs, the `engine-web` plugin, and the two skill
catalogs this marketplace links from other repositories. It has no skills, agents, hooks or scripts
of its own.

| Installed by this bundle | Source |
| --- | --- |
| `game-workshop` (the engine-neutral core: two base plugins and five disciplines) | this repository |
| `engine-web` (everything about three.js games in the browser) | this repository |
| `gamedev` (router and 82 skills for 12 engines) | gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0 |
| `threejs-skills` (18 three.js skills for r188) | CloudAI-X/threejs-skills, MIT |

Install:

```
/plugin install game-workshop-full --marketplace UmutKDev/claude-game-workshop
```

Three things to know before choosing this bundle:

- `gamedev` adds 83 skill descriptions to every session's skill listing. If that is more than you need,
  install `game-workshop` or the bundle for your engine, and add a smaller upstream bundle from the
  upstream marketplace instead.
- The linked catalogs are pinned to a reviewed commit, so they do not follow upstream automatically.
  `references/registry.json` records the pins.
- The only engine plugin it installs is `engine-web`, which needs nothing prepared beforehand. For
  Godot, Unity or Unreal add `engine-godot`, `engine-unity` or `engine-unreal`, or install
  `workshop-godot`, `workshop-unity` or `workshop-unreal` next to this bundle. Read that plugin's
  README first: two of them ask for a required path when they are installed.
