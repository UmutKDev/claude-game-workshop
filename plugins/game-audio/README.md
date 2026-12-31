# game-audio

Impact sound for games, with measurements that say what they are. This plugin helps Claude build a
contact sound from layers, bind it to the hit event, find broken sound files, and check that the sound
lands on the contact. A person chooses between two versions blind, on a page a script makes.

It is part of the `claude-game-workshop` marketplace and follows that marketplace's method: start from
what the player notices, change one thing at a time, and report separately what was run and what
could not be checked.

## Install

```text
/plugin install game-audio --marketplace UmutKDev/claude-game-workshop
```

Installing this plugin installs `studio-core` too: every skill here starts from
`studio-core:engine-version-check`, and iteration entries use the format of
`studio-core:one-variable-iteration`.

## What it needs

| Need | For | If it is missing |
| --- | --- | --- |
| FFmpeg and FFprobe on PATH | `measure-audio`, `ab-compare`, `contact-sync-check`, and every command of the three scripts except `blind-listen.mjs score` | The skills say so and stop. Nothing is estimated and nothing is installed. |
| Node.js 18 or newer | Running the scripts | They do not start. |
| A person who can listen | `ab-listening`, `ab-compare` | The result is reported as "measured only, not listened". No decision is recorded until someone has listened. |
| A screen recording with game audio | `contact-sync-check`, `ab-compare` | Only the code and sound-file checks are done. |

The plugin reaches no network host, its scripts need no packages, and none of them plays a sound.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `impact-sound-layers` | knowledge | Builds a contact sound from a short attack, a low body and a tail. The swing sound stays with the swing; the contact layers play only on the hit event. |
| `loudness-measurement` | knowledge | Measures a file and explains LUFS, LRA, dBTP and RMS dBFS: how they are arrived at and what they cannot tell. Finds broken files: cut ends, clipping, holes and clicks in loops. Carries the source notes' tables as worked examples. |
| `ab-listening` | knowledge | The listening method: two versions at equal loudness, a page that does not say which is new, eight turns, one question, and what the count is worth. |
| `sfx-ambience-music` | knowledge | An effect belongs to an event, ambience to a place, music is a third need. Names where each can come from and sends every file to the licence ledger. |
| `contact-sync-check` | knowledge | Compares level jumps in a recording's audio with the contact frame in its video, and reports the offset with its resolution. |
| `measure-audio` | action, user-triggered | `/game-audio:measure-audio <file> [segments]` runs the measurement, looks for faults and explains both in plain words. |
| `ab-compare` | action, user-triggered | `/game-audio:ab-compare <now> <new>` makes the blind page, counts the answers and records the outcome in `game-records/iterations.md`. |

Knowledge skills load when Claude judges them relevant. Action skills run only when the user types
them.

## Agent

| Agent | Tools | Use it for |
| --- | --- | --- |
| `sound-designer` | Read, Grep, Glob, Bash, Edit, Write | Planning and wiring impact sound layers to the hit event, measuring captures, and reporting what was heard separately from what was measured. |

## Hooks and settings

None. The plugin has no hooks and no user settings.

## The scripts

```text
audio-measure.mjs measure <file> [--segments 2-5.8,6-11.25] [--highpass 1800] [--json]
audio-measure.mjs onsets  <file> [--highpass 1800] [--rise 12] [--json]
audio-measure.mjs match   <a> <b> [--json]
audio-check.mjs   <file...> [--loop [--bpm 120]] [--json]
blind-listen.mjs  make  <folder> --pair <now> <new> [--pair <now> <new>] [--trials 8] [--words words.json]
blind-listen.mjs  score <folder>.key.json <digits>
```

`measure` prints integrated loudness, loudness range and true peak, the loudest 0.4 s and the loudest 100 ms window, and
the RMS level of the whole file and of each segment, both full band and above the high-pass cutoff. `onsets` lists the
times where the level jumps. `match` gives the gain that brings B to A's loudness; with less than 3 s of sound in one of
them it compares their loudest 0.4 s and says so. A mono file and the same sound on two channels read alike.

`audio-check.mjs` looks for a cut end, clipping, channels that cancel each other, a wave off zero, and in loops for a
hole, a dip, a click, a jump in level and a wrong number of beats. It exits with 1 when a file has a `fault`. What each
line means, and on which files the limits were tried, is in `skills/loudness-measurement/references/file-check.md`.

`blind-listen.mjs make` writes a page with copies of both versions at equal loudness, in an order that lies in a key
file beside the folder. `score` counts the listener's digits against it: 7 or 8 of 8 for the new version keep it, 0 or 1 take it back, anything
between is no choice.

Times are on the recording's clock: a video's late audio stream is padded with silence, so no `start_time` correction
applies. An attack at the very start of a file is listed as `0.000`. Numbers take a decimal point. A value that is not
one is refused with exit code 1, an option a command does not have with exit code 2. No script prints `NaN`.

Known limits: a file with less than about 0.4 s of signal has no integrated loudness. A steady music bed can hide hits
from `onsets`. A hard cut in a noise loop mostly passes `audio-check.mjs`. No script can tell whether a sound is good.

## Records in the game project

| File | Written by | Content |
| --- | --- | --- |
| `game-records/iterations.md` | `ab-compare`, `sound-designer` | One entry per change, in the five-line format of `studio-core:one-variable-iteration`. Measured figures and the listener's words go inside `Check` and `Result`; `Decision` is `keep` or `revert`. |
| `game-records/baseline.json` | read only | The fixed test conditions a comparison reuses. |
| `game-records/asset-ledger.json` | read only | Source and licence of each sound file. The `asset-pipeline` plugin owns it. |

Everything under `game-records/` is a record. A capture kept there is not an asset and needs no licence
entry.

## What it deliberately does not do

- It does not set loudness targets, bus layouts or ducking. That is engine mixing; the upstream
  `gamedev:audio-design` skill covers it.
- It does not claim to hear, and does not pass on an AI model's opinion of a sound as listening. Listening results come from a person.
- It does not state a threshold in milliseconds for a late sound. The source gives none.
- It does not measure hit-stop time. An audio measurement of a mixed recording cannot do that.
- It does not copy a reference video's loudness into a game.
- It does not search the web, download sounds, create accounts or install FFmpeg.
- It does not record a decision nobody made. Without a listener there is no `keep` and no entry.
- It does not generate audio. ACE-Step, which generates music and not sound effects, belongs to the
  `gen-media` plugin.
