# Plugin findings from the Duskway build

The findings were written down before any plugin was changed. What was done about each one
afterwards is at the end, under [What became of them](#what-became-of-them). Each entry is something a builder of this game met in a skill, a
template or a kit while following it: a gap, an unclear line, a case the skill does not cover, or in
one case a line that held as written.

The four builders (core-1, core-2, visual, feel) reported 30 findings on 2026-12-28: 8, 7, 8 and 7.
No two are exact duplicates, so all 30 are kept. Where two builders met the same gap, the entries
stand next to each other. The entries are grouped by plugin and skill, and a finding that names two
skills stands under the first with the second named in its `File` line.

How to read an entry:

- `What happened` is the builder's own wording, cut only where it moved to the next line.
- `Did instead` is the builder's own wording where the finding has it. Where the finding does not
  say, the line is taken from the same builder's report or from the code of this folder, and says
  which.
- Nothing here was checked again when this page was written, except that the files named under
  `Did instead` exist and say what the line says.

| Plugin | Skill or file | Findings |
| --- | --- | --- |
| `hit-feel` | `hit-event-contract` and its kit | 4 |
| `hit-feel` | `hitstop-and-time` | 2 |
| `hit-feel` | `input-through-freeze` | 1 |
| `hit-feel` | `finisher-conditions` | 1 |
| `hit-feel` | `impact-layers` | 1 |
| `engine-web` | `new-slice` and its template | 4 |
| `engine-web` | `web-real-input-playtest` | 2 |
| `engine-web` | `web-frame-capture` | 3 |
| `engine-web` | `web-layer-switches` | 3 |
| `render-pipeline` | `follow-camera-readability` | 5 |
| `render-pipeline` | `finishing-pass` | 1 |
| `game-audio` | `impact-sound-layers`, `loudness-measurement`, and a missing topic | 2 |
| `studio-core` | `one-variable-iteration` | 1 |

No finding names `studio-team`, `asset-pipeline` or `perf-budget` alone; finding 16 names a
`perf-budget` skill beside an `engine-web` one.

## hit-feel

### `hit-event-contract`: the kit, `hit-kit.mjs`

**1. The kit's state cannot be read** (core-1)

- File: `plugins/hit-feel/skills/hit-event-contract/kit/hit-kit.mjs`, `TimeScale` and `InputBuffer`
- What happened: Both keep their state in private class fields with no way to read it. The run
  record must be plain data, and `assert.deepEqual` and JSON skip private fields, so "a restart
  equals a fresh run record" would pass without seeing a held press or a live freeze.
- Did instead: They do not fit run.js's rules, so run.js has its own and nothing was copied.

**2. The kit's time base is an absolute real time** (core-1)

- File: the same file
- What happened: Both classes are keyed on an absolute real time in ms. run.js is handed a tick
  length and may read no clock. `TimeScale.value(now)` gives one scale for an instant, so a freeze
  cannot be counted down inside a tick with the rest of the tick run; a freeze of a whole number of
  1/60 s ticks ends on a float comparison `now >= until`.
- Did instead (from the code): `src/run.js` keeps `freezeLeft` and `slowLeft` in the run record and
  counts both down in the tick lengths it is handed, inside the tick.

**3. The kit's input buffer counts milliseconds and empties itself** (core-1)

- File: the same file, `InputBuffer`
- What happened: Its window is real milliseconds, while the game's counts steps so a press made in
  a freeze does not age. `consume()` empties the buffer on every unfrozen call, so a press cannot
  stay held while a swing is in progress unless the caller already knows which step allows a swing.
- Did instead (from the code): `src/run.js` holds one press for `tuning.bufferWindow` steps and
  offers it to every step until one starts a swing or the window is over.

### `hit-event-contract` and `engine-web:web-hit-events`: the Verify table

**4. "One swing through two targets: 1 each" depends on the game's rule** (core-2)

- File: `plugins/hit-feel/skills/hit-event-contract/SKILL.md` and
  `plugins/engine-web/skills/web-hit-events/SKILL.md`, Verify table
- What happened: This game's rule is one target for one swing, so the correct count is 1 in all.
  The skills do not say that the row depends on the game's rule.
- Did instead: The tests assert 1 in all.

### `hitstop-and-time`

**5. The freeze is described on a wall clock only** (core-1)

- File: `plugins/hit-feel/skills/hitstop-and-time/SKILL.md` and
  `plugins/hit-feel/skills/input-through-freeze/SKILL.md`
- What happened: Both say "In a JavaScript game import the class" and name `performance.now()` as
  the clock. Neither covers a game that must be repeatable frame by frame, where the time base is
  ticks handed in.
- Did instead (from the code): the time base of `src/run.js` is the tick length it is handed, as in
  finding 2.

**6. The same gap, met from the stage that asks for the freeze** (feel)

- File: `plugins/hit-feel/skills/hitstop-and-time/SKILL.md`
- What happened: It names only a wall clock for the freeze ("Web: performance.now()", "timed on
  real (unscaled) time"), and the kit's TimeScale takes realNowMs. A game with a fixed-tick record
  mode has to count the freeze in the loop's own tick time or a recorded frame is not repeatable.
  The skill does not cover that case, so the kit class could not be used as it is.
- Did instead: run.js counts tick lengths down instead.

### `input-through-freeze`

**7. The verify table reads a press that lapses in the recovery as the drop fault** (feel)

- File: `plugins/hit-feel/skills/input-through-freeze/SKILL.md`
- What happened: The verify table expects a press made during the freeze to be "handled once, when
  motion resumes" under latest. It does not say that the attack which caused the freeze is normally
  still in its recovery. Here the recovery (24 steps) is longer than the buffer window (9 steps), so
  the press lapses under latest too, and the table reads that as the drop fault. The skill also
  treats the window as real time (windowMs longer than the freeze) and says almost nothing for a
  window counted in steps.
- Did instead: I needed a one-step swing to show the row.

### `finisher-conditions`

**8. "One explicit end condition" can be read two ways, and step 4 assumes a separate event** (feel)

- File: `plugins/hit-feel/skills/finisher-conditions/SKILL.md`
- What happened: "One explicit end condition" reads as the condition that ends the slow motion; the
  skill means the condition of the final blow. The task text that quoted it could be read either
  way. Step 4 also asks for a separate finisher event raised by a damage listener and has no word
  for a hit event that already carries the result of the damage (felled, hpLeft), where the hit
  event itself is the one place.
- Did instead (from the code): the final blow is read from the hit event. `isFinalBlow` in
  `src/state.js` is true for a hit on the keeper with `felled` true, and the length of the hit
  stop, the slow motion and the keeper's fall sound all read it.

### `impact-layers`

**9. The weapon trail row has no caution for a follow camera or a one-step strike** (feel)

- File: `plugins/hit-feel/skills/impact-layers/SKILL.md`, weapon trail row
- What happened: "Show the weapon's recent positions as a strip" gave an invisible trail at first
  thought and a wrong one at first build. With a follow camera behind the character a strip in the
  plane of the swing is seen edge on, and a strike that takes one fixed step gives two poses, so a
  straight chord unless the poses are interpolated. A slow follow-through also leaves a stub on the
  weapon tip. The row has none of these cautions.
- Did instead (from the builder's report): the arc is the path of the staff's tip into the first
  step that can strike, and nothing for the windup or the follow-through. It is a strip 0.35 m wide
  across the road, not in the plane of the swing. A first version that also traced the
  follow-through left a small flag on the staff tip for 0.3 s and was dropped. The code is
  `src/feel/arc.js`.

## engine-web

### `new-slice` and its template

**10. The template's test names and import map did not fit** (core-1)

- File: `plugins/engine-web/skills/new-slice/template`
- What happened: Its tests are `tests/*.test.js`, but this repository's runner and the directive
  take `*.test.mjs`. The import map has no `three/addons/` entry although web-version-facts step 5
  asks for one as soon as an addon is used.
- Did instead: They had to be renamed. From the code: `index.html` has a `three/addons/` entry at
  the same version, 0.188.0.

**11. The template has no layer or stage structure** (core-1)

- File: `plugins/engine-web/skills/new-slice/template/src/main.js`
- What happened: Scene, camera, loop and overlay are one file with no layer or stage structure.
  staged-scene-build step 10 and web-layer-switches say where each three.js switch lives, but not
  what a switch must put back or in which order switches nest.
- Did instead: The enter/exit contract and the reverse exit order in src/stages.js had to be
  designed here.

**12. Step 3 and the Verify rule held as written** (core-1)

- File: `plugins/engine-web/skills/new-slice/SKILL.md`, step 3
- What happened: `cp -Rn` exited 0 and skipped nothing, as described. The rule in its Verify section
  to read frame figures only in a visible, fronted tab matched what the pane did.
- Did instead: Nothing. This entry confirms the skill.

**13. The server the skills name sends no Cache-Control header** (feel)

- File: `plugins/engine-web/skills/new-slice/SKILL.md` line 81 and
  `plugins/engine-web/skills/web-real-input-playtest/SKILL.md` line 54
- What happened: Both name `python3 -m http.server`, which sends no Cache-Control header. Neither
  says a browser may then keep a module after an edit. I did not see it happen.
- Did instead: I worked around the possibility by refetching each edited module before a load.

### `web-real-input-playtest`

**14. No fallback for a tool that cannot hold a key** (core-2)

- File: `plugins/engine-web/skills/web-real-input-playtest/SKILL.md`, sequence rows 3, 5, 6 and 7
- What happened: The rows need a held key ("hold ArrowUp for about half a second", "press R without
  releasing it"). With the Browser pane's computer tool, action key, keydown and keyup arrived in
  the same millisecond (measured in the page), and repeat sends separate pairs. The skill names no
  fallback for a tool that cannot hold a key.
- Did instead (from the builder's report): a check script in the page ran N ticks of 1/60 s with
  `window.__duskway.advance` inside each keydown, after the game's own handler, and ran the ticks
  between keys. The report names it as real key events with script-driven time, not a playtest.

**15. No word for an agent that cannot bring the pane on screen** (core-2)

- File: the same file, step 5
- What happened: Step 5 says a hidden pane slows or stops animation frames and that a timed row
  then goes under "not run". It does not say what an agent that cannot bring the pane on screen may
  do; here the pane gave 0 frames in 3 s, later about 1.5 a second, later 60, with no call of mine
  in between.
- Did instead (from the builder's report): time was driven by the script of finding 14, and frame
  times are reported as unmeasured.

### `web-frame-capture`

**16. Neither skill says whether the shadow pass is in the draw-call counter** (visual)

- File: `plugins/engine-web/skills/web-frame-capture/SKILL.md` and
  `plugins/perf-budget/skills/draw-calls-and-instancing/SKILL.md`
- What happened: Neither says whether the shadow pass is in renderer.info.render.calls. On r188 it
  is: at stage 4 the counter fell by 145 for 85 fewer main-pass draws, because the 60 post draws
  saved are saved again in the shadow pass. A reader who expects the main pass alone will misread
  the number.
- Did instead (from the builder's report): the difference is reported with its parts: 62 post
  pieces as 2 batches in the main pass and again in the shadow pass (120), and 26 contact patches
  as 1 batch (25).

**17. No way to count when the renderer is not reachable** (visual)

- File: `plugins/engine-web/skills/web-frame-capture/SKILL.md`
- What happened: The probe needs the renderer object. The game exposes only a getter of
  renderer.info.render.calls on window.__duskway, so at stage 6 the counter read 1 (the output
  pass), as the skill warns, and I had no way to switch autoReset off from the page. The skill names
  no way to count when the renderer is not reachable.
- Did instead: I counted calls by wrapping the WebGL context's draw functions.

**18. No warning that a first frame can carry one-time draws** (visual)

- File: the same file
- What happened: A whole-frame count taken on the first drawn frame was 6 above renderer.info (85
  against 79 at stage 4). The skill does not warn that a first frame can carry one-time draws.
- Did instead: I take the 6 for the one-time conversion of the panorama background to a cube map,
  but did not confirm it.

### `web-layer-switches`

**19. Contact darkening has no route for primitives on r188** (visual)

- File: `plugins/engine-web/skills/web-layer-switches/SKILL.md`, table row "Contact darkening"
- What happened: It offers a baked aoMap or the passes r188 removed. For primitives with no baked
  map on r188 it names no route.
- Did instead: I built textured patches under each body.

**20. The pass list is incomplete, and the composer's clock is not mentioned** (visual)

- File: the same file
- What happened: It names UnrealBloomPass and OutputPass but not EffectComposer, RenderPass and
  ShaderPass, which the same chain needs. All five are present at 0.188.0. It also does not say that
  EffectComposer in r188 reads the wall clock through THREE.Timer on every render unless a delta is
  passed, which matters for a project whose frames must repeat.
- Did instead (from the builder's report): each constructor was read in the file at
  three@0.188.0, and the composer is handed a fixed delta of 0, so the clock value reaches no pass.
  The call is in `src/visual/finish.js`.

**21. No row for the sky or a fill light, and no word on `material.needsUpdate`** (visual)

- File: the same file
- What happened: It has no row for the background or sky, nor for a fill or hemisphere light, both
  layers of this build (`scene.background`, a light's `visible`). It also does not say that a map
  switched on or off at run time needs `material.needsUpdate`.
- Did instead: I set it on every such change and did not test what happens without it.

## render-pipeline

### `follow-camera-readability`

**22. No step for a target hidden behind the followed character** (core-1)

- File: `plugins/render-pipeline/skills/follow-camera-readability/SKILL.md`
- What happened: Written for a vehicle and a late-read turn. It has no step for a target hidden
  behind the followed character, which is what the one comparison here turned on (the husk in reach
  behind the runner).
- Did instead (from the builder's report): only the follow distance was compared, 8 against 11 on
  the comparison frame; at the hit, the husk in reach is partly hidden behind the runner at both
  distances.

**23. The same gap: no check for what the player's own body covers** (core-2)

- File: the same file
- What happened: The success test is one late-read turn and its lead time. It has no check for what
  the player's own body covers on its own line. The Height row touches it, the Distance row does
  not.
- Did instead: That was the observation that decided the distance here (at 10 m the runner hides
  the husk in reach).

**24. Field of view is not a step** (core-2)

- File: the same file
- What happened: The method has three values (distance, height, look-ahead). Field of view appears
  only under "Common mistakes" as "a separate variable", with no row in the table and no step, while
  the owner's answer 30 asks for four constants.
- Did instead: I treated it as a fourth one-value step.

**25. "Fully in frame" names no margin** (core-2)

- File: the same file
- What happened: "The vehicle is still fully in frame" says nothing about a margin. Height 6.5 with
  look-ahead 14 passed that line with 9 px to spare, which a camera shake would break.
- Did instead: I had to choose a margin myself.

**26. Steps 2 and 8 assume the reader writes the records** (core-2)

- File: the same file, steps 2 and 8
- What happened: They tell the reader to write game-records/baseline.json and iterations.md. A
  builder that must hand entries to a lead has no worded alternative.
- Did instead (from the builder's report): the entries were handed to the lead, and the camera
  values for the baseline are in `window.__duskway.camera`.

### `finishing-pass`

**27. No method for bloom when lit surfaces are brighter than the emitters** (visual)

- File: `plugins/render-pipeline/skills/finishing-pass/SKILL.md`
- What happened: "Bloom only acts on pixels that are already very bright" gives no method for when
  lit surfaces are brighter than the emitters. Here lit stone and the cloak have a higher luminance
  than the ember mark and the horizon colour, so no threshold alone could pick the emitters.
- Did instead: I had to raise the emitters above white and bring the hue back in the last pass.

## game-audio

### `impact-sound-layers` and `loudness-measurement`

**28. No path from synthesised sound to the measuring script** (feel)

- File: `plugins/game-audio/skills/impact-sound-layers/SKILL.md` and
  `plugins/game-audio/skills/loudness-measurement/SKILL.md`
- What happened: Every check goes through audio-measure.mjs on a file read by FFmpeg. For sound
  synthesised with Web Audio the direct source is an OfflineAudioContext render, and no skill,
  reference or script says how that buffer becomes a file or accepts raw samples.
- Did instead: measure and onsets were therefore not run in this build. From the builder's report:
  sample peaks were read from the rendered buffer inside the page.

### No skill: Web Audio in a browser (also `engine-web`)

**29. Nothing warns that a page is silent before a user gesture** (feel)

- File: none. No skill in `plugins/engine-web` or `plugins/game-audio` mentions Web Audio in a
  browser.
- What happened: No context before a user gesture, the audio clock beside the frame clock, an
  offline render (grep for AudioContext, gesture and autoplay finds nothing). impact-sound-layers
  points only to threejs-skills:threejs-audio. A page whose run starts on load is silent, and
  nothing warned of it.
- Did instead (from the builder's report): the audio context is made in the first key or pointer
  press of any kind while the layer sound is on, and the wind then starts at once if a run is in
  progress. The code is `src/audio.js`.

## studio-core

### `one-variable-iteration`

**30. No word on who files captures when the builder is not the record keeper** (visual)

- File: `plugins/studio-core/skills/one-variable-iteration/SKILL.md`
- What happened: It places before and after captures under game-records/frames/. In this build the
  lead writes game-records/ and the builder only returns three lines. The skill has no word on who
  files captures when the builder and the record keeper are different agents.
- Did instead: So my pairs sit in a scratch folder. Pairs were filed under `game-records/frames/`
  afterwards; the header of `game-records/iterations.md` says where each one comes from.

## What became of them

Decided and written on 2026-12-29, for the plugin versions named here: `hit-feel`, `engine-web` and
`render-pipeline` 0.3.0; `studio-core`, `game-audio`, `perf-budget`, `engine-godot`, `engine-unity`
and `engine-unreal` 0.2.1. Duskway itself was not changed: it keeps what its builders did instead.

| Finding | Outcome |
| --- | --- |
| 1 | `TimeScale` and `InputBuffer` have a `toJSON()` that shows their live state as plain data. |
| 2, 5, 6 | No new class. The two classes only compare the numbers they are handed, so a count of ticks works as well as milliseconds. The kit, `hitstop-and-time` and `input-through-freeze` now say so, and a kit test runs a freeze on ticks. |
| 3 | No new method. A press is kept while `consume` is told that the character cannot act, and a buffer that is given the count of game steps does not age in a freeze. Both are said and tested. |
| 4 | The row depends on the game's rule, in every skill that has it: the two named here, `melee-hit-test` and the Godot, Unity and Unreal hit skills. |
| 7, 8, 9 | Said in the three skills. |
| 10 | The template's import map has a `three/addons/` entry, and the version guard of `studio-core` watches it. The template's test names stay: `node --test` finds them, and `.test.mjs` is only this repository's habit. |
| 11 | `web-layer-switches` and `staged-scene-build` say what a switch puts back and in which order. The template stays one file. |
| 12 | Nothing to change: the entry confirms the skill. |
| 13 | Said where the server is named. |
| 14, 15 | `web-real-input-playtest` has a fallback for a tool that cannot hold a key and for a hidden pane, reported under its own heading. |
| 16, 18 | Said in `web-frame-capture`, and 16 in `draw-calls-and-instancing` too. |
| 17 | New `draw-count.mjs`, which counts at the WebGL context. |
| 19, 20, 21 | Rows and a short section in `web-layer-switches`. |
| 22, 23, 24, 25 | `follow-camera-readability` tests what the followed body covers, has the field of view as a fourth value and asks for a margin. |
| 26, 30 | `one-variable-iteration` says what a builder hands over when someone else keeps the records. |
| 27 | `finishing-pass` says how to set bloom when a lit surface is brighter than the emitter. |
| 28, 29 | New skill `engine-web:web-audio`, with a WAV encoder that `audio-measure.mjs` can read. The two `game-audio` skills point to it. |

## The second build, 2026-12-29

Four more findings, from adding characters, a world and sound. No plugin was changed for them.

| # | Plugin | What was missing or worked | What the build did |
| --- | --- | --- | --- |
| 31 | `engine-web` | No skill says how to animate a character so that hit stop, slow motion and a recording come out right | The pose is a pure function of the step count, and the mixer is set and never advanced (`src/cast/poses.js`) |
| 32 | `engine-web`, `perf-budget` | Nothing warns that a rigged model from a pack can be ten meshes. 33 of them would be over 600 draw calls with shadows | `tools/pack-assets.mjs` merges each into two meshes and drops the unused clips: 19 MB became 2.1 MB |
| 33 | `render-pipeline` | `staged-scene-build` has no step for characters or for a world with regions, so the six stages ended before the game looked finished | Two stages between surface and atmosphere, and one mood for each region |
| 34 | `asset-pipeline` | Worked as written: the licence was read before the download, one entry a file, and the checker passes | `game-records/asset-ledger.json` |

## The opening, 2026-12-31

The first use of the `cutscenes` plugin, by two builders who each made the same opening in a copy of the game. The one that
stayed is `cutscenes/opening.json` with `src/cutscene.js`. What they stumbled over was changed in the plugin the same day.

| # | What was missing or worked | Outcome |
| --- | --- | --- |
| 35 | "Drop the press" does not hold when the player presses five times: the later presses are new ones and reach the run | The skill asks for a skip key that does nothing in play. Here it is Enter, because Space is the swing |
| 36 | The way in and out assumed a game that is running. An opening stands before the run and has nothing to give back | Said: its `finish()` is the call that starts the game |
| 37 | The plan file had no field for where a figure walks | `from` and `to` in a cue |
| 38 | No word on frame shapes, and none on a flash of one frame, which no still shows | Both are in the step that looks at pictures. Drawing every frame once found entry 67 of `game-records/iterations.md` in the run itself |
| 39 | The check asked for a speaker when a narrator is the only voice, and the comparison printed whole objects | Both changed in `scene-check.mjs` |
| 40 | Worked as written: the state after every early exit against the watched one, the list of clip names read out of the model files, and the end of the scene on the play camera | `tests/cutscene.test.mjs`, `tests/menu.test.mjs` |
