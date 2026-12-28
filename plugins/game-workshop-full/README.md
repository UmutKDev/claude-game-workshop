# game-workshop-full

A bundle. It installs everything `game-workshop` installs, plus the two skill catalogs this marketplace links
from other repositories. It has no skills, hooks or scripts of its own.

| Installed by this bundle | Source |
| --- | --- |
| `game-workshop` (seven core plugins) | this repository |
| `gamedev` (router and 82 skills for 12 engines) | gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0 |
| `threejs-skills` (18 three.js skills for r188) | CloudAI-X/threejs-skills, MIT |

Install:

```
/plugin install game-workshop-full --marketplace UmutKDev/claude-game-workshop
```

Two things to know before choosing this bundle over `game-workshop`:

- `gamedev` adds 83 skill descriptions to every session's skill listing. If that is more than you need,
  install `game-workshop` and add a smaller upstream bundle from the upstream marketplace instead.
- The linked catalogs are pinned to a reviewed commit, so they do not follow upstream automatically.
  `references/registry.json` records the pins.
