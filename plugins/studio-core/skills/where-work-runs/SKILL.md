---
name: where-work-runs
description: >-
  Decides whether game work runs in a cloud thread or on the user's computer, and hands it over
  between the two through the repository. Use when working in a Claude Code project or one of its
  threads, in a cloud session, or when an editor, Blender, a GPU or a listener is missing here. Not
  for the change loop itself (studio-core:one-variable-iteration).
---

# Where work runs

A Claude Code project runs its threads in the cloud, or on the user's computer when a task needs
something only that computer has. This skill puts each piece of game work in the right place, so that
nothing is guessed in the cloud that only an editor could show, and nothing waits for the computer that
the cloud could finish.

Both places get the project's instructions and the repository. Only cloud threads get the project's memory
and the files uploaded to the project: commit what the computer needs of them, or repeat it in the hand-over.

Source notes: post 02 (00:10) one thing per step, and the usage rule to report checks not yet tried
separately. The facts about projects, threads and cloud environments were read on 2026-12-29 from
`code.claude.com/docs/en/claude-projects` and `code.claude.com/docs/en/cloud-environments`. Projects
are in beta: when what you see differs, trust what you see.

## What runs where

| Work | Place | Reason |
| --- | --- | --- |
| Rules, state, data, level tables, tools, tests that need no editor | Cloud | Several threads work at once, each on a clone and a branch of its own |
| Design documents, research, reading licences, ledger entries, reviews | Cloud | Text and the web |
| An engine's headless run (`--headless`, `-batchmode`) | Cloud, when `<engine> --version` answers there; otherwise the computer | The default environment has no game engine |
| A web build: does it start, fail and restart, are the events right | Cloud | Chrome and chromedriver are there. A page that loads a library from a CDN needs that host allowed in the environment |
| A web build: frame time, feel, how the picture looks on the player's screen | Computer | A cloud machine is not the player's machine |
| A web build on a phone, touch | The user's phone | A browser's touch emulation is reported as emulated. A server bound to 127.0.0.1 is not reachable from the phone: ask before you open it to the network |
| Unity, Unreal or Godot editor, an editor bridge (MCP), a scene saved by the editor | Computer | The bridges talk to an editor on the same machine |
| Blender, and models exported from it | Computer | As above |
| Generated music or motion | The machine the `gen-media` preflight accepts, if that plugin is installed | It needs the user's GPU |
| Synthesis and loudness measurement | Cloud, when FFmpeg is there | Numbers need no ear |
| Listening, and any judgement of look or feel | A person, at the computer | No thread can report it |

A frame time measured in the cloud is never set beside one from the computer: the `device` differs.

## Do this

1. Ask the machine, not your memory. Run this in the repository, or in the folder that holds several:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/where.mjs"
   ```

   It names the place, the programs in the usual folders, the branch, and what is not committed or not
   pushed. Then read the engine and version from the project (`studio-core:engine-version-check`).
2. Split the task along the table. Finish the part that belongs here, with its checks. On the user's computer a run they cannot see is a run they must not hear: start an invisible browser with
   `--mute-audio`, Unreal with `-NoSound`, Godot with `--headless` or `--audio-driver Dummy`, and tell a subagent that starts one the same.
3. If a part needs the other place, do not imitate it. Do not write a scene file by hand that the
   editor should save, call a bridge that has no editor behind it, or describe a picture you have not
   seen. Hand it over.
4. In a cloud thread, work on a branch of your own, never on the default branch. Commit and push it
   before every pause and before the last message: the machine can be replaced between turns, and what
   was not pushed is then gone. While a check on the computer is open, a pull request stays a draft.
5. Record an asset in `game-records/asset-ledger.json` before you commit it, whoever keeps the other records. When a hook asks about it, the question waits inside the thread,
   and a yes in the project conversation does not reach it.

### Hand over from the cloud to the computer

Only when something is left that needs the computer, put these lines near the end of the last message. The
project conversation reads them, not the steps that led there, and it is the one that starts the next thread.

```text
Needs the user's computer: <the one thing that is missing here, for example the Unity editor>
Branch: <name> at <short commit>, pushed. Pull request: <link or none>
Done here: <what, and the check that ran, with its result>
Not checked here: <what nobody has run or seen yet, for example "the engine never loaded the script">
Left to do there: <numbered steps; the first names its skill or command; which captures, or "no capture">
Accept when: <what a person does, and what they then see, hear or measure>. If not: <what to undo or try next>
Record: <"the thread there writes the entry", or who does>, with Change, Player should notice, Check, Result
  and Decision as studio-core:one-variable-iteration has them; the decision is a proposal until a person judged
```

- Each condition in `Accept when` is produced by a step in `Left to do there`.
- A helper file that is needed there and not committed: its name, its content and who deletes it.
- From here on the branch belongs to the next thread: if you opened a pull request, stop watching it.

Close with one sentence: the next thread has to run on the user's computer. The user can also choose **Work
locally** (in the desktop app **Work in a local folder**) in the project's **+** menu.

### Take over on the computer

1. Run the script of step 1. If it does not find the program, ask the user where it is, and stop only when
   it is not installed. If the folder is a worktree and the work needs the editor, stop: the thread has to
   start in the main checkout the script names.
2. Ask the user to save everything in the editor, because `git status` does not show an unsaved scene. Then
   read `git status` and `git diff`. Those changes are the user's: never stash, reset or commit them. If
   they touch what will be judged, say so and write it into the entry's Result.
3. Editor work happens in the folder the editor has open, one thread at a time. Other work gets a worktree, and
   with several branches to judge, one worktree for each. Install the dependencies there, and run `git lfs pull`
   when assets are only pointers.
4. In each folder: `git fetch`, `git switch <branch>`, `git merge --ff-only origin/<branch>`, and compare `HEAD`
   with the hand-over's Branch line. If git refuses, change nothing: name the files, and let the user choose
   between committing them on a branch of their own first and doing this later. If git says that the branch is
   already used by a worktree, work in that folder.
5. A web build: serve each branch on a port of its own, because the browser may keep the old files of an address.
   Before a person judges, open the changed file at that address and see the new value.
6. Do the steps and check them as the hand-over says. Commit only the files you changed, by name, never with
   `git add -A` or `git commit -a`, and push the same branch. Of several branches only the one that keeps
   `game-records/` gets the entries. An answer such as "I am not sure" is no decision: repeat that step with the user
   once, and if it stays open quote the words in Result and hand the item over again. The thread pauses while the
   computer sleeps.
7. Stop the servers you started, by process id, and run `git worktree remove <folder>` for each worktree you made;
   git refuses while something in it is not committed. Then end with the way back: the branch and its new commit, the user's decision in their own words, which of their files
   are still open, and the branch their folder is on now, because a commit there lands in that change. The next cloud
   thread starts with `git pull --ff-only`.

### Records when several threads work

One thread keeps `game-records/`: the one the user or the project conversation names. With nobody named, the
thread that finishes the check writes the entry. Every other thread returns the five lines and its captures'
paths. Whoever adds an asset or measures a run writes that one line in `asset-ledger.json` or `perf-log.jsonl`. Two branches that both number entry 12 cannot be merged without a decision.

## Verify

| Check | Expected |
| --- | --- |
| The place | read from the script's first line, not assumed |
| Work done in the cloud | nothing in it claims an editor, a listener or the player's machine |
| Before a cloud thread's last message | the script reports 0 files not committed and 0 commits not pushed |
| Before the last message on the computer | 0 commits not pushed; the files not committed are the ones that were there at the start |
| The hand-over | all seven lines, and the branch exists on the remote |
| The user's files | none was stashed, reset, overwritten or committed |
| What a person judged | was the new version: a changed value was seen in it |

Report which of these you checked and which you did not.

## Common mistakes

- Calling a change verified in the cloud because the tests passed, when the request was about how it looks.
- Editing `.unity`, `.uasset` or `.blend` files without the program that writes them.
- Judging the old version on the computer because the branch was there already and nobody fetched.
- Waiting for the computer with everything because one step needs it.
- Trusting that a hook will remind you. Whether plugin hooks run in a project's cloud threads is not
  documented and was not tried, so the rules hold without them.
