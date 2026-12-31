---
name: motion-with-motionbricks
description: >-
  States what MotionBricks can and cannot do for a game character, with the licence of each part,
  and runs three trials: skeleton, export, hardware. Use when the user wants character motion from
  MotionBricks, expects text-to-motion, or plans to ship motion made from its sample clips. Not for
  clip playback in an engine (gamedev:godot-animation).
---

# Motion with MotionBricks

MotionBricks is a research release with one narrow job. Before any time goes into setup, the user
knows what that job is, which licence covers which part, and how much work lies between its output
and their game character. The user installs and runs it. Claude does not.

This needs a machine with the documented NVIDIA GPU. In a cloud thread of a Claude Code project, settle
the rig, the motions that are wanted and the licence of the source poses, and hand the generation over
(`studio-core:where-work-runs`).

Source notes: post 16 (00:33 and 00:38.7), the tools-table row for MotionBricks, and the note on
post 08 about MotionClone.

Upstream facts: read on 2026-12-28 from `NVlabs/motionbricks` (tag `v0.2.0`, commit `54fc563`).
Nothing was installed or run. The export row comes from reading the repository's code.

## What it is

| Question | What upstream says |
| --- | --- |
| What does it generate? | In-between motion: "It fills in the motion between four recent poses and up to four target poses." One generation is about 0.6 to 1.9 s at 30 Hz. Longer motion is a chain of generations |
| Does it take a text prompt? | No. "Text prompts and scene geometry are outside this model's input interface." |
| Which skeletons? | One human skeleton, SOMA, with 30 joints (root `Hips`, Y up, metres), and one robot, the Unitree G1 |
| Which files does it write? | CSV, for the robot only. The repository has no BVH, FBX or glTF writer for human motion. The human result is an in-memory `AnimationBuffer`, so an exporter has to be written |
| Does it fit a game rig? | Not as shipped. "Other skeletons require an appropriate representation or a retargeting step." The linked `NVIDIA/soma-retargeter` turns SOMA motion into robot CSV, not into a game rig |
| What hardware? | "The runtime uses TensorRT, which requires an NVIDIA GPU." Upstream tested on Windows and Linux (x86-64) with an RTX 4090. No VRAM minimum is documented. No macOS path is documented. Python 3.12 or newer |
| How fast? | Upstream reports 2.50 ms for one SOMA inference in FP32 on an RTX 4090, timing the TensorRT plan alone. That figure belongs to that card |

Post 16 (00:33) says it lets you create your character's movements. The same post (00:38.7) adds
that it is not an AI plugin but a tool that needs a graphics card. Upstream is narrower than both.

## Four licences

| Part | Licence | For a game |
| --- | --- | --- |
| Code | Apache-2.0 | usable under that licence |
| Documentation and media | CC-BY-4.0 | attribution when reused |
| Model checkpoints and ONNX files | NVIDIA Open Model Agreement | Upstream: "It permits commercial use and redistribution of modified models, subject to the agreement's terms." The agreement includes an indemnity clause. The user reads it |
| Bundled sample motions (38 BVH, 37 CSV) | NVIDIA Sample Data Evaluation License | Evaluation and testing of NVIDIA technologies only, and not to be distributed. Not for a shipped game |

The trap is in the last row. The demos and the bundled Smart Primitives take their starting and
target poses from those evaluation-only clips. Whether motion generated from them is a derivative of
the sample data is an open legal question; this skill does not answer it. For anything that ships,
the source poses must be the user's own or separately licensed. Not read: the TensorRT runtime's
licence terms.

A mesh without a skeleton comes first: `gen-media:rig-with-unirig`. For motion from text, HY-Motion 1.0 exists, but its
licence forbids using or distributing the generated clips in the European Union, the United Kingdom and South Korea, so
it does not fit a game sold worldwide. Ready clips and other tools, with what a sold game may do with each:
`asset-pipeline:asset-sourcing`, if installed.

## Do this

1. Ask what the game needs: which character rig, which motions, and whether an existing clip would
   already do. Read the engine and version from the project (`studio-core:engine-version-check`).
   Keep the character's existing animations and controls.
2. If the user expects motion from a text prompt, or output that plays on their rig as it comes,
   say that MotionBricks does neither. Continue only if the in-betweener is still what they want.
3. Hardware fit. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/gpu-preflight.mjs"`; the user can also
   run `/gen-media:gpu-preflight`. On "not supported on this hardware", stop. "Meets documented
   minimum" means only that an NVIDIA GPU is present.
4. The user installs it and runs upstream's headless example, `uv run python docs/examples/generate_once.py`.
   Claude does not clone the repository, download checkpoints or install packages. Note whether the
   example ran, how long the first-run TensorRT plan build took (upstream: "a few minutes"), and the
   time per generation on this machine.
5. Skeleton trial. List the game rig's joints: names, hierarchy, rest pose, up axis and unit. Set
   them beside SOMA's 30 joints and write down every joint with no counterpart. That list is the
   retargeting job.
6. Export trial. Take one generated clip and write the smallest exporter from `AnimationBuffer` to
   a format the engine or Blender imports. Play it on the game character in one fixed scene, from
   one camera.
7. Decide only after all three trials passed on one clip. Tell the user the cost that was found:
   the exporter, the retargeting, and the licence of the source poses.
8. Record every clip that is kept in `game-records/asset-ledger.json` with `license` set to `generated`.
   If the asset-pipeline plugin is installed, load `asset-pipeline:license-ledger` for the entry
   format: `source` names the tool, its commit and the model (`MotionBricks-SOMA-RP-v1`); `notes`
   say where each starting and target pose came from and which terms apply; `retrieved` is the day
   the terms were read. A clip conditioned on the sample motions is marked evaluation-only in
   `notes`. The user can also run `/asset-pipeline:record-asset <path> MotionBricks`. If the plugin
   is not installed, name it as a suggestion and put the same facts in the report.

## The trials

| Trial | What the player would notice if it fails | How to test |
| --- | --- | --- |
| Hardware fit | Nothing in the game. It decides whether the tool is usable at all | The preflight verdict, then the headless example runs to the end |
| Target skeleton | Twisted wrists, shoulders or spine, and limbs of the wrong length | Play the clip on the game character and watch each joint from the mismatch list |
| Export | Feet sliding, the root drifting, motion at the wrong speed | Side view, fixed camera. Mark a foot during ground contact and play the clip at its 30 Hz source rate |
| Chaining | A pop where two generations meet | Chain two generations and step frame by frame across the seam |

For playing and blending the clip in the engine, if the gamedev plugin is installed, also load
`gamedev:godot-animation` or `gamedev:unity-animation`; for three.js, `threejs-skills:threejs-animation`
if that plugin is installed. If they are not installed, name them as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Each of the three trials | marked run or not run, with what was seen |
| Any speed figure in the report | measured on the user's machine, with its hardware named |
| Every kept clip | has a `generated` entry in `game-records/asset-ledger.json` naming the source of its poses |
| Clips made from the bundled sample motions | marked evaluation-only and kept out of the build |
| Commands that install or download | run by the user, not by Claude |

Report which of these checks you ran and which you did not. A trial that was planned and not run is
reported as not run.

## Common mistakes

- Calling it text-to-motion. It fills in between poses.
- Calling the whole project non-commercial, or the whole project free to ship. Four parts, four
  licences; only the sample clips are evaluation-only.
- Shipping motion made with the demo scenes or bundled Smart Primitives, which read the sample clips.
- Assuming it runs on a Mac, or on an AMD or Intel GPU. No such path is documented.
- Expecting `soma-retargeter` to fit a game rig. It targets a humanoid robot.
- Confusing it with MotionClone from post 08, which transfers a motion pattern from a reference
  video and is not shown fitting a game character's skeleton either.
- Building the whole pipeline before one clip has passed the three trials.
