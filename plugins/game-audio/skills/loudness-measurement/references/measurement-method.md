# Measurement method: commands, output and two worked examples

Read this file when a measurement has to be run by hand, when `--json` output is parsed, or when a
table of figures needs reading. The script is `scripts/audio-measure.mjs` in the game-audio plugin;
SKILL.md gives its full path. It needs FFmpeg on PATH, Node 18 or newer, and nothing else.

The source notes write times as timecodes, minutes and seconds (`00:11.3`). The script prints plain
seconds (`11.3`). The values are the same.

## Commands

```text
audio-measure.mjs measure <file> [--segments 2-5.8,6-11.25] [--highpass 1800] [--json]
audio-measure.mjs onsets  <file> [--highpass 1800] [--rise 12] [--json]
audio-measure.mjs match   <a> <b> [--json]
```

| Command | Input | What it prints |
| --- | --- | --- |
| `measure` | One audio file, or a video with an audio stream. | Loudness, the loudest 0.4 s, the loudest 100 ms window, then one row for the whole file and one per segment. |
| `onsets` | The same kind of file. | Times, in seconds with three decimals, where the level jumps. `no onsets found` when there are none. |
| `match` | Two files, A then B. | Both loudness values and the gain to apply to B so that it matches A. With less than 3 s of sound in one of them it compares the loudest 0.4 s of each, and says so. |

Options:

- `--segments` takes `start-end` pairs in seconds, separated by commas. An end that is not greater
  than its start is rejected.
- `--highpass` is the cutoff in Hz, above 0 and below 12000. For `measure` the default is 1800.
  For `onsets` there is no default: without the option the full band is searched, with it only the
  band above the cutoff.
- `--rise` is the smallest jump, in dB, that counts as an onset. It is above 0; the default is 12.
- `--json` prints the same result as JSON.

Write decimals with a dot. A value that is not a number, is out of range or uses a decimal comma
(`--rise 12,5`) is refused with a one-line message and exit code 1, before the file is opened.

Each option belongs to the commands shown above. An option a command does not have, or a mistyped
one, is refused before the file is opened: `onsets <file> --rize 3` prints
`unknown option --rize for onsets` and exits with 2. It is not run with the default rise.

Exit codes: 0 on success, 1 when the measurement failed (FFmpeg missing, unreadable file, no audio
stream, bad segment or option value, `match` on a silent file), 2 for wrong usage
(an unknown command or option, or the wrong number of files).

Times are on the recording's clock. When a video's audio stream starts later than its video, the
script pads the start with silence, so a printed time needs no `start_time` correction.

How `onsets` decides: the level is taken in 5 ms steps. A step is an onset when it is at least
`--rise` dB above the loudest of the four steps before it, with -50 dBFS as the floor. An onset
closer than 80 ms to the previous one is dropped. Three consequences follow. A sound that starts at
the very beginning of a file is listed as `0.000`, because nothing before it is louder than the
floor. With the default rise, an attack that stays below about -38 dBFS is not listed. A steady bed
of music can hide hits; `--highpass 1800` or a lower `--rise` brings them back when the hit has a
bright layer.

## Reading the output

Output for a synthetic three-second test capture with two hits that carry a bright layer. The
numbers come from a test file. They are not targets.

```text
capture.wav  (3.00 s, measured at 24000 Hz)
  loudness -19.73 LUFS   range 1.2 LU (rough: under a minute)   true peak -1.65 dBTP
  loudest 0.4 s -15.2 LUFS (maximum momentary)
  loudest 100 ms window starts at 1.00 s (-11.9 dBFS RMS)
  0.00-3.00 s   all -22.0 dBFS   above 1800 Hz -34.3 dBFS   high-band peak (50 ms) at 1.00 s
  0.90-1.40 s   all -18.1 dBFS   above 1800 Hz -29.5 dBFS   high-band peak (50 ms) at 1.00 s
```

| Line | Meaning |
| --- | --- |
| Header | File, duration, and the rate the RMS figures were computed at. |
| `loudness`, `range`, `true peak` | LUFS, LRA in LU and dBTP for the whole file, from FFmpeg `loudnorm`. |
| `loudest 0.4 s` | The highest momentary loudness, in LUFS. A second of silence is added behind the file for it, so a click has one too. |
| `loudest 100 ms window` | Start and RMS level of the densest tenth of a second in the file. A file shorter than 100 ms is measured whole. |
| First row | The whole file: RMS of everything, RMS above the cutoff, start of the loudest 50 ms of the high band. |
| Further rows | The same three figures for each segment asked for. |

Silence prints as `-inf`, and so does a segment that lies outside the file. A file too short or too
quiet for integrated loudness prints `no loudness figure` in that place, with its true peak beside it. A silent file
prints `silent`, and `match` exits with code 1 for it. The script never prints `NaN`.

## JSON fields

`measure --json`: `file`, `loudness` (`lufs`, `lraLu`, `truePeakDb`, `momentaryLufs`), `durationSec`, `highpassHz`,
`whole`, `loudest100ms` (`startSec`, `db`) and `segments`. `whole` and each entry of `segments`
hold `fromSec`, `toSec`, `allDb`, `highDb` and `highPeak50ms` (`startSec`, `db`).
`onsets --json`: an array of seconds. `match --json`: `by` (`lufs` or `momentaryLufs`, the figure that was compared), `a`, `b`
and `gainDbForB`. `lufs` is `null` when the file has no loudness figure. A level of silence is written as `null`.

## Worked example 1: the post 14 segment table

The source notes measured the sword-impact video of post 14 in eight segments. The video is not part
of this repository, so the rows below are the notes' own values. The command that produces rows of
this shape is:

```text
audio-measure.mjs measure <video> --segments 2-5.8,6-11.25,11.4-16.3,16.5-21.5,21.6-26.7,27-30.8,31-34.7,35-37.4
```

| Segment (s) | What the video shows | `all` (dBFS RMS) | `above 1800 Hz` (dBFS RMS) | `high-band peak (50 ms) at` (s) |
| --- | --- | --- | --- | --- |
| 2-5.8 | Plain trial | -21.4 | -56.7 | 2.55 |
| 6-11.25 | Reaction and knockback | -16.0 | -49.6 | 8.70 |
| 11.4-16.3 | Impact sound and trail | -14.6 | -28.6 | 14.75 |
| 16.5-21.5 | Sparks and hit stop | -13.8 | -28.0 | 20.55 |
| 21.6-26.7 | Blur and glow | -11.9 | -25.2 | 25.15 |
| 27-30.8 | Slow motion | -11.4 | -25.4 | 28.05 |
| 31-34.7 | Fracture | -10.6 | -22.9 | 32.10 |
| 35-37.4 | Final repeat | -9.5 | -21.1 | 35.95 |

How to read it:

1. **Subtract rows.** From the second row to the third, `all` rises by 1.4 dB and `above 1800 Hz`
   by 21.0 dB. The "Impact Sound" title appears at 00:11.3. The source notes say this difference
   explains why the hard metallic crack stands out.
2. **Compare the shape of two changes.** From the first row to the second, `all` rises by 5.4 dB
   and the high band by 7.1 dB: everything got louder together. From the second to the third, the
   high band moves fifteen times further than `all`: something bright was added.
3. **Do not assign a row to one effect.** Music is inside the same measurement, and each segment
   also keeps the effects of the segments before it.
4. **Peak times are not contact frames.** The third row's peak, 14.75 s, falls near the sound
   accent the timeline notes at 00:14.8, and the seventh row's 32.10 s near the crack noted at
   00:32.2. Each is the start of a 50 ms window. The notes do not state their search step; this
   script searches in 5 ms steps. Neither is a frame time.
5. **Nothing here is a timing proof.** The 60 ms hit stop is a value in the post's prompt. At 30
   frames per second it is about 1.8 frames. These audio figures do not measure it.

### The same reading on post 15

The source notes compare two spans of post 15: 9 to 14 s, the sound step, at -14.7 dBFS, and 28 to
31.6 s, the combo, at -11.0 dBFS. The second is 3.7 dB higher. The narrator's raised "combo" is
inside that difference, so the 3.7 dB cannot be assigned to the game's effects.

## Worked example 2: loudness figures of eight recordings

| Post | FPS | kHz | kb/s | LUFS | LRA (LU) | dBTP | Loudest 100 ms starts at |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 30 | 44.1 | 65.3 | -14.16 | 1.6 | -0.52 | 00:38.3 |
| 02 | 24 | 44.1 | 59.2 | -14.27 | 2.8 | -1.00 | 00:00.5 |
| 03 | 30 | 48.0 | 48.1 | -14.06 | 3.0 | -0.64 | 00:16.6 |
| 04 | 30 | 44.1 | 64.0 | -14.36 | 3.6 | -0.73 | 00:34.9 |
| 13 | 30 | 44.1 | 57.3 | -14.29 | 1.5 | -0.27 | 00:16 |
| 14 | 30 | 44.1 | 75.0 | -14.17 | 7.6 | -1.01 | 00:37.1 |
| 15 | 30 | 44.1 | 63.4 | -14.32 | 3.5 | -0.27 | 00:30.6 |
| 16 | 30 | 48.0 | 58.3 | -14.19 | 2.8 | -1.80 | 00:09.2 |

FPS is video frames per second, kHz the audio sampling rate and kb/s the approximate bit rate of
the audio stream. The source notes read those three with FFprobe; this script does not print them.
LUFS, LRA, dBTP and the loudest 100 ms window are what `measure` prints.

How to read it:

- **LUFS alone separates nothing here.** All eight sit between -14.06 and -14.36, although the
  videos differ: post 14 has no speech at all, and the other seven are narrated.
- **LRA shows the difference.** Post 14 has 7.6 LU, the widest range. It is the video that starts
  quiet and adds a sound at each step, as the segment table shows. The others stay between 1.5
  and 3.6 LU.
- **The loudest window points at a moment, not a cause.** For post 14 it starts at 00:37.1, inside
  the final repeat. For post 15 it starts at 00:30.6, where the notes say music, voice and the
  fiery finish come together.
- **Every figure belongs to the merged channel.** The source notes state that these values give
  the level of neither single effects nor speech.

## How the source notes measured

The recordings hold H.264 video and two-channel AAC audio. Stream facts came from FFprobe and
loudness from FFmpeg `loudnorm`. For RMS the audio was converted to 24 kHz mono. The high band was
separated with a third-order Butterworth filter above 1.8 kHz. The script follows the same steps with one difference: it
averages the power of the channels, where the notes mixed them to one first. The rows of a recording whose two channels are
alike read up to 3 dB lower here than in the tables above. The differences between two rows stay.
Speech alignment in the notes used Whisper, which this plugin does not use.
