# Capturing frame times and draw calls in three.js

Written against three.js with `WebGLRenderer`, using only `requestAnimationFrame` and the
`renderer.info` counters. It was not run against any project. Read the installed revision from
`package.json` and the lockfile, and run the checks under "Confirm against the installed version"
before trusting a number.

The same probe works for any browser renderer when no renderer is passed: it then captures frame
times only.

## What the probe measures

The probe is `probe/frame-probe.mjs` in this skill's directory (SKILL.md step 6 gives its full path).
It is a module with no dependencies.

| Function | Does |
| --- | --- |
| `frameDeltas(timestamps)` | Pure. Turns `requestAnimationFrame` timestamps into frame times in ms. Drops the first gap, any gap over one second (a tab switch or a paused debugger) and a repeated timestamp. |
| `start(renderer?)` | Starts a capture. With a three.js renderer it also counts draw calls and triangles. |
| `stop()` | Ends the capture and restores `renderer.info.autoReset`. |
| `report()` | Returns `{ frameMs, drawCalls, triangles }`. |

In a browser the module also sets `window.__frameProbe = { start, stop, report }`, so a capture can
be driven from the console or from a tool that evaluates expressions in the page.

Counters. `renderer.info.render.calls` is the number of draw calls and `renderer.info.render.triangles`
the number of triangles. By default three.js resets both at every `renderer.render()` call
(`renderer.info.autoReset`). A post-processing chain calls `render()` several times per frame, so the
value left after a frame describes only the last pass. While capturing, the probe turns `autoReset`
off, lets the counters add up over the whole frame, and resets them itself once per frame.
`drawCalls` and `triangles` in the report are the mean per frame over the capture, rounded.

## Wire it into the dev build

1. Copy `frame-probe.mjs` into the project, next to its other dev-only code. A page cannot load a
   file from the plugin folder.
2. Load it only in the dev build, behind the switch the project already uses for debug code:

   ```js
   import './frame-probe.mjs'      // sets window.__frameProbe
   window.renderer = renderer      // only if the dev build does not expose the renderer yet
   ```

3. Do not ship it. It changes no game behaviour, but it is test code.

In React Three Fiber the renderer is the `gl` object of the fiber state (`useThree((s) => s.gl)`).
Pass that object to `start`.

## Run a capture

1. Open the baseline scene on the target device. Check the render size:
   `renderer.domElement.width` and `renderer.domElement.height` must equal the baseline resolution.
   The pixel ratio is part of that size.
2. Drive the route for the warm-up length.
3. Start, drive the route for the capture length, stop:

   ```js
   window.__frameProbe.start(window.renderer)
   // ... the route, for the capture length ...
   window.__frameProbe.stop()
   const r = window.__frameProbe.report()
   ```

4. Get the frame times out, one value per line:
   - by hand, in the DevTools console: `copy(r.frameMs.join('\n'))`, then paste into a temporary file;
   - from a tool that can evaluate an expression in the page: evaluate
     `JSON.stringify(window.__frameProbe.report())` and write `frameMs` to the file, one value per
     line. Do not pass the JSON array itself: the recording tool rejects brackets.
5. Record with the command in SKILL.md step 8. Pass the file as `--frame-ms-file`, `r.drawCalls` as
   `--draw-calls` and `r.triangles` as `--triangles`.

Starting and stopping from the game's own dev code is fine too: `import { start, stop, report }`
from the copied file and call them at the route's first and last checkpoint. That removes the hand
timing from the capture length.

## Confirm against the installed version

| Check | Expected |
| --- | --- |
| `typeof renderer.info.reset` | `'function'` |
| `renderer.info.autoReset` before `start` and after `stop` | the same value |
| Hide one mesh (`mesh.visible = false`) and capture again | `drawCalls` falls by that mesh's draws. If it does not move, the counter does not mean what this file assumes. |
| A scene with a post-processing chain | `drawCalls` is larger than the count of the last pass alone |

`WebGPURenderer` keeps its statistics under different names in some revisions. The probe reads
`render.drawCalls` when it exists and `render.calls` otherwise. That branch was written from general
knowledge and not run: use the hide-one-mesh check before quoting a number from it.

For the renderer statistics of the installed revision: if the threejs-skills plugin is installed,
load `threejs-skills:threejs-performance`; if it is not, name it to the user as a suggestion and
continue. For scene setup and for exposing the renderer in a dev build, `gamedev:threejs-scene-setup`
applies under the same condition.

## Limits

- The browser paces animation frames to the display. A frame time never falls below the refresh
  interval, so a change that only frees headroom shows as `no measurable change`. Draw calls and
  triangles still show it. The display's refresh rate is part of the device.
- Browsers round timer values, and how coarsely depends on the browser and its privacy settings.
  Single frames are approximate. Read percentiles over a few hundred frames. The recording tool's
  3 percent budget tolerance absorbs rounding to 0.1 ms. With a timer rounded to 1 ms, a run that
  holds 90 or 120 FPS can still read as over budget; say so in the report.
- A headless or automated browser may render in software. Its numbers describe that setup. Record it
  as its own `--device`, never as the player's device.
- Open DevTools cost time. Keep them in the same state in both runs.
- The probe gives the gap between frames. It does not say whether script, draw submission or the GPU
  used the time. For that split, use the browser's performance panel.
- A capture started in a background tab records nothing: the browser pauses animation frames there.
- If the game already turns `autoReset` off and resets the counters itself, the probe's counts depend
  on the order of the two resets. The hide-one-mesh check shows whether they can be trusted.
