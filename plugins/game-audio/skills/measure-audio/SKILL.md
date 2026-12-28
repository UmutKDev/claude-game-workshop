---
name: measure-audio
description: >-
  Measures one audio or video file with the plugin's script and explains loudness, level above 1.8
  kHz and the loudest moments in plain words. Writes no file. Türkçe: sesi ölç.
disable-model-invocation: true
argument-hint: "<file> [segments]"
---

# Measure audio

Runs one measurement and reports it with its limits. If FFmpeg is missing, it says so and stops; it
never estimates a number. Answer in the user's language.

Source notes: the "Kayıtların ses ölçümleri" table and its method paragraph, the post 14 segment table with footnotes 1 and 2.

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
4. Show the output as printed, then explain it with the table below.
5. State the limits in the same reply. Use the four sentences under "Always say".
6. If the user wants a before and after, measure both files with the same segments and subtract
   row from row. For a decision between two versions, tell the user they can run
   `/game-audio:ab-compare <a> <b>`.

The band edge can be moved with `--highpass <Hz>` and the result printed as JSON with `--json`. Use
them only when the user asks; the default edge is 1800 Hz, the value the source notes used.

## Explaining the output

Example output, from a synthetic three-second test capture. Its numbers are not targets.

```text
capture.wav  (3.00 s, measured at 24000 Hz mono)
  loudness -15.45 LUFS   range 1.5 LU   true peak -1.27 dBTP
  loudest 100 ms window starts at 1.00 s (-8.9 dBFS RMS)
  0.00-3.00 s   all -19.6 dBFS   above 1800 Hz -29.0 dBFS   high-band peak (50 ms) at 1.00 s
  0.90-1.40 s   all -14.8 dBFS   above 1800 Hz -24.3 dBFS   high-band peak (50 ms) at 1.00 s
```

| In the output | Say it like this |
| --- | --- |
| `loudness ... LUFS` | How loud the whole file is to a listener, as one number. Closer to zero is louder. |
| `range ... LU` | How far the loudness moves between the quiet and the loud parts. |
| `true peak ... dBTP` | The highest peak, estimated. Zero is the ceiling; a value at or above it means clipping is likely. |
| `loudest 100 ms window starts at` | Where the densest tenth of a second begins. A file shorter than that is measured whole. |
| `all ... dBFS` | The average level of that time span, everything in it together. |
| `above 1800 Hz ... dBFS` | The average level of the bright part only. It rises sharply when a metallic or sharp sound is present. |
| `high-band peak (50 ms) at` | Where the brightest twentieth of a second begins inside that span. |
| `no loudness figure: ...` as the last line, with no `loudness` line | The file is too short or too quiet for a loudness figure (about 0.4 s of signal is needed). The other figures still hold. |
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
| The command's exit code | 0, with a header line that ends in `measured at 24000 Hz mono)`. |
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
