---
name: project-setup
description: >-
  Prepares a game repository for a Claude Code project run by threads in the cloud and on the user's
  computer. Writes a CLAUDE.md block and the cloud setup script, and prints the texts to paste.
disable-model-invocation: true
argument-hint: "[what the project is for, optional]"
---

# Project setup

Gives a Claude Code project what it needs to run a game like a studio: a coordinator that splits the work, threads
that have the core, the engine's plugin and the catalogs, and the user's computer for what only it can do. It changes two
files of the repository. What lives in the user's account or in the app is printed for the user to paste or click:
Claude changes no account and no app setting.

A cloud thread starts from the default branch, so both files count from the moment they are there.

Source notes: none for this skill; it was added at the owner's request. The facts were read on 2026-12-29 from
`code.claude.com/docs/en/claude-projects`, `code.claude.com/docs/en/cloud-environments` and
`code.claude.com/docs/en/plugins/loading`. Two are from the owner's notes on another project, made with Claude Code
2.1.358: a plugin that the setup script installs for the user loads in a thread, and a plugin that arrives by two ways
does not load its skills. That the project conversation loads a plugin of the account is not documented and was not
tried; text 5 asks for it first.

What the project is for, if the user said it: `$ARGUMENTS`

## Who gets what, and from where

| Part | Gets its plugins from | Which |
| --- | --- | --- |
| The project conversation (coordinator) | the claude.ai account; it never runs the setup script | `studio-coordinator` and no other of this marketplace |
| Threads in the cloud | `scripts/cloud/setup.mjs`, called by the environment's setup script | the core, the engine, the catalogs |
| Threads on the computer | what is installed there, and the account's copy of `studio-coordinator` | the engine's bundle and the catalogs, with the editor bridge |

No plugin stands in both of the first two rows. Two copies hide each other's skills.

## Do this

1. Run both scripts in the root of the game's repository and keep their output:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/engine-detect.mjs"
   node "${CLAUDE_PLUGIN_ROOT}/scripts/where.mjs"
   ```

   If the remote is not on github.com, say that cloud threads cannot clone this repository, and leave out what
   is only for them. Threads on the user's computer work without it.
2. Open `CLAUDE.md` with the Read tool, because the copy in your context does not show the marker lines. Read
   the project's test commands (`package.json`, the engine's test folder, the README) and look for
   `game-records/`. Never invent a command: a check that is not there is written as "none yet".
3. Read `${CLAUDE_SKILL_DIR}/references/project-texts.md`. It holds the texts and says what goes into each
   placeholder. Compare the engine with the programs `where.mjs` found: if it is missing on the user's
   computer, ask where it is before you fill the texts. A web game needs no program: any browser will do. If this
   runs in the cloud, the script described the wrong machine: ask for the folder and the programs.
4. Write text 1 into `CLAUDE.md` between its two marker lines.
   - Markers there: replace only what is between them, and keep each line whose facts still hold word for word.
   - No markers: append the block at the end, after one blank line. No file: create it with the block alone.
5. Copy `${CLAUDE_SKILL_DIR}/template/scripts/cloud/setup.mjs` to `scripts/cloud/setup.mjs` and change only the four
   lines between `settings of this game` and `end of settings`, as the reference file says. If the file is there,
   keep its settings and compare the rest; if the user changed the rest, show the difference and ask.
6. Show the user both changes. `git diff` leaves out a new file: show that one whole.
7. Compare the texts with the user's own rules in `CLAUDE.md` (branches, pull requests, versions, tests). Name each
   disagreement, change neither side, and let the user's rule win in text 2.
8. Print texts 2 to 5, filled in, each in a code block of its own with the place it goes to.
9. Say what is still open: the commit and push of both files, which wait for the user's word, and their way to the
   default branch. Then the steps only the user can do. After a change of the engine's version, `GODOT` in the script
   and the number in the environment's text have to change too.

## Verify

| Check | Expected |
| --- | --- |
| `git status --short -uall` before and after | the only differences are `CLAUDE.md` and `scripts/cloud/setup.mjs` |
| `CLAUDE.md` | unchanged outside the markers; exactly one start and one end line |
| `node --check scripts/cloud/setup.mjs` | no output |
| A second run | changes nothing when the project has not changed |
| Engine and version | as the script printed them, or "unknown" |
| Every command in the block | run once in a fresh clone, or named in your report as not run; the mark does not go into the block |
| Text 2 | at most 16,000 characters |

Do not run the setup script on the user's computer: it installs plugins and programs for the machine it runs on. With
`--check` it only answers that it is no cloud session.
Report which of these you checked, and say plainly that nothing was tried in a real thread. Text 5 is that test.

## Common mistakes

- Turning the whole marketplace on for the account as well. Then every plugin arrives twice.
- Naming an engine bundle in the script. It also asks for a language server from another marketplace, and Claude Code
  starts none in the cloud.
- Adding hooks or MCP servers to the repository's settings for the threads. Cloud threads of a project run neither.
- Running a check only in the user's folder. It passes there because the packages are installed.
- Putting a secret into the script or the environment's variables. Whoever uses the environment can read both.
