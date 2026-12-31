# Working in this repository

A Claude Code plugin marketplace for making games. Our plugins live in `plugins/`. Two skill
catalogs, one language server plugin and one skill for finding skills are linked from other
repositories by pinned commit and are never copied here.

The full rules are in `CONTRIBUTING.md`. Read it before you add or change a skill, agent, hook,
script or plugin. The points below are the ones that are easy to break.

## Checks

- Run `npm run check` before you call a change done. It runs `sync:check`, `validate`,
  `catalog:check` and the tests, in that order, and stops at the first failure.
- Also run `claude plugin validate "plugins/<name>" --strict` for each plugin you changed. It does
  not read frontmatter; `npm run validate` does.
- Report which checks you ran and which you could not run. Never present an unrun check as passed.

## Generated and copied files

- `docs/CATALOG.md` is generated. Change the source file, then run `npm run catalog`.
- Each plugin that has hooks carries a copy of `shared/hook-io.mjs` as `hooks/lib/hook-io.mjs`; a
  plugin without hooks has none. Edit `shared/hook-io.mjs`, then run `npm run sync`.
- A plugin is installed alone: it cannot import from `shared/`, `scripts/` or another plugin, and
  it has no `node_modules`. In every `.mjs` and `.js` file under `plugins/`, `npm run validate`
  reports an import that leaves the plugin folder and a module that is not a `node:` built-in. A
  browser file may import what an import map in the plugin's own `.html` declares.

## Link, do not copy

- Do not paste content from the linked repositories. Give the method and the check, then point to
  the upstream skill as `gamedev:<name>` or `threejs-skills:<name>`, worded conditionally:
  "If the gamedev plugin is installed, also load ...; if it is not, name it as a suggestion."
- Never write a skill that tells Claude to install a plugin, package or MCP server for the user.
- A pin lives in `references/registry.json` and, for a marketplace entry, in
  `.claude-plugin/marketplace.json`. Change both together, with the full 40-character commit id,
  and only after reading the new commit. Steps: `references/README.md`.
- `scripts/verify-references.mjs` is the only script that uses the network. Run it only when the
  user asks for it.

## Layers

A plugin belongs to exactly one layer. The table of what goes where is in `CONTRIBUTING.md`
("Layers").

| Layer | Plugins |
| --- | --- |
| Base | `studio-core`, `studio-team`, `studio-coordinator` |
| Disciplines | `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres`, `character-motion`, `level-building`, `game-interface` |
| Engines | `engine-godot`, `engine-unity`, `engine-unreal`, `engine-web` |
| Tools | `blender-bridge`, `gen-media` |
| Bundles | `game-workshop`, `game-workshop-full`, `workshop-godot`, `workshop-unity`, `workshop-unreal`, `workshop-web` |
| Linked | `gamedev`, `threejs-skills`, `gdscript-lsp`, `find-skills` |

- Content about one engine lives in that engine's plugin: the editor bridge (MCP), the editor loop
  and the engine's form of each discipline's method. Content that is the same in every engine lives
  in the base or in a discipline. A fact lives in one place.
- A discipline skill works with no engine plugin installed. Where it needs the engine's form it
  names the engine skill conditionally, for all four engines when all four have one: "If the
  `engine-unity` plugin is installed, load `engine-unity:unity-hit-triggers` for the Unity form; if
  it is not, name it to the user as a suggestion and apply the engine-neutral steps."
- Outside `plugins/engine-*/` no file under `skills/` is named for one engine (`godot.md`,
  `unity.md`, `unreal.md`, `threejs.md`, or a name with `-godot`, `-unity`, `-unreal` or `-threejs`
  before the extension). `npm run validate` reports it; the fix is to move the file into that
  engine's plugin. A comparison whose rows are engines keeps a neutral name and may stay.
- A knowledge skill in an engine plugin starts with the engine's prefix: `godot-`, `unity-`,
  `unreal-`, `web-`. Action skills are exempt (for example `new-slice` and `playtest` in
  `engine-web`). `npm run validate` reports a knowledge skill without the prefix.
- `studio-team` holds the studio roster: the role agents and the design documents they own, which
  live in `design/` in the game project. Add a role or a design document there, not to a discipline
  or an engine plugin. `studio-team:design-documents` is the single source for those documents.
- `studio-coordinator` is for the project conversation of a Claude Code project, which gets its plugins from the
  claude.ai account. It has no dependency, and no bundle and no setup script installs it: a plugin that reaches a
  thread by two ways hides its own skills. `npm run validate` reports both.
- A bundle has no skill, agent, hook, script or workflow; its `dependencies` are the plugins it
  installs. `npm run validate` tells a bundle by its folders, not by its name.
- Language servers come from existing plugins; this repository writes none. A bundle names the one for
  its engine as a dependency, one skill of the engine plugin names it conditionally, and that
  skill's `references/language-server.md` holds the commands and the conditions. A plugin of
  Anthropic's official marketplace is written
  `name@claude-plugins-official`, which works because `allowCrossMarketplaceDependenciesOn` in
  `.claude-plugin/marketplace.json` lists that marketplace.
- A renamed plugin gets an entry in the `renames` map of `.claude-plugin/marketplace.json`, old
  name to new name. `npm run validate` reports an entry that points at a plugin the marketplace does
  not offer or that names a plugin that still exists.

## Skills, agents, hooks, scripts

- Skill frontmatter: `name`, a folded `description`, plus `disable-model-invocation: true` and
  `argument-hint` for action skills only. No other keys. A skill name is kebab-case, unique in the
  marketplace and not one of the names the linked plugins use.
- Descriptions are loaded into every session, so they are short. Knowledge skill: 160 to 360
  characters, in the order one verb-first sentence of what it does, "Use when ...", "Not for ..."
  with one pointer. Action skill (`disable-model-invocation: true`): 60 to 200 characters, what it
  does and what it writes, with no "Use when" and no "Not for". Agent: at most 260 characters, and
  every agent lists its `tools`. Do not pad a description to reach a minimum.
- Claude cannot load an action skill. In a skill, its reference files, an agent or a description,
  name one only as a command the user runs, with the leading slash ("the user can run
  `/asset-pipeline:record-asset`"), or point at the knowledge skill that carries the method.
  `npm run validate` reports a bare `plugin:action` mention; plugin READMEs are exempt.
- A skill body has `## Do this` and `## Verify` sections and 40 to 150 lines.
- Every `${CLAUDE_SKILL_DIR}/...`, `${CLAUDE_PLUGIN_ROOT}/...` and `references/<file>.md` a skill
  mentions must exist, and every `plugin:skill` reference to our own plugins must resolve. The two
  `${...}` forms are also checked in a skill's other `.md` files and in agents, and may not
  contain `..`.
- In `hooks.json` each event name holds matcher groups, and each group's `hooks` list holds the
  handlers. A misspelt event name or a group without a `hooks` list is an error here:
  `claude plugin validate` only warns about an unknown event, and the entry is ignored at runtime.
- Hooks use exec form (`"command": "node"`, `"args": ["${CLAUDE_PLUGIN_ROOT}/hooks/x.mjs"]`), a
  numeric timeout of at most 30 seconds, print nothing unless they have something specific to say
  and exit 0. Every hook is silent outside game projects except two: studio-core's version guard
  (it speaks wherever a version field changes) and perf-budget's session note (it speaks only where
  a measurement log exists).
- A hook finds the project with `projectDir(input)` or `gameDirs(input, isGame)` of `shared/hook-io.mjs`, never
  with `CLAUDE_PROJECT_DIR` alone: in a worktree session of the desktop app that variable names the main
  checkout, and above several clones it names no repository.
- A skill whose steps cannot start without an editor, a GPU or a person's eye or ear says so in its opening
  lines and points at `studio-core:where-work-runs`, because it may be read in a cloud thread.
- Each hook has tests in `tests/<plugin>/hooks.test.mjs`. `npm run validate` reports a plugin that
  has `hooks/hooks.json` and no such file; whether the file covers every hook is yours to check.
- Scripts are Node 18+, ESM `.mjs`, zero dependencies, no network. Export pure functions and test
  them with `node:test`. Guard the command-line part with the `startedDirectly()` real-path test
  the existing scripts end with. Write the least code that does the job.

## Plugins and project records

- Every plugin except `studio-core`, `studio-coordinator` and the bundles (which have no skills, agents, hooks,
  scripts or workflows) lists `"dependencies": ["studio-core@claude-game-workshop"]` in `plugin.json`, and its
  README says that installing it installs `studio-core` too. Every name in `dependencies` is a
  plugin of this marketplace, written `name@claude-game-workshop`, or a bundle's language server written
  `name@claude-plugins-official`: a plugin turned on for a
  claude.ai account loads with no marketplace of its own, and only a dependency that names one is
  documented to be found there. `npm run validate` reports a name it does not know; it cannot check
  one of another marketplace. A reference to any other plugin of this marketplace stays conditional,
  in both directions between a discipline and an engine plugin: "if `perf-budget` is installed ...;
  if it is not, name it as a suggestion and continue".
- Raise `version` in `plugin.json` in every change to a plugin's files or its `dependencies`, a
  bundle included. With the version unchanged, `claude plugin update` leaves installed copies as
  they are. `npm run validate` cannot see a missing raise.
- A marketplace entry carries the plugin's folder name, which is also the `name` in its
  `plugin.json`, and a source that starts with `./`.
- Skills and tools keep their records in the user's game project, in the `game-records/` folder:
  `baseline.json`, `iterations.md`, `perf-log.jsonl`, `asset-ledger.json` and `frames/` (before
  and after captures named `NN-<change>-before.png` and `NN-<change>-after.png`, NN being the
  entry number, and one folder for each cutscene with its stills). Everything under `game-records/` is a record, never an asset that needs a licence
  entry.
- `studio-core:one-variable-iteration` is the single source for this layout and for the
  `iterations.md` entry format (Change, Player should notice, Check, Result, Decision). Other
  skills refer to it; they add no fields and define no variant.
- The design documents of `studio-team` are plans, not records: they live in `design/` in the game
  project and add nothing to `game-records/`.

## Facts and language

- Take facts and numbers from `docs/source/source-notes.md` and `references/registry.json`. The
  numbers in the source notes (60 ms, 16.7 ms, 33.3 ms) are examples, not targets. Cite post numbers
  and timecodes only as the notes give them, for example "post 14 (00:05.9 to 00:13.9)".
- In engine snippets use long-stable APIs, state the version the snippet was written against, and
  tell the reader to confirm against the installed version.
- Everything in this repository is English: skills, descriptions, agents, reference files, READMEs,
  `docs/`, code comments, test names and the messages scripts and hooks print. Numbers use a
  decimal point (16.7 ms) and timecodes the form mm:ss.t (00:18.3). No hype words, emojis or
  em-dash chains.
- `npm run validate` reports a Turkish letter, a name from before the rename and a timecode with a
  decimal comma in any text file. The author's name is exempt, and so are the files listed in
  `ENGLISH_EXCEPTIONS` in `scripts/validate.mjs`.
- Two things are behaviour, not text, and stay: the vague-request and report patterns in the
  studio-core hooks also recognise Turkish wording, and `perf-log.mjs` also reads decimal commas
  such as `16,7 16,6`. Keep that code, its tests and the examples of that input, and describe it in
  English.

## Threads on this repository

This repository can itself be run as a Claude Code project. The text for the project and the environment is what
`/studio-core:project-setup` prints; `scripts/cloud/setup.mjs` is this repository's copy of its script, and only the
settings at its top may differ from the template (`tests/repo/cloud-setup.test.mjs` compares them).

- A first message that begins with `Order:` is a work order: load `studio-team:thread-work-order`. Before any other work
  load `studio-core:where-work-runs`.
- In the cloud: every skill, hook, script and test here, `npm run check`, and all code of `examples/duskway/`. Nothing
  has to be installed for the checks; they need Node only.
- On the owner's computer: Blender, how Duskway looks, feels and sounds, its frame times, its pictures and clips, and
  `claude -p`.
- One owner per plugin folder. Three files are shared by every change and have one owner at a time:
  `.claude-plugin/marketplace.json`, `shared/hook-io.mjs` with its copies, and `scripts/validate.mjs`.
- `docs/CATALOG.md` is generated: on a conflict take either side and run `npm run catalog` again.
- A thread works on a branch of its own, commits and pushes before every pause, and never on `main`. The owner merges.
- Without a person, no picture, feel or sound is called right.
