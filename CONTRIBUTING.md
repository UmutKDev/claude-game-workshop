# Contributing

Every skill, agent, hook, script, plugin and worked example added to this repository follows the rules below. `npm run check` checks most of them. This document says which ones it cannot check.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) describes how the repository is built and why. [references/README.md](references/README.md) explains the registry of linked repositories.

## Running the checks

```bash
npm run check
```

The command runs four steps in order and stops at the first failure:

| Step | Command | What it checks |
| --- | --- | --- |
| 1 | `npm run sync:check` | Is `hooks/lib/hook-io.mjs` in every plugin that has hooks identical to `shared/hook-io.mjs`? |
| 2 | `npm run validate` | The marketplace and its `renames` map, the manifests and dependency names, the READMEs, skill and agent frontmatter, the files that skills and agents point at, how action skills are mentioned, the layer rules, hook definitions and the presence of hook tests, the modules that scripts import, and the language of every text file |
| 3 | `npm run catalog:check` | Is `docs/CATALOG.md` up to date? |
| 4 | `npm test` | Every `*.test.mjs` file under `tests/`, `plugins/` and `examples/` |

Also run this for each plugin you changed:

```bash
claude plugin validate "plugins/<plugin>" --strict
```

`claude plugin validate` checks the manifest but does not read frontmatter. Only `npm run validate` catches a typo in frontmatter. Run both.

Commands that repair:

| Problem | Command |
| --- | --- |
| The `hook-io.mjs` copies differ | `npm run sync` |
| The catalog is out of date | `npm run catalog` |

Node 18 or later is enough. The repository has no dependencies, so `npm install` is not needed. The audio measurement test needs FFmpeg. Without FFmpeg that test is skipped.

When you finish a change, state separately which checks you ran and which you could not run. Do not present a check you did not run as passed.

## Link, do not copy

Content from another repository does not enter this one. The `gamedev` plugin carries 83 skills and `threejs-skills` carries 18. We do not rewrite them.

- When you cover a topic that the linked repositories also cover, the skill gives the method and the check. For the detail of an engine API it points to the skill in the linked catalog.
- Point to a skill of a linked catalog conditionally: "If the gamedev plugin is installed, also load `gamedev:camera-systems`; if it is not, name it to the user as a suggestion and continue."
- Never have a skill tell Claude to install a plugin, package or MCP server.
- Before you send a reader to a new repository or site for a tool, a skill or an asset, add it to `references/registry.json`. The steps are in [references/README.md](references/README.md). A page that is only the source of a statement needs no entry: link it where the statement stands.

## Layers

A plugin belongs to exactly one layer. Content that is about one engine lives in that engine's plugin. Content that is the same in every engine lives in the base or in a discipline.

| Layer | Plugins | Holds |
| --- | --- | --- |
| Base | `studio-core`, `studio-team`, `studio-coordinator` | The method, the hooks, the studio roster and its design documents, and the coordinator of a Claude Code project |
| Disciplines | `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres`, `character-motion`, `level-building`, `game-interface` | Engine-neutral rules, tools and tests |
| Engines | `engine-godot`, `engine-unity`, `engine-unreal`, `engine-web` | The editor bridge (MCP), the editor loop, and the engine-specific side of each discipline |
| Tools | `blender-bridge`, `gen-media` | Tools outside a game engine |
| Bundles | `game-workshop`, `game-workshop-full`, `workshop-godot`, `workshop-unity`, `workshop-unreal`, `workshop-web` | One-step installs, no content |
| Linked | `gamedev`, `threejs-skills`, `gdscript-lsp`, `find-skills` | Upstream plugins, each pinned to a commit |

`docs/CATALOG.md` lists the plugins in this order.

### Where does new content go?

| The content | Where it goes |
| --- | --- |
| A method, a check or a tool that is the same in every engine | The discipline it belongs to, or `studio-core` when every discipline needs it |
| The form a method takes in one engine: API names, editor steps, a capture procedure, a probe | That engine's plugin, as a knowledge skill or a file in its `references/` |
| The connection to an engine's editor (MCP) and the editor loop | That engine's plugin |
| A language server for an engine's language | Not in this repository. The engine's bundle names an existing plugin as a dependency, from `claude-plugins-official` when it has one, otherwise as a linked entry with a pinned commit. The commands and the conditions go in `references/language-server.md` of the engine plugin's loop or version skill. |
| A role of the studio roster, or a design document that a role writes | `studio-team` |
| How the project conversation of a Claude Code project splits and sends out work | `studio-coordinator`. How a thread carries it out goes into `studio-team:thread-work-order` |
| A tool that runs outside a game engine | A tools plugin |
| A new engine | A new plugin named `engine-<engine>` |

### The rules

- A fact lives in one place. A discipline skill does not repeat what an engine skill says, and an engine skill does not repeat the method.
- A discipline skill works with no engine plugin installed. The engine-neutral method, the checks and the tools stay complete in it.
- Where a discipline skill needs the engine's form, it names the engine skill conditionally: "If the `engine-unity` plugin is installed, load `engine-unity:unity-hit-triggers` for the Unity form; if it is not, name it to the user as a suggestion and apply the engine-neutral steps." When the method has a form in all four engines, the skill names all four engine plugins this way.
- An engine plugin refers to a discipline conditionally too ("if `hit-feel` is installed ..."), never as a dependency. Every discipline and every engine plugin lists `"dependencies": ["studio-core@claude-game-workshop"]`.
- A comparison whose rows are engines may stay in a base, discipline or tools file when the file is about the comparison. Examples are the "where to look" part of the baseline schema, the audit checklist, the Blender export conventions and the test-runner table in `hit-feel:melee-hit-test`. A file or a section that is wholly about one engine moves to that engine's plugin.
- Outside `plugins/engine-*/` no file under `skills/` is named for a single engine. That covers `godot.md`, `unity.md`, `unreal.md` and `threejs.md`, and every name that contains `-godot`, `-unity`, `-unreal` or `-threejs` before the extension, such as `capture-godot.md`. The fix is to move the file into that engine's plugin.
- The name of a knowledge skill in an engine plugin starts with the engine's prefix, which is the plugin name without `engine-`: `godot-`, `unity-`, `unreal-`, `web-`. Action skills are outside this rule, because the user starts them by name. Three of them have a name without the prefix: `new-slice` and `playtest` in `engine-web`, and `unrealclaude-setup` in `engine-unreal`.
- An engine skill states the engine version its snippets were written against and tells the reader to confirm against the installed version.
- A bundle has no skill, agent, hook, script or workflow. It lists the plugins it installs in `dependencies` and holds nothing but its manifest and its README. Each engine has a bundle that installs the engine-neutral core (`game-workshop`) together with that engine's plugin: `workshop-godot`, `workshop-unity`, `workshop-unreal`, `workshop-web`.
- `studio-team` holds the roster: the role agents and the design documents they own. A discipline or an engine plugin adds no role. The design documents live in `design/` in the game project, and `studio-team:design-documents` is the single source for their names, owners and limits.

The linter checks three of these. It reports a skill file named for one engine outside the engine plugins. It reports a knowledge skill in an `engine-<x>` plugin whose name does not start with `<x>-`. It tells a bundle by its folders, not by its name: a plugin with none of `skills/`, `agents/`, `hooks/`, `scripts/` and `workflows/` is a bundle, and every other plugin except `studio-core` and `studio-coordinator` must depend on `studio-core`. It reports a dependency of `studio-coordinator` and a plugin that depends on it: that plugin comes from the claude.ai account, and a thread must not get a second copy. It also reports an entry of the `renames` map in `.claude-plugin/marketplace.json` that points at a plugin the marketplace does not offer, or that names a plugin that still exists.

The linter cannot check the rest. Whether a file with a neutral name is wholly about one engine, whether a fact is written in two places and whether a discipline skill is complete without an engine plugin are yours to check.

## Adding a skill

The location is `plugins/<plugin>/skills/<skill-name>/SKILL.md`. The name is written in lower case with hyphens, equals the folder name and is unique across the marketplace. The 83 names the `gamedev` plugin uses and names that start with `threejs-` cannot be used. A knowledge skill in an engine plugin starts with the engine's prefix (see [Layers](#layers)).

The frontmatter carries only these keys:

| Key | Rule |
| --- | --- |
| `name` | The folder name |
| `description` | A folded block (`>-`). Its length depends on the kind of skill; see the table below. |
| `disable-model-invocation` | Only on action skills, `true` |
| `argument-hint` | Only on action skills that take input |

`allowed-tools`, `model`, `context`, `hooks` and `paths` are not used.

Keep the description short. Claude Code loads the description of every skill into every session, so a long description takes room in every session. There are two kinds of skill and their rules differ:

| Kind | How to tell | Description length | Parts of the description |
| --- | --- | --- | --- |
| Knowledge skill | It has no `disable-model-invocation`. Claude loads it by itself when it is needed. | 160 to 360 characters | The three parts below, in this order |
| Action skill | It has `disable-model-invocation: true`. Only the user starts it. | 60 to 200 characters | What it does and what it writes |

The description of a knowledge skill has three parts, in this order:

1. One sentence that starts with a verb and says what the skill does
2. `Use when ...`, with the most telling symptoms
3. `Not for ...`, with the boundary and one pointer to the right skill

The description of an action skill has no `Use when` and no `Not for`. In both kinds keep the most important trigger phrases. Remove repetition, lists that name every case and long routing notes. Do not pad a description to reach the minimum: say the same things, tighter.

The linter checks six things in a description: its length, that the parts are present, that they are in order, that the description is a folded block, that an action skill's description has no `Use when` or `Not for`, and that it has no part in Turkish, which descriptions carried before the repository became English only. It also reports `argument-hint` on a knowledge skill as an error.

The body is written in the imperative and is 40 to 150 lines long. The order of its sections:

1. `# Title` and two or three sentences that say what the skill guarantees
2. A `Source notes:` line. Write the post number and the timecode in the form the source notes give them: `post 04 (00:20.6)`. Do not invent a timecode the notes do not have.
3. Numbered steps under `## Do this`. The first step is usually to read the engine and its version from the project (`studio-core:engine-version-check`). The game's existing controls (key and input layout) are kept.
4. Observable checks and expected results under `## Verify`. The section ends with the instruction to report which checks were run and which were not.
5. `## Common mistakes`

The linter reports an empty body and a missing `## Do this` or `## Verify` heading as errors. It warns when the body is shorter than 40 lines or longer than 150.

Every technique a skill teaches says three things: what the player notices, how to apply it, and which test judges it.

A skill whose steps cannot start without an editor, Blender, a GPU, the player's machine or a person's eye or ear says so before its `Source notes:` line and points at `studio-core:where-work-runs`. It may be loaded in a cloud thread, where none of these is present.

Long content goes into `references/<topic>.md` in the skill folder. These files are 40 to 200 lines long. `SKILL.md` says which file to read in which case. Content about one engine does not go into a reference file of a base, discipline or tools skill. It goes into that engine's plugin (see [Layers](#layers)), and the skill points at the engine skill conditionally.

Write file paths like this:

- A file in the skill's own folder: `${CLAUDE_SKILL_DIR}/...`
- A script of the plugin: `node "${CLAUDE_PLUGIN_ROOT}/scripts/x.mjs" ...` (with the quotes)
- Another skill: `plugin:skill`, for example `perf-budget:benchmark-route`

Every path and every `references/<file>.md` the body mentions must exist. The linter reports a file that does not exist as an error. It also looks for `${CLAUDE_SKILL_DIR}/...` and `${CLAUDE_PLUGIN_ROOT}/...` paths in the other `.md` files of the skill folder and in agent files. A path that contains `..` is an error too, because an installed plugin sees only its own folder.

Numbers and facts come from the source notes, `docs/source/source-notes.md`. The numbers in the notes are examples: 60 ms is the value the prompt in post 14 asks for, and 16.7 ms and 33.3 ms are example budgets. Do not present them as targets. In engine snippets use only APIs that have been stable for a long time, state the version the snippet was written against, and ask the reader to confirm against the installed version.

### Mentioning action skills

Claude cannot load a skill that has `disable-model-invocation: true`. Only the user starts it. So knowledge skills, agent bodies and descriptions do not present an action skill as a skill to load, and they do not write it as a step Claude carries out. There are two correct ways:

- Write the action skill as a command the user runs, with the leading slash: "the user can run `/asset-pipeline:record-asset`".
- Point at the knowledge skill that carries the same method:

| Topic | Knowledge skill to point at |
| --- | --- |
| Recording an asset | `asset-pipeline:license-ledger` |
| Adding a visual layer | `render-pipeline:staged-scene-build` |
| Fixed test conditions | `studio-core:one-variable-iteration` |
| Measuring a run | `perf-budget:benchmark-route` |
| Trying the game with real input | `engine-web:web-real-input-playtest` |
| Hit feedback | `hit-feel:impact-layers` |

The linter reads every `.md` file under `skills/` and `agents/`. It reports the name of an action skill that has no leading slash as an error. It works out the list of action skills from the frontmatter by itself. Plugin READMEs are outside this rule, because people read them, not Claude.

## Adding an agent

The location is `plugins/<plugin>/agents/<name>.md`. Do not write an agent unless a separate context or a restricted set of tools is needed. The number of agents is not a measure of capability. A role of the studio roster (a director, a designer, a lead) is an agent of `studio-team` and of no other plugin.

The frontmatter keys are `name`, `description`, `tools` and the optional `color` and `model`. `name` equals the file name. `tools` is required and is a single line separated by commas. Without that line the agent is not limited to the list. A read-only agent gets `Read, Grep, Glob, Bash`. The description is at most 260 characters and says what the agent is for and when to delegate to it. Write a description that contains a colon followed by a space as a folded block (`>-`). In a plain value that pair breaks the YAML.

The body is 40 to 100 lines: the role in two sentences, the expected inputs, the path to follow, the exact form of the output, and the hard rules. In every agent the hard rules include these: make one change at a time, keep the game's existing controls (key and input layout), report the checks you ran and the checks you did not run separately, install nothing.

## Adding a hook

A hook is defined in `plugins/<plugin>/hooks/hooks.json`. The file has the keys `description` and `hooks` at the top level. Under `hooks` each event name carries a list of groups. Each group holds its handlers in its own `hooks` list:

```json
{
  "description": "...",
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash", "hooks": [
        { "type": "command", "command": "node", "args": ["${CLAUDE_PLUGIN_ROOT}/hooks/<file>.mjs"], "timeout": 10 }
      ] }
    ]
  }
}
```

`timeout` is required, is a number without quotes and may not exceed 30 seconds. The path in `args` starts with `${CLAUDE_PLUGIN_ROOT}/`, points at a file of the plugin itself and contains no `..`. The linter checks all of these.

`claude plugin validate` only warns about an event name it does not know, and Claude Code does not run that entry. So the linter reports two cases as errors: a misspelt event name such as `PreTooluse`, and a group whose `hooks` list is empty or missing.

A hook follows these rules:

- It prints nothing unless it has something specific to say. It exits with code 0 in every case. It does not crash on empty or broken input either.
- It stays silent outside a game project. Two hooks are outside this rule on purpose. The version guard of `studio-core` speaks wherever a version field changes. The session note of `perf-budget` speaks only in a project that has a measurement log (`game-records/perf-log.jsonl`).
- A hook that decides whether it is in a game project follows the three rules `studio-core` applies (`plugins/studio-core/hooks/lib/project.mjs`). A hook that looks at one file asks about the folder of that file each time, because a session above several clones edits more than the game. A hook that looks at the session remembers only a "yes" and asks again after a "no", because this may be the session that creates the game. It counts an engine only in the project root or one folder below it. It also recognises a three.js project that pins the library through an import map or a CDN address in an `.html` file. Plugins cannot import from one another, so copy the logic you need into your own plugin.
- It finds the project with `projectDir(input)`, or the games of a session above several clones with `gameDirs(input, isGame)`, never with `CLAUDE_PROJECT_DIR` alone. That variable stays at the folder the session started in. In a worktree session of the desktop app it names the main checkout, and in a cloud session with several repositories the folder above them, so a hook that trusts it reads the wrong files without a word.
- It runs a cheap text test before it touches the file system.
- It gives a reminder on one subject only once in a session (`sessionState`).
- It does not use the network. It starts no child process other than `git`.
- It uses only these outputs: `additionalContext`, `permissionDecision` (`ask` or `deny`) for PreToolUse, and `decision: block` for Stop.
- Behaviour the user may change goes into the `userConfig` field of `plugin.json`. Keys are written in `snake_case`, and the hook reads the value with `option('key', fallback)`.

The shared helpers are in `shared/hook-io.mjs`. An installed plugin sees only its own folder, so every plugin that has hooks carries a copy of the file as `hooks/lib/hook-io.mjs`. Edit only `shared/hook-io.mjs`, then run `npm run sync`. Do not change the copies by hand.

Every hook has a test: `tests/<plugin>/hooks.test.mjs`. The test uses the helper `tests/helpers/run-hook.mjs` and covers five cases: the case in which the hook must speak, an unrelated case, a folder that is not a game project, the case in which the setting is off, and empty input. The linter reports an error when a plugin that has `hooks/hooks.json` lacks this test file. It cannot check that the file covers every hook and all five cases. That is yours to check.

## Adding a script

Scripts live under `plugins/<plugin>/scripts/`. They run on Node 18 and later, have the `.mjs` extension, have no dependencies and do not use the network.

- Export the logic as pure functions. Guard the command-line part with the `startedDirectly()` test the existing scripts end with. The test compares the real path of the script's own file with the real path of `process.argv[1]` (`realpathSync`). Do not compare `import.meta.url` with `process.argv[1]` directly. That comparison fails when the script is started from a folder reached through a symbolic link (symlink), and the script then exits with code 0 without printing anything.
- Import only files of your own plugin and built-in modules written with the `node:` prefix (`node:fs`). Do not import from `shared/`, from `scripts/` at the repository root, from another plugin or from an npm package. An installed plugin sees only its own folder and has no `node_modules`. The linter checks this in every `.mjs` and `.js` file under `plugins/`. The one exception is a file that runs in a browser: it may import a module that the import map in the plugin's own `.html` file declares. `three` in the `engine-web` template is such a module.
- Error messages are one line. A failed check or broken data exits with code 1, wrong usage with code 2.
- Mark a known limit with a `// shortcut: <the limit>, <when to improve it>` comment.
- A comment says only the reason the code cannot show.
- Every piece of logic that is not trivial has a `node:test` test under `tests/<plugin>/`.
- Write the least code that does the job. Add no option, wrapper or abstraction nobody asked for.

The repo tools are under `scripts/` and follow the same rules. The only script that uses the network is `scripts/verify-references.mjs`.

## Project records

Skills and tools keep their records in the game project, in the `game-records/` folder. The names are fixed:

| Path | Content |
| --- | --- |
| `game-records/baseline.json` | The fixed test conditions |
| `game-records/iterations.md` | One entry per change |
| `game-records/perf-log.jsonl` | Measurements |
| `game-records/asset-ledger.json` | The source and licence of every asset |
| `game-records/frames/` | Captures from before and after a change, and one folder for each cutscene with its stills |

Captures are named `NN-<change>-before.png` and `NN-<change>-after.png`. `NN` is the number of the entry in `iterations.md`.

Everything under `game-records/` is a record. None of it is an asset that needs a licence entry.

The single source for this layout is the skill `studio-core:one-variable-iteration`. Any other skill refers to it and defines no layout of its own. The one format of an `iterations.md` entry is there too: a heading that carries the number, the date and the change, with five lines below it. The lines are named `Change`, `Player should notice`, `Check`, `Result` and `Decision`. `Decision` is either `keep` or `revert`. A plugin writes its own facts (the measured loudness, the difference that was heard) into the `Check` and `Result` lines. It adds no new line and no other heading format.

The design documents of `studio-team` are not records. They live in `design/` in the game project and state what is intended, while `game-records/` states what was measured and tested. The single source for the design documents is the skill `studio-team:design-documents`. It adds no record and no field to `game-records/`.

## Worked examples

`examples/` holds worked examples: game projects built with the method and kept in the repository to show it. `examples/duskway/` is the first. An example is not a plugin: it is not in the marketplace and no plugin depends on it. What building one shows about a plugin is written into the example's `plugin-findings.md` as a finding; changing the plugin is a separate change.

- Its tests are `*.test.mjs` files in the example's own folder. `npm test`, the fourth step of `npm run check`, runs them with the rest. Like every other test they need no dependency and must run on Node 18 or later.
- It copies nothing from a linked repository. "Link, do not copy" holds here as it does in a plugin. A library such as three.js is loaded at one pinned version and is not stored in the example.
- It adds no asset without a ledger entry. Every asset file the example holds (a model, a texture or other image, a sound, a font) has an entry in the example's own `game-records/asset-ledger.json`. Check it with `node plugins/asset-pipeline/scripts/asset-ledger.mjs check --root examples/<name>`. Duskway's ledger has an entry for each of its six packed model files.
- It keeps its plans in `design/` and its records in `game-records/`, as any game project does (see [Project records](#project-records)), and its README says what was run and what was not.
- The stills and clips that a README shows live in `docs/media/<name>/`. They are made from the example's own recorded frames, and a README beside them gives the commands that remake them.

The linter reads an example's text files for language only. The other rules above are yours to check.

## Adding a plugin

1. Decide which layer the plugin belongs to (see [Layers](#layers)). A plugin for one engine is named `engine-<engine>`. `docs/CATALOG.md` tells an engine by that name and a bundle by its lack of content, and it lists every other plugin as a discipline unless the name is in `BASE` or `TOOLS` in `scripts/catalog.mjs`. Add a new base or tools plugin to that list.
2. Write `plugins/<name>/.claude-plugin/plugin.json`. `name` equals the folder name. Names that start with `claude-`, `anthropic-`, `anthropics-` or `cc-plugin-` cannot be used.
3. The manifest holds: `"version": "0.1.0"`, a `description` of two sentences, `"author": { "name": "Umut Kızıloğlu" }`, `"license": "MIT"`, `keywords`, `network` and `dependencies`. If the plugin reaches no network host, write `"network": { "hosts": [] }`.
4. Write `"dependencies": ["studio-core@claude-game-workshop"]` in the manifest. The marketplace is named because a plugin that a user turns on for a claude.ai account loads with no marketplace of its own, and the documentation says how such a copy finds its dependencies only for an entry that names one. Most skills start with `studio-core:engine-version-check`, and the records use the format `studio-core` defines. So a plugin that is installed alone must bring `studio-core` along. Two cases are outside this rule: `studio-core` itself and the bundles. A bundle has no skill, agent, hook, script or workflow of its own and only installs other plugins: its `dependencies` are the plugins it installs. Every name in `dependencies` must be a plugin of this marketplace: a folder under `plugins/` or an entry in `.claude-plugin/marketplace.json`. The linter reports a name it does not know as an error, for example `render-pipline`. Write a plugin of another marketplace as `name@marketplace`. The linter cannot see the other marketplace, so it cannot check that name.
5. When you refer to another plugin of this marketplace, word it conditionally: "If `perf-budget` is installed ...; if it is not, name it as a suggestion and continue."
6. Do not add `homepage` or `repository`. Do not declare the paths `skills`, `agents`, `commands` or `hooks`. Claude Code finds the default folders by itself.
7. Write `plugins/<name>/README.md` in 60 to 140 lines. The README covers:
   - What the plugin is for
   - The skill table, and which skills the user starts
   - Agents, hooks and settings
   - What must be installed, and that installing the plugin installs `studio-core` too
   - What the plugin deliberately does not do

   The install line is exactly this: `/plugin install <name> --marketplace UmutKDev/claude-game-workshop`.

   The bundles are outside the line limits. Their READMEs name the plugins they install and give the install line.

   The linter looks for at least 40 words and the install line in a README, and reports a Turkish section as an error. When the manifest depends on `studio-core`, it also requires the README to name `studio-core`. It does not count lines.
8. Add the plugin to `.claude-plugin/marketplace.json` with `"source": "./plugins/<name>"`. The `name` of the entry equals the folder name. Every folder under `plugins/` must be listed in the marketplace.
9. Run `npm run catalog` and then `npm run check`.

The linter also checks the types of the values in a manifest: `version` must be text made of three numbers, and `network` must be an object that carries a `hosts` list.

### Renaming or removing a plugin

The name of a marketplace entry is what users installed, so a rename is recorded. Move the folder, the `name` in `plugin.json`, the marketplace entry, the folder under `tests/`, every `plugin:skill` reference and every MCP tool prefix (`mcp__plugin_<plugin>_<server>__`) to the new name. Then add the old name to the `renames` map at the top of `.claude-plugin/marketplace.json`, with the new name as its value. For a plugin that was removed the value is `null`.

The linter reports a `renames` entry whose new name the marketplace does not offer, and one whose old name is still an entry or a folder under `plugins/`. It does not look for the old name in text, so search for it yourself.

### Raising the version

Claude Code keeps one installed copy of a plugin per `version`. With the version unchanged, `claude plugin update` answers that the plugin is at the latest version, and the user keeps the old files and the old dependency list. Raise `version` in `plugin.json` in every change to a plugin's files or to its `dependencies`, a bundle included: the third number for a correction, the second for new, moved or removed content. The linter does not read the history, so it cannot report a missing raise.

## Updating a pin

The commit id of a linked repository is written in two places: `references/registry.json` and, for a marketplace entry, `.claude-plugin/marketplace.json`. Change both together. All the steps are in [references/README.md](references/README.md). Do not change the id before you have read the new commit.

## Language and style

- Everything in the repository is English: skills, descriptions, agents, reference files, READMEs, documentation, code comments, test names, and the messages that scripts and hooks print. Claude still answers the user in the user's own language.
- Numbers use English notation: a decimal point (`16.7 ms`, `-14.7 dBFS`) and timecodes as `mm:ss.t` (`00:18.3`).
- Handling input from another locale is behaviour, not text, and it stays. The vague-request hook and the evidence gate of `studio-core` also recognise Turkish wording, and `perf-log.mjs` also reads decimal commas such as `16,7 16,6`. Describe such behaviour in English and keep the code, its tests and the examples of that input.
- The linter reports three things as errors in every text file: a Turkish letter, a name the repository had before it was renamed, and a timecode written with a decimal comma. The author's name is exempt everywhere. A file that holds input in another language on purpose is exempt when it is listed in `ENGLISH_EXCEPTIONS` in `scripts/validate.mjs`: the two `studio-core` hooks named above and the tests of `studio-core`. Add a file to that list only when the text is input the code must handle.
- Write plainly and concretely. Use no hype words, no emojis and no sentences chained with em dashes. Use a table for a comparison.
- Report promotional claims together with their scope. A duration depends on the hardware. A number of roles is not a workforce. A technique named on screen does not prove that the code uses that technique.
