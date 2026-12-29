---
name: prop-with-infinigen
description: >-
  Generates one prop, rock or surface from a rule and a seed with Infinigen, which runs Blender
  without its window, and reduces it to the game's budget. Use when furniture, boulders or indoor
  materials are needed in many variations. Not for a whole game world
  (render-pipeline:procedural-worlds) or one certain object (blockout-to-model).
---

# Prop with Infinigen

**Runs on (no graphics card needed):** Linux and macOS for objects and materials; Windows is experimental, which upstream
explains as untested. A graphics card is used without asking when one is found, on a Mac through Metal, which the code
marks as untested: `INFINIGEN_CYCLES_DEVICE_TYPE=CPU` in front of a command keeps it on the processor.

Infinigen makes objects, rooms and landscapes by rules, with no AI model and no prompt: a generator is chosen by name
and varied by its seed. It was built for training images, so its meshes are made for offline rendering. This skill
takes one object at a time and stops when it does not fit the game.

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `princeton-vl/infinigen`
(commit `3a33ea7`). Nothing was installed or run.

## What it has, and what it does not

| | Infinigen 2.0 (preview) | Infinigen 1.0 |
| --- | --- | --- |
| Has | 94 object, 66 material and 46 scene generators: furniture, lamps, kitchen and bathroom parts, doors, boulders, simple plants | full nature scenes, trees, creatures, corals, indoor rooms, doors and drawers with joints for simulators |
| Install | one Python package, Python 3.11 | conda and native builds, by another route |

- Out: USD, FBX or OBJ with baked textures. No glTF, no LODs. In 2.0 doors and drawers come out rigid.
- The code is BSD-3-Clause and uses Blender's GPL-3.0 Python module as a tool. Upstream says nothing about the output.
  Building the 1.0 terrain compiles GPL code into it.
- A maintainer explains that a full landscape is made for one camera view. It is not a place to walk through.

## Do this

1. Ask which prop or surface, how close the camera comes, and the triangle and texture limit. Read the engine from the
   project (`studio-core:engine-version-check`). For a world, load `render-pipeline:procedural-worlds` if that plugin is
   installed; if it is not, name it.
2. Check that a generator exists before anything is installed. For a tree or a creature the 1.0 route is needed: say what
   that costs.
3. State the licence position in one paragraph and let the user decide.
4. The user installs it in an environment of its own and fixes the version, because upstream says interfaces may change
   before 2.0.0: `uv venv --python 3.11`, then `uv pip install infinigen==1.27.0`. The 2.0 preview is published under
   1.x numbers. Claude installs nothing.
5. The user makes one preview with a fixed seed and picks one they like:

   ```bash
   uv run infinigen --list
   uv run infinigen sofa_rand object_demo render_cycles --seed 0
   ```

6. Export that one object without the demo scene, with the same seed: `uv run infinigen sofa_rand export_fbx --seed 0`. Unity
   and Unreal take FBX; the command-line USD export is set for NVIDIA RTX materials. The file also holds a camera and a
   lamp: delete them.
7. Read `subdiv_tris` in the `metadata.json` of the export, an estimate at render level, and compare it with the limit. The
   preview also counts its floor and a reference ball. Over the limit:
   work on a copy in Blender, reduce or retopologise, bake again, add LODs and a simple collider.
8. For Godot and three.js import the baked file into Blender and export GLB.
9. Bring in one sample beside a 1 m cube and the player character and run `blender-bridge:blender-export-check`.
10. Record the kept file in `game-records/asset-ledger.json` as `generated`: version, generator, seed, command, and that
    upstream states no terms for the output.

## Verify

| Check | Expected |
| --- | --- |
| Triangles, texture sizes and materials | read in the engine and inside the limit |
| Scale | right beside a 1 m cube and the player character |
| Base colour, roughness, normal | arrive, and look right under the game's light; glass and fabric looked at apart |
| Ten copies on the test route | frame time and draw calls measured before and after |
| Walking against it | no catching on dense geometry |
| `metadata.json` | not in the commit: it holds the user's login name and the computer's name |

Report which checks were run and on which machine.

## Common mistakes

- Promising a finished world.
- Importing the render-density mesh and then looking for the lost frames elsewhere.
- Exporting a whole nature scene to FBX or OBJ. Every instance becomes real geometry.
- Mixing the two versions: the package installs 2.0, the trees are in 1.0.
- Copying the example props of upstream's guide. They are other people's models under CC BY, CC BY-SA
  and, for one, CC BY-NC-SA, which forbids use in a sold game.
