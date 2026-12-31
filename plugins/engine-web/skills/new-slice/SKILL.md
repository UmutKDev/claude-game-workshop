---
name: new-slice
description: >-
  Reduces an idea to one action, one goal, one fail condition and fast retry, then copies a tested
  three.js slice with no build step into the project. Writes the template files and overwrites
  nothing.
disable-model-invocation: true
argument-hint: "[idea]"
---

# New slice

Turns an idea into the smallest thing that can be played in a browser from start to fail to retry:
primitives on a strip, rules in pure state that node can test, and a restart that leaves nothing
behind. Controls and camera work before anything visual is added. Answer in the user's language.

Source notes: the third example task (new prototype), post 02 (00:05.4 and 00:10), post 03 (the prompt in the post description), and the driving and flight test route, steps 1, 2, 4 and 5.

The idea: $ARGUMENTS

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`) and keep the
   existing controls. If the project uses an engine other than three.js, stop and ask whether a
   separate browser prototype is wanted. If no idea was given, ask for it.
2. Reduce the idea to four lines and show them to the user before copying anything. The method is
   `studio-core:playable-slice`; the template's own answers are the defaults.

   | Line | Rule | In the template |
   | --- | --- | --- |
   | Action | one thing the player does | move the box |
   | Goal | one condition that ends the run well | collect all 5 markers |
   | Fail condition | one condition that ends it badly | touch an obstacle |
   | Retry | fresh state from one key, no reload | R, then Enter or Space |

   If the idea holds two of any line, keep the one the rest depends on and list the others as
   "later". Ask a question only when the answer changes one of the four lines.
3. Choose the target folder. List the template's files and check each path in the project. Never
   copy over an existing file: if one exists, stop and ask, and offer a subfolder such as `slice/`.
   Then copy: `cp -Rn "${CLAUDE_SKILL_DIR}/template/." "<target>/"`. The `-n` flag refuses to
   overwrite and can exit non-zero when it skips a file. It is a safety net, not a replacement for
   asking; afterwards list which template files are in place and which were skipped.

   | File | Role |
   | --- | --- |
   | `index.html` | page, import map with the three.js pin, on-screen touch buttons, the screens of the menu |
   | `src/game.js` | all rules as pure state: `reset(seed)`, `update(state, input, dt)`, `snapshot(state)` |
   | `src/input.js` | keyboard, controller and touch into one plain input object |
   | `src/menu.js`, `src/settings.js` | the menu (Escape, P or Start): go on, settings, start again; the one list of settings, kept between visits |
   | `src/params.js` | the URL parameters, parsed by one pure function |
   | `src/main.js` | three.js view, follow camera, fixed-step loop, debug overlay, `window.__game` |
   | `src/selftest.js` | scripted regression check behind `?selftest=1` |
   | `tests/game.test.js`, `tests/params.test.js`, `tests/settings.test.js` | the rules, the URL parameters and the settings tested in node |
   | `tests/interface-plan.json` | what `engine-web:web-interface-check` has to know about this game |
   | `package.json` | only marks `src/*.js` as ES modules for node; the browser ignores it |

   If the project has its own `package.json`, keep it; ours is then not copied. If theirs lacks
   `"type": "module"`, say that the node tests depend on it and ask before adding it.
4. Settle the three.js version. The template pins `three@0.188.0` in the import map, so the page
   downloads three.js from `cdn.jsdelivr.net` every time it loads. Say so, and wait for the user's
   yes before you open the page with a browser tool. In an empty project leave the pin. If the
   project already has three.js, keep the project's version (`engine-web:web-version-facts`):
   - loaded from an import map or CDN: put the project's version into both URLs of the slice's
     import map, `three` and `three/addons/`;
   - installed from npm with a bundler: delete the import map block, the bare `three` import then
     resolves through the bundler.
   `src/main.js` uses only `WebGLRenderer`, `Scene`, `Color`, `PerspectiveCamera`, `HemisphereLight`,
   `DirectionalLight`, `Mesh`, `BoxGeometry`, `PlaneGeometry`, `SphereGeometry` and
   `MeshStandardMaterial`. It was written against r188; confirm these, and the renderer option
   `preserveDrawingBuffer` that capture mode sets, against the installed revision.
5. Fit the rules to the four lines in `src/game.js` and nowhere else. Keep the fixed `STEP`, the
   seeded generator, the phases `ready -> playing -> failed | won -> ready`, and `reset(seed)` as the
   only place a run's state is created. Change the tests in `tests/game.test.js` for the new goal and
   fail condition first, then run `node --test` in the slice folder.
6. Get the controls right. Keys are in `src/input.js`: arrows and WASD move, Enter or Space starts, R
   restarts, Escape or P opens the menu; touch buttons and a controller write the same channels. Add keys for a new action, and its button in `PAD`; do not remap
   keys the project already uses. The game begins without a menu on purpose: the first press starts it. Give `KEY` in `src/settings.js` the game's own name. A new option is one
   line there, one entry in `index.html` and one line in `apply` of `src/main.js`; one that does nothing yet is not listed. The menu is plain, as the boxes are: its look comes
   with the look of the game (`game-interface:menu-of-this-game`, if that plugin is installed).
7. Get the camera right. `FOLLOW_DISTANCE`, `FOLLOW_HEIGHT` and `LOOK_AHEAD` are named constants at
   the top of `src/main.js` (9, 5 and 6 as shipped). Change one at a time against the same
   `?seed=<n>`. If `render-pipeline` is installed, load `render-pipeline:follow-camera-readability`
   for the method; if it is not, name it as a suggestion and continue.
8. Tell the user how to serve it. Any static file server works; a `file://` address does not load
   module scripts. Say which command you would run and ask before running it, for example
   `python3 -m http.server 8000 --bind 127.0.0.1` in the slice folder, then
   `http://127.0.0.1:8000/?seed=1`. That server sends no `Cache-Control` header, so a browser may
   reuse a module after an edit: if an edit does not show, reload past the cache. If the project has
   its own dev server, name that instead.
9. Stop before visuals. No fog, particles, post-processing or models in this step. Tell the user
   the next two steps, which they start themselves:
   - `/studio-core:baseline` records the fixed frame (the seed, `index.html` as the scene, follow
     distance, height and `LOOK_AHEAD` as `camera.distance`, `camera.height` and `camera.look_ahead`,
     the capture size as `resolution`). Ask for the test URL to be put in `notes`, since the
     baseline has no field for it.
   - One visual technique at a time (`studio-core:one-variable-iteration`). If `render-pipeline` is
     installed, the user can run `/render-pipeline:add-layer`; if it is not, name that plugin as a
     suggestion and continue. What a three.js layer's switch must put back is in
     `engine-web:web-layer-switches`.

## URL parameters

The same list is in the comment at the top of `index.html`; `src/params.js` parses them.

| Parameter | Effect |
| --- | --- |
| `?seed=<n>` | picks the level; the same seed gives the same level on every load. Default 1 |
| `?selftest=1` | runs the scripted check with synthetic input before the first frame |
| `?shadows=0` | turns shadow mapping off. The slice ships with one shadow-casting light, so a frame taken without this parameter already contains a visual layer |
| `?capture=<width>x<height>` | fixes the canvas to that size at pixel ratio 1 and hides the message, the debug panel, the menu and the touch buttons, so a frame does not depend on the window |

For before and after frames use `?seed=<n>&capture=<width>x<height>` for both, with `shadows=0` on
the "before" when shadows are the layer being judged. Have the capture size recorded as
`resolution` in `game-records/baseline.json`, and save the pair under `game-records/frames/` as
`NN-<change>-before.png` and `NN-<change>-after.png`. The capture steps are in
`engine-web:web-real-input-playtest`.

## What each stage gives the player

| Stage | What the player notices | How to test it |
| --- | --- | --- |
| Loop from primitives | the game can be started, lost, won and retried in seconds | `node --test`, then the user runs `/engine-web:playtest` |
| Controls | the box answers at once and stops when the key is released | hold, release and re-press each key; hold one across a restart |
| Follow camera | the next obstacle is in view before a decision is needed | two settings on the same seed, one constant apart (step 7) |
| Menu | the run stands still behind it, also when the window is left; the settings are there at the next visit | `engine-web:web-interface-check` with `tests/interface-plan.json` |
| Fixed seed | every retry is the same level, so skill is what changes | load the same `?seed=` twice and compare the layout |

## Verify

- `node --test` in the slice folder passes (20 tests as shipped).
- The page loads with no console errors and the overlay shows frame ms, draw calls, seed, state,
  score and time. Read the frame figure only while the tab is visible and in front: a browser slows
  or stops animation frames in a hidden or background tab, and the figure is wrong there. It is a
  hint, never a measurement.
- `?shadows=0` removes the cast shadows and nothing else; `?capture=640x360` leaves only the scene
  on screen, in a canvas of that size.
- `?selftest=1` sets `window.__selftest.ok` to `true` with 8 steps and prints the same JSON in
  `<pre id="selftest">`. This is a fast regression check with synthetic input. It does NOT count as a
  playtest with real key or touch input.
- With real keys: Enter starts, the box moves, touching an obstacle fails, R returns to `ready` with
  score 0 and time 0.00. The full sequence is `engine-web:web-real-input-playtest`; the user can run
  it with `/engine-web:playtest`.

- `engine-web:web-interface-check` with the plan in `tests/` reports no fault. When goal, keys or phases change, the plan changes with them.

Report which of these you ran and which you could not. Without a browser tool, or without the
user's yes to the CDN download, you have not seen the page: say so, and report only the node
results as run.

## Common mistakes

- Adding fog, particles or models before the loop can be failed and restarted.
- Putting rules or counters in `src/main.js` or on meshes. Restart then has to remember each field,
  and node can no longer test the rules.
- Changing the project's three.js version to match the template.
- Calling `Math.random()` or reading the clock inside `game.js`. The seed then stops repeating the run.
- Treating a page reload as the retry.
- Reporting the self-test as a playtest.
- Taking the "before" frame with shadows on and then counting shadows as an added layer, or taking the two frames in windows of different size instead of with `?capture=`.
- Keeping two actions or two goals "because the idea needs both". Build one, list the other as later.
