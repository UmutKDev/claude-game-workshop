# A cutscene in three.js

The browser form of `cutscenes:cutscene-contract`. Load that skill first if the `cutscenes` plugin is installed; if it is
not, name it to the user as a suggestion. It decides whether the moment needs a scene, holds the plan file and lists the
trials. This page says how a scene is played, left and reviewed here.

Run on 2026-12-31 with three.js 0.188.0 in headless Chrome 156 on macOS. Safari, Firefox, phones and a real cloud machine
were not tried. Confirm against the revision the project has (`engine-web:web-version-facts`).

## The rule: one time, one function

There is no timeline to build or to export. The page reads `cutscenes/<id>.json` and one function `show(t)` draws the whole
picture from the time alone: camera, figures, text, particles. No damping, no random number, nothing kept from the last frame.

What it gives: a scene that ran to 3.1 s and a page opened at 3.1 s showed the same picture, 0 of 921,600 pixels apart, at five
times that were tried. The same scene moved on by steps (`mixer.update(dt)`, `crossFadeTo`, an eased camera) differed in 12 to 59
percent of its pixels. Then a still for review does not show what the player sees.

`${CLAUDE_SKILL_DIR}/kit/scene.js` is the frame of it in 25 lines: the clock, the way in, and the one way out. It imports neither
three.js nor the page, so node can test it. Copy it into the game and hand in five functions:

| Function | Does |
| --- | --- |
| `clock()` | seconds that stand still on pause; for a scene with a voice `context.currentTime` |
| `enter()` | takes the controls, hides the HUD |
| `show(t)` | draws the scene at `t` |
| `sound(t)` | starts everything that is heard from `t` on, and returns a function that stops all of it. Not `async`: load and decode before `start()` |
| `finish(state)` | gives the controls back, then sets every entry of the plan's `finish` |

The end and every skip call `scene.finish()`. A second call does nothing. After a load or a retry behind a scene that is not shown again
it does nothing either, because no scene is on: call the `finish(plan.finish)` you handed in yourself.

## Input

A key that stays down keeps sending `keydown`, so the press that starts a scene can also skip it, and a held key reaches the game as a
new press after the end.

- Every handler returns first on `event.repeat`.
- `enter()` empties the game's set of held keys. After `finish()` a movement key counts from its next real `keydown`.
- The skip counts from a press made after the scene began, on a key that does nothing in play. For a hold, measure from that press to
  its `keyup`, and drop it on `blur`.

## Poses

`AnimationMixer.setTime(t)` alone is wrong for a clip that plays once. After the clip has ended, the next call shows its first
frame (with `clampWhenFinished`) or the rest pose (without), going forwards as well as backwards. `play()` does not repair it.
Pose from the time instead:

```js
for (const cue of cues) { // once, when the scene is loaded
  cue.action = mixer.clipAction(clipNamed(cue.clip).clone()) // an action of its own for each cue, also when two use one clip
}

function pose(t, cues) { // cues of one figure, in order of time
  for (const { action } of cues) { action.play(); action.enabled = false } // play() again after finish() has stopped it
  const i = Math.max(0, cues.findLastIndex((cue) => cue.start <= t))
  const over = i ? Math.min(1, (t - cues[i].start) / 0.3) : 1 // 0.3 s from one clip to the next
  for (const [cue, weight] of [[cues[i], over], ...(over < 1 ? [[cues[i - 1], 1 - over]] : [])]) {
    const long = cue.action.getClip().duration
    const run = Math.max(0, t - cue.start)
    cue.action.enabled = true
    cue.action.time = cue.loops ? run % long : Math.min(run, long)
    cue.action.setEffectiveWeight(weight)
  }
  mixer.update(0)
}
```

- `crossFadeTo` and `startAt` are used up when they are passed. Neither comes back when the scene is opened at another time.
- The mixer's `finished` event comes once for a jump past the end, and not again. Nothing of the game hangs on it.
- `action.stop()` puts back the values from before the clip was first played, also over what the game has set since. In
  `finish()` stop the actions first and place the figures afterwards.

## Sound

- The context starts in the handler of a key press, a click or a tap. Escape does not count as one. A context made earlier stays
  suspended after the press until code calls `resume()` or starts a source.
- A scene that is started without such a press never moves when its clock is the audio clock, and it keeps the controls. Start it
  from the key handler.
- `source.start(now + Math.max(0, start - t), Math.max(0, t - start))` starts a recorded sound at its right place for every `t`.
- Leaving: `stop()` on every source, also on those planned for later. A dropped reference does not silence a planned sound, and
  a suspended context plays it when the game resumes the context.
- Pause: `context.suspend()` holds voice, text and picture at once when the picture reads `context.currentTime`. No other code.
- Hidden tab: animation frames stop and the sound goes on. Suspend on `visibilitychange`, resume when the page is back unless
  the player had paused.
- A clock that adds up frame times and limits each one falls behind the voice for good: one hitch of 500 ms cost 400 ms. It is
  fine for a scene whose sounds are all short.

For sound in general: `engine-web:web-audio`.

## Look at any moment

Let the page open at a scene time, for example `if (ask.has('at')) show(Number(ask.get('at')))` in place of the loop. Then take
the stills that the contract's `scene-check.mjs stills` lists, each at its `at`, with the browser tool of the session, at each frame
shape. The words and the HUD belong into the picture: take the page, not the canvas alone.
The three stills named `play` are not to be had this way, because `show()` never leaves the scene: start it close to its end, let
`finish()` run, and take them 0, 0.5 and 1 s afterwards.

Without a graphics card, as in a cloud thread, Chrome draws WebGL 2 on the processor with `--use-angle=swiftshader
--enable-unsafe-swiftshader`. The second flag lowers the browser's protection, so use it for the project's own page only. A
finished scene took about 0.35 s for each frame on an 18-core Mac. Take stills at `?at=`, do not play the scene there, and
compare pictures pixel by pixel only within one renderer.

## Names for the check

`scene-check.mjs --names` wants what the project has. The `.glb` files give clips and nodes. What to add to them
stands in the contract's `scene-file.md`.

```js
// node names.mjs a.glb b.glb > names.json
import { readFileSync } from 'node:fs'
const json = (file) => { const b = readFileSync(file); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) }
console.log(JSON.stringify(process.argv.slice(2).map(json).flatMap(({ animations = [], nodes = [] }) => [...animations, ...nodes].map((one) => one.name)).filter(Boolean)))
```

## The skip as a test

The frame needs no browser, so every moment can be tried in node: play the scene with a clock of the test's own, call
`finish()` once and five times at every frame, and compare what the game is left with against the watched run. The repository's
own test of the kit does this in 20 lines (`tests/engine-web/cutscene-kit.test.mjs`). It fails when the guard in `finish()` or the
stopping of the sounds is taken out.

In the page run all nine trials of the contract with real keys.

## A finished example

[Duskway](https://github.com/UmutKDev/claude-game-workshop/tree/main/examples/duskway) plays its opening this way:
`cutscenes/opening.json`, `src/cutscene.js`, and `sceneShot` in `src/shot.js`. It stands before play, so it has no `enter()` and
gives nothing back, and it does not read `finish` from its plan. Its points are metres along a road; a game in the open puts
world coordinates into the same fields.
