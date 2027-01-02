# engine-web

Starts a browser game the way the source notes describe: one action, one goal, one fail condition and
a fast retry, built from primitives, with controls and camera working before anything visual. The
plugin ships a three.js slice with no build step whose rules are pure state that node can test, a
playtest procedure that keeps real input, synthetic checks and unrun checks apart, physics that a
script can check, and the web side of six disciplines: hit events, frame capture, layer switches,
sound, cutscenes and the interface.

Install:

```
/plugin install engine-web --marketplace UmutKDev/claude-game-workshop
```

Installing it installs `studio-core` too. Every skill here starts from that plugin's version check
and keeps its records in the `game-records/` folder that `studio-core` defines.

## Skills

Claude loads these on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `web-real-input-playtest` | The playtest method: start, fail on purpose and restart with real key or touch input, then score, control state and console errors. Keeps real input, synthetic checks and unrun checks apart, lists the template's URL parameters, and says where a web build leaks state across a restart. With no browser tool its `kit/browser.mjs` plays the build in an installed Chromium. Its `references/cutscene.md`, with `kit/scene.js`, says how a cutscene is played, left and reviewed in three.js, `references/voxels.md` how a voxel game is built and tried, `references/animation.md` how figures move, with code that ran, and `references/camera.md` a camera behind the hero that ran at four frame rates. |
| `web-interface-check` | Menus, settings and the display in play: `kit/interface-check.mjs` walks every screen with real keys at seven window sizes, measures letters and contrast, reads the settings again after a new start and tries the pause, a controller and the messages. `references/interface.md` says what browsers do with Escape, the mouse, fullscreen, storage and controllers. |
| `web-talk` | Conversations and shops: `kit/press-gate.mjs` keeps fast presses from answering unread, opening a talk again or swinging a sword; letters that appear without words jumping; how the key is measured. |
| `web-version-facts` | Reads the installed three.js revision from the lockfile or the import map, keeps it, and checks every API taken from guidance for another revision before it is used. Its `references/language-server.md` says how to add a language server for TypeScript and JavaScript errors after an edit. |
| `web-physics` | Physics for a browser game: an engine or own lines, which Rapier version has which fault, a walking figure for stairs, lifts and crates, and two scripts, one that tries the project's own Rapier file and one that plays the game without a picture. |
| `web-hit-events` | The web side of the hit contract: a per-frame box overlap test feeds a per-swing ledger, so one swing gives one hit event. The ledger kit itself is in the `hit-feel` plugin. |
| `web-frame-capture` | The web side of a benchmark run: a probe the dev build loads, which times animation frames and adds up three.js draw calls and triangles over every render pass of a frame. A second file counts draws on the WebGL2 context when the renderer is not reachable. |
| `web-layer-switches` | Where each visual layer's on and off switch lives in three.js, with the composer passes that r188 removed marked, and what a switch must put back. Its pages say how about 75 graphics techniques are built; nearly all of their code was run in a browser. `kit/` holds working files for fur, a mirror floor, light shafts, dust, and stone and marble made by code, and a room with twelve switches. |
| `web-audio` | Sound with the Web Audio API: the context starts in the first key or pointer press, sounds sit on the audio clock, a restart stops every voice, and one sound can be rendered to a WAV file that `game-audio` measures. Its `references/devices-and-files.md` covers phones, file formats, loops, fades and levels. |

![The same room with twelve techniques off and on, and one pair for each of them](../../docs/media/techniques/twelve-switches.jpg)

The test room of `web-layer-switches`: twelve techniques, each off on the left and on on the right.

The last four are the web side of `hit-feel`, `perf-budget`, `render-pipeline` and `game-audio`, and the cutscene page that of
`cutscenes`, which hold the engine-neutral method. Each works without that plugin and names it as a suggestion when it is
missing.

Two related skills apply to every engine and live in other plugins: `restart-and-state-reset` in
`studio-core`, and `follow-camera-readability` in `render-pipeline`. The web specifics of a restart
are in `web-real-input-playtest`.

You start these. Claude cannot run them on its own.

| Action | What it does | Writes |
| --- | --- | --- |
| `/engine-web:new-slice [idea]` | Reduces the idea to one action, one goal, one fail condition and fast retry, copies the template, then settles controls and camera. Asks before copying over any file, before running a server, and before opening a page that downloads three.js. | the template files in the folder you choose |
| `/engine-web:playtest [url]` | Runs the `web-real-input-playtest` sequence on one build with the browser tool the session has, or with `kit/browser.mjs` in an installed Chromium. With neither, it gives you the steps and reports the playtest as not performed. | nothing |

## The template

`skills/new-slice/template/` is a blockout-stage slice: a box on a strip, five markers to collect,
obstacles to avoid, a timer.

| File | Role |
| --- | --- |
| `index.html` | Page, touch buttons, the screens of the menu, and an import map that pins `three@0.188.0` and its addons (`three/addons/`) from cdn.jsdelivr.net |
| `src/game.js` | Rules as pure state with no three.js import: seeded generator, fixed-step `update(state, input, dt)`, `reset(seed)`, `snapshot(state)` |
| `src/input.js` | Arrows and WASD, Enter or Space to start, R to restart, touch buttons, a controller. Held keys are dropped on restart, on window blur and when the menu opens |
| `src/menu.js`, `src/settings.js` | The menu behind Escape, P or Start, which also opens when the window is left: go on, settings, start again. Two settings that do something, size of the words and shadows, kept between visits |
| `src/params.js` | The URL parameters, parsed by one pure function |
| `src/main.js` | Scene from primitives, follow camera with named constants, one directional light with a shadow, debug overlay, `window.__game` |
| `src/selftest.js` | `?selftest=1`: start, fail, restart, win with scripted input; result in `window.__selftest` and `<pre id="selftest">` |
| `tests/` | The rules, the URL parameters and the settings tested in node: `node --test`, 20 tests. `interface-plan.json` is for the interface check |

| URL parameter | Effect |
| --- | --- |
| `?seed=<n>` | Picks the level. The same seed gives the same level on every load. |
| `?selftest=1` | Runs the scripted check. A fast regression check with synthetic input, not a playtest. |
| `?shadows=0` | Turns shadow mapping off. It is on by default, so a frame without this parameter already contains a visual layer. |
| `?capture=<width>x<height>` | For before and after frames: fixes the canvas to that size at pixel ratio 1 and hides the message, the debug panel, the menu and the touch buttons. Record the size as `resolution` in `game-records/baseline.json`. |

- The overlay shows frame time, draw calls, seed, state, score and time. The frame figure is wrong
  while the tab is hidden or in the background, because the browser slows animation frames there.
- Restart builds a new state object and discards the old one, so nothing is carried over.
- `window.render_game_to_text` exposes the state snapshot for the runner of the linked
  `gamedev:web-game-playtest` skill.

## The frame probe

`skills/web-frame-capture/probe/frame-probe.mjs` is a module without dependencies. The game's dev
build loads a copy of it; nothing in the template does. Its logic is tested in node against a
stand-in for the browser's frame loop and for `renderer.info`
(`tests/engine-web/frame-probe.test.mjs`). It was not run in a browser. Nor were `draw-count.mjs` beside
it and the WAV encoder `skills/web-audio/kit/wav.mjs`: both are tested in node, and FFmpeg reads the
encoder's files.

## The playtest driver

`skills/web-real-input-playtest/kit/browser.mjs`, one file for Node 18 or later, plays a browser game when the session has no browser tool and the
project no automation library. It finds a Chromium or Chrome in Playwright's cache or the usual places on macOS, Linux and Windows, or takes a path;
it downloads nothing. The browser runs without a window, muted and with a profile of its own, and both are gone afterwards, also after an error. It
holds keys, clicks, reads the page, takes pictures, sets the window size, times frames and collects console messages and page errors. On request it
serves a folder on 127.0.0.1 while the script runs. A held key sends no repeats, and it emulates no touch.

## The physics kit

Three files in `skills/web-physics/kit/`, without dependencies. `rapier-card.mjs` runs 16 small trials against the Rapier file a project loads and
says which known faults that version has. `play-check.mjs` plays a game's rules through a small adapter and looks for a game that differs by frame
rate, a restart that forgets something, and ways out of the level. `walker.mjs` is a figure on foot. They were run in Node 24 with Rapier 0.19.3,
0.20.0 and 0.21.0. The tests of the last two against the real engine run only when `RAPIER_FILE` names its module file; no test downloads it.

## The interface check

`skills/web-interface-check/kit/interface-check.mjs` stands on the playtest driver. A plan of a few lines tells it how the game starts and where its clock is; everything it could not look at is
listed. On 2026-12-31 it was tried on one Mac on `examples/duskway/`, on the slice and on a small page made for its tests. In Duskway it found that the sound switch was forgotten and that an entry was out of
sight in a low window; both are mended. Of 14 faults planted one at a time in copies of Duskway it found all, one of them only after a correction.
Then another agent wrote 31 small pages against it, most of them sound but unusual: the first version walked past faded and shrunken letters and past everything behind a title that changes after the first
run, and raised false alarms on dialogs, tabs and grids. The version here is the one mended after that. It does not see what is drawn in the canvas.

## The talk key

`skills/web-talk/kit/press-gate.mjs` is some ten lines that a game copies. On 2027-01-02 it was put into copies of three small games made by agents, and the talk key was pressed by script at 6, 3, 2 and 0.8 presses a second on one Mac, beside two people in
each game.

| Game | Without it | With it |
| --- | --- | --- |
| a village with prices | an answer taken at every speed, 29 gold down to 4 or 5 | no answer, 29 gold at every speed |
| a space station | a talk opened up to 11 times in 7 s, two answers taken unread | opened once at 6 and 3, no answer; at 2 a second two answers and up to 5 talks |
| an island | opened up to 10 times, an answer at 6 a second | opened once at 6 and 3, no answer; at 2 a second one answer and 4 talks |

Then two agents built it into a game on their own. In the first, refused presses gave no sign and every action was held back, not only talks; both readers called that the worst fault of the game. The gate and the text were narrowed. In
the second game both readers still noted, as a small fault and as an annoying one, that somebody who taps every half second could not speak to the same person again. The wait was cut from 0.6 to 0.4 s, and the table was measured after that; no reader has
seen this last form. No person has pressed it, and the forms for Godot and Unity were not run in their engines.

A skill for auditing talk and quests, with a script that walks every state of a story, was written at the same time and is not here. In two games the agents with it found 27 faults and those without it 25, and it cost more time: agents
write such a script by themselves.

## What was checked in a real browser

The template was first loaded in a real browser after it was built and before `?shadows=0`, `?capture=` and the
`three/addons/` entry of the import map were added. On 2026-12-31 the playtest driver played it on one Mac (Node 24, Chromium 156) and,
with a stand-in for three.js, on GitHub's Linux machines (Node 18, 20 and 22, the Chrome installed there).

| Checked there | Result |
| --- | --- |
| Loading, with real input | three.js 0.188.0 loads from the CDN, the scene renders, the console has no errors, a real Enter starts the run, real arrow keys move the box, a real R restarts to a fresh state |
| The driver, with real key and mouse events | rows 1 to 9 of the playtest at seed 1: start, a held key, a fail on an obstacle, a restart equal to the first state field by field with a key still held, the on-screen buttons under a mouse, no console message. `examples/duskway/` was started, lost and restarted the same way |
| Only through the self-test (synthetic input) | all 8 steps pass, which is the only browser evidence for the win path |
| Not checked in a browser | the on-screen buttons under a finger, the driver on Windows, `?shadows=0` and `?capture=` (tested in node against a stand-in for three.js), saving a captured frame, any second browser or a phone, the frame probe, and the code in `web-hit-events` and `web-layer-switches` |
| The code of `web-audio`, muted, with real key events | keys that are no gesture make no context, the first key that counts plays one hit, a sleeping context gives back one hit and not five, a restart is silent 30 ms later, no key wakes the sound in a pause (`tests/engine-web/web-audio-browser.test.mjs`) |

## Agent

| Agent | Tools | Give it | It returns |
| --- | --- | --- | --- |
| `web-playtester` | Read, Grep, Glob, Bash | project path, URL of a served build, seed | a fixed report: real-input rows, synthetic results, checks not run with reasons, console output |

It changes no file, installs nothing and starts no server. It drives a browser through the project's automation
library or `kit/browser.mjs`; without a browser it reports the browser checks as not run.

## Hooks and settings

None. This plugin adds no hook and has no settings.

## What it needs

- The `studio-core` plugin of this marketplace. It is declared as a dependency and installed with this plugin.
- A current browser, and a static file server to open the slice over http. A `file://` address does
  not load module scripts.
- Network access to `cdn.jsdelivr.net` when the page loads, because the template takes three.js from
  that CDN. This is the only host the plugin's files reach, and only from the user's browser. Claude
  asks before it opens the page.
- Node 18 or newer for `node --test` and the playtest driver, which also needs an installed Chromium or Chrome. Optional: the page runs without them.
- Optional: the `render-pipeline`, `perf-budget`, `hit-feel` and `game-audio` plugins of this
  marketplace, and the linked `threejs-skills` and `gamedev` plugins. Without them Claude names
  their skills as suggestions and continues.

## What it deliberately does not do

- It does not add fog, particles, post-processing or models. Visual layers come after the loop
  works, one at a time.
- It does not change the three.js version a project already has. The pin in the template is for
  empty projects.
- It does not call the self-test a playtest, and it does not report a playtest it could not perform.
- It does not teach three.js. The linked catalogs do.
- It does not install a package, a browser or a plugin, and it does not start a server or fetch
  anything from the network without asking.
- It does not set a frame budget, and it does not record or compare runs. `web-frame-capture` only
  captures; the `perf-budget` plugin of this marketplace does the rest.
