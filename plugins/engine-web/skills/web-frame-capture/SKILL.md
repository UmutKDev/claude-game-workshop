---
name: web-frame-capture
description: >-
  Captures frame times, draw calls and triangles in a three.js or other browser game with a
  dependency-free probe that the dev build loads. Use when a web performance claim needs numbers, a
  before and after run must be recorded, or renderer.info counts look wrong with post-processing.
  Not for fixing the route or comparing runs (perf-budget:benchmark-route).
---

# Web frame capture

A capture in the browser is the gap between animation frames, plus the draw calls and triangles that
three.js counts, added up over every render pass of a frame. This skill gives the probe, the way to
wire and drive it, and the checks that say whether its numbers can be quoted. In a cloud thread, hand the measurement over (`studio-core:where-work-runs`).

Source notes: the driving and flight test route, steps 2 and 5, and the task table row for posts 03
and 04 (the forest raises frame time). The probe is this marketplace's addition.

Written against three.js with `WebGLRenderer`, using only `requestAnimationFrame` and the
`renderer.info` counters. It was not run against any project; the probe's logic is tested in node
against a stand-in for the browser. With no renderer passed, the same probe works for any browser
renderer and captures frame times only.

## What the probe measures

The probe is `${CLAUDE_SKILL_DIR}/probe/frame-probe.mjs`, a module with no dependencies.

| Function | Does |
| --- | --- |
| `frameDeltas(timestamps)` | Pure. Turns `requestAnimationFrame` timestamps into frame times in ms. Drops the first gap, any gap over one second (a tab switch or a paused debugger) and a repeated timestamp. |
| `start(renderer?)` | Starts a capture. With a three.js renderer it also counts draw calls and triangles. |
| `stop()` | Ends the capture and restores `renderer.info.autoReset`. |
| `report()` | Returns `{ frameMs, longFrames, drawCalls, triangles }`. `longFrames` is for a stutter that comes now and then: `[{ at, ms }]` for each gap over 1.5 times the median, the first and those over one second included. |

In a browser the module also sets `window.__frameProbe = { start, stop, report }`, so a capture can
be driven from the console or from a tool that evaluates expressions in the page.

With `WebGLRenderer`, `renderer.info.render.calls` is the number of draw calls and `render.triangles` the number of triangles
(`WebGPURenderer` keeps a frame's draw calls in `render.drawCalls`, and its `calls` counts `render()` since the start, read in r188;
the probe reads `calls`, so it is wrong there). By default three.js resets both at every `renderer.render()` call
(`renderer.info.autoReset`). A post-processing chain calls `render()` several times per frame, so the value left after a frame
describes only the last pass. While capturing, the probe turns `autoReset` off, lets the counters add up over the whole frame, and
resets them itself once per frame. `drawCalls` and `triangles` in the report are the mean per frame over the capture, rounded.

The count includes the shadow passes (seen on 0.188.0). A mesh or an instanced batch that casts a
shadow is counted once in the main pass and once more for each directional light that casts shadows.
A point light has six shadow passes and can add up to six.

## When the renderer is not reachable

A build may expose no renderer, and then the probe cannot switch `autoReset` off. Count on the WebGL
context instead: `${CLAUDE_SKILL_DIR}/probe/draw-count.mjs` wraps every draw function of a WebGL2
context, counts the calls of a few animation frames and puts the functions back. Copy it as in step 3.

```js
const { countDraws } = await import('./draw-count.mjs')
const gl = document.querySelector('canvas').getContext('webgl2') // the game's own canvas, once it has drawn
await countDraws(gl) // one number per frame, every pass included
```

`null` for `gl` means that the canvas does not draw through WebGL2. The count waits for animation
frames, so it needs a visible tab. The method was used in a browser on 0.188.0; this file was tested
in node only. Take any count from a later frame: a first drawn frame can carry one-time draws. On
0.188.0 one was counted at 85 draws where `renderer.info` read 79; the cause was not confirmed.

## Do this

1. Read the installed revision from `package.json` and the lockfile
   (`studio-core:engine-version-check`, `engine-web:web-version-facts`). Keep the existing
   controls: the route is driven with them.
2. Fix the run before capturing. If the `perf-budget` plugin is installed, load
   `perf-budget:benchmark-route`: it fixes the device, resolution, route, seed, warm-up and capture
   length, and it holds the recording command. If it is not installed, name it to the user as a
   suggestion and agree the route and the two lengths with the user.
3. Copy `frame-probe.mjs` into the project, next to its other dev-only code. A page cannot load a
   file from the plugin folder.
4. Load it only in the dev build, behind the switch the project already uses for debug code. Do not
   ship it: it changes no game behaviour, but it is test code.

   ```js
   import './frame-probe.mjs'      // sets window.__frameProbe
   window.renderer = renderer      // only if the dev build does not expose the renderer yet
   ```

   In React Three Fiber the renderer is the `gl` object of the fiber state (`useThree((s) => s.gl)`).
   Pass that object to `start`.
5. Open the baseline scene on the target device. Check the render size:
   `renderer.domElement.width` and `renderer.domElement.height` must equal the baseline resolution.
   The pixel ratio is part of that size.
6. Drive the route for the warm-up length. Then start, drive the route for the capture length, and
   stop:

   ```js
   window.__frameProbe.start(window.renderer)
   // ... the route, for the capture length ...
   window.__frameProbe.stop()
   const r = window.__frameProbe.report()
   ```

   Starting and stopping from the game's own dev code is fine too: `import { start, stop, report }`
   from the copied file and call them at the route's first and last checkpoint. That removes the
   hand timing from the capture length.
7. Get the frame times out, one value per line:
   - by hand, in the DevTools console: `copy(r.frameMs.join('\n'))`, then paste into a temporary file;
   - from a tool that can evaluate an expression in the page: evaluate
     `JSON.stringify(window.__frameProbe.report())` and write `frameMs` to the file, one value per
     line. Do not pass the JSON array itself: the recording tool rejects brackets.
8. Record the run. With `perf-budget` installed, use the recording command that
   `perf-budget:benchmark-route` gives: pass the file as `--frame-ms-file`, `r.drawCalls` as
   `--draw-calls` and `r.triangles` as `--triangles`. Without it, report the file and the two means
   as they are.

## Verify

Run these against the installed revision before trusting a number.

| Check | Expected |
| --- | --- |
| `typeof renderer.info.reset` | `'function'` |
| `renderer.info.autoReset` before `start` and after `stop` | the same value |
| Hide one mesh (`mesh.visible = false`) and capture again | `drawCalls` falls by that mesh's draws: two for a mesh with one material that casts a shadow from one directional light. If it does not move, the counter does not mean what this skill assumes. |
| A scene with a post-processing chain | `drawCalls` is larger than the count of the last pass alone |

`WebGPURenderer` keeps its statistics under different names in some revisions. The probe reads
`render.drawCalls` when it exists and `render.calls` otherwise. That branch was written from general
knowledge and not run: use the hide-one-mesh check before quoting a number from it.

For the renderer statistics of the installed revision: if the threejs-skills plugin is installed,
load `threejs-skills:threejs-performance`; if it is not, name it to the user as a suggestion and
continue. For scene setup and for exposing the renderer in a dev build, `gamedev:threejs-scene-setup`
applies under the same condition.

Report which of these checks you ran and which you did not. A capture that was not made on the
target device is reported as not run.

## Limits

- The browser paces animation frames to the display, whose refresh rate is part of the device. A frame time never
  falls below the refresh interval, so a change that only frees headroom shows as `no measurable change`. Draw calls
  and triangles still show fewer objects, but not cheaper pixels (bloom at half size): that takes GPU time.
- Browsers round timer values, and how coarsely depends on the browser and its privacy settings.
  Single frames are approximate. Read percentiles over a few hundred frames. The 3 percent budget
  tolerance of perf-budget's recording tool absorbs rounding to 0.1 ms. With a timer rounded to
  1 ms, a run that holds 90 or 120 FPS can still read as over budget; say so in the report.
- A headless or automated browser may render in software. Its numbers describe that setup. Record it
  as its own `--device`, never as the player's device.
- Open DevTools cost time. Keep them in the same state in both runs.
- The probe gives the gap between frames. It does not say whether script, draw submission or the GPU
  used the time. For that split, use the browser's performance panel.
- A capture started in a background tab records nothing: the browser pauses animation frames there.
- If the game already turns `autoReset` off and resets the counters itself, the probe's counts depend
  on the order of the two resets. The hide-one-mesh check shows whether they can be trusted.

## Common mistakes

- Shipping the probe, or loading it from the plugin folder instead of a copy in the project.
- Passing the JSON array to the recording tool instead of one value per line.
- Capturing in a background tab, or with DevTools open in one run and closed in the other.
- Quoting `renderer.info.render.calls` of the last pass as the frame's draw calls.
