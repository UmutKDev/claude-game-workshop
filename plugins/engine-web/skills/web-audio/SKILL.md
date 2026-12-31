---
name: web-audio
description: >-
  Plays game sound with the Web Audio API: a context woken by the first key press, sounds timed on
  the audio clock, voices stopped on restart, one sound rendered to a WAV file. Use when a browser
  game stays silent, sound outlives a restart, or synthesised sound must be measured. Not for the
  layers of a hit (game-audio:impact-sound-layers).
---

# Web audio

A browser game's sound starts with the player's first key or pointer press, follows the audio clock, goes quiet on restart
and in a pause, and can be rendered to a file. The code here synthesises its sound; the same rules hold for sound files.

Source notes: none. This skill is this marketplace's addition.

Web Audio belongs to the browser, so there is no package version to read: confirm the behaviour in each
browser the game supports. The code below runs as printed in this repository's tests: Chromium 156, muted, with
real key events. No phone and no Safari ran it, and `link.click()` was not tried.

## The rules

| Rule | What the player notices | Test |
| --- | --- | --- |
| No context before a gesture | Sound is there from the first press on, and does not start with a burst | Press Shift, let five hits happen, press a letter: at most one hit is heard |
| Sounds sit on the audio clock | All layers of a hit land together, also in a slow frame | All layers are started with one `when` |
| One moment, one sound of a kind | A blow that meets five enemies is as loud as a blow | Strike five in a row and render: the peak of one |
| Restart stops every voice | A retry is quiet at once; no tail of the last run | Render a hit and a restart 50 ms later: silence 30 ms after it |
| One switch for the pause and the hidden tab | A frozen game is silent, whatever key is pressed | Pause, press Shift and a letter: the state stays `suspended` |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the existing controls and
   sounds. If the project already plays sound through a library or the three.js audio objects, keep that: the rules hold
   for the context it owns. For the three.js objects, if the threejs-skills plugin is installed, load
   `threejs-skills:threejs-audio`; if it is not, name it to the user as a suggestion and continue.
2. Write the sound code so that it is handed its context and a start time. The page and an offline render then
   share it. One voice, with example values and not targets. For wind or a step a looping buffer of random samples
   behind a filter takes the place of the oscillator:

   ```js
   export function createSound(context) {
     const live = new Set() // every source that has started and not ended
     let last = -1 // when the last hit started; each kind of sound has its own
     let bus
     const openBus = () => { bus = context.createGain(); bus.connect(context.destination) }
     openBus()

     function thud(when, from, to, seconds, peak) {
       const source = context.createOscillator()
       source.frequency.setValueAtTime(from, when)
       source.frequency.exponentialRampToValueAtTime(to, when + seconds)
       const envelope = context.createGain()
       envelope.gain.value = 0 // a new gain is open at 1: noise or a sample would let one full-level sample through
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
       hit(when = context.currentTime) {
         if (Math.abs(when - last) < 0.02) return // several struck by one blow, or a clock that stands still
         last = when
         thud(when, 165, 68, 0.14, 0.7) // further layers take the same `when`
       },
       stopAll(when = context.currentTime) {
         bus.gain.setValueAtTime(1, when)
         bus.gain.linearRampToValueAtTime(0, when + 0.02) // a short fade, so the cut does not click
         for (const source of live) source.stop(when + 0.025)
         live.clear()
         last = -1
         openBus()
       },
     }
   }
   ```
3. Create or resume the context inside the handler of the first key or pointer press, and not at every one: Shift,
   Ctrl, Alt, Escape and a finger going down are no gesture. A context made then sleeps with its clock at 0,
   everything struck meanwhile waits there, and the first real key plays the heap (five hits: a peak of +10 dBFS).
   ```js
   let sound = null
   function wake() { // isPaused() is the game's own
     if (document.hidden || isPaused() || navigator.userActivation?.hasBeenActive === false) return
     sound ??= createSound(new AudioContext())
     sound.context.resume()?.catch(() => {}) // not awaited: Safari may never answer
   }
   // Drawing stops in a hidden tab, sound does not. The game calls rest(true) when it pauses, and rest(false) with
   // whatever ends the pause, a restart included.
   function rest(on) { if (on) sound?.context.suspend(); else wake() }
   // pointerup too: a touch counts only when the finger lifts, and never when it scrolls. So the game's area gets
   // the style touch-action: none, and a Start button acts on click.
   for (const type of ['keydown', 'pointerdown', 'pointerup']) addEventListener(type, wake)
   document.addEventListener('visibilitychange', () => rest(document.hidden || isPaused()))
   ```
   Keep the listeners for the whole game: a phone can put the context to sleep again. Call it as `sound?.hit()`: before the
   first press nothing plays and nothing breaks. Start a bed such as wind where the context is made. When a run starts on
   load, say on the page that a key turns the sound on. Sound on load on your own machine proves nothing.
4. Schedule on `context.currentTime`, in seconds. Read it once for each game event and hand the same
   `when` to every layer; a second note goes to `when + 0.16`, not into a timer. Read it right before scheduling: 8 ms
   of other work in between swallows the attack. This clock runs beside the frame clock: a hit stop or slow motion
   neither stops nor stretches a sound that has started. Decide what a tail does during a freeze.
5. Call `stopAll` on restart, then start the sounds of the new run, the bed included: `stopAll` ended it too. A source
   starts only once, so each sound makes a new one. For a phone call, the iPhone's silent switch, a file format, a loop,
   or a fade or level that misbehaves, read `${CLAUDE_SKILL_DIR}/references/devices-and-files.md`.
6. Render one sound to a file when it has to be measured. An `OfflineAudioContext` needs no gesture and is faster than
   real time. Copy `${CLAUDE_SKILL_DIR}/kit/wav.mjs` into the project's dev-only code; `encodeWav` gives the bytes of a file:
   ```js
   const offline = new OfflineAudioContext(1, 48000 * 1, 48000) // channels, samples, sample rate: 1 s mono
   createSound(offline).hit(0)
   const wav = encodeWav(await offline.startRendering())
   const link = document.createElement('a')
   link.href = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }))
   link.download = 'hit.wav'
   link.click() // a download: ask the user before a tool runs this line
   ```

   Make the render longer than the sound with its tail, and one length for all you compare. The samples are 32-bit float,
   so one past full scale stays visible to a measurement. `{ float: false }` writes 16-bit PCM and clips it.
7. Measure the file. If the `game-audio` plugin is installed, load `game-audio:loudness-measurement`;
   its scripts read this file and look for faults in it. If it is not, name it to the user as a suggestion and report
   only the largest absolute sample of the buffer, as a sample peak and not as a true peak.

## Verify

| Check | Expected |
| --- | --- |
| Load the page, press nothing, then Shift and Escape | No sound and no error; `sound` is still `null` |
| First real key press | `sound.context.state` goes to `running` and the next event is counted in `voices` |
| First touch on a touch device | The same. A mouse click does not show this. |
| One hit, one miss, five hits in a row | The hit starts its layers once; the miss starts none; five sound like one |
| Pause, then Shift and a letter; hide the tab and come back | `suspended` until the game goes on, then `running` |
| Restart during a long tail | An offline render of a hit with `stopAll` 50 ms later is silent from 80 ms on. `voices` proves nothing here: `stopAll` empties the list it counts. |
| The rendered file | Its length is the length asked for, and its peak is below 0 dBFS |

Press real keys. Hand the state out in the dev build, `window.__sound = () => sound?.context.state`, and read it in a way that is
no press itself: Playwright's `page.evaluate` counts as one in Chromium, the driver of `engine-web:web-real-input-playtest` does not.

These checks show which sounds start, when, and how large they are. Claude cannot hear: whether a sound is good is a person's
judgement. Report which checks were run and which were not, and say "nobody listened" when nobody did.

## Common mistakes

- Waking the sound only from the start key. A run that starts another way stays silent.
- Refusing to play while the context sleeps. The first real key wakes it a moment later and its own hit is lost.
- Starting one sound for each of five enemies hit by one blow. Five equal sounds are 14 dB louder than one and
  clip, and a few percent of pitch between them saves about 1 dB.
- Timing layers with `setTimeout` or by frames. They drift apart when a frame is slow.
- Taking the level from a recording of the speakers when the sound can be rendered alone.
