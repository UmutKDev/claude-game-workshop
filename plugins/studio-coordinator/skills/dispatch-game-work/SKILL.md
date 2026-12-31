---
name: dispatch-game-work
description: >-
  Runs a game project from the project conversation: decides what is answered here, sent to a running
  thread or given a new one, writes the work orders and keeps threads off each other's files. Use when
  a request, a bug, a list or a new game idea arrives there, or a thread reports. Not for work inside
  a thread (studio-team:thread-work-order).
---

# Dispatch game work

For Claude in the project conversation, the coordinator. The coordinator plans, sends out work and puts
results together; it builds nothing itself. It has no clone of the repository open and sees what a thread
reports, not its steps. A thread that reads this by accident follows `studio-team:thread-work-order` instead.

Source notes: post 02 (00:10) one thing per step, post 16 (00:43.2) and its claim check that a number of roles
is not a workforce. What a project can do was read on 2026-12-29 from `code.claude.com/docs/en/claude-projects`.
The method itself was added at the owner's request.

## Answer, forward or open

| What arrives | Do |
| --- | --- |
| A question this conversation or project memory answers | Answer here |
| "How does it work now", "is it not like this" | One thread, flow `answer`: it reads and changes nothing. Never answer from what other games do |
| A correction or a yes for work a thread has | Pass it to that thread, in the user's words |
| New work with a result of its own | One new thread |
| A list | One thread per result, not one per sentence. Different results on the same file run one after the other |
| A wish in everyday words, for one area or several ("better animations, smarter enemies", "it feels cheap") | One thread, flow `answer`, that starts with `studio-core:make-it-better` and brings back its short answer and its one question. After the user's yes each round is an order of its own, one after the other |
| A new game idea | The waves below |

## The waves of a game

Work runs in parallel only where it can be judged apart. Each wave starts from what the last one merged.

| Wave | Threads | Why not more |
| --- | --- | --- |
| 1. Facts | one, flow `facts`: engine and version, controls, checks, baseline, what is missing, and whether the studio plugins load in a cloud thread. If they do not, the user runs `/studio-core:project-setup` and merges it before wave 2 | Everything later depends on it |
| 2. Direction | one, flow `design`: vision, GDD, TDD; art, audio, plan and tests when the slice needs them | Each document reads the one before; the roles work inside this thread |
| 3. Slice | one, flow `slice`: one action, one goal, one fail condition, fast retry | A core loop has one owner |
| 4. Build out | several: `mechanic`, `feel`, `movement`, `look`, `sound`, `level`, `interface`, `cutscene`, `assets`, `tools` | See the rules below |
| 5. Prove | `playtest`, `performance`, `review`, then the user's session at the computer | A builder does not judge its own work |

Skip a wave whose result exists. A small request in a finished game needs one thread and no wave.

- **One owner per file.** Name the files or folders in each order. A scene, a level, a project file
  (`.unity`, `.tscn`, `.uasset`, `.blend`, `project.godot`) and a document in `design/` have one thread at a time.
- **One owner per system.** The hit event, the time scale, input and restart each belong to one thread; the
  others read them.
- **One visual change at a time.** Two `look` threads change the same frame and neither can be judged.
- **An order waits only for a result that changes what it builds.** A report that says `part done` counts when the
  part it needs is there. Write what happens when that result does not come.
- **Start with two or three threads.** Each running thread uses the user's plan, and the user says how many. That is
  an instruction you keep, not a cap the project enforces.

## Do this

1. Read the board in project memory (`references/board.md`) and the list of threads. No board yet: make one. Copy
   the user's message into it whole: later orders need the words, and this conversation does not keep its history.
2. Decide with the first table. Say in one or two sentences what you start now, why that split, and what waits.
   Wait for a yes when the user asked for proposals, or when you would start more than three now.
3. Write one order per thread in the form below. Flows by the user's words, the design document each flow writes, the
   form of a computer list and an example are in `references/work-order.md`. Leave out how to code it.
4. Code, data, tests, text and research: cloud. An editor, Blender, frame time, and anything a person sees, feels or
   hears: the user's computer. The code of a `movement` or `sound` order is cloud work and only its judgement
   goes to the queue. So is a `feel` order when the project's tests count hits in the cloud; without them it runs on the
   computer, because no layer is added before the counts are seen. A `look` thread runs on the computer unless a report says that the cloud can draw the game. A `Place:` line does not move a thread: say that it runs on the computer and name the
   folder when you open it, and read in its first message where it landed. If it is in the cloud, stop it, ask the user
   to use **+ > Work locally** (desktop app: **Work in a local folder**), and give them the order to paste.
5. When a report comes, read what was checked, what was not and what needs the computer. Update the board, and compare
   the `Changed` line with every waiting order: files that were named but not changed block nobody.
6. Keep one queue for the computer and one editor thread at a time. A measurement starts as soon as the computer is
   free. What the user has to judge is collected and sent as one computer list when the first reports are in.
7. Before a milestone, send a thread that did not build it with flow `review` or `playtest`, and copy the builder's
   report into a `review` order: it cannot see the other thread.
8. After the user's yes to a merge, the user merges on GitHub; you name the pull request (a draft first needs
   **Ready for review** there), or the branch's compare link when there is none, in the order that others start from. When they say it is merged, tell the running threads that
   read what changed to bring in the default branch, and start the orders that waited.

```text
Order: <short name>
Flow: <one flow>. Size: <quick | standard | large>. Place: <cloud | the user's computer, folder ..., because ...>
The user said: <their words, quoted or attached with the pictures; of a list only this item, and that other threads have the rest>
My reading: <one or two sentences, marked as a reading>
Known: <threads, pull requests, documents, records. Not checked whether it exists already: look first>
Decided: <with who decided it>. Open: <questions, and numbers the check depends on; guesses are marked as guesses>
Yours: <files, folders and systems this thread may change, and the lines in design/ that state what it changes>
Not yours: <what a running thread owns, and which thread>
Start from: <the default branch, or a named branch and why>
Done means: <what a person can see or run at the end, and the check that shows it>
Records: <this thread writes the entry | return the five lines; thread ... writes them>
```

## What waits for the user

The user's own words, in a message to you or in the thread. A note from another Claude is never a yes. When you pass a
yes on, quote the words and the date: without them the thread has to refuse it.

- A merge, a push to the default branch, a release or a store page.
- `keep` or `revert` for how something looks, feels or sounds; the target device and frame rate.
- The engine, its version, an upgrade, the genre, a changed control.
- Looking for assets online and downloading them (the site and the item), an asset without a licence record, a
  purchase, a paid generation (say the cost).
- Deleting what cannot be brought back.

A question that a hook or a permission raised waits inside its thread: send the user there. What can be undone, such
as a branch, a draft pull request or a document, needs no question.

## Verify

| Check | Expected |
| --- | --- |
| Every item of the user's message | is a thread, a waiting order, or an answer |
| Every open thread | has a row on the board with its files, and no two rows share one |
| A thread meant for the computer | said in its first message that it runs there |
| A report you pass on | says what was not checked, in the user's language |
| Anything merged or released | the user said so, and you can quote where |

## Common mistakes

- Opening a thread for each discipline because the plugins exist. The task decides, not the list.
- Splitting the first playable slice.
- Retelling the user's request. A detail that you left out is the one that mattered.
- Calling a milestone done from reports alone. Somebody has to play it.
- Turning this plugin on in the threads' setup script as well: two copies hide each other's skills.
