# Is this sound file broken?

Read this file when a sound ticks, crackles, hiccups or comes late, before a set of files enters a game, and when a loop is
rendered. The script is `scripts/audio-check.mjs` in the game-audio plugin; SKILL.md gives its full path. It needs FFmpeg.

```text
audio-check.mjs <file...>                    one-shots: hits, steps, clicks, spoken lines
audio-check.mjs <file...> --loop             beds and drones
audio-check.mjs <file...> --loop --bpm 72    music loops: also a whole number of beats
```

`--json` prints the same as data. Exit codes: 0 when no file has a `fault`, 1 when one has or a file cannot be read, 2 for wrong usage.
A `note` does not change the exit code: it is right or wrong depending on what the sound is for. In a video, a recording of play, the
beginning and the end are not judged: they lie where somebody pressed a button.

## What it finds

| Printed | The player says | What it means | Repair |
| --- | --- | --- | --- |
| `fault end` | "it ticks" | The last samples are far from silence: the sound was cut | Fade the last 10 ms in a straight line, or 5 ms along a cosine |
| `fault clipped` | "it crackles", "harsh" | The top of the wave is flat. Also found after the file was turned down | Go back to the source and record or render it lower; the lost top does not come back |
| `fault peak` | "it crackles" | The true peak is over full scale: it clips when it is played | Turn it down |
| `fault mono` | "no bass on my phone" | An octave loses 10 dB or more when both channels become one | Flip the inverted channel, or keep the low end in one channel |
| `fault offset` | a tick at the start and the end | The wave does not swing around zero | High-pass at 20 Hz |
| `fault hole` | "it hiccups" | 3 ms or more of silence inside a loop | Loop points, or an encoder that keeps the length |
| `fault dip` | "it breathes" | A loop that fades out and in where it closes | Crossfade the ends instead of fading them |
| `fault click`, `fault step` | "I hear where it starts again" | A click, or a jump in level, where the loop closes | Crossfade; cut at a whole cycle |
| `fault length` | "the beat stumbles" | A music loop that is no whole number of beats | `beats * 60 / tempo` seconds, to the sample |
| `note start` | "it comes late" | More than 10 ms pass before the sound begins | Cut it off for a hit or a key press. Leave it for a sound nobody waits for |
| `note treble` | "dull, like behind a door" | Nothing above an edge between 6 and 15 kHz: an old recording, or a generator that makes no more | Another source. Do not mix such files with bright ones |
| `note mono`, `note peak` | nothing yet | A wide background that gets thinner on one loudspeaker; less than 1 dB of room | Listen on one loudspeaker; leave 1 to 2 dB before OGG or MP3 |

## How far to trust it

The limits were tried on 2026-12-31 on 154 recorded sounds from one computer: 138 one-shots, most of them interface sounds, and 16
background loops. There were few steps, hits or weapons and no music loops among them.

| Check | On these files |
| --- | --- |
| Cut ends | 8 of 138 flagged, all of them real steps. 27 of 29 files cut in the middle were found |
| Clipping | No false alarm. 28 of 29 files clipped by 6 dB were found, also after turning them down again. **Check before OGG or MP3:** the coding hides it |
| One inverted channel | 29 of 29 found |
| Holes of 5 and 20 ms, and 20 ms fades, in loops | 96 of 96 and 16 of 16 found, no false alarm. A loop with rests of its own is flagged for them |
| A hard cut in a loop | **Only one in four found, as `click` or `step`.** In noise a hard seam mostly leaves nothing to measure: loop it three times and listen |
| Late start | Measured right, but every third file begins later than 10 ms and was meant to |

False alarms to expect: a square wave or chip sound has flat tops by nature. A sound that is meant to stop dead has a hard end.

A late start depends on the decoder. AAC and MP3 files often begin later through FFmpeg, and through Chromium, than through Apple's
decoder. Check the WAV, or convert the file with what the game uses.

## What it cannot find

- Whether a sound is good, tiresome, or right for what is on the screen. "No known fault" is not praise.
- The same file played forty times, a sound that goes on after a restart, five equal hits in one instant: those are faults of the game
  and not of a file. Count them in the game.
- Music that covers a warning. For that render the warning alone and the rest alone, and compare them in the warning's own
  range of pitch and in slices of about 20 ms. Longer slices and wide ranges call audible sounds inaudible.
