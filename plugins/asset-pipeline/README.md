# asset-pipeline

Source and licence for every model, texture, sound and font in a game project.

Three sites do not share one licence. Poly Haven licenses its own assets as CC0. On Freesound the
licence is set per sound, and on itch.io per pack by its creator. This plugin makes that difference
a routine: choose the file type and the licence before searching, try one sample in the engine,
record source and terms when the file lands, and stop a commit that adds an asset nobody recorded.

It is the part of the claude-game-workshop marketplace built on post 13 of the source notes (finding
models, sounds and game assets) and on the note about moving a model into a game from post 06.

## Install

```
/plugin install asset-pipeline --marketplace UmutKDev/claude-game-workshop
```

Installing it installs `studio-core` too: the skills use its engine check and its fixed frame.

## Skills

| Skill | What it does | Who starts it |
| --- | --- | --- |
| `asset-sourcing` | File type and acceptable licences before the search; which source serves which need; one sample before a pack | Claude, when an asset is missing |
| `license-ledger` | The full procedure for adding an entry by hand, the ledger format, and what CC0, CC BY, non-commercial, no-derivatives and share-alike oblige | Claude, when an asset is added or changed |
| `import-checklist` | First sample in the engine: format, scale, axes, pivot, polygon density, texture size, material mapping, sound level | Claude, when an import looks or sounds wrong |
| `ledger-check` | Runs the checker and explains every line. Changes nothing without asking | you: `/asset-pipeline:ledger-check [commercial] [staged]` |
| `record-asset` | Adds one ledger entry after reading the licence at its source, and quotes where it was read | you: `/asset-pipeline:record-asset <path> <source url>` |
| `credits` | Generates the credits text, shows it, writes `CREDITS.md` at the project root | you: `/asset-pipeline:credits` |

Three reference files hold the facts: in `skills/asset-sourcing/references/`, `source-terms.md` (what was read
about each site on 2026-12-28) and `motion-and-voice-terms.md` (animation clips, voices and what the stores ask, read on
2026-12-31), and `skills/license-ledger/references/ledger-format.md` (the format).

## Agent

| Agent | Tools | What it is for |
| --- | --- | --- |
| `asset-librarian` | Read, Grep, Glob, Bash, Edit, Write | Finds candidate assets for a stated need and reports the terms of each. It searches nothing online, downloads nothing and edits nothing until you approve that specific step |

Nothing leaves your machine before you say yes to it. Only the agent makes a network request: after
you agreed to that lookup it may query Poly Haven's public API (`api.polyhaven.com`, declared in the
manifest) with a search term and a User-Agent that names the tool, and nothing about you or the
project. Without your yes it works offline. The `asset-sourcing` skill asks the same way.

## Hooks and the setting

| Hook | When | What it does |
| --- | --- | --- |
| `commit-gate` | before a `git commit` | Looks at asset files newly staged, and at untracked ones a `git add` earlier in the same command would stage. If any has no ledger record, or only an entry the checker rejects, it acts as `license_gate` says and names what the entry lacks. If git cannot list the staged files (no repository in the session folder, a damaged index), it asks you and says the commit was not checked, under `deny` too: nothing is known to be unrecorded, so there is nothing to refuse |
| `download-watch` | after `curl -o`, `curl ... > file`, `wget`, `unzip`, a `tar` extract, `cp`, `mv` or `git lfs pull` | Scans the project and names asset files with no record, ten at a time, so they are recorded while the source page is still open. A file it named is not named again in the session; the ones past the tenth are named after the next such command. A `curl` that writes to `/dev/null` or to standard output (`-o -`) brings nothing in and is ignored. It never blocks |

One setting, `license_gate`:

| Value | Commit with unrecorded assets | Reminder after a download |
| --- | --- | --- |
| `ask` (default) | you are asked, with the first ten files listed | on |
| `warn` | Claude is told, the commit goes ahead | on |
| `deny` | the commit is refused until the files are recorded | on |
| `off` | nothing | off |

Both hooks stay silent outside game projects. A game project is a folder that holds `game-records/`, or an
engine's own project file in the root or one folder below it. three.js pinned in an import map or a
CDN URL inside an `.html` file counts (what `/engine-web:new-slice` creates). The test is repeated
on every commit and download, so a game created in the middle of a session is seen.

Both hooks read the ledger only at `game-records/asset-ledger.json` in the game's folder: the folder the session
started in, the worktree the work happens in, the top of the repository when the session started in a subfolder of
the game, or a clone below the start folder. A ledger kept inside a game subfolder of one repository
(`game/game-records/`) is not read, and every staged asset is then reported as unrecorded.

Everything under `game-records/` is a record, never an asset: the ledger, the logs and the captures in
`game-records/frames/` need no licence entry, the scan does not read them and neither hook asks about them.

## The script

`scripts/asset-ledger.mjs` needs Node 18 or later and nothing else. The script and both hooks make no
network request.

```
node scripts/asset-ledger.mjs check   [--staged] [--commercial] [--json] [--root <dir>] [--ledger <file>]
node scripts/asset-ledger.mjs credits [--root <dir>] [--ledger <file>]
```

| Case | What happens |
| --- | --- |
| An asset file has no record, or an entry is incomplete | `check` exits 1 |
| `--commercial` | the non-commercial warning becomes an error, for a game that will be sold |
| `--staged` | only asset files newly staged for commit are looked at. If git cannot list them, one line says so and the exit code is 1 |
| An unknown flag, a stray word, `--root` or `--ledger` without its value | usage error, exit 2, nothing is checked. A mistyped `--commercial` cannot pass as a plain check |
| A third-party entry with no `retrieved` date | a warning, because terms change |
| A `--root` or named `--ledger` that does not exist, a ledger of the wrong shape | one line that says what is wrong, exit 1 |
| More than 20,000 asset files in a whole-project scan | the scan stops, the check fails and says the rest were not checked. `--staged` and the commit gate have no such limit |
| Folders the scan skips | `node_modules`, `venv` and folders whose name starts with a dot, everywhere. `Library`, `Temp`, `Logs`, `obj`, `Intermediate`, `Binaries`, `Saved`, `DerivedDataCache`, `dist`, `build` and `target` only in the project root or beside a project file (`package.json`, `Cargo.toml`, a `.csproj` and the like), so `assets/obj/rock.obj` is read |

## What it needs

- Node 18 or later, and `git` for the commit gate and `--staged`.
- A way to read a web page in the session, or you pasting the licence line, when an entry is recorded.
- `studio-core`, which is installed with it.
- Nothing from the other plugins. Where installed, it hands over to `blender-bridge`, `game-audio`,
  `perf-budget`, `gen-media` and the linked `gamedev` catalog; a missing one is named as a suggestion.

## What it deliberately does not do

- It gives no legal advice. The checker proves that a record exists and is complete. It does not
  open a licence page and cannot tell whether a record is true.
- It does not read the terms inside `notes`. A `custom` or `LicenseRef-` entry passes `--commercial`
  whatever its terms say.
- It never guesses a licence, and it never searches online or downloads a file without your go-ahead.
- It does not look an id up in the SPDX list. It tests the id's shape and refuses by name words that
  are a price or a placeholder (`free`, `paid`, `commercial`, `unknown`, `none`, `tbd` and the like).
- The commit gate reads what is staged, plus the `git add`, `git reset`, `git restore --staged` and `git rm` of the
  same command, each in the folder it runs in. It does not see a file that the same command brings in or moves
  (`cp x assets/ && git add -A && git commit`, `git mv`, `git checkout <branch> -- <path>`), a folder kept in a
  shell variable, `eval`, or git started from a script. The download reminder names a copied file right after the
  command, and `/asset-pipeline:ledger-check` covers the rest.
- It adds no fields beyond the nine the ledger defines. Art production manifests stay with
  `gamedev:create-game-assets`.
