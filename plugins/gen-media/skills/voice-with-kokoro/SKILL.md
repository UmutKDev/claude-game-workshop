---
name: voice-with-kokoro
description: >-
  Speaks a game's lines with the small Kokoro model on the user's own machine: a line table, one
  approved voice per character, one file per line and a ledger entry for each. Use when dialogue,
  narration or a computer voice is needed before or instead of an actor. Not for music
  (gen-media:music-with-ace-step) or effects.
---

# Voice with Kokoro

**Runs on (no graphics card needed):** Windows and Linux on a 64-bit Intel or AMD processor and Macs with Apple Silicon,
on the CPU. An NVIDIA card or Apple Silicon can speed it up. Intel Macs and Windows on Arm are not documented.

Kokoro turns text into speech with fixed voices, in English, Spanish, French, Hindi, Italian, Japanese, Brazilian
Portuguese and Mandarin. Upstream calls the support outside English thin. There is a speed value, and in English a
little control over stress; no emotion, no shouting and no cloned actor. That makes it good for placeholders, narrators, machines and small parts. This skill keeps the lines
repeatable as files, because the tool has no seed option. The user installs it. Claude does not.

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `hexgrad/kokoro` (commit
`dfb907a`) and the card of `hexgrad/Kokoro-82M`. Nothing was installed or run.

## Files, not speech at run time

The code and the weights are Apache-2.0. Installing it also brings GPL-3.0-or-later code: `phonemizer-fork` and the
eSpeak NG library; the browser version bundles eSpeak NG too. Shipping finished audio files does not ship that code.
Building live speech into a closed game does, so stop and clear that question before any code is written. The terms of
the audio itself are not spelled out upstream.

## Do this

1. Ask in which language and what the voice is for: placeholder, narrator, machine, short barks, or a main character.
   A language that is not in the list above, Turkish or German for example, ends the skill here: say so, and offer another
   model that lists it (`asset-pipeline:asset-sourcing`, if installed, holds the terms of some; for Turkish there are small ones since autumn 2026), an actor or the user's own recording; step 10 takes its lengths just the same. Say too that a main part in a sold game usually
   still needs an actor.
2. Write the line table: id, character, text, voice, speed, file name. For a cutscene it is there already: the `lines` of
   `cutscenes/<id>.json` hold id, speaker, text and, in `audio`, the path the file has to get. Use the same ids. Read the engine from the project for the audio
   format it imports.
3. Choose voices by the grades in upstream's `VOICES.md`: American `af_heart` (A) and `af_bella` (A-); the best male voices
   are graded C+ (`am_fenrir`, `am_michael`, `am_puck`); British `bf_emma` (B-). Two names with a comma between them are
   averaged, which gives a character a voice of its own.
4. The user installs it in an environment of its own (`pip install kokoro soundfile`; the released package asks for
   Python 3.10 to 3.12) and tries one line. The first run downloads the model and the voice from Hugging Face, and for
   English it also installs spaCy's small language model with pip, without asking:

   ```bash
   python3 -m kokoro --text "The gate is open." --voice af_heart -o test.wav
   ```

   If the log says `EspeakFallback not Enabled`, unknown words such as names are left out of the audio: install eSpeak NG
   as upstream's README says. Japanese and Mandarin need `misaki[ja]` or `misaki[zh]`. On Apple Silicon the GPU is used only with `PYTORCH_ENABLE_MPS_FALLBACK=1` in front.
5. Make three lines per character, a long one, a normal one and a short one, and let the user approve the voice in the
   game, with music and effects on, before the whole table is spoken.
6. In English fix invented names inline, `[Name](/phonemes/)`, and keep one list of them so that every line says them the
   same way. Other languages do not read this markup: respell the name there and listen.
7. Speak the table in one Python process with one pipeline, one file per id. The command line loads the model for every
   call and joins all lines into one file.
8. Keep lines between about 20 and 400 tokens; upstream reports weakness below and rushing above. Speak several barks in
   one request, on one line of text because a line break splits them again, and cut them apart.
9. Trim the silence, match the loudness between characters, convert to the engine's format and put them on the voice bus.
   If the `game-audio` plugin is installed, load `game-audio:loudness-measurement`; if it is not, name it.
10. For a cutscene write the lengths back into its plan, from the trimmed WAV files and before any shot is timed: the picture
    waits for the voice. If the `cutscenes` plugin is installed, load `cutscenes:cutscene-contract` and run its
    `scene-check.mjs voices` as its page on the scene file says; if it is not, name it, and set `seconds` of each line by hand.
    Only WAV files are measured: let `audio` name them until this is done, and the engine's own files after it.
    Until the user says otherwise this is a scratch voice: whether a person, short voice sounds or text alone takes its place
    is decided for each scene.
11. Record every kept file in `game-records/asset-ledger.json` as `generated`: version, voice, text, speed, and a credit
    for the voices trained on CC BY recordings (`ff_siwis` and four of the Japanese ones).

## Verify

| Check | Expected |
| --- | --- |
| Line table, files and ledger | one file per row and one entry per file |
| Each line, heard once by a person in the game | understood over music and effects, names said as listed, no word missing |
| The end of long lines | there; text above 510 phoneme symbols is split or cut |
| Loudness between characters | measured, not guessed |
| Lines of a cutscene | while `audio` names the WAV files, `scene-check.mjs voices` ends with exit code 0 and has nothing to change |
| Peaks | no clicks |
| The build | audio files only: no Python package, no eSpeak library, no weights |

Report which checks were run and who listened.

## Common mistakes

- Planning to speak a line again later. Every run adds random noise, so the approved file is the master copy.
- Casting a male lead from the voice's name without looking at its grade.
- Using a voice with another language's code. The tool only warns.
- Downloading from a look-alike website. Use the GitHub, PyPI or Hugging Face page.
- Asking it for footsteps or impacts. It only speaks.
