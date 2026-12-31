---
name: level-building
description: >-
  Builds a place that can be walked, read and finished, and checks it by script for traps, holes, tight
  jumps, floating things and hidden landmarks. Use when a level, map or world is made or changed, looks
  empty or like a toy box, or players get lost or stuck. Not for pacing lists and key graphs
  (gamedev:level-design).
---

# Level building

A level is built from the figure outwards: its numbers are measured first, every place has a reason, the layout is one file, and a
script walks all of it after every change. In trials the script found about half of the faults at first sight, an agent who played and
looked seven or eight of ten, some of them others: do both. What only a person can judge is not claimed.

The file, the plan and the check run anywhere, also in a cloud thread. Whether a place is beautiful, moving or fun needs the running
game and a person: `studio-core:where-work-runs`.

Source notes: none for this skill; it was added at the owner's request. The research of 2026-12-31 is linked at the foot of each page.
A second reader tried to refute the claims it rests on. What is marked as own judgement, or O, rests on nobody else.

## The rules

| # | Rule | What the player notices when it is broken |
| --- | --- | --- |
| 1 | Sizes come from this game's figure, never from another game | ledges that look reachable and are not, a camera in the hero's back |
| 2 | Every place has a sentence: what one does there and what happened there | rooms with no reason to exist |
| 3 | The layout is one file with one owner. A generator writes it once; afterwards the user may move things | what they moved is back where it was |
| 4 | Solids decide where one walks; decoration hangs on them and changes nothing | prettier rocks that block the way |
| 5 | The whole level is walked by script after every change, also the parts nobody plans to visit | a pit without a way out, a fall out of the world |
| 6 | Dressing begins with the ground under the player's feet | trees on a green carpet |

## Do this

1. Read the engine and its version from the project (`studio-core:engine-version-check`). Keep the existing controls. Find where the level
   lives (a data file, a scene, code) and who writes it. Read `design/levels.md` and `design/art-bible.md` when they exist.
2. Settle what this level is for. If the player mostly **moves, fights or solves**, build it grey: plain boxes, one can walk in them. If the
   player mostly **looks, listens or feels**, a grey version often does not answer the question: finish one corner of 20 to 40 steps (own judgement), with its light,
   ground, one large thing and sound, and keep a grey walk only for the time it takes.
   When the corner is right, steps 5 to 7 lay out the rest in grey round it.
3. Measure the figure in the running game and write the numbers into one place, as `${CLAUDE_SKILL_DIR}/references/measures.md` tells. Every
   size of the level is derived from them.
4. Decide what is made by hand and what by rule (`${CLAUDE_SKILL_DIR}/references/by-hand-or-by-rule.md`). What the player sees once is made by hand.
5. List before you build: one row for each thing that has to be there, with its number, where it stands in relation to others ("against the
   north wall", "facing the gate"), its size in figure heights and why it is there. Let code turn relations into positions, largest things first.
   Lay out the way with `${CLAUDE_SKILL_DIR}/references/finding-the-way.md`.
6. Write or export the level file (`${CLAUDE_SKILL_DIR}/references/level-file.md`) and walk it:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/level-check.mjs" level.json
   node "${CLAUDE_PLUGIN_ROOT}/scripts/level-check.mjs" plan level.json plan.svg
   ```

   Mend every error, answer every note, and look at the plan: does every room have a reason, is there a second way, where is nothing? A game in
   JavaScript hands its own movement to the check, so that the real code walks.
7. Look at stills from the player's own camera: the first view, each place where one decides, one close view of each place, one from above.
   Go through the list of step 5 row by row: seen, not seen, wrong. "Looks right" is no answer. Then play it with real keys, also off
   the way: into walls, doors and stairs, down every gap. The check does not see a railing across the way, a roof beside its house, a
   post that carries nothing or a goal marker in the wrong spot.
8. Dress it, from the ground up (`${CLAUDE_SKILL_DIR}/references/living-place.md`), with ready pieces where the project has no models of its own
   (`${CLAUDE_SKILL_DIR}/references/ready-pieces.md`). One layer for each step (`studio-core:one-variable-iteration`).
9. Walk it by script again. Compare the numbers with those before: a rock that was moved can close a way without a word.
10. Let one person play it while you say nothing. Note where they stop, turn back or fall. Mend that, then ask somebody new.

Other parts, each only if installed, else as a suggestion: the pacing list, the graph of keys and a measured jump in Godot `gamedev:level-design`; rooms and noise
by code `gamedev:procedural-gen`; where trees and rocks stand `render-pipeline:procedural-worlds`; the camera `render-pipeline:follow-camera-readability`;
the plan as a document `studio-team:design-documents`; rooms, tracks and arenas of a genre `game-genres:genre-playbook`; many copies that slow the game down
`perf-budget:draw-calls-and-instancing`. For the editor and its scripts use the loop of the engine's plugin, if it is installed, else
name it and follow the steps above: `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`,
`engine-unreal:unreal-editor-loop`, or for a browser game `engine-web:web-real-input-playtest`.

## Verify

| Check | Expected |
| --- | --- |
| `level-check.mjs` on the level file | no error (exit code 0), and each note is mended or accepted with a reason. Where the game hands in its own movement, that run counts |
| The same check before and after dressing | the goal, the way and its seconds are unchanged |
| The numbers of the body | measured in this build, with the version of the movement code they belong to |
| The list of step 5 against the stills | every row answered; things that are missing are named |
| Two stills of each place, grey, 160 pixels wide, shuffled | somebody who does not know the game sorts them into pairs |
| Something the user moved by hand | still there after the next change |
| The dressed level on the weakest machine it is meant for | measured, standing inside the densest bush too (`perf-budget:benchmark-route`, if installed) |

Report which of these ran and which did not. As long as nobody has played it, say that nobody has.

## Common mistakes

- Filling a plain with more things when it is the ground that is bare.
- A path-finding call that says yes. It may have stopped short of the goal: compare its last point.
- Taking the size of a door, an arena or a jump from a famous game with another figure, camera and speed.
- A second run of the generator over a level the user has worked on.
- Asking a model whether the new version is better. In [one test](https://arxiv.org/html/2609.36380) its answers about geometry were no better than chance.
- Building the whole world before one place was played.
