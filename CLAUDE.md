# Working in this repository

A Claude Code plugin marketplace for making games. Our plugins live in `plugins/`. Two skill
catalogs are linked from other repositories by pinned commit and are never copied here.

The full rules are in `CONTRIBUTING.md` (Turkish). Read it before you add or change a skill, agent,
hook, script or plugin. The points below are the ones that are easy to break.

## Checks

- Run `npm run check` before you call a change done. It runs `sync:check`, `validate`,
  `catalog:check` and the tests, in that order, and stops at the first failure.
- Also run `claude plugin validate "plugins/<name>" --strict` for each plugin you changed. It does
  not read frontmatter; `npm run validate` does.
- Report which checks you ran and which you could not run. Never present an unrun check as passed.

## Generated and copied files

- `docs/KATALOG.md` is generated. Change the source file, then run `npm run catalog`.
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

## Skills, agents, hooks, scripts

- Skill frontmatter: `name`, a folded `description`, plus `disable-model-invocation: true` and
  `argument-hint` for action skills only. No other keys. A skill name is kebab-case, unique in the
  marketplace and not one of the names the linked plugins use.
- Descriptions are loaded into every session, so they are short. Knowledge skill: 200 to 420
  characters, in the order what it does, "Use when ...", "Türkçe: ...", "Not for ...". Action skill
  (`disable-model-invocation: true`): 90 to 240 characters, what it does and writes, then
  "Türkçe: ...", with no "Use when" and no "Not for". Agent: at most 300 characters, and every
  agent lists its `tools`.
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
- Each hook has tests in `tests/<plugin>/hooks.test.mjs`. `npm run validate` reports a plugin that
  has `hooks/hooks.json` and no such file; whether the file covers every hook is yours to check.
- Scripts are Node 18+, ESM `.mjs`, zero dependencies, no network. Export pure functions and test
  them with `node:test`. Guard the command-line part with the `startedDirectly()` real-path test
  the existing scripts end with. Write the least code that does the job.

## Plugins and project records

- Every plugin except `studio-core` and the bundles (`atolye`, `atolye-full`, which have no skills,
  agents, hooks or scripts) lists `"dependencies": ["studio-core"]` in `plugin.json`, and its README
  says that installing it installs `studio-core` too. Every name in `dependencies` is a plugin of
  this marketplace; `npm run validate` reports one it does not know. A reference to any other
  plugin of this marketplace stays conditional: "if `perf-budget` is installed ...; if it is not,
  name it as a suggestion and continue".
- A marketplace entry carries the plugin's folder name, which is also the `name` in its
  `plugin.json`, and a source that starts with `./`.
- Skills and tools keep their records in the user's game project under `atolye/`: `baseline.json`,
  `iterations.md`, `perf-log.jsonl`, `asset-ledger.json` and `frames/` (before and after captures
  named `NN-<change>-before.png` and `NN-<change>-after.png`, NN being the entry number).
  Everything under `atolye/` is a record, never an asset that needs a licence entry.
- `studio-core:one-variable-iteration` is the single source for this layout and for the
  `iterations.md` entry format (Change, Player should notice, Check, Result, Decision). Other
  skills refer to it; they add no fields and define no variant.

## Facts and language

- Take facts and numbers from `docs/kaynak/01-Claude-Oyun-Gelistirme.md` and
  `references/registry.json`. The document's numbers (60 ms, 16,7 ms, 33,3 ms) are examples, not
  targets. Cite post numbers and timecodes only as the document gives them.
- In engine snippets use long-stable APIs, state the version the snippet was written against, and
  tell the reader to confirm against the installed version.
- Skill, agent and code text is English. Plugin READMEs are English and end with a `## Türkçe`
  section. The root README and `docs/` are Turkish: predicate last, plain wording, established
  terms kept as they are (skill, hook, commit, build). No hype words, emojis or em-dash chains.
