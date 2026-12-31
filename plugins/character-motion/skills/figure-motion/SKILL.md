---
name: figure-motion
description: >-
  Builds and repairs how a figure moves: clip speed from body speed, changes that can be broken off,
  warnings before a blow, and a script that finds slides, jumps and odd frames. Use when feet slide,
  a figure snaps between moves, flashes a stiff pose, freezes, answers late or has no clips. Not for
  the force of a hit (hit-feel:impact-layers).
---

# Figure motion

The game decides and the picture follows. The feet go as fast as the body, and every change of movement can itself be broken off
without a jump. Many complaints about "bad animation" are one of these, and the clips are fine.

The script reads model files anywhere, also in a cloud thread. Its log has to come out of the running game, and whether a movement
is good needs a person: `studio-core:where-work-runs`.

Source notes: none for this skill; it was added at the owner's request. The sources read on 2026-12-31 are linked in the reference
files. What was run, and what was only read, stands there too.

## The rules

| # | Rule | What the player notices when it is broken |
| --- | --- | --- |
| 1 | The rules of the game own every state and move the body. The pose is worked out from them. With the figures switched off the game plays the same | a figure stuck in a pose, a blow that counts and was not seen |
| 2 | Rate of a walking clip = speed of the body / speed of the clip | feet slide |
| 3 | Walk and run are mixed at the same moment of the step | legs shuffle or stand still while the body goes on |
| 4 | A change begins at the pose on the screen now, takes only the joints whose clip changes, and can be broken off at any step | the figure jumps when keys are pressed quickly |
| 5 | A change is shorter than the movement it leads into | a blow that is never seen, or a wait before it |
| 6 | An enemy shows its blow as long before as a person needs to see it and to answer | "I could not have dodged that" |
| 7 | What code adds to a joint (a look, a lean, a foot on a slope) is worked out anew each step on top of the clip | a head that turns on and on while the game stands still for a hit |
| 8 | Numbers find a fault, pictures show it, a person says whether it is good | days of polish on the wrong thing |

## Do this

1. Read the engine and its version from the project (`studio-core:engine-version-check`). Find in the code: who moves the body, which
   clips exist, where they are changed and over which time, what ties the speed of a clip to the speed of the body, and what decides
   that a blow hits. Keep the existing controls.
2. Read the clips before you use or blame them:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/motion-check.mjs" clips <file.glb> --speed <metres a second of the body> --scale <its size in the game>
   ```

   It prints for each clip its length, whether it closes, how far it travels, the speed of the ground under the feet and the rate that
   fits. For clips in a file of their own add `--body <figure.glb>`. FBX files: export or convert a copy to `.glb` first.
3. When a game exists, let it write a pose log of 20 to 40 seconds that holds every move and every quick change of mind, and check it:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/motion-check.mjs" poses <log.jsonl>
   ```

   The format, a sound way to record it and what each line means: `${CLAUDE_SKILL_DIR}/references/checking.md`.
4. Look at the places the numbers name, and only there: a sheet of the clip (`sheet`, same page) or the captured frames on both sides
   of the step. Then find cause and cure in `${CLAUDE_SKILL_DIR}/references/faults.md`.
5. Repair in this order, one change at a time (`studio-core:one-variable-iteration`): the answer to a press, the speed of the feet,
   the changes between moves, the warning before blows, weight, life at rest. More clips come last. Lengths of changes, warnings and
   weight without clips: `${CLAUDE_SKILL_DIR}/references/timing-and-weight.md`.
6. For a new figure go the same way from nothing: a plain box that obeys, then walking with the right rate, one routine for all
   changes, blows, the answer to a blow, rest. A figure without a skeleton, an animal, a tail, a door or drawn frames:
   `${CLAUDE_SKILL_DIR}/references/without-clips.md`.
7. Write the same log again and compare. Then show the user the same few seconds before and after as a recording or in play, and ask
   how it looks. Do not call a movement good yourself.

How the engine at hand does this stands in `references/animation.md` of one skill of its plugin: `engine-godot:godot-run-fix-loop`,
`engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop`, or for a browser game `engine-web:web-real-input-playtest`. If the
plugin is installed, load the skill and read that page before step 5; if it is not, name it to the user as a suggestion and go on.

Other parts, each only if installed, else as a suggestion: which blow hits whom `hit-feel:hit-event-contract`, stopping two figures for
an instant `hit-feel:hitstop-and-time`, clips and a skeleton from outside `asset-pipeline:asset-sourcing`, clips made in Blender
`blender-bridge:blender-export-check`, many figures at once `perf-budget:draw-calls-and-instancing`, playing clips
`gamedev:godot-animation`, `gamedev:unity-animation`, `threejs-skills:threejs-animation`.

## Verify

| Check | Expected |
| --- | --- |
| The game with all figures drawn as plain boxes | plays the same: same hits, same events in the same steps |
| `clips` on every file that is used | no fault, or each one answered |
| `poses` on a log with every change of state in it | no fault, or each one answered. A change that is not in its list was not tried |
| A press at ten moments of a running clip | the first changed pose comes after the same number of steps each time |
| A change broken off half way, for every pair the player can reach | no jump in the log |
| First changed pose of an enemy to its blow, in seconds | at least the time to see it and to answer (`timing-and-weight.md`) |
| A freeze of one second in the middle of a clip, with everything that code adds switched on | no joint moves |
| The game's own tests | the same results as before |

Report which of these ran and which did not. Say in words that nobody has judged the movement, as long as nobody has.

## Common mistakes

- Beautiful clips first. A plain walk whose feet hold beats a captured one that slides.
- Damage from an event inside the clip. Engines drop such events, or send them from a clip that is already fading.
- Waiting for "the clip has ended". In Godot and three.js a clip that is broken off never says so.
- One length for all changes. What suits a walk swallows a blow.
- Turning the check into a goal. A fast blow is a jump on purpose, and a figure that never moves has no fault.
- Fixing feet with inverse kinematics before the speed is right.
- Calling a movement good because the script is silent.
