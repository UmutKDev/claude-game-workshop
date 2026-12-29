---
name: gpu-preflight
description: >-
  Runs a read-only script that reports the operating system, architecture and GPUs, then sets them
  beside the documented requirements of ACE-Step 1.5, MotionBricks, TRELLIS.2 and UniRig. Writes no file.
disable-model-invocation: true
---

# GPU preflight

Reads what hardware is here and sets it beside what the four GPU tools document. It answers "is this
machine inside the documented requirements". It never answers "will it run well". Answer in the
user's language.

The script describes the machine it runs on. In a cloud thread of a Claude Code project that is not
the user's computer: say which of the two was read, and hand the run over when the GPU is on the
other one (`studio-core:where-work-runs`).

Source notes: post 16 (00:38.7), and the claims section "16" on generation time and hardware.

## Do this

1. Run the script. It is read-only: it calls `nvidia-smi` when that exists and `sysctl` on macOS,
   reads total memory, and makes no network request.

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/gpu-preflight.mjs"
   ```

2. Show the user the `System` and `NVIDIA GPUs` lines as printed.
3. Give each tool's verdict with the documented requirement the script printed beside it. Quote the
   requirement; do not turn it into a prediction. Use the table below to say what the verdict does
   and does not mean.
4. When an NVIDIA GPU is listed, say how the script counted its VRAM. `nvidia-smi` reports a little
   less than the size a card is sold as (12282 MiB for a 12 GB card), so the script rounds to the
   nearest whole GB before comparing with ACE-Step's 4 GB and 6 GB figures. The `here:` line prints
   both, as "reports 12282 MiB of VRAM, rounded to 12 GB". A slice of a shared GPU can round
   up, so read the MiB figure as well.
5. Say what the script cannot see: AMD and Intel GPUs, how much VRAM is free right now, the driver
   and CUDA version, free disk space, and the Python version each tool needs.
6. If the user asks how long generation will take, answer with the claims table: each figure
   belongs to the hardware next to it. The only figure for this machine is one measured on it,
   after the user has installed the tool.
7. Stop there. Do not install any of the tools, and do not suggest hardware to buy.

## Reading the verdicts

| Verdict | Means | Does not mean |
| --- | --- | --- |
| meets documented minimum | The hardware is inside what upstream writes down as required | That it is fast, or that the model fits next to an open game editor |
| below documented minimum | One documented figure is not met, such as a card smaller than the 4 GB ACE-Step's install guide asks for | That it cannot start. For ACE-Step, upstream's own documents disagree at the low end, and the script says so |
| not supported on this hardware | Upstream documents no path for this kind of machine, such as MotionBricks on macOS | That a workaround is impossible; none is documented |
| unknown | The script could not read what it needs: no NVIDIA GPU reported, memory not listed, or an architecture upstream did not test | Yes or no. Report it as unknown |

TRELLIS.2 (24 GB, tested on Linux only) and UniRig (8 GB) document a figure, so a smaller card is "below"; a card may
report up to 8 percent less than its size. Kokoro and
HyperFrames need no graphics card and are not in the output.

For MotionBricks the only documented requirement is an NVIDIA GPU, with no VRAM figure. A small
card therefore "meets" it. Say that plainly when it happens.

## Claims and the hardware they belong to

| Claim | Hardware | Missing from the claim |
| --- | --- | --- |
| ACE-Step 1.5: "under 2 seconds per full song" | NVIDIA A100 | the song's length |
| ACE-Step 1.5: "under 10 seconds" | RTX 3090 | the song's length, model variant, step count, think mode |
| MotionBricks: 2.50 ms for one inference (FP32, TensorRT plan alone) | RTX 4090 | any other card |

The source notes say the same about post 16: these numbers are not fixed times to expect on
another computer. Requirements and claims were read from upstream on 2026-12-28 and can change.

## Verify

| Check | Expected |
| --- | --- |
| The `System` line in the reply | copied from this run, not from memory |
| Each verdict | one of the four, with its quoted requirement |
| Words such as "fast", "smooth" or a time estimate in the reply | none, unless measured on this machine |
| Limits of the script | stated |

Report what was run and what was not: the preflight ran; no generation was run; no timing was
measured.

## Common mistakes

- Turning "meets documented minimum" into "it will run well".
- Reading "unknown" as "no".
- Quoting the RTX 3090 figure to someone with a different card.
- Treating the quoted requirements as current without re-reading upstream.
