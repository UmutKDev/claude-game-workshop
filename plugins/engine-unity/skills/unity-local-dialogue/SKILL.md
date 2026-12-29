---
name: unity-local-dialogue
description: >-
  Adds a character that answers free text in Unity with LLMUnity, a language model inside the game:
  model licence, limits, fallback lines and a rule that text never changes game state. Use when a
  character shall talk without a server, or a local model stutters. Not for written dialogue trees
  (gamedev:dialogue-systems).
---

# Unity local dialogue

**Runs on (any computer):** players' Windows, macOS and Linux machines on the CPU, faster with an NVIDIA, AMD or Apple
GPU. Phones only with models of 1 to 2 billion parameters. Not in a browser build.

LLMUnity runs a language model inside the game and gives each character a chat component. It has no voice, no
animation, no filter for what is said and no idea of what is true in the game. This skill keeps the free text on a
short lead: a reply may change words on the screen, never the state of the game.

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `undreamai/LLMUnity`
(commit `2c30b44`, three commits after 3.0.3) and the licences of the models in its menu. Nothing was installed or run.

## Before it is installed

| Fact | Consequence |
| --- | --- |
| The package asks for Unity 2022.3.16f1 or newer | Read `ProjectSettings/ProjectVersion.txt` first |
| Unity downloads a 1.8 GB library as soon as the package loads, without asking; a model from its menu adds about 0.5 to 9 GB | Tell the user before the import |
| The package is Apache-2.0; each model has a licence of its own | Prefer an Apache-2.0 or MIT model for a sold game, such as Qwen 3.5 or Phi 4 mini, and read what it was made from: DeepSeek R1 Distill Llama 8B is tagged MIT, but its card names the Llama licence for its base. Llama asks for a copy of its terms and the label "Built with Llama"; Gemma asks you to pass its rules on to players |
| The library lands in `Assets/StreamingAssets`; a model fetched with the button lands in the user's application-data folder, outside the project | Keep `LlamaLib-*` and `*.gguf` out of ordinary git, and write down how each machine gets them |
| The answers are made while the game runs | Steam counts that as live-generated AI content: it is declared in the content survey with its guardrails. Check each store's rules |

## Do this

1. Ask what the character must do that written lines cannot. Quest hints, prices and tutorials must be right: write
   those (if the `gamedev` plugin is installed, `gamedev:dialogue-systems`), and stop here if nothing else is left.
2. Settle the model and its duties with the user. They install the package by its git address, fixed to a tag or a
   commit. Claude installs nothing.
3. Set up one model object and one character in a test scene (`engine-unity:unity-editor-loop`). One model serves all
   characters.
4. Close what is open by default: `numPredict` (unlimited), `numThreads` (all of them), `contextSize` (8192 tokens). The
   default `numGPULayers` of 0 uses the CPU only, on every platform: set it above 0 on a machine with a GPU and compare.
5. Wait for the model behind a loading screen (`LLM.WaitUntilModelSetup`, then `Warmup`), and write a fallback line for
   each failure. The completion callback comes only after a successful reply, so an input field that waits for it can
   stay locked.
6. For anything that acts, limit the reply with a grammar to a list of names and map them through a fixed switch.
   Rewards, prices and quest flags stay in code. Do not take over the sample's call by reflection.
7. Give facts from the game's own data, through the prompt or its search component.
8. Write 15 to 20 player lines and keep them: insults, off-topic questions, attempts to break the role, another
   language, an empty line. Fix the seed, set the temperature to 0, change one setting per run and log it
   (`studio-core:one-variable-iteration`).
9. Build a real player for each platform. For a Mac release keep every file under about 4 GB, because a user reports that
   notarization fails above that, and sign a test build early.
10. Record the model in `game-records/asset-ledger.json` with its address, revision and licence. Put the notices it asks
    for into the credits, and those of the package too: its own Apache-2.0 and the list in its `Third Party Notices.md`.

## Verify

| Check | Expected |
| --- | --- |
| Time to the first word and to the whole reply | measured in a built player on the target machine, with model, threads and GPU layers beside it |
| Frame time while a reply is made | no hitch against the same scene without one |
| The 15 to 20 lines | read by a person: in role, no invented facts, nothing the game's age rating forbids |
| A limited action, 50 tries | only names from the list; an unexpected text does nothing |
| Network off, model file renamed | it still talks, or shows the fallback line and lets the player type |
| A clean checkout on a second machine | builds, and the character talks |

Report which checks were run, and on which machine.

## Common mistakes

- Taking the package's licence for the model's.
- Letting the game download the model at first launch from the built-in address. It follows a moving branch of another
  party, and on desktop the file is written into the installed game.
- Expecting the list of models to travel with the project. It is kept in that computer's `PlayerPrefs`.
- Turning on the remote server with an empty key. It listens on every network interface.
- Following a version 2 tutorial: `LLMCharacter` and `SetPrompt` are gone or deprecated.
