---
name: web-real-input-playtest
description: >-
  Playtests a web build with real key or touch input: start, fail on purpose, restart, then check
  score, control state and the console. Use when a browser game needs evidence that restart works,
  or after a change to input, state or the game loop. Not for finding what a restart forgot to reset
  (studio-core:restart-and-state-reset).
---

# Real-input playtest

Produces evidence that a web build can be started, failed and started again with the inputs a player
has. Every check in the report is labelled with its kind of evidence, and nothing in the game is
changed. Answer in the user's language. A cloud thread needs a browser tool, a browser automation library or an installed Chromium for it, and cannot judge the feel (`studio-core:where-work-runs`). A cutscene is built and tried by `${CLAUDE_SKILL_DIR}/references/cutscene.md`, a voxel game by `${CLAUDE_SKILL_DIR}/references/voxels.md`, figures that move by `${CLAUDE_SKILL_DIR}/references/animation.md`, a camera by `${CLAUDE_SKILL_DIR}/references/camera.md`. Menus, settings and the pause have a check of their own: `engine-web:web-interface-check`.

Source notes: post 03, the task table row for post 03 (restart in the web version), and the usage rule to report tests really run and checks not yet tried separately.

## Kinds of evidence

| Kind | What it is | What it shows |
| --- | --- | --- |
| Real input | key, pointer or touch events delivered to the page, by a person, a browser tool or the driver of step 4 | the page's own listeners, focus and loop work together |
| Real key events, script-driven time | the fallback in step 5: real keys, while a script runs the game's own fixed step | listeners, key bindings and rules work together; nothing about timing, feel or frame time |
| Synthetic | `?selftest=1`, `node --test`, any script that writes the input object or the state | the rules hold; nothing about keys or touch |
| Not run | a check nobody performed | nothing |

Reading state from the page is allowed. Writing state or calling game functions from script to
reach a phase is not: reach `failed` by playing into it. Step 5 names the one exception.

## URL parameters of a slice made from this plugin's template

| Parameter | Effect | In a playtest |
| --- | --- | --- |
| `?seed=<n>` | picks the level; without it the seed is 1 | fix one seed for the whole sequence and name it in the report |
| `?selftest=1` | runs the scripted check before the first frame; result in `window.__selftest` | synthetic evidence only |
| `?shadows=0` | turns shadow mapping off; rules and input are untouched | allowed; name it in the report |
| `?capture=<width>x<height>` | fixes the canvas to that size at pixel ratio 1 and hides the message, the debug panel, the menu and the touch buttons | never: row 8 needs the buttons |

`?capture=` is for before and after frames. Load `?seed=<n>&capture=<width>x<height>` for both, and
add `shadows=0` to the "before" when shadows are the layer being judged. Save the canvas element
(`#game`), by hand or with a tool that captures one element, while the state is `ready`: nothing
moves there, so two loads give the same picture. Record the capture size as `resolution` in
`game-records/baseline.json`, and save the pair as `game-records/frames/NN-<change>-before.png` and
`NN-<change>-after.png` (`studio-core:one-variable-iteration`). Check that each saved image has
exactly the capture size. A screenshot of the window has the window's size instead.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`) and keep the
   existing controls. A browser that the user does not see is started muted (`--mute-audio`), on a Mac also with `--use-angle=metal`, or it may draw on the processor and its frame times say nothing
   about the graphics card. The driver of step 4 does both. A playtest edits no game file. Report a failed check; fix it only when the user asks, one change at a time, and rerun the sequence on the same seed.
2. Find the build. Use the URL the user gave, or a dev server the user names. If nothing is being
   served, say which command you would run and ask before running it (for example
   `python3 -m http.server 8000 --bind 127.0.0.1` in the build folder). A `file://` address does not
   load module scripts. That server sends no `Cache-Control` header, so a browser may reuse a module
   after an edit: if an edit does not show, reload past the cache.
3. Write down four facts before touching the page: how to start, how to fail on purpose, how to
   restart, and where score and state can be read. For a slice made from this plugin's template:
   Enter or Space, touch an obstacle, R, and `window.__game` (`phase`, `score`, `total`, `time`,
   `held`, `speed`, `player`, `obstacles`, `markers`, `paused`, `settings`). For another game read the bindings from its
   input code. If it has no state hook, read the on-screen HUD and say that state was read from the
   screen.
4. Pick the input tool that this session has: a browser pane, Playwright tools or Chrome DevTools
   tools. It must send key and pointer events to the page and read the console. If the session has none and the project
   no automation library, drive an installed Chromium with `${CLAUDE_SKILL_DIR}/kit/browser.mjs`: see "Without a browser tool".
5. Keep the tab visible and in front for the whole sequence. A browser slows or stops animation
   frames in a hidden or background tab and in a browser pane that is not displayed: the game runs
   slow or stands still, and the `frame` figure is wrong. A timed row that fails there goes under
   "not run" with that reason. If the tool cannot hold a key, or you cannot bring the pane on screen, take the driver of step 4: it
   can do both. If it finds no browser, read `${CLAUDE_SKILL_DIR}/references/script-driven-time.md` for the fallback and its limits.
6. Run the sequence in order on one fixed `?seed=<n>`. Record the observed value for each row.

   | # | Input | Expected |
   | --- | --- | --- |
   | 1 | load the URL | no console errors; `phase` is `ready`, `score` 0, `time` 0. Save this state as "fresh" |
   | 2 | press Enter | `phase` is `playing` and `time` grows |
   | 3 | hold ArrowUp for about half a second, release | `player.z` grew; `held` is empty again |
   | 4 | steer into the nearest obstacle (positions are in `obstacles`) | `phase` is `failed`; `time` and `player` no longer change, whatever is pressed |
   | 5 | hold ArrowUp, then press R without releasing it | `phase` is `ready` and the state equals "fresh" field by field |
   | 6 | press Enter, ArrowUp still held | `playing`, and `player.z` stays at its start value |
   | 7 | release ArrowUp and press it again | the box moves |
   | 8 | repeat start, move and restart on the on-screen buttons | the same results through pointer events |
   | 9 | read the console | no errors; list any warning that comes from the game |

   Row 8 counts as touch only when the tool emulates touch. A mouse click on the buttons is real
   pointer input; report it under that name.
7. Run the synthetic checks and label them as synthetic: load `<url>?selftest=1` and read
   `window.__selftest` (or `<pre id="selftest">`), and run `node --test` in the slice folder.
8. If the gamedev plugin is installed, also load `gamedev:web-game-playtest` for a plan that can be
   replayed; the template exposes `window.render_game_to_text` for its state checks. If it is not
   installed, name it to the user as a suggestion and continue.
9. For an independent run in a separate context, delegate to the `engine-web:web-playtester`
   agent with the project path, the URL and the seed. It has shell access only and takes the
   project's automation library or the driver of step 4.
10. Write the report in the format under "Verify".

## Without a browser tool

`kit/browser.mjs` plays a build with real key and mouse events in a Chromium or Chrome that is already installed, unseen and
muted. It needs Node 18 and no package. Its first lines show a whole script: write yours outside the project, import `play` from the
file's full path, and read state with `evaluate` or `until`. `press(code, ms)` holds a key, `down` and `up` hold one across other keys (rows 5
and 6), `click` presses an on-screen button. The option `folder` serves the build on 127.0.0.1 while the script runs, which needs the yes of step 2.

If it finds no browser, download none: ask the user for the path of one. Without one, give the user rows 1 to 9 to do by hand and
ask what they saw, report `node --test` as synthetic and the playtest itself as NOT PERFORMED. Never describe expected behaviour as observed.

## When the restart rows fail

`studio-core:restart-and-state-reset` lists what a restart must return to its initial value and
how to prove it in any engine. In a web build, look here:

- Search the code for what a run can touch: variables outside the state object, `setTimeout`,
  `setInterval`, `addEventListener`, `requestAnimationFrame`, `setAnimationLoop`, `scene.add` and
  audio play calls. Each hit is either created once at boot or belongs to a run. A second
  animation loop makes the game run faster after every restart.
- No key-up arrives for a key released while the window is not focused, so the input layer must
  drop held keys on window blur as well as on restart. In a slice made from this plugin's template
  that code is in `src/input.js`.
- A slice made from this plugin's template keeps a run in one state object: `reset(seed)` in
  `src/game.js` builds it and the restart branch of `update()` replaces it. Its snapshot
  comparison is `JSON.stringify(window.__game)` read twice in the page, and
  `assert.deepEqual(stateAfterRestart, reset(seed))` in node, as in `tests/game.test.js`.
- For freeing three.js objects: if the threejs-skills plugin is installed, also load
  `threejs-skills:threejs-fundamentals`; if it is not, name it to the user as a suggestion and
  continue. Confirm any API it names against the installed revision (`engine-web:web-version-facts`).

## Verify

- Every row has an observed value, or "not run" with the reason.
- The restart comparison in row 5 used the state saved in row 1, not a remembered one.
- `failed` was reached by playing, and the console was read after the whole sequence.
- Automation shows that the wiring works. Whether the controls feel right was not judged unless a
  person played; say so.
- The `frame` figure in the debug panel was not reported as a measurement. If `perf-budget` is
  installed, `perf-budget:benchmark-route` measures frame time; if it is not, name it as a suggestion.

Report in this shape, and keep the groups apart:

```
Playtest: <url>, seed <n>, tool <name>
Real input, run:   <row>: <observed>
Real key events, script-driven time (fallback, not a playtest):   <row>: <observed>
Synthetic, run:    selftest ok=<true|false> (<n>/8 steps); node --test <passed>/<total>
Not run:           <check>: <reason>
Console:           <errors, or "none">
Result:            restart verified with real input | synthetic only | not verified | failed at <row>
```

## Common mistakes

- Reloading the page instead of pressing the restart key. A reload rebuilds the module, the
  listeners, the audio graph and the loop from nothing, so it hides every restart leak.
- Setting `phase` or the score from the console, or reporting a self-test pass as a playtest.
- Sending a movement key as an instant press. Hold it for a measured time: key down, wait, key up.
- Taking the pause of the slice for a hang: it opens when the window loses the focus. Escape goes on.
- Concluding that input is broken before the page has focus. Click the page once, and report that it was needed.
- Reading the console only at load, so an error thrown on restart is missed.
- Playtesting a `?capture=` URL, or driving a tab that is not visible and blaming the game for the
  slow clock.
