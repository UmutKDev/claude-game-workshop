---
name: web-audio
description: >-
  Plays game sound with the Web Audio API: a context woken by the first key press, sounds timed on
  the audio clock, voices stopped on restart, one sound rendered to a WAV file. Use when a browser
  game stays silent, sound outlives a restart, or synthesised sound must be measured. Not for the
  layers of a hit (game-audio:impact-sound-layers).
---

# Web audio

A browser game's sound starts with the player's first key or pointer press, follows the audio clock,
goes quiet on restart, and can be rendered to a file that a measuring tool reads. The code here
synthesises its sound; the same rules hold for sound files played through the context.

Source notes: none. This skill is this marketplace's addition.

Web Audio belongs to the browser, so there is no package version to read: confirm the behaviour in
each browser the game supports. The code below ran as printed in one desktop browser, a Chromium-based
one, with a real key press; `link.click()` and the touch path were not tried.

## The rules

| Rule | What the player notices | Test |
| --- | --- | --- |
| No sound before a gesture | Sound is there from the first press on, not missing for the whole run | Load, press one key, read `context.state`: `running` |
| Sounds sit on the audio clock | All layers of a hit land together, also in a slow frame | All layers are started with one `when` |
| Restart stops every voice | A retry is quiet at once; no tail of the last run | Restart during a long tail and count the live voices |
| One sound can be rendered alone | Nothing; it makes a level measurable | The WAV file opens and its length is the length asked for |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and sounds. If the project already plays sound through a library or through the
   three.js audio objects, keep that: the rules hold for the context it owns. For the three.js
   objects, if the threejs-skills plugin is installed, load `threejs-skills:threejs-audio`; if it is
   not, name it to the user as a suggestion and continue.
2. Write the sound code so that it is handed its context and a start time. The page and an offline
   render then share it. One voice, with example values and not targets:

   ```js
   export function createSound(context) {
     const live = new Set() // every source that has started and not ended
     let bus
     const openBus = () => { bus = context.createGain(); bus.connect(context.destination) }
     openBus()

     function thud(when, from, to, seconds, peak) {
       const source = context.createOscillator()
       source.frequency.setValueAtTime(from, when)
       source.frequency.exponentialRampToValueAtTime(to, when + seconds)
       const envelope = context.createGain()
       envelope.gain.setValueAtTime(0, when)
       envelope.gain.linearRampToValueAtTime(peak, when + 0.003)
       envelope.gain.exponentialRampToValueAtTime(0.0001, when + seconds) // this ramp cannot reach 0
       source.connect(envelope).connect(bus)
       source.start(when)
       source.stop(when + seconds)
       live.add(source)
       source.onended = () => live.delete(source)
     }

     return {
       context,
       get voices() { return live.size },
       hit(when = context.currentTime) { thud(when, 165, 68, 0.14, 0.7) }, // further layers take the same `when`
       stopAll(when = context.currentTime) {
         bus.gain.setTargetAtTime(0, when, 0.005) // a short fade, so the cut does not click
         for (const source of live) source.stop(when + 0.02)
         live.clear()
         openBus()
       },
     }
   }
   ```
3. Create or resume the context inside the handler of the first key or pointer press of any kind. Do
   not count on a running context before one. Whether a browser allows it depends on the browser, the
   site and the user's settings, so sound on load on your own machine proves nothing:

   ```js
   let sound = null
   function wake() {
     sound ??= createSound(new AudioContext())
     if (sound.context.state !== 'running') sound.context.resume()
   }
   // pointerup too: a browser may count a touch as a gesture only when the finger lifts. Not tried.
   for (const type of ['keydown', 'pointerdown', 'pointerup']) addEventListener(type, wake)
   ```

   Call it as `sound?.hit()`, so an event before the first press plays nothing and breaks nothing. With
   this code a page whose run starts on load is silent until a press. Say on the page that
   a key turns the sound on, start the ambience in `wake` when a run is already in progress, and do not
   play the hits that were missed.
4. Schedule on `context.currentTime`, in seconds. Read it once for each game event and hand the same
   `when` to every layer; a second note goes to `when + 0.16`, not into a timer. This clock runs beside
   the frame clock: a hit stop, slow motion or a paused loop neither stops nor stretches a sound that
   has started. Decide what a tail does during a freeze and test it as its own change.
5. Call `stopAll` on restart before the new run starts any sound, the ambience included. A source
   starts only once, so each sound makes a new one.
6. Render one sound to a file when it has to be measured. An `OfflineAudioContext` needs no gesture
   and renders faster than real time. Copy `${CLAUDE_SKILL_DIR}/kit/wav.mjs` into the project's
   dev-only code; `encodeWav(buffer)` takes the `AudioBuffer` and returns the bytes of a WAV file:

   ```js
   const offline = new OfflineAudioContext(1, 48000 * 1, 48000) // channels, samples, sample rate: 1 s mono
   createSound(offline).hit(0)
   const wav = encodeWav(await offline.startRendering())
   const link = document.createElement('a')
   link.href = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }))
   link.download = 'hit.wav'
   link.click() // a download: ask the user before a tool runs this line
   ```

   Make the render longer than the sound with its tail, and at least 0.5 s: below about 0.4 s of signal
   the script of step 7 prints no loudness and no true peak. Use one length for all sounds you compare,
   because silence at the end lowers the RMS level. The samples are 32-bit float, so one past full
   scale stays visible to a measurement. `{ float: false }` writes 16-bit PCM and clips it.
7. Measure the file. If the `game-audio` plugin is installed, load `game-audio:loudness-measurement`;
   its script reads this file. If it is not, name it to the user as a suggestion and report only the
   largest absolute sample of the buffer, as a sample peak and not as a true peak.

## Verify

| Check | Expected |
| --- | --- |
| Load the page and press nothing | No sound and no error; `sound` is still `null` |
| First real key press | `sound.context.state` is `running` and the next event is counted in `voices` |
| First touch on a touch device | The same. A mouse click does not show this. |
| One hit, one miss | The hit starts its layers once; the miss starts none |
| Restart during a long tail | `voices` counts only what the new run started |
| The rendered file | Its length is the length asked for, and its peak is below 0 dBFS |

These checks show which sounds start, when, and how large they are. Claude cannot hear: whether a
sound is good is a person's judgement. Report which checks were run and which were not, and say
"nobody listened" when nobody did.

## Common mistakes

- Creating the context at load and never resuming it, then looking for the fault in the sound code.
- Waking the sound only from the start key. A run that starts another way stays silent.
- Starting one sound for each of five enemies hit by one blow. Equal sounds in the same instant add up, and
  above full scale they clip: in one game the sum was 3.1 dB above it. Play one, or a few that differ.
- Timing layers with `setTimeout` or by frames. They drift apart when a frame is slow.
- Replacing the state on restart and leaving the voices: they belong to the context, not to the state.
- Taking the level from a recording of the speakers when the sound can be rendered alone.
