# Phones, files, fades and levels

Read this file for a game on a phone, before you choose a sound format or loop a file, and when a fade or a level misbehaves.
The code goes with `createSound` and `wake` of the skill.

Read and measured on 2026-12-31. **Measured** means here: Chromium 156 without a window, muted; where Firefox 157 or WebKit
27.2 are named, their test builds. No real phone, no real Safari. **Read** means the specification, a browser's source or its bug list.

## A phone call, a locked screen, a slow start

`rest()` of the skill covers the pause and the hidden tab. A phone does more:

| What happens | What to do | Known from |
| --- | --- | --- |
| After a call or a locked screen the state is `interrupted`, or it says `running` and the clock stands still | On the way back compare `currentTime` with its value 250 ms before. If it stands: `suspend()`, wait 250 ms, `resume()`. If that fails, make a new context at the next press | read: [WebKit bug 263627](https://bugs.webkit.org/show_bug.cgi?id=263627), open; the cure is what reporters found |
| `resume()` during such an interruption | Chrome refuses it, Safari leaves the promise open: catch it, never await it | read, browser source |
| Safari takes a wake-up only within 5 seconds of a press | Load the files first, or let the next press do it: the listeners of `wake` stay | read, WebKit source |

A call and the lock screen need a phone and a person. Say so when nobody tried them.

## The iPhone's silent switch

A page that uses only Web Audio is silent when the switch is on silent, and the page is not told. The player chose silence, so
leave it, and let everything the player has to know be on the screen as well. Only when the user wants sound in any case
(a music app, a rhythm game):

```js
if (navigator.audioSession) navigator.audioSession.type = 'playback' // Safari 16.4 and later
```

It very likely stops the player's own music. Read in [WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322); try it on a phone before you promise it.

## Which file format

| For | Take | Why |
| --- | --- | --- |
| Short effects | WAV or FLAC | They start and end where the file does, in all three engines (measured) |
| Music and long loops | Opus in an `.ogg` file | Small, and its length stays exact. In `.webm` or `.mp4` it loses some samples (measured). Safari plays it [since 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes) |
| Older iPhones as well | AAC in an `.m4a` file beside it | Exact in Chromium (measured). A bare `.aac` file always has a gap |
| Loops | No MP3 | Exact in Chromium with its header. Apple's decoder leaves 30 to 50 ms of silence when FFmpeg made the file (measured with Apple's converter) |

A decoded sound takes 4 bytes for each sample and channel, whatever the size of the file: 23 MB for a minute of stereo at 48 kHz.
Decode loops up to about a minute. Play longer music through an `<audio>` element and accept a small gap or a crossfade.

## A loop without a gap, in any format

Do not rely on the file ending exactly where it should. Put a little of the loop before and after it, and name the points. This
belongs inside `createSound`, beside `thud`, so that `stopAll` reaches it:

```js
// the file: [last 0.1 s of the loop][the loop][first 0.1 s of the loop]
const source = context.createBufferSource()
source.buffer = buffer
source.loop = true
source.loopStart = 0.1
source.loopEnd = 0.1 + seconds // the exact length of the loop: beats * 60 / tempo
source.connect(bus)
source.start(when, source.loopStart) // without the second value the lead-in is heard first
live.add(source)
```

This closed the seam for WAV, FLAC, Vorbis, Opus, AAC and MP3, also where the file's sample rate is not the context's
(measured). To look at a loop as a file, `game-audio` has a check for holes, clicks and a wrong number of beats
(`game-audio:loudness-measurement`), if that plugin is installed.

## Fades that jump

| What was written | What happens (measured) | Instead |
| --- | --- | --- |
| `gain.value = 0` on a sounding voice | A click as loud as a hard stop | A ramp of 20 ms |
| `linearRampToValueAtTime` with nothing before it | It starts at the previous event, however long ago, and jumps | `setValueAtTime(gain.value, now)` first |
| `setTargetAtTime` in the middle of another ramp | It jumps to that ramp's first value: to silence in an attack, to full level in a fade-out | Fade a second gain behind the first |
| `setTargetAtTime(0, now, tau)` and a stop after 4 `tau` | The voice is cut 35 dB under its level: nothing for a short hit, a tick for loud music | A straight ramp, or a stop after 7 `tau` |

## Levels

- Balance the sounds first. A `DynamicsCompressorNode` on the master is no limiter: with its default values it makes quiet
  sound 3.7 dB louder, and set as a limiter it still let short peaks 0.8 to 1.4 dB above full scale (measured). Firefox gives
  other levels than Chromium with the same settings.
- A ceiling for the rare heap: a gain of 1/8, then a `WaveShaperNode` with the curve `tanh(8 * x)`, which held five equal hits
  just under full scale (measured). Without the gain in front it clips hard. It colours loud sound.
- `PannerNode`: `equalpower` is the cheap model. three.js sets `HRTF`, which cost 3.5 to 17 times as much on one fast computer.

## Timing

`currentTime` moves in blocks. Work between reading it and scheduling pushes the start into the past, and the attack is lost: 8 ms
of work cost it every time, an offset of 10 ms saved it, a full frame of work needed 20 ms (measured). Read the clock last. An
offset is delay the player may feel, so add one only where work cannot be moved.

Slow motion does not reach a sound that plays. If it should, ramp `playbackRate` of a buffer source or `detune` of an oscillator: the
pitch falls with it.

## Not tried here

A real iPhone or Android phone, real Safari, Bluetooth headphones, a game inside another site's page (itch.io gives its frame the
`autoplay` permission), a gamepad as the first press. Say so in the report instead of assuming.
