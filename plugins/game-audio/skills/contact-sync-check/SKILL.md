---
name: contact-sync-check
description: >-
  Checks from a screen recording whether the contact sound lands on the contact frame, and reports
  the offset with the resolution of the comparison. Use when a hit sound feels late or early, or
  after moving where the sound is started or adding hit stop. Türkçe: ses geç geliyor, vuruş sesi
  gecikiyor, ses temasla örtüşmüyor. Not for judging whether the sound is good
  (game-audio:ab-listening).
---

# Contact sync check

The offset between a contact sound and the visible contact is reported as a number, with the
resolution of the method and its limits. It is never reported as a pass or a fail against a
threshold nobody measured.

Source notes: post 15 (00:08,8), post 14 "Yorum ve sınırlar", footnote 2 of the post 14 segment table.

## What the source says, and what it does not

Post 15 asks for a dull impact sound exactly on the moment of contact and says that a slight delay
loses the whole feel. The source notes add that the video never measures how many milliseconds
that delay is. There is no number to test against. Do not invent one.

## What this method can resolve

| Part | Resolution | Why |
| --- | --- | --- |
| Video | One frame of the recording: 1000 / FPS ms. At 30 FPS that is 33 ms. | The contact happened somewhere in the interval before the frame that first shows it. |
| Audio | 5 ms | `onsets` reads the level in 5 ms steps. |
| Capture tool | Unknown | A recorder can shift audio against video by a constant amount. |

An offset smaller than one frame cannot be shown by this method. What the player gains from the
check: a sound that is started by the hit and arrives with it, instead of a guess about lateness.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. In the code, find where the contact sound is started. It must be inside the
   hit event handler, not on an animation timeline and not after a wait or a freeze. For the hit
   event itself: if the hit-feel plugin is installed, load `hit-feel:hit-event-contract`; if it is
   not, name it to the user as a suggestion and continue.
2. Check the sound file for silence before its attack. This and every later command needs FFmpeg;
   if it is missing, say so and stop.
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" onsets <sound file>`
   A first line of `0.000` means the file starts at its attack. A first line such as `0.050` means
   50 ms of quieter audio before the attack: the sound is late by that much on every hit.
   `no onsets found` means no 5 ms step is 12 dB or more above the 20 ms before it, or the attack
   stays below about -38 dBFS: a soft attack or a very quiet file. Lower `--rise`, and read
   `loudest 100 ms window` from `measure` to see where the energy sits.
3. Get a screen recording with game audio: several hits and one miss, under the conditions in
   `atolye/baseline.json`, at the highest frame rate the recorder offers. Ask the user to record it.
   A published or edited video is not a capture of the game.
4. Read the stream facts:
   `ffprobe -v error -show_entries format=start_time:stream=codec_type,start_time,avg_frame_rate -of compact=nk=0 <recording>`
   Note the frame rate and the container's `start_time` (the `format` line, normally 0). The audio
   stream's own `start_time` needs no correction: the script pads a late audio stream with silence.
5. List the onsets:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" onsets <recording>`
   Music can hide hits. If the contact sound has a bright layer, add `--highpass 1800`; otherwise
   lower `--rise` from its default of 12. Write a decimal with a dot (`--rise 7.5`); the script
   refuses `7,5`, and a mistyped option name ends with `unknown option` and exit code 2 instead of a
   list made with the default. Each printed time, T, counts from the start of the recording. Do not
   add the audio `start_time` to it. Match the list against the hits. Set aside onsets that belong
   to the swing sound or to music, and say which ones were set aside.
6. For each T, write the frames around it, each with its time (checked with FFmpeg 9.1;
   confirm the options on the installed version). Create `<dir>` first.
   `ffmpeg -hide_banner -nostats -ss <T - 0.2> -t 0.4 -copyts -i <recording> -vf showinfo -fps_mode passthrough <dir>/%03d.png 2>&1 | grep -o "pts_time:[0-9.]*"`
   Line N of the output is the time of image N. If the container's `start_time` is not 0, subtract
   it from each `pts_time` before step 8: `-copyts` keeps that offset in the frame times, and T
   does not carry it.
7. Read the images. The contact frame is the first frame in which the weapon reaches the target.
   If the game shows a hit flash or sparks, also note the first frame that shows them: that is the
   frame of the hit event.
8. Compute `offset = T - contact frame time`, in milliseconds and in frames. A positive offset
   means the sound comes after the contact frame.
9. Read the offsets with the table below. Fix one cause, record again under the same conditions,
   and run the check again. Record the fix as one entry in `atolye/iterations.md`, in the format
   `studio-core:one-variable-iteration` gives. The offsets before and after, with the frame rate,
   go inside `Check` and `Result`.
10. Leave the judgement of feel to a listener (`game-audio:ab-listening`, the screen-only pass).

| Finding | What it points to | Next |
| --- | --- | --- |
| Every offset is smaller than one frame | Below the resolution of this recording. | Report "no delay visible at this frame rate". |
| The same offset on every hit, one frame or more | A constant delay: silence at the start of the file, a play call placed after a wait, or the capture tool. | Steps 1 and 2 settle the first two. This recording cannot settle the third. |
| Offsets differ by more than one frame between hits | The sound is not started by the hit event. | Move the play call into the hit event handler (step 1). |
| The onset comes before the contact frame | The onset is the swing sound, or the contact sound starts with the swing. | Check which sound it is; the miss in the recording shows the swing sound alone. |
| The flash appears after the contact frame and the sound comes with the flash | The hit event itself is late. The sound is not the cause. | Hit detection, not audio: the skill named in step 1. |

## Verify

| Check | Expected |
| --- | --- |
| Number of contact onsets | Equal to the number of hits in the recording. |
| The miss | No contact onset. A swing onset may be there. |
| `onsets` on each contact sound file | First line `0.000`, or the lead-in in milliseconds stated. |
| Offsets | One row per hit: onset, contact frame time, offset in ms and in frames, plus the frame rate. |
| After a fix | Offsets before and after, from recordings made the same way, in one `atolye/iterations.md` entry. |

Report which checks were run and which were not. State the frame rate with every offset. If no
recording with audio was available, say that only steps 1 and 2 were done.

## Common mistakes

- Declaring a pass or a fail at some number of milliseconds. The source gives no such number.
- Using the loudest window or the high-band peak from `measure` as the contact time. Those are
  loudness peaks. The source notes say they are not the exact frame of contact.
- Trying to prove a hit-stop duration with this check. At 30 FPS, 60 ms is about 1.8 frames, and
  the source notes say the edited video cannot confirm that the game paused for that long.
- Adding the audio stream's `start_time` to the printed times. The script already pads a late
  audio stream, so every offset would be wrong by that amount.
- Reading `no onsets found` as "the attack is at the very start". An attack at the start is listed
  as `0.000`.
- Quoting millisecond precision from a 30 FPS recording.
- Extracting frames without their times and counting frames from the cut point.
