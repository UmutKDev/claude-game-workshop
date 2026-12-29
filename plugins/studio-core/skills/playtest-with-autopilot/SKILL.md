---
name: playtest-with-autopilot
description: >-
  Lets Aura Autopilot play an Unreal, Unity, Godot or Roblox game to check one claim, after the
  user has decided what may leave the machine, and reads its verdict against the recording. Use
  when a check needs many played runs in an editor. Not for a browser game
  (engine-web:web-real-input-playtest) or for whether it is fun.
---

# Playtest with Autopilot

**Runs on (any computer):** Windows and macOS, with Unreal 5.4 to 5.8, Unity 6, Godot 4.7 or newer, or Roblox Studio. No
graphics card is asked for; a paid cloud model is.

Autopilot is a plugin for the engine's editor and a local service. A coding agent writes a test harness for the game, a
hosted model picks the actions, and the answer is a verdict with a recording: confirmed, denied or inconclusive. It
fixes nothing and does not judge fun. This skill settles what leaves the machine, turns the question into a claim that
can fail, and does not take the verdict on trust.

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `ramenvr/autopilot` (commit
`0a8a6a3`, Apache-2.0) and the terms of the services it uses. Nothing was installed or run.

## What the user decides before it is installed

| Fact | Decision |
| --- | --- |
| Sharing runs is on by default. It sends recordings, screenshots, notes and the agent's conversation or model calls to the makers, with the parts of the game's code it read. Secrets, paths and names are taken out first, says upstream; code and pictures are not | Off, unless they want it: the Privacy step, or `AUTOPILOT_SHARE=0` |
| Every run through an Aura account stores the project's notes and run files with Aura, also with sharing off. Training on customer data is on from the first use, and whatever was sent before it is switched off stays licensed to Aura for good | An own TypeSafe key with sharing off keeps it on this machine. With an account: switch training off in its settings before the first run |
| Every action is chosen by a hosted model, TypeSafe's Jev, through an own key or an Aura account | Whether the game may be seen by them. A game under a confidentiality agreement or of a client needs a yes from there; Aura's terms exclude work for third parties |
| On Windows and macOS the code the model writes runs without the keys, but it can reach the disk and the network. The full sandbox exists on Linux only | Which machine it may run on |
| No cost per run is documented, and options that raise it are on by default | A time limit for each run |

## Do this

1. Read the engine and its version from the project (`studio-core:engine-version-check`). Outside the list above, stop and
   say so; do not suggest changing the engine. For a browser game use the real-input playtest of `engine-web`.
2. Show the table and wait for the decisions.
3. Ask the user to commit first. The setup adds a plugin folder, a package or an autoload to the project.
4. The user installs the build for their engine from the release page and compares it with `SHA256SUMS.txt`. Say first that
   the setup then downloads and runs the installers of uv and Bun if they are missing, a Python 3.12 and more packages, and
   that a newer plugin updates this service by itself. They connect Claude Code by one way only: `autopilot connect claude`, or upstream's plugin
   (`claude plugin install autopilot --marketplace ramenvr/autopilot`). Keys go into its own window, never into the chat.
5. Make one claim that can fail, in the game's own numbers or in something visible: "after a restart the player has three
   hearts". Write down what would be seen if it were false.
6. Calibrate once per project: one claim known to be true, one known to be false. If a verdict is wrong, do not rely on
   the next ones yet. This step is this skill's advice, not upstream's.
7. Start the run with kind `verify` and a time limit, and leave the project's files alone while it plays. A claim about
   looks needs a rendered window; without one it can only be inconclusive.
8. Read the report: the verdict, the values, the recording, and the list of direct changes it made to the game.
9. Repeat a finding once by hand before the code is changed. Fix one thing, then run the same claim again.
10. Replay confirmed claims after a change: `autopilot regress --project <folder>`. Autopilot keeps them by itself, outside
    the game's folder. The replay asks the paid model again; `--recorded` plays the stored decisions without it.
11. Report with `studio-core:verification-report`: a verdict is evidence for the run it comes from.

## Verify

| Check | Expected |
| --- | --- |
| Sharing | the user has seen that it is off, or chose it |
| The verdict | rests on an episode whose recording shows the event |
| Direct changes in that episode | no teleport, given item or changed value that touches the claim |
| A finding | comes back by hand in the same build |
| The project afterwards | `git status` and `git diff` show only the plugin's files and lines |
| The release build | without it. In Godot remove the `AutopilotPlaytest` autoload, or disable the addon, before exporting |

Report which claims were run, how often, and what stayed inconclusive.

## Common mistakes

- Clicking through the setup with sharing left on.
- Reading "inconclusive" as a fault in the game. The harness is as likely to be the cause.
- Reading "confirmed" as "always works". One success confirms that it can happen.
- Quoting the maker's speed figure. It comes from one Unreal game on one Windows machine.
- Deleting the Godot addon before disabling it. The autoload then points at a missing file.
