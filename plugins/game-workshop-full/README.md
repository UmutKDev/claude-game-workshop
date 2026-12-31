# game-workshop-full

A bundle. It installs everything `game-workshop` installs, the `engine-web` plugin, the two skill
catalogs this marketplace links from other repositories, and the TypeScript language server plugin of
Anthropic's official marketplace. It has no skills, agents, hooks or scripts of its own.

| Installed by this bundle | Source |
| --- | --- |
| `game-workshop` (the engine-neutral core: two base plugins and seven disciplines) | this repository |
| `engine-web` (everything about three.js games in the browser) | this repository |
| `gamedev` (router and 82 skills for 12 engines) | gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0 |
| `threejs-skills` (18 three.js skills for r188) | CloudAI-X/threejs-skills, MIT |
| `typescript-lsp` (TypeScript and JavaScript errors after an edit) | anthropics/claude-plugins-official, Apache-2.0 |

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

## The language server

`typescript-lsp` comes from another marketplace, `claude-plugins-official`, which Claude Code adds in
your first interactive terminal session. If that marketplace is missing, or if you update this
bundle with a Claude Code older than 2.1.319, the plugin is not installed and `claude plugin list`
shows this bundle as `failed to load`. The other plugins it installed still load. Install the
missing one, then start a new session:

```bash
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install typescript-lsp@claude-plugins-official
```

The plugin starts `typescript-language-server`, a program you install yourself. Without it Claude gets no
diagnostics, and the Errors tab of `/plugin` names the missing program. The command and the
conditions are in [language-server.md](../engine-web/skills/web-version-facts/references/language-server.md)
of `engine-web`.
