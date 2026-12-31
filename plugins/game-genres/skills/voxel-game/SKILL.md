---
name: voxel-game
description: >-
  Builds games made of cubes: block worlds to dig and build in, small cubes that break apart, smooth
  ground to dig, and games that only look voxel. Use when a game has voxels, blocks, chunks or .vox
  models, is meant to be like Minecraft or Teardown, or such a world is slow, has holes or looks
  flat. Not for recipes and hunger alone (gamedev:survival-crafting).
---

# Voxel game

A voxel is a number in an array and never an object of the engine. The player sees one mesh for each chunk of that array, made of the
faces that touch air. Nearly every slow, leaking or broken voxel game breaks one of the eight rules below.

The data, the rules and their tests run anywhere, also in a cloud thread. The look, the feel of breaking and frame times need the
project's computer and a person: `studio-core:where-work-runs`.

Source notes: none for this skill; it was added at the owner's request. The sources, read on 2026-12-31, are linked in the
reference files, and each says what was run and what was only read.

## Which of the four

| Kind | The user says | It needs | Pages, first one first |
| --- | --- | --- | --- |
| A. Only looks voxel | "cute cubes", "like Crossy Road"; nobody digs | ordinary models and the engine's own physics. No chunks, no voxel engine | `models-and-figures.md`, `voxel-look.md` |
| B. Block world | "like Minecraft"; place and take blocks of about 1 m | chunks, picking, saving; streaming only if exploring is the fun | `chunks-and-meshes.md`, `world-and-player.md`, `voxel-look.md` |
| C. Small cubes that break | "like Teardown"; walls or enemies come apart, cubes of 5 to 25 cm | one grid for each object, a search for loose pieces, a cap on debris, closed levels | `breaking.md`, `chunks-and-meshes.md` |
| D. Smooth ground to dig | "dig tunnels", no visible cubes | a distance for each voxel in place of solid or empty | `chunks-and-meshes.md`, its part "Smooth ground", then the engine page; `world-and-player.md` on loading and saving |

The pages are in `${CLAUDE_SKILL_DIR}/references/`. If the sentence does not settle it, ask one question: may the player change the
world, and how? Not at all, take and place blocks, or break everything. A mixed game takes the lowest need for each thing: an arena
from ordinary models, and a grid only for the crates and enemies that break.

How it is built in the project's engine stands in `references/voxels.md` of one skill of its plugin: `engine-godot:godot-run-fix-loop`,
`engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop`, or for a browser game `engine-web:web-real-input-playtest`. If the
plugin is installed, load the skill and read that page before you write a mesher; if it is not, name it as a suggestion and follow the
rules here.

## The rules

| # | Rule | What the player notices when it is broken |
| --- | --- | --- |
| 1 | One mesh for each chunk or object, only faces that touch air | a few frames a second in a small world |
| 2 | A change rebuilds its chunk, and the neighbours when it lies on a border | holes, or walls inside the ground |
| 3 | One function turns world into chunk, rounding down | digging fails west of zero |
| 4 | For bodies, what is not loaded is solid | falling out of the world after a start or a teleport |
| 5 | Meshes, colliders and loose pieces have a time budget for each frame, nearest first | a stop at every hit, a stutter while running |
| 6 | The same seed and place give the same ground. Saved are the seed, a version of the generator and what the player changed | edits gone, straight cliffs after an update |
| 7 | What leaves is freed, what flies has a cap and an end | slower the longer one plays |
| 8 | The size of a cube is decided once, beside the height of the player | a world that has to be made again |

## Do this

1. Read the engine and its version from the project (`studio-core:engine-version-check`). If a voxel package is there, keep it and read its
   documentation for that version: assistants invent function names of such packages.
2. Settle the kind, the cube size and the edge of the world, and tell the user in one sentence. Without other wishes: B with cubes of
   1 m, a figure 1.8 high and a closed world of 128 x 64 x 128 with an edge that belongs to it (sea, cliffs, a wall); C with cubes of 10 to 25 cm and one level. An endless world comes when
   the small one is fun, or at once when the user asks for it.
3. Take the smallest slice of that kind from `world-and-player.md` (B), `breaking.md` (C) or `models-and-figures.md` (A), with a goal and a
   retry (`studio-core:playable-slice`); for D one closed hill, one tool, one thing buried in it, a reset. In a sandbox, where the user only wants to build or
   to smash, a reset takes the place of goal and loss. If the game has a genre of its own (a race, a farm, a horde), its action, first version and numbers come from
   the page that `game-genres:genre-playbook` names, and this skill gives only the cubes; in kind A the genre leads. Recipes and hunger come after blocks can be placed, taken and
   saved: `gamedev:survival-crafting`, if installed, else name it. The slice is a stop at which the idea is judged and not what is handed over: if the user left
   the deciding to you, go on from it to what the wish says, with look and sound. In a game that exists, begin with the rule that is broken.
4. For B, C and D; for A go on with step 6. Write the data first, without the engine: get, set, world to chunk, faces, and the tests of `chunks-and-meshes.md`. They find in a
   second what is hard to see in a picture. Use chunk (-1, 1, 0) in them and not only (0, 0, 0).
5. Then the mesh, picking and changing, the body, saving. Visible faces first; merging them only when a measurement asks for it.
6. Give it the first layer of light at once: darker corners, a fixed brightness for each side of a cube, fog that ends before the
   world does. Without it every cube world looks broken, and later layers are judged wrongly (`voxel-look.md`).
7. For models in the `.vox` format run the script. It counts triangles, finds floating cubes and nameless parts, and writes a `.glb` with
   arms and legs as parts of their own (Unity needs its package glTFast to read it):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/voxels.mjs" info <file.vox> --cube 0.1
   ```

8. Change one thing at a time from there (`studio-core:one-variable-iteration`). If the `perf-budget` plugin is installed, measure with
   `perf-budget:benchmark-route` on a route that digs and runs; if it is not, log the slowest frame of 20 hits, not the average.
9. Call it a block world. The name, the textures, sounds and models of Minecraft are not free to use, and neither is anything else
   that has no licence entry (`asset-pipeline:license-ledger`, if installed).

## Verify

| Check | Expected |
| --- | --- |
| The tests of the data | all run, among them the ones at negative places and on chunk borders |
| Draw calls and objects beside the number of blocks | they follow the number of chunks. Ten times the blocks in the same chunks changes nothing |
| Take a block at place 0 and at the last place of a chunk, on each axis, and look into the hole | no sky, no wall inside |
| Start, and jump to the far end of the world, 1,000 blocks away in an endless one, with loading made slow | the figure waits, then stands on the ground, and never falls |
| Twenty changes in one second | the slowest frame stays inside the budget the user gave |
| Five minutes of running, or of breaking the same place | memory, number of meshes and frame time level off |
| Quit, start again, look at the edits; load an old save after a change to the generator | everything is there |
| A still from the player's eyes, and one from far away | corners and edges are readable, the ground does not glitter, the end of the world is not seen |

Report which of these ran and which did not, with the engine version and the computer.

## Common mistakes

- One node, actor or mesh for each cube "for the start". It fails between a few hundred and a few thousand cubes and nothing of it can be kept.
- Building the engine for a year. Hytale's new owners threw away three years of a new engine to keep the game that could be played.
- An endless world as the first step. It costs streaming, saving and generation before anybody knows whether digging is fun.
- Instancing as the cure. It lowers the draw calls and still draws every hidden cube.
- Testing with one chunk at the origin, where most mistakes do not show.
- Saying that caves, trees or mist are finished because the code is there. Move the camera to each and look.
