---
name: music-with-ace-step
description: >-
  Drives music generation on a locally running ACE-Step 1.5 through its localhost REST API: fixed
  seed, one change per try, a ledger entry per kept file. Use when a game needs a theme, level track
  or menu music, or a "song in under 10 seconds" claim is taken as true for the user's machine. Not
  for sound effects (game-audio:sfx-ambience-music).
---

# Music with ACE-Step 1.5

ACE-Step 1.5 generates music on the user's own machine. This skill keeps three things true: the
request stays on localhost, every try can be repeated from its seed, and every kept file has a
ledger record saying it was generated. The user installs and runs ACE-Step. Claude does not.

This runs on the user's own machine. In a cloud thread of a Claude Code project, write the prompt, the
seed and the planned ledger fields, and hand the generation over (`studio-core:where-work-runs`). The
ledger entry itself is made when the file exists.

Source notes: post 16 (00:22.6 and 00:38.7), the claims section "16" on generation time and
hardware, and the tools-table row for ACE-Step 1.5.

Upstream facts: read on 2026-12-28 from `ACE-Music/ACE-Step-1.5` (commit `2e59c9d`), its docs and
its model card. Nothing was installed or run.

## What it is

- It generates music: songs with or without vocals, from 10 seconds to 10 minutes. Nothing in its
  README or API documents mentions sound effects. The source notes keep music and in-game effects
  apart as separate needs.
- It is not a Claude plugin and it has no MCP server. Its command line is a wizard or a `.toml`
  file, with no one-shot prompt flag. The local REST API is the surface an agent can drive.
- Code and model weights are MIT. The model card says generated music may be used commercially; the
  README asks users to check originality and to disclose AI involvement. Neither is a warranty.

## Timing claims and the hardware they belong to

| Upstream wording | Hardware | Not stated |
| --- | --- | --- |
| "under 2 seconds per full song" | NVIDIA A100 | the song's length |
| "under 10 seconds" | RTX 3090 | the song's length, the model variant, the step count, think mode |
| "0.5s to 10s on A100 depending on think mode & diffusion steps" | NVIDIA A100 | the song's length |
| "240-second tracks in 1 second" (paper) | NVIDIA A100, distilled model, 8 steps, without classifier-free guidance | nothing; this is the only claim with a length |

Post 16 (00:22.6) repeats "under 10 seconds" with no hardware and no track length. Never quote any
of these as what the user's machine will do. The only figure that applies is one measured there.
For reading the scope of a claim in general, see `studio-core:claim-check`.

Documented requirements: "CUDA GPU recommended; MPS / ROCm / Intel XPU / CPU also supported", VRAM
"≥4GB for DiT-only mode; ≥6GB for LLM+DiT", disk "~10GB for core models", Python 3.11 or 3.12. CPU
is inference only, "significantly slower". To compare these with the machine, run
`node "${CLAUDE_PLUGIN_ROOT}/scripts/gpu-preflight.mjs"`; the user can also run
`/gen-media:gpu-preflight`.

## Do this

1. Ask what the music is for: where it plays, how long that part of the game lasts, loop or
   one-shot, vocals or not. Read the engine from the project (`studio-core:engine-version-check`)
   to know which audio formats it imports. Keep the game's existing audio.
2. Ask whether ACE-Step's API server is running. Upstream starts it with `uv run acestep-api` on
   `http://localhost:8001`. If it is not installed, give the repository address and the documented
   requirements, and stop.
3. Check the address before sending anything. It must be `localhost` or `127.0.0.1`, and the user
   confirms it. Upstream's own Claude skill ships a `config.example.json` whose `api_url` is
   `https://api.acemusic.ai`, a cloud service. With that file copied, prompts and audio leave the
   machine. If the user points to a config, read its `api_url`; if it is not local, stop and say so.
4. Call `GET /health`. If the user set an API key, refer to it as an environment variable they
   export themselves (`-H "Authorization: Bearer $ACESTEP_API_KEY"`). Do not ask for the key in chat
   and do not write it to a file.
5. Submit one task with `POST /release_task`. Fix the seed and ask for one file:

   ```bash
   curl -X POST http://localhost:8001/release_task -H 'Content-Type: application/json' \
     -d '{"prompt": "<style and mood>", "lyrics": "[Instrumental]", "audio_duration": 60,
          "audio_format": "wav", "seed": 1234, "use_random_seed": false, "batch_size": 1}'
   ```

   The values are placeholders. Documented ranges and defaults: `audio_duration` 10 to 600,
   `audio_format` one of `flac`, `mp3`, `opus`, `aac`, `wav`, `wav32` (default `mp3`),
   `inference_steps` default 8, `use_random_seed` default true, `batch_size` default 2 and at most 8.
6. Poll `POST /query_result` with `{"task_id_list": ["<task_id>"]}` until `status` is 1 (succeeded)
   or 2 (failed). Note the wall time from submit to success.
7. Download the file from the `GET /v1/audio?path=...` address in the result and save it in the
   project.
8. Judge it in the game, in the fixed scene with the effects on, not in a media player.
9. Change one field per try and keep the seed. Log each try in `game-records/iterations.md`, in the
   format `studio-core:one-variable-iteration` gives.
10. Record every kept file in `game-records/asset-ledger.json` with `license` set to `generated`. If the
    asset-pipeline plugin is installed, load `asset-pipeline:license-ledger` for the entry format:
    `source` names the tool (ACE-Step 1.5), `dit_model` and `lm_model` from the result; `notes`
    hold `seed_value`, the prompt and the output terms as read above; `retrieved` is the day they
    were read. The user can also run `/asset-pipeline:record-asset <path> "ACE-Step 1.5"`. If the
    plugin is not installed, name it as a suggestion and put the same facts in the report.

Field names come from upstream's `docs/en/API.md` as read on the date above. Confirm them against
the installed version before relying on one.

## What to judge in the game

| Decision | What the player notices | How to test |
| --- | --- | --- |
| Loop point | A click or a jump each time the track restarts | Loop it in the engine for three passes. The documents read here list no loop option, so test the seam instead of assuming one |
| Level against effects | Music covering the hit or the footsteps | Play the fixed scene with effects on. For numbers, if the game-audio plugin is installed, load `game-audio:loudness-measurement`; the user can also run `/game-audio:measure-audio` on a capture. If it is not installed, name it as a suggestion |
| Length | Audible repetition, or a track that ends mid-level | Set the track length beside a typical play-through of that section |
| Format | Nothing when right; a load hitch or silence when wrong | Import it and play it on the target device |

If the gamedev plugin is installed, also load `gamedev:audio-design` for bus layout and ducking;
if it is not, name it to the user as a suggestion and continue.

## Verify

| Check | Expected |
| --- | --- |
| Address every request went to | `localhost` or `127.0.0.1` |
| Generation time on this machine | wall time, with requested duration, steps, model and hardware beside it |
| Same seed and same fields, run twice | the same result. If it differs, say that repeatability is unproven here |
| Track in the engine | plays; the loop was heard three times; effects stay audible over it |
| `game-records/asset-ledger.json` | one `generated` entry per kept file, with tool, model, seed and the day the terms were read |

Report which of these checks you ran and which you did not. A time that was not measured on this
machine is not reported as its time.

## Common mistakes

- Repeating "under 10 seconds" to someone who does not have an RTX 3090, or who wants a long track.
- Asking ACE-Step for a sword impact or a footstep. It generates music.
- Copying upstream's example config and sending prompts to the cloud address without noticing.
- Leaving the seed random, so a track the user liked cannot be produced again.
- Generating a batch and not recording which file was kept.
- Recording a generated track as the user's own work.
