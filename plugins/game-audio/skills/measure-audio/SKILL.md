---
name: measure-audio
description: >-
  Measures one audio or video file, looks for faults such as a cut end or clipping, and explains the
  loudness and the loudest moments in plain words. Writes no file.
disable-model-invocation: true
argument-hint: "<file> [segments]"
---

# Measure audio

Runs one measurement and reports it with its limits. If FFmpeg is missing, it says so and stops; it
never estimates a number. Answer in the user's language.

Source notes: the table of audio measurements of the recordings and its method paragraph, the post 14 segment table with footnotes 1 and 2.

Arguments: `$ARGUMENTS`

The first argument is the file: an audio file, or a video with an audio stream. The optional second
argument is a list of segments, written as `start-end` pairs in seconds separated by commas, for
example `2-5.8,6-11.25`. Decimals take a dot; the comma separates segments.

## Do this

1. If no file was given, ask for its path and stop. If the file is a reference video and not a
   capture of the user's game, say before measuring that its figures are not targets.
2. Check that FFmpeg is there: `ffmpeg -version`. If the command is not found, tell the user that
   this command needs FFmpeg on PATH, that nothing was measured, and stop. Do not install it.
3. Run the measurement. Add `--segments` only when segments were given.
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" measure "<file>" --segments <list>`
   Exit code 1 means the measurement failed or a value was refused (a segment such as `2-5,8`, or
   a `--highpass` that is not a number above 0 and below 12000): show the script's one-line message
   and stop. Exit code 2 means wrong usage, for example `unknown option --hihgpass for measure`:
   correct the arguments and run once more.
4. For a sound file of the game, not a recording of play, look for faults as well:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-check.mjs" "<file>"`, with `--loop` for one that repeats. Exit code 1 with a line
   `fault` means the file is broken. Each line says what is wrong and what helps.
5. Show the output as printed, then explain it with the table below.
6. State the limits in the same reply. Use the four sentences under "Always say".
7. If the user wants a before and after, measure both files with the same segments and subtract
   row from row. For a decision between two versions, tell the user they can run
   `/game-audio:ab-compare <now> <new>`.

The band edge can be moved with `--highpass <Hz>` and the result printed as JSON with `--json`. Use
them only when the user asks; the default edge is 1800 Hz, the value the source notes used.

## Explaining the output

Example output, from a synthetic three-second test capture. Its numbers are not targets.

```text
capture.wav  (3.00 s, measured at 24000 Hz)
  loudness -19.73 LUFS   range 1.2 LU (rough: under a minute)   true peak -1.65 dBTP
  loudest 0.4 s -15.2 LUFS (maximum momentary)
  loudest 100 ms window starts at 1.00 s (-11.9 dBFS RMS)
  0.00-3.00 s   all -22.0 dBFS   above 1800 Hz -34.3 dBFS   high-band peak (50 ms) at 1.00 s
  0.90-1.40 s   all -18.1 dBFS   above 1800 Hz -29.5 dBFS   high-band peak (50 ms) at 1.00 s
```

| In the output | Say it like this |
| --- | --- |
| `loudness ... LUFS` | How loud the whole file is to a listener, as one number. Closer to zero is louder. |
| `loudest 0.4 s ... LUFS` | How loud the loudest moment is. For a single hit or click this is the figure to compare, not the loudness of the whole file. |
| `range ... LU` | How far the loudness moves between the quiet and the loud parts. Below a minute it is rough. |
| `true peak ... dBTP` | The highest peak, estimated. Zero is the ceiling; a value at or above it means clipping is likely. |
| `loudest 100 ms window starts at` | Where the densest tenth of a second begins. A file shorter than that is measured whole. |
| `all ... dBFS` | The average level of that time span, everything in it together. |
| `above 1800 Hz ... dBFS` | The average level of the bright part only. It rises sharply when a metallic or sharp sound is present. |
| `high-band peak (50 ms) at` | Where the brightest twentieth of a second begins inside that span. |
| `no loudness figure` in place of the `loudness` line | The file is too short or too quiet for one (about 0.4 s of signal is needed). The other figures still hold. |
| `no known fault` | The file is not broken in any way the script knows. It does not say that the sound is good. |
| `-inf` | Silence in that span, or a segment that lies outside the file. |

## Always say

- These figures describe everything mixed into the file. They do not give the level of one sound.
- Music and speech in the file are inside every figure.
- The times are where loud or bright windows begin, counted from the start of the recording. They
  are not the frame of contact.
- The figures say nothing about how long the game paused on a hit.

## Verify

| Check | Expected |
| --- | --- |
| The command's exit code | 0, with a header line that ends in `measured at 24000 Hz)`. |
| Duration in the header | The length the user expects for that file. |
| Segments | One row per segment asked for, after the whole-file row. |
| The reply | Holds the printed output, the plain-words reading and the four limits. |

Report what was run and what was not. If FFmpeg was missing, the report is "not measured".

## Common mistakes

- Giving approximate numbers when FFmpeg is missing or the command failed.
- Calling a level good, too loud or too quiet from these figures alone. Targets are a mixing
  question: if the gamedev plugin is installed, load `gamedev:audio-design`; if it is not, name it
  to the user as a suggestion and continue.
- Choosing different segment boundaries for the before and the after.
- Reporting the figures of a reference video as what the game should reach.
