---
name: thread-work-order
description: >-
  Carries out one work order in a thread of a Claude Code project: picks the flow, loads its skills,
  gives the parts to the right agents, has another agent check the result and reports back. Use when a
  thread's first message is an order, or names a flow such as fix, feel, look or slice. Not for
  planning several threads (studio-coordinator:dispatch-game-work).
---

# Thread work order

One thread, one order, one result. The thread is a whole session: it can use every skill and agent that is
installed, and it uses only what its flow needs. The project conversation reads the last message, so the report
is part of the work.

Source notes: post 02 (00:10) one thing per step, post 16 (00:43.2), and the claim check that a number of roles does
not measure workforce. The flows were added at the owner's request.

## The flows

Load the skills in this order. A plugin that is not installed is named as a suggestion, and its step is done by the
engine-neutral method. "Auditor" is `studio-core:evidence-auditor`.

| Flow | Skills, first one first | Build with | Checked by another agent |
| --- | --- | --- | --- |
| `answer` | `studio-core:engine-version-check`; for a wish in everyday words `studio-core:make-it-better` up to its answer | nobody: read only | none |
| `facts` | `studio-core:engine-version-check`, `studio-core:one-variable-iteration` (its step 2: the baseline, unknown values `null`) | you | none |
| `design` | for a named genre `game-genres:genre-playbook`, for a world of cubes `game-genres:voxel-game`: the game designer gets the path of the page; then `studio-team:team-roster`, `studio-team:design-documents` | the `studio-team` roles the roster names, one after the other | `studio-team:game-director` for conflicts |
| `slice` | for a known genre `game-genres:genre-playbook`, for a world of cubes `game-genres:voxel-game`; then `studio-core:playable-slice`, `studio-core:restart-and-state-reset` | you, one owner | `engine-web:web-playtester` for a web build, else the auditor |
| `mechanic` | `studio-core:playable-slice`, `studio-core:one-variable-iteration`; anything that deals damage: `hit-feel:hit-event-contract` | you; `studio-team:game-designer` first when the rule is open and `design/gdd.md` is yours, told that the user ordered this mechanic now, so it does not go into the later list; then `studio-team:technical-director` when `design/tdd.md` is yours | the auditor; for damage `hit-feel:hit-contract-auditor` |
| `fix` | `studio-core:symptom-triage`, then the skill it names; a value of a rule: `studio-core:one-variable-iteration` | you | the auditor; for hits `hit-feel:hit-contract-auditor` |
| `feel` | `hit-feel:hit-event-contract`, `hit-feel:impact-layers`, `hit-feel:hitstop-and-time` | `hit-feel:combat-feel-engineer`; where neither the game nor its tests run, the contract only, and the layer is handed over | `hit-feel:hit-contract-auditor` |
| `movement` | how a figure looks while it moves: `character-motion:figure-motion`; how it steers and jumps: `studio-core:one-variable-iteration`, if installed `gamedev:platformer` for a jump or `gamedev:game-feel` | you, one value at a time | the auditor |
| `look` | no look chosen yet: `studio-team:design-documents` with its `references/look-options.md`; else `studio-core:technique-vocabulary`, `render-pipeline:staged-scene-build`; the view: `render-pipeline:follow-camera-readability`, or `render-pipeline:camera-faults` when it jumps, trembles or hides the hero | one layer in code or a shader: `render-pipeline:technical-artist`; a layer that lives in a scene of the open editor, and the camera: you | `render-pipeline:frame-reviewer`, when both captures exist, else the auditor |
| `sound` | `game-audio:impact-sound-layers` or `game-audio:sfx-ambience-music`; a late sound: `game-audio:contact-sync-check` | `game-audio:sound-designer` for a contact sound; music and ambience: you | the auditor |
| `level` | `studio-team:design-documents`, `level-building:level-building`, `render-pipeline:follow-camera-readability` | `studio-team:level-designer` for the plan when `design/levels.md` is yours, then you | the auditor, with what the level check printed |
| `interface` | screens, settings, pause: `game-interface:screens-and-settings`; hints, warnings, HUD: `game-interface:play-display`; the look: `game-interface:menu-of-this-game`; then `studio-team:design-documents` | `studio-team:ux-designer` for the plan when `design/ux.md` is yours, then you | another agent with `game-interface:interface-check`, in a browser `engine-web:web-interface-check`; `render-pipeline:frame-reviewer` for pictures, one question each |
| `cutscene` | `cutscenes:cutscene-contract`, `studio-core:restart-and-state-reset` | you, one owner; `studio-team:narrative-designer` first when the game has a story, `design/narrative.md` is yours and the moment is not in it, told that the user ordered this scene now, so it does not go into the later list | `render-pipeline:frame-reviewer` for the stills when there are any; the auditor, with the scene check and the compared states; a person, for rhythm and sound |
| `assets` | `asset-pipeline:asset-sourcing`, `asset-pipeline:license-ledger`, `asset-pipeline:import-checklist` | a file to find: `asset-pipeline:asset-librarian`, told what the user allowed; a file to make (voice, trailer, music, rig): you, with the skill the routing table names, on the user's computer | you: the ledger check runs clean |
| `performance` | `perf-budget:frame-budget`, `perf-budget:benchmark-route` | `perf-budget:perf-analyst`, on the baseline's device | a comparison refuses unequal conditions; a cause or a count goes to the auditor |
| `playtest` | `studio-core:verification-report`; for the web `engine-web:web-real-input-playtest`; many played runs in an editor: `studio-core:playtest-with-autopilot` | `engine-web:web-playtester` for a web build; another engine: on the computer you open the game with the engine's loop, the user plays and you write down their words; in the cloud hand it over | a person, for feel |
| `review` | the discipline's contract, `studio-core:verification-report` | nobody: read the diff against the order and `design/`, and list faults with file and line | the auditor, on that pull request's own report |
| `tools` | `studio-core:verification-report` | you | the tests |
| `computer list` | `studio-core:where-work-runs` | you and the user, one item after the other | the user |

In every flow that touches an engine, the engine plugin's own skill comes with the method skill, which names it. In an
open editor the loop comes first: `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop` or
`engine-unreal:unreal-editor-loop`. For a situation this table does not name (a second player online, a character that
talks, a trailer, a voice, a rig) the routing table of `studio-core:gamedev-method` has the skill. The
web playtester needs the build served and its URL: serve it first, and pass it the order's `Done means` too.

## Do this

1. Load `studio-core:where-work-runs` and run its script: the place, the programs, the branch. If the script's place
   is not the order's `Place`, say so in the first sentence, do the part that fits here and hand the rest over.
2. Read the order, then `CLAUDE.md`, the documents in `design/` and the records the flow uses. Read the engine and
   version from the project. No order, only a message from the user: write the order's lines yourself and show them.
3. Compare `Done means` with the starting branch before you build. What is there already is not built again: say where
   it is, add the proof that was missing, and ask what the user met. For a complaint, show it first.
4. If a decision is missing that changes the result, ask once, with a recommendation, and go on with what does not
   depend on it. If the work turns out larger than one result, say so and propose the split; do not grow. A computer
   list is meant to hold several results: do them all.
5. Change only what `Yours` names. If the work needs another thread's file or system, stop at that edge and report it,
   with the lines in `design/` that your change made wrong.
6. Work through the flow. Give an agent the user's words, the project folder, the files it may change and what to
   return: it cannot see this thread. Run agents side by side only when they read, or write different files.
7. Commit and push your branch, and write the report as a draft. Then have the last column's agent check: the auditor
   gets the draft word for word, the commands with their output, run again after the commit, and the changes as
   `git diff <starting branch>...HEAD`; every other checker gets the change and not your opinion of it. Fix what it finds, push again, correct the draft. For size quick your own check
   is enough. If no agent can be started, do it as a separate pass and say that nobody independent looked.
8. Open a pull request only when the order or the project's instructions say so, with the report as its description,
   as a draft while a check is open. The
   flows `answer` and `review` need no branch and no pull request.
9. End with the report.

## The report

One or two sentences first, in the user's language: the result as a player would say it, and what is still open. Then
these lines. Keep their names in English, because the coordinator looks for them.

```text
Order: <name>. Result: <done | part done | was there already | not done>
Changed: <files>
Decided here: <choices the user may want to change>
Needs: <a decision, another thread, lines in design/ that are wrong now, or nothing>
Branch: <name> at <short commit>, pushed. Pull request: <link or none>
Checked: <what ran, what it showed, and who checked it>
Not checked: <what nobody ran or saw>
Record: Change / Player should notice / Check / Result / Decision, when the order says to return them
```

With something left for the computer, the hand-over lines of `studio-core:where-work-runs` replace the last four. After
a computer list, one block per item, with the user's decision in their own words.

## Verify

| Check | Expected |
| --- | --- |
| `git diff --stat` against the starting branch | only files that `Yours` names |
| The checking agent | was another one than the builder, or the report says that nobody independent looked |
| Each claim in the report | has a command, a file or a person behind it |
| What was not checked | is in the report, even when everything else passed |
| The branch | pushed, and its commit is the one in the report |

## Common mistakes

- Using every role because it is installed. A `fix` needs no director.
- Calling the number of agents a result.
- Naming the first cause you find as the cause. Say what else could explain what the user saw.
- Ending with "done" when the picture, the feel or the sound was never judged.
- Changing a shared scene file for convenience. Two threads cannot merge it.
