# gen-media

Working notes for tools that make media outside the engine, and a hardware preflight for the ones that need a
graphics card. The source document names two of them, ACE-Step 1.5 for music and MotionBricks for character
motion. The narrator of post 16 says of these two that they are not AI plugins but tools that need a graphics card
(00:38.7). The source document reports this as the narrator's hardware warning and notes that no per-device list is
given. Four more were added at the owner's request: TRELLIS.2, UniRig, Kokoro and HyperFrames.

This plugin follows that. It installs none of the tools, downloads no model and reaches no network
host. It tells you what each tool does and does not do, checks your hardware against what upstream
documents, and makes sure anything you generate is recorded as generated.

| Tool | Makes | Runs on |
| --- | --- | --- |
| ACE-Step 1.5 | music | NVIDIA, AMD, Intel, Apple Silicon, CPU |
| MotionBricks | motion between poses | **NVIDIA** (RTX) |
| TRELLIS.2 | a 3D model from one picture | **NVIDIA**, 24 GB, Linux |
| UniRig | a skeleton and skin weights | **NVIDIA**, 8 GB |
| Kokoro | spoken lines | Windows, Linux, Apple Silicon; no graphics card needed |
| HyperFrames | trailers and store videos | Windows, Linux, macOS 13 or newer; no graphics card needed |

```
/plugin install gen-media --marketplace UmutKDev/claude-game-workshop
```

Installing this plugin installs `studio-core` too. Every skill here starts from
`studio-core:engine-version-check`, and the tries are logged in the format `studio-core` gives.

## What is not installed

| Not installed by this plugin | What you do yourself |
| --- | --- |
| ACE-Step 1.5, its Python environment and its models (about 10 GB of core models) | Install it from `github.com/ACE-Music/ACE-Step-1.5` and start its local API server |
| MotionBricks, its checkpoints and TensorRT | Install it from `github.com/NVlabs/motionbricks` on a machine with an NVIDIA GPU |
| TRELLIS.2, UniRig, Kokoro, HyperFrames and what they download | Install the one you want from its repository; each skill names the address, the requirements and the licence |
| GPU drivers, CUDA, Python, `uv` | Whatever each upstream asks for |
| An MCP server | ACE-Step has none and is driven through its local REST API. None was seen in the MotionBricks files read; that repository was not searched for one |

Claude is told not to run install or download commands for these tools. If you ask for the
commands, it quotes upstream and you run them.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `gpu-preflight` | you (`/gen-media:gpu-preflight`) | Runs the read-only hardware script and explains the result against the documented requirements of the four GPU tools. |
| `music-with-ace-step` | Claude or you | What ACE-Step generates (music, not sound effects), the timing claims with the hardware each belongs to, the localhost REST flow, the cloud-address warning, and the ledger record for every kept file. |
| `motion-with-motionbricks` | Claude or you | What MotionBricks is (pose-to-pose in-betweening for one fixed skeleton), its four licences, and the three small trials: target skeleton, export, hardware fit. |
| `model-from-image-with-trellis` (NVIDIA) | Claude or you | One textured model from one picture. The licence of the export path comes first, because parts of it are not cleared for a sold game; then the reduction to the game's budget. |
| `rig-with-unirig` (NVIDIA) | Claude or you | A predicted skeleton, corrected in Blender before the skin weights, and a bending test in the engine. |
| `voice-with-kokoro` | Claude or you | A line table, one approved voice per character, one file per line. Finished files only, because the tool brings GPL code. |
| `trailer-with-hyperframes` | Claude or you | A trailer from real gameplay footage, rendered on your machine, with licensed sound and the hosted service kept apart. |

Agents: none. Hooks: none. Settings: none. MCP servers: none.

## The preflight script

```bash
node scripts/gpu-preflight.mjs    # from this plugin's folder
```

It reports the operating system, the architecture and the GPUs. NVIDIA cards are read through
`nvidia-smi`; on macOS it reads the chip name through `sysctl` and total memory. It makes no
network request and changes nothing. For ACE-Step, MotionBricks, TRELLIS.2 and UniRig it prints one of four verdicts with the
documented requirement quoted beside it:

| Verdict | Meaning |
| --- | --- |
| meets documented minimum | The hardware is inside what upstream writes down as required |
| below documented minimum | A documented figure is not met |
| not supported on this hardware | Upstream documents no path for this kind of machine |
| unknown | The script could not read what it needs |

A documented minimum is not a performance promise. The script never says a tool will run well.
It detects NVIDIA GPUs and Apple Silicon only; AMD and Intel GPUs come out as `unknown`.
`nvidia-smi` reports a little less than the size a card is sold as (12282 MiB for a 12 GB card), so
VRAM is rounded to the nearest whole GB before it is compared with ACE-Step's 4 GB and 6 GB figures.
For ACE-Step the output shows the reported MiB and the rounded size. For TRELLIS.2 and UniRig it shows the reported
MiB only, and a card may report up to 8 percent less than the documented size.

## Facts worth knowing before you install ACE-Step or MotionBricks

Read from upstream on 2026-12-28. Nothing was installed or run.

| | ACE-Step 1.5 | MotionBricks |
| --- | --- | --- |
| Generates | Music, 10 seconds to 10 minutes. Not sound effects | Motion between given poses, about 0.6 to 1.9 s per generation. Not text-to-motion |
| Hardware | CUDA GPU recommended; Apple Silicon, AMD, Intel and CPU paths documented. VRAM: 4 GB or more for DiT-only mode, 6 GB or more with the language model | NVIDIA GPU with TensorRT only. No VRAM minimum documented. No macOS path |
| Output | Audio files: `flac`, `mp3`, `opus`, `aac`, `wav`, `wav32` | An in-memory buffer for one fixed 30-joint skeleton. No BVH, FBX or glTF writer for human motion |
| Licence | Code and weights MIT | Code Apache-2.0, docs CC-BY-4.0, models under the NVIDIA Open Model Agreement, sample clips evaluation-only |
| Trap | Upstream's example config points at a cloud API, so prompts would leave your machine | The demos read the evaluation-only sample clips; motion for a shipped game needs other source poses |

The "song in under 10 seconds" figure belongs to an RTX 3090, and upstream does not say how long
the song is. The only length given with a time is 240 seconds in 1 second on an NVIDIA A100.

## Works with

| Plugin | Used for |
| --- | --- |
| `studio-core` (installed with this plugin) | reading the project's engine, one change per try, reading the scope of a claim |
| `asset-pipeline` | the ledger entry for every generated file (`license-ledger`; you can run `/asset-pipeline:record-asset`) |
| `game-audio` | sound effects and ambience, and measuring music against effects |
| `gamedev`, `threejs-skills` (linked upstream plugins) | audio mixing and animation playback in the engine |

Apart from `studio-core`, each of these is used only when it is installed; otherwise the skill
names it as a suggestion and continues.

## What it deliberately does not do

- It does not install, download, start or update any of the tools.
- It does not send a prompt anywhere except to the localhost address you confirm, and it searches
  and downloads nothing on its own.
- It does not estimate generation time. It reports upstream's figures with their hardware and asks
  for a measurement on your machine.
- It does not give legal advice. It states which licence covers which part and what was not read.
- It does not generate sound effects. That is a different need; see `game-audio`.

## Two tools that are not offered here

HY-Motion 1.0 (motion from text) and HunyuanVideo-Foley (sound for a video) both need an NVIDIA card, and both would
fit. Their licences exclude the European Union, the United Kingdom and South Korea, for the generated files as well. A
game in a worldwide store cannot keep to that, so there is no skill for them. The entries are in
`references/registry.json` of the marketplace repository.

## Not verified

- No generation was run, so no time or memory figure for any hardware comes from this plugin.
- The song length behind the RTX 3090 claim; MotionBricks' VRAM need; the TensorRT runtime licence.
- Whether motion generated from MotionBricks' sample clips counts as a derivative of them.
- ACE-Step API field names were read from its documentation, not sent to a running server.
- The script's `nvidia-smi` path was tested with fixture text, not on a machine with an NVIDIA GPU.

## Basis

The four tools added at the owner's request are not in the source document.

Source document: post 16 rows 03 (ACE-Step 1.5) and 04 (MotionBricks), the row at 00:38.7 that sets
the two apart, the claims section "16" on generation time and hardware, and the tools-table rows for
both tools.
