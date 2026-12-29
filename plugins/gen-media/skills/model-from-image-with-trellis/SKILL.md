---
name: model-from-image-with-trellis
description: >-
  Turns one picture into one textured 3D model with TRELLIS.2 on the user's NVIDIA machine, settles
  the licence of the export path first and brings the result down to the game's budget. Use when a
  prop is wanted from concept art or a photo. Not for a rig (gen-media:rig-with-unirig) or for
  finding a finished model (asset-pipeline:asset-sourcing).
---

# Model from an image with TRELLIS.2

**Runs on (NVIDIA):** Linux with an NVIDIA GPU of at least 24 GB, the only system upstream tested. No macOS path.

TRELLIS.2 makes one static, textured mesh from one image. This skill keeps two things true: nobody ships a
model whose export path is not cleared for a sold game, and what reaches the engine fits its budget instead of
the demo's. The user installs and runs the tool. Claude does not.

In a cloud thread of a Claude Code project, prepare the image, the budget and the licence question, and hand the
generation over (`studio-core:where-work-runs`).

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `microsoft/TRELLIS.2`
(commit `75fbf01`), its model card and the licences of what it loads. Nothing was installed or run.

## Settle the licence first

The code and the weights are MIT. The documented way to a textured GLB is not:

| Part of the path | Terms | When it runs |
| --- | --- | --- |
| nvdiffrast | NVIDIA Source Code License: research or evaluation only | `to_glb` bakes the textures with it, and so does the texturing pipeline |
| nvdiffrec | the same limit | the preview video in `example.py`; the GLB export does not call it |
| cubvh inside CuMesh, at the version read | its NVIDIA part has the same limit | `to_glb` always builds this structure |
| BRIA RMBG-2.0 | CC BY-NC 4.0; its access form makes the user confirm non-commercial use; anything else needs an agreement with BRIA | loaded for background removal, also when the image is transparent already |
| DINOv3 | its own licence, gated; no non-commercial clause was found | always, as the image encoder |

Upstream gives no licence for the output. Its project page says that the materials there are for academic and research
purposes and not for commercial use; whether that covers generated models is not answered. In its issue 22 a maintainer
wrote in December 2025 that the NVIDIA libraries only serve visualization and that the background remover can be
replaced. The code of the textured export contradicts the first part, and the later questions about sold games had no
answer on the day of reading. For a game that will be sold, offer the tool for prototypes and look
tests, and let the user take the question to the licensors or a lawyer. This is a reading, not legal advice.

## Do this

1. Ask what the model is for (prop, background, close-up), the triangle and texture limit, the engine, and whether
   the game will be sold. Read the engine from the project (`studio-core:engine-version-check`).
2. Show the table above and wait for the user's decision. Write it down as the reason in the ledger entry.
3. Check the machine: `node "${CLAUDE_PLUGIN_ROOT}/scripts/gpu-preflight.mjs"`. Below the documented figure or on a
   Mac, stop here. A third-party port for Apple Silicon exists (`shivampkumar/trellis-mac`); it was not tried, and it
   still loads RMBG-2.0.
4. Say what the first run needs: two gated models on Hugging Face (RMBG-2.0, and DINOv3 with an approval by hand) and
   more than 16 GB of downloads. Both forms pass personal data on, to BRIA and to Meta. Loading RMBG-2.0 also downloads
   Python code from BRIA's repository and runs it, with no fixed version. A team that will sell the game asks BRIA first.
   The user decides, requests access, logs in and installs. Claude accepts no terms for them.
5. Check the rights to the picture. Prepare a PNG with one whole object and a transparent background.
6. The user runs upstream's `example.py` unchanged once, then with their image:
   `pipeline.run(image, seed=42, pipeline_type='512')`. The value is a string. Note the time and the GPU.
7. Export for the game: set `decimation_target` and `texture_size` from the budget. The example's 1,000,000 faces and
   4096 textures are a demo. If the engine cannot read WebP textures, export without `extension_webp=True`.
8. In Blender, on a copy: real scale and pivot (the raw result fits a 1-unit cube), the back and the underside, holes,
   a retopology if it bends or is seen close, a normal map baked from the dense mesh, collision and LODs. If the
   `blender-bridge` plugin is installed, load `blender-bridge:blender-export-check`; if it is not, name it.
9. Import one sample, put it in the fixed scene under the game's light and compare it with a hand-made asset at the
   distance of the game's camera.
10. Record it in `game-records/asset-ledger.json` as `generated`: tool and commit, seed, image source, the decision of
    step 2. If the `asset-pipeline` plugin is installed, load `asset-pipeline:license-ledger` for the format.

## Verify

| Check | Expected |
| --- | --- |
| The licence decision | made by the user before the first run, and in the ledger |
| Triangles, texture size and materials in the engine | inside the agreed limit, read in the engine |
| Size | right beside the player character |
| Every side the game's camera can reach | looked at; no holes with backface culling on |
| Base colour | no painted shadows: turn the light and watch |
| Frame time in the fixed scene | measured before and after; `perf-budget` holds the method |

Report which checks were run. A time is quoted only when it was measured on the user's machine.

## Common mistakes

- Reading the MIT badge as the licence of the whole path.
- Repeating that nvdiffrast is only for previews. The export calls it.
- Believing that a transparent PNG avoids RMBG-2.0. The model is still loaded.
- Quoting "about 3 seconds". That is 512 resolution on an H100, for shape and material only.
- Expecting a character. There is no rig, and the topology is not laid out for bending.
- Sending unpublished art to the hosted demo. It leaves the machine, and a picture without transparency goes on to BRIA.
