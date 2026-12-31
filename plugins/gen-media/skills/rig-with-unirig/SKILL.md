---
name: rig-with-unirig
description: >-
  Gives a static character, animal or object a predicted skeleton and skin weights with UniRig on an
  NVIDIA machine, corrects the bones before skinning and tests the bending in the engine. Use when a
  mesh has no rig and cannot be rigged by hand soon. Not for making motion
  (gen-media:motion-with-motionbricks).
---

# Rig with UniRig

**Runs on (NVIDIA):** an NVIDIA GPU with CUDA and at least 8 GB by the README; the model card asks for more than 8 GB.
The operating system is not stated; no macOS path is documented.

UniRig predicts a skeleton, then the skin weights, then merges both into the model. The prediction is a first
draft: its bones are called `bone_0`, `bone_1` and so on, in no fixed order. This skill puts the correction between
the two steps, where upstream recommends it, and judges the rig by how it bends. The user installs and runs the tool.

In a cloud thread of a Claude Code project, prepare the mesh list and the bone names, and hand the runs over
(`studio-core:where-work-runs`).

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `VAST-AI-Research/UniRig`
(commit `6793c66`) and its model card. Nothing was installed or run.

## Before anything is installed

- **The successor.** Upstream's README points to SkinTokens: MIT, one command, an NVIDIA GPU with at least 14 GB. Only
  its README was read for this skill. Let the user choose.
- **A plain humanoid that shall reuse existing clips.** UniRig gives no standard skeleton and no humanoid mapping.
  Renaming the bones is not enough, because the merge sets every bone roll to 0 and users report twisted joints. Offer
  Mesh2Motion, which runs in the browser and on a Mac, has skeletons for people and several animals with over 170 clips (CC0)
  and writes GLB and FBX, or a Blender rig as the comparison.
- **Licence.** Code and weights are MIT, with one part under GPL-3.0-or-later: the shape encoder in
  `src/model/michelangelo`, which both steps load. That matters when the tool itself is passed on. Nothing is said about
  the output.
- **Downloads that start by themselves.** The first skeleton run fetches about 1.4 GB and the first skin run about 4.4 GB
  of weights, and the configuration file of `facebook/opt-350m`, whose licence is non-commercial; the code read does not
  load that model's weights. Both scripts also run `pip install psutil` each time. Tell the user before the first run.

## Do this

1. Ask what is rigged, which clips it must play, in which engine, and how many bones and weights per vertex the target
   allows. Read the engine from the project (`studio-core:engine-version-check`).
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/gpu-preflight.mjs"` and compare. On a Mac, stop and name Mesh2Motion (above).
3. The user installs it with Git LFS and keeps `transformers` at the 4.51.3 of `requirements.txt`: a report says that
   4.52.3 scrambles the skeleton.
4. Prepare a copy of the mesh: transforms applied, no Empty objects as parents (they can turn the skeleton in the merge),
   neutral pose with the limbs apart, one character per file, no old armature. A merge onto a rigged model removes its armature.
5. The user predicts the skeleton, with two or three seeds to compare:

   ```bash
   bash launch/inference/generate_skeleton.sh --input <model.glb> --output <skeleton.fbx> --seed 42
   ```

6. Open the skeleton in Blender and correct it before going on: missing tail, wing or finger bones, joints outside the
   body, sides mixed up. The quality of the skin depends on this step.
7. Skin the corrected file, then merge the skin file, not the skeleton file:

   ```bash
   bash launch/inference/generate_skin.sh --input <skeleton.fbx> --output <skin.fbx>
   bash launch/inference/merge.sh --source <skin.fbx> --target <model.glb> --output <rigged.glb>
   ```

8. Name the bones after the game's convention by looking at each one.
9. Bend it in Blender (arms up, deep squat, elbow and knee at 90 degrees, head turned), then import it, set up the
   engine's mapping and play one real clip.
10. Record the file in `game-records/asset-ledger.json`: the source model and its licence, UniRig's commit, the seed, what
    was corrected by hand.

## Verify

| Check | Expected |
| --- | --- |
| The output file | newer than the command, with vertex groups in it. The scripts print "done" after an error too |
| Extreme poses | no collapsed joint, no part that follows the wrong bone, no bent armour or weapon |
| Left and right | named and moving on the correct side |
| Bones and weights per vertex | inside the target's limit, read in the engine |
| One existing clip | plays without twisted wrists or shoulders; the feet stay on the ground |
| Textures and scale after the merge | as in the original |

Report which checks were run and on which machine.

## Common mistakes

- Skinning straight after the prediction without looking at the skeleton.
- Editing a mesh, keeping its file name and predicting the skeleton again: `generate_skeleton.sh` reuses the old data
  unless `--force_override true` is given.
- Expecting ready-made bone names or a humanoid avatar.
- Quoting the paper's accuracy for the released checkpoint. The paper's main one is still listed as planned.
