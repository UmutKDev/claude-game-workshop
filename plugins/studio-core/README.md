# studio-core

The working method of the claude-game-workshop marketplace, as things Claude Code enforces and can run.
With this plugin Claude starts from the player's problem and the project's own files, names two or three
techniques with their checks, changes one thing at a time against a fixed frame, and ends with a report
that separates what was run from what was not.

Install:

```
/plugin install studio-core --marketplace UmutKDev/claude-game-workshop
```

## Skills

Claude loads these on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `gamedev-method` | Entry point: the ten rules, routing by situation, three task patterns. |
| `make-it-better` | Answers a wish in everyday words, such as "better graphics, smarter enemies", for people who know no game terms: looks at the running game, finds what is missing in each area, answers in about 200 words, plans rounds you can see and asks only what is yours to decide. Six pages hold the orders for look, animation, enemies and NPCs, menus, feel and sound, places. |
| `symptom-triage` | Seven player symptoms, each with a first attempt, a sign of success and the skill that owns the next step. |
| `technique-vocabulary` | Turns one quality, such as "make the hit epic", into two or three named techniques, each with what the player notices, how to apply it and how to test it. |
| `engine-version-check` | Reads engine and version from project files and reports a difference from versions named elsewhere without acting on it. |
| `skill-routing` | Chooses the skill for a task, here or in the linked `gamedev` and `threejs-skills` catalogs, and separates skills Claude can reach from skills it only recommends. |
| `studio-roles` | Weighs whether a task needs roles from the upstream Claude Code Game Studios template. If it does, lists the upstream setup commands for you to run. This marketplace's own roster is the `studio-team` plugin. |
| `one-variable-iteration` | Fixed baseline, one change per step, one entry per change. The single definition of the `game-records/` records and of the entry format. |
| `playable-slice` | One action, one goal, one fail condition, fast retry. Controls and camera first, then two techniques one at a time. |
| `restart-and-state-reset` | Everything a restart must return to its initial value, in any engine, and the snapshot comparison that proves it. |
| `verification-report` | The three-part closing report that the Stop hook asks for. |
| `where-work-runs` | Decides whether work runs in a cloud thread or on your computer, and hands it over through the repository. |
| `playtest-with-autopilot` | Lets Aura Autopilot play an Unreal, Unity, Godot or Roblox game to check one claim, after you decided what may leave the machine, and reads its verdict against the recording. |
| `claim-check` | Reads tool and marketing claims with their scope: hardware, version, shown or only said. |

You start these. Claude cannot run them on its own.

| Action | What it does | Writes |
| --- | --- | --- |
| `/studio-core:fix-one-thing [focus]` | Finds the single most visible player problem, applies the smallest fix, compares the same scene before and after. | game files, `game-records/frames/`, `game-records/iterations.md` |
| `/studio-core:baseline [scene or route]` | Records the fixed test conditions from project files and your answers. Never invents a value. | `game-records/baseline.json` |
| `/studio-core:project-setup [purpose]` | Prepares a repository for a Claude Code project: one marked block in `CLAUDE.md`, the script that gives cloud threads their plugins and programs, and the texts to paste into the project, the account and the app. | `CLAUDE.md`, `scripts/cloud/setup.mjs` |
| `/studio-core:doctor` | Prints one status table: place, Node, engine, records, reachable skills, hooks and editor tools, ffmpeg, git. | nothing |
| `/studio-core:audit-game [path or focus]` | Audits the project read-only against seven contracts of this marketplace. Each finding has a file, a line and a mark: confirmed, likely or needs a run. | nothing |

## Agents

Both have the tools `Read, Grep, Glob, Bash` and no edit tool.

| Agent | Give it | It returns |
| --- | --- | --- |
| `triage-lead` | a project, optionally a focus | the single most visible player problem, two or three techniques with player-notices, apply and test, and at most one question |
| `evidence-auditor` | a report plus the commands and output behind it | `confirmed`, `unsupported` or `contradicted` for each claim, with the evidence |

## Hooks

A game project is a folder that has a `game-records/` folder, or an engine in its root or one folder
below (`engine-detect.mjs` decides; a three.js pin in an import map or CDN URL of an `.html` file
counts). For an engine deeper than that, start the session in the game's folder. The hooks read
records only from `game-records/` in the project's folder, so keep that folder there. The project's
folder is the one the session started in, or the worktree of the same repository Claude works in; a
session that started above several repositories has one for each. A "yes" is remembered for the session and a "no" is asked again, so a game created during the session
switches the hooks on.

Outside a game project `session-start`, `vague-prompt`, `track-work` and `evidence-gate` print nothing.
`version-guard` does not use that test: it speaks whenever an edit or a package command changes one of
the versions in its row, wherever the file is. No hook makes a network request, and all exit 0.

| Hook | Event | What it does |
| --- | --- | --- |
| `session-start` | SessionStart | Tells Claude the engine and version read from project files, and whether `game-records/baseline.json` exists. In the cloud, or with Remote Control on, one more sentence says what that changes. Above several clones it names each one. A value whose parts do not each look like a version (an operator, a tag such as `latest`, or a part holding a digit or `*`) is shown as "unreadable value". This narrows what a project file can put into the context; it does not make the value trusted. |
| `vague-prompt` | UserPromptSubmit | When a request of at most 600 characters wishes for something better in everyday words ("better animations", "the enemies are dumb", "it feels cheap", "make it realistic") and names fewer than two techniques, points Claude at `make-it-better`. Approval ("looks good"), the product name "Epic" and work on the code ("improve the error handling") are left alone. |
| `version-guard` | PreToolUse | Asks you before an edit that changes a version in `package.json`, `*.uproject`, `ProjectVersion.txt`, `project.godot` or `Cargo.toml`, or a three.js pin in an `.html` file. Also before an npm, pnpm, yarn or bun command that moves a game library listed in the project's `package.json`: `npm install three@latest`, `npm update three`, or an update that names no package. For Bevy it asks before any `cargo update` that names `bevy`, without reading `Cargo.toml`; a bare `cargo update` is not seen. Switching the Godot renderer is not a version change. |
| `track-work` | PostToolUse | Remembers which source files inside the project were edited and the last five check commands (tests, lint, playtest, measurement, `--headless`, `--check`). Prints nothing. |
| `evidence-gate` | Stop | After game files were edited, checks that the final reply says what was run or what was not. "Nothing was run" passes. Otherwise it asks once for the three-part report. Edits made while writing that report are not asked about again. |

The gate recognises wording, not truth. The `verification-report` skill holds the stricter rule.
`version-guard` reads the text of a command: it does not see `npm --prefix <dir> install ...`, and an
upgrade command quoted inside a longer commit message can raise a question.

Two hooks also recognise Turkish wording, for people who write to Claude in Turkish. `vague-prompt`
matches the Turkish names of the areas of a game beside the words for "better", "should improve",
"bad" or "stupid", in capitals and without the Turkish letters too, and leaves the Turkish for "it looks better" alone as approval. `evidence-gate` accepts a Turkish report written
with finite verbs (ran, measured, could not test, was not checked) and does not take a verbal noun
for one. The patterns are in `hooks/vague-prompt.mjs` and `hooks/evidence-gate.mjs`. Every hook
message is in English.

## Settings

Set them when installing with `--config key=value`. Later, `claude plugin configure studio-core@claude-game-workshop` shows
the options and which are unset. To change one, pipe a JSON object of values to
`claude plugin configure studio-core@claude-game-workshop --values-stdin`, or use the interactive `/plugin configure` flow.

| Setting | Values | Default | Effect |
| --- | --- | --- | --- |
| `prompt_coach` | `true`, `false` | `true` | Turns the `vague-prompt` reminder on or off. |
| `version_guard` | `ask`, `warn`, `deny`, `off` | `ask` | `ask` shows you the version change before it happens, `warn` only tells Claude, `deny` refuses it. |
| `evidence_gate` | `true`, `false` | `true` | Turns the Stop check on or off. |

## Other parts

- `scripts/engine-detect.mjs [dir] [--json]`: reads engine and version from project files.
- `scripts/where.mjs`: says where the session runs, which game programs are there, and for each repository what is not committed, not pushed or not fetched.
- `/studio-core:deep-audit`: a workflow for a multi-agent, read-only audit. It runs only when you ask.

## Records

The method keeps its records in your game project, under `game-records/`. Everything there is a record,
never an asset that needs a licence entry. `one-variable-iteration` defines the layout.

| Path | Holds | Written by |
| --- | --- | --- |
| `game-records/baseline.json` | fixed test conditions | `/studio-core:baseline` |
| `game-records/iterations.md` | one entry per change: change, what the player should notice, check, result, keep or revert | `one-variable-iteration`, `/studio-core:fix-one-thing` |
| `game-records/frames/` | before and after captures, `NN-<change>-before.png` and `NN-<change>-after.png`, NN being the entry number | `one-variable-iteration`, `/studio-core:fix-one-thing` |
| `game-records/perf-log.jsonl` | measurements | the `perf-budget` plugin |
| `game-records/asset-ledger.json` | source and licence per asset | the `asset-pipeline` plugin |

## What it needs

- Node 18 or newer on PATH. The hooks and the script run with `node`. No packages, no network access.
- Claude Code 2.1.275 or newer for the one-step install line above.
- Optional: the other plugins of this marketplace (`studio-team`, the disciplines, the engine plugin
  for your engine, the tools) and the linked `gamedev` and `threejs-skills` plugins. Without them
  Claude names their skills as suggestions and continues.

## What it deliberately does not do

- It does not install engines, packages, plugins or MCP servers.
- It does not choose an engine, a genre, a platform or a target frame rate. Those come from you or
  from the project.
- It does not upgrade versions, and it does not treat a newer version as a reason to.
- It does not teach engine APIs or launch the game. The linked catalogs and the other plugins do.
- It does not prove that a report is true. The gate checks that the report exists.
