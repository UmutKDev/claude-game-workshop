---
name: loudness-measurement
description: >-
  Measures a sound file or a capture and explains what LUFS, dBTP and RMS dBFS can and cannot tell; finds
  broken files: cut ends, clipping, a loop with a hole. Use when a file needs measuring, a sound ticks
  or crackles, or someone wants to copy a video's loudness. Not for contact timing
  (game-audio:contact-sync-check).
---

# Loudness measurement

Every figure is reported with its unit, the file and time span it covers, and what it cannot tell.
A measurement of a mixed recording is never presented as the level of one sound, and never as
evidence of engine timing.

Source notes: the table of audio measurements of the recordings and its method paragraph, the post 14 segment table with footnotes 1 and 2, post 14 and its limits note.

## The five figures

| Figure | Unit | What it says | Where the script prints it |
| --- | --- | --- | --- |
| Integrated loudness | LUFS | The perceived loudness of the whole recording, as one number. | `loudness ... LUFS` |
| Loudest 0.4 s | LUFS | How loud the loudest moment is (maximum momentary loudness). For a hit or a click the figure to compare. | `loudest 0.4 s ... LUFS` |
| Loudness range (LRA) | LU | How far the loudness moves across the recording. Rough below a minute. | `range ... LU` |
| True peak | dBTP | The estimated real peak level. | `true peak ... dBTP` |
| RMS level | dBFS | The average energy of a time span: the whole file, a segment, or a short window. | `all`, `above 1800 Hz`, `loudest 100 ms window`. The `high-band peak (50 ms)` entry prints only a start time; its level is `highPeak50ms.db` in `--json`. |

LUFS, dBTP and dBFS readings are normally negative, and a value closer to zero is louder. LRA is a
span, so it is positive.

## How the script measures

- **RMS figures.** FFmpeg decodes the file to 24 kHz. The level is the average power of the channels, so a mono
  file and the same sound on two channels read alike. Content above 12 kHz is not in it.
- **High band.** A third-order Butterworth high-pass at 1.8 kHz: 3 dB down at the cutoff, 18 dB per
  octave below it. `--highpass <Hz>` moves the cutoff. The source notes used 1.8 kHz.
- **Short windows.** The loudest 100 ms window is searched over the whole file, full band. The
  loudest 50 ms window of the high band is searched inside each segment. Both move in 5 ms steps.
  A file or segment shorter than its window is measured whole.
- **LUFS, LU and dBTP.** FFmpeg's `loudnorm` and `ebur128` filters measure the original file, not the 24 kHz copy. A mono
  file counts as the two equal loudspeakers it plays on. A game that places a mono sound with an equal-power
  panner plays it 3 dB quieter than that: measure the game's output then.
- **Scale.** A full-scale sine reads -3.01 dBFS RMS here, on one channel or on both. Some meters read 0 for the same
  signal, and other tools read a mono file 3 LUFS lower. Compare numbers only when the same tool produced them.

## Do this

1. Write down what the file is before measuring it: a single sound file, a capture of the game, or
   a published video. Note what is mixed into it: music, speech, interface sounds. A sound synthesised
   in code is no file yet: render it to one first. In a browser game, if `engine-web` is installed,
   `engine-web:web-audio` shows how; if it is not, name it to the user as a suggestion.
2. Measure it:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" measure <file> --segments 2-5.8,6-11.25`.
   It needs FFmpeg. If FFmpeg is missing, say so and stop; do not estimate. Write decimals with a
   dot: a comma separates segments, and `--highpass 1800,5` is refused. The user can run the same
   measurement by typing `/game-audio:measure-audio <file> [segments]`.
3. Look for faults before you trust a level: `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-check.mjs" <file...>`, with `--loop` for a
   sound that repeats and `--loop --bpm <tempo>` for music. What each line means and how far to trust it:
   `${CLAUDE_SKILL_DIR}/references/file-check.md`. "No known fault" does not say that a sound is good.
4. Read the whole-file row first, then the segments. A change between two segments is a difference
   of two rows: subtract `all` from `all` and `above 1800 Hz` from `above 1800 Hz`.
5. Compare like with like. Two captures are comparable when the scene, start position, camera, seed
   and capture path are the same (`game-records/baseline.json`) and the segment boundaries are identical.
   To level a set of files, choose the quietest as the reference, so that every gain is negative and nothing clips, run `match <reference> <file>` for each other file and apply the
   gain to a copy: `ffmpeg -i <file> -af "volume=-1.5dB" <copy>` (checked with FFmpeg 9.1). With less than 3 s of sound in one of
   them `match` compares the loudest 0.4 s and says so. Trust that between sounds of about the same length, steps with steps:
   a click matched to a long sound comes out some 4 dB too loud, because the ear sums over about 0.1 s and the meter over 0.4 s.
6. Say what each figure cannot tell, using the list below, in the same reply as the figure.
7. For the command reference, the JSON fields and two worked examples from the source notes, read
   `${CLAUDE_SKILL_DIR}/references/measurement-method.md`.

## What the numbers cannot tell

- They describe the merged audio channel. They do not give the level of one effect or of speech.
- Music is inside the same measurement. A rise between two segments can be the music.
- They do not measure an engine's hit-stop time. The 60 ms in post 14 is a value its prompt asked
  for. The source notes say the edited video cannot confirm that the game paused for that long.
- The start of the loudest high-band window is not the exact frame of contact.
- A recording's loudness is not a target for the game. All eight source videos sit between -14.06
  and -14.36 LUFS. That is the level of those published videos, music and voice included. It says
  nothing about the level a game should run at. For game loudness targets: if the gamedev plugin is
  installed, load `gamedev:audio-design`; if it is not, name it to the user as a suggestion and
  continue.
- A file with less than about 0.4 s of signal has no integrated loudness: `measure` prints `no loudness figure`. Its true
  peak and its loudest 0.4 s are still valid. The `all` row of a one-shot depends on how much silence was saved behind it.
- One average hides a fight that is far too loud behind long calm stretches. Measure the named states of the game apart: menu,
  calm, fight, finale.
- Times are on the recording's clock: a late audio stream in a video is padded with silence before
  measuring, so no `start_time` correction applies. They are still the starts of 50 ms or 100 ms
  windows, not frame times.

## Verify

| Check | Expected |
| --- | --- |
| Known signal: `ffmpeg -f lavfi -i "sine=frequency=1000:duration=2" tone.wav`, then `measure tone.wav` | `loudness -18.05 LUFS`, `all -21.1 dBFS` and `true peak -18.06 dBTP`. Seen with FFmpeg 9.1; confirm on the installed version. |
| The same file measured twice | Identical output. If two captures of one scene differ, the captures differ. |
| Every figure in the reply | Carries its unit, the file name and the time span. |
| Every comparison in the reply | Names the same segment boundaries on both sides. |

Report which checks were run and which were not. A figure that was not measured is not reported.

## Common mistakes

- Quoting the LUFS of a reference video as the level the game should reach.
- Reading a rise in `all` as "the effect got louder" when the music swelled in that segment.
- Using the start of a 50 ms or 100 ms window as the contact frame.
- Offering these figures as proof of a hit-stop duration.
- Comparing a capture made at one system volume with a capture made at another.
- Treating a missing loudness figure as zero, or as silence.
- Comparing one-shots by integrated loudness or by the `all` row: both change with the length of the file.
- Turning a mono file into stereo with `-ac 2` before a comparison: FFmpeg lowers each channel by 3 dB. Leave it mono.
