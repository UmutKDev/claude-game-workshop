# Duskway

An example game built with the method of this marketplace. A warden runs by itself along a winding
road at dusk and carries a staff. The player steers across the road and swings the staff. One swing
strikes one enemy once. A husk or the keeper that touches the runner ends the run, and so do a
stone block and the road edge; a block cannot be struck. The run is won when the keeper has fallen
to its third hit and the runner passes the gate. One route, fixed by a seed, about 45 seconds long.

The game is built in six stages that can be switched on and off: 1 blockout, 2 light and grounding,
3 surface, 4 atmosphere, 5 hit feel and sound, 6 finishing. A stage changes how the run looks and
sounds, never what happens.

![The same frame of the run at the six stages, from the gray blockout to the finished dusk scene](../../docs/media/duskway/stages.jpg)

State of this folder: all six stages are built. Every milestone of `design/production-plan.md` has
code or files, and that plan counts none as done: no run was won with real keys in real time, nobody
listened to the sound and no frame time was measured. The gray blockout plays from start to fail to
retry with all the rules: steering, four stone blocks, the road edge, husks on three lines and a
swing that covers the runner's own line. Stages 2 to 6 add the dusk sky with one key light and one
shadow, colours and canvas textures, fog with far ridges, lantern posts and dust, the hit feel with
synthesised sound, and bloom, grade and vignette. The scripted demo steers round every block and
wins, it raises the same events at the same steps at every stage, and record mode sends repeatable
frames. What was run and what was not is in the [last section](#what-was-verified-and-what-was-not).

Nothing is installed and nothing is built: three.js 0.188.0 loads through the import map in
`index.html` from `cdn.jsdelivr.net`, so the page needs the network the first time it loads. No
asset comes from outside the project: the geometry is primitives and a few strips built in code, the textures are drawn on a canvas
in code and the sound is synthesised with the Web Audio API.

## Serve

Any static file server works. A `file://` address does not load module scripts.

```bash
cd examples/duskway
python3 -m http.server 8770 --bind 127.0.0.1
```

Then open `http://localhost:8770/`. Use `localhost` or `127.0.0.1`: with the command above the page
answers on no other address, and the capture server takes frames only from a page on this machine.

## Play

| Key | Action |
| --- | --- |
| Enter or R | start the first run; retry at any time, at once |
| Space or J | swing the staff |
| Left arrow or A, Right arrow or D | steer across the road while the key is held; the runner stays where it is let go |
| 1 to 6 | switch the stages on as 1 to n while the game runs |
| M | sound off and on. Sound belongs to stage 5 and starts with the first key or pointer press |

Keys are matched by their position on the keyboard, so they stay in place on a layout that moves
the letters. The four touch buttons steer left and right, start or retry, and swing. A plate names
what ended the run: a husk, the keeper, a stone block or the road edge. One press of Enter or R
starts the same road again. A husk on another line can be let by; the keeper bars the whole road
and can be struck only from near the middle of it.

## Switch stages and layers

The page opens at stage 6. The keys 1 to 6 switch the stages on as 1 to n while the game runs, and
the label in the top left corner names the stage, for example `6 finishing`. `?stage=<n>` does the
same on load. One layer is switched off alone with `?off=<ids>`, for example `?stage=6&off=14` for
the finished game without bloom. In the browser console `window.__duskway.setStage(n)` and
`window.__duskway.setLayer(id, on)` are the same switches, and `window.__duskway.layers` lists every
layer with its stage and whether it is on.

| Option | Effect |
| --- | --- |
| `?stage=<1 to 6>` | the stages switched on, as 1 to n. Default 6 |
| `?off=<layer ids>` | layers switched off alone, separated by commas: a row number of the layer table in `design/art-bible.md` (`2` to `16`), `hit-stop`, or a sound layer (`sound`, `body`, `attack`, `tail`, `fall`, `ambience`) |
| `?demo=1` | plays the scripted demo list in place of the swing and steer keys; the run starts on load |
| `?selftest=1` | plays the demo before the first frame and shows the counted events against the expected ones, with a digest of the event list |
| `?shake=0` | camera shake off. Without it the browser's reduced-motion setting decides |
| `?sound=0` | all sound off |
| `?shadows=0`, `?instancing=0` | plain flags for the stage that owns that layer: the shadow of stage 2, and the repeated pieces of stages 2 and 4 as one mesh each |
| `?capture=<width>x<height>` | fixes the canvas to that size at pixel ratio 1 and hides the plates, the stage label and the touch buttons |
| `?record=<set>&post=<origin>` | record mode, see below |
| `?fromStep=<s>`, `?frames=<n>`, `?every=<n>`, `?caption=<text>` | record mode: the first step shown, the number of frames sent, a frame every nth tick, a label drawn into each frame |

A value an option does not take changes nothing and is named in the browser console.

## Tests

```bash
cd examples/duskway
node --test
```

Node 18 or later. `npm test` in the repository root runs the same files with the rest of the
repository, and `npm run check` runs that as its last step. The tests cover the rules of
`design/gdd.md`, the route of `design/levels.md` with its lines and blocks, the purity of the five
pure modules, the freeze, the restart, the demo list and its steer holds, the four fails on purpose,
the stage switches, the record loop, the key map and the three tools. For stages 2 to 6 they cover
the pure helpers (palette, texture pixels, placement), the stage 5 layers on a real run and the
sound on a fake audio context. They are synthetic: a passing test says that the rules hold in node.
It says nothing about a key, the page, the picture or the sound.

In the browser, `?selftest=1` plays the demo on the page's own run with every switched-on stage
subscribed. Its digest names the event list by step, so `?selftest=1&stage=1` and
`?selftest=1&stage=6` must show the same digest. That is also synthetic, not a playtest.

`window.__duskway` gives the run record, a fresh record to compare it with, the record as the last
restart left it (`recordAtStart`), the event log and the press log by run and step, the layers, the
follow camera's constants (`camera`), and `setStage` and `setLayer`. `eventsDigest()` is the stage
parity check for whoever builds a stage: it plays the demo list on the page's run once at each stage
from 1 to 6 and returns the digest of each event list by step, with `same` true when they are
equal. `advance(seconds)` runs one tick, for a check in a page whose animation frames the browser
holds back. Neither of the two is a playtest.

## Record

Record mode does not depend on the display. It plays the demo in ticks of 1/60 s, draws each frame,
sends it to the capture server as a PNG and waits for the answer. A frame is addressed by step,
because a hit stop adds frames that run no step.

```bash
# 1. The step number of each capture point P1 to P8 of design/levels.md
node tools/capture-points.mjs

# 2. The capture server, in a terminal of its own. It listens on 127.0.0.1 only.
node tools/capture-server.mjs --out ~/duskway-frames --port 8766

# 3. Open the page. The title becomes "recorded <set> <frames>" when the set is done.
#    1487 is P2 on the route as shipped: take the number from step 1.
#    http://localhost:8770/?stage=1&record=p2-a&post=http://127.0.0.1:8766&fromStep=1487&frames=40&every=3

# 4. Record the same set again under another name and compare the two, byte for byte.
node tools/make-media.mjs compare ~/duskway-frames/p2-a ~/duskway-frames/p2-b
```

Without `?capture=` a recording is 1280x720. Without `?frames=` it ends with the first frame that
shows the ended run. Keep recorded sets outside the project: they are working material, not records.

## Make media

`tools/make-media.mjs` turns recorded sets into the files a README shows. Every command but
`compare` and `report` needs `ffmpeg` on PATH. A label in a picture is drawn by the game, with
`?caption=`, not by ffmpeg.

| Command | Makes |
| --- | --- |
| `gif <framesDir> <out.gif>` | an animation of one set |
| `hold <out.gif> <png>...` | an animation that holds each still for a time |
| `side <leftDir> <rightDir> <out.gif>` | two sets side by side |
| `sheet <out.jpg> <png>...` | stills as one sheet |
| `still <in.png> <out.png>` | one resized still |
| `report <file>...` | the size of each file and the total, and exit code 1 over 2.5 MB a file or 8 MB in all |
| `compare <framesDirA> <framesDirB>` | whether two recordings of one set are the same files |

Run with no argument, it prints the options of each command. The four files under
`docs/media/duskway/` of the repository were made this way; the addresses that were recorded and
the commands that remake them are in [docs/media/duskway/README.md](../../docs/media/duskway/README.md).

## Files

| File | Role |
| --- | --- |
| `index.html` | the page, the import map, the plates and the touch buttons |
| `src/options.js` | the address options, as one checked object. Pure |
| `src/route.js` | the centre line, the placement list and the seed. Pure |
| `src/state.js` | the rules and `tuning`, in whole steps of 1/60 s. Pure |
| `src/run.js` | the one owner of the time scale, the freeze, the input buffer and restart. Pure |
| `src/demo.js` | the demo press list, derived from the route. Pure |
| `src/input.js` | keys by position, touch buttons and the demo list into presses |
| `src/scene.js` | renderer, follow camera, the world position of a distance and an offset |
| `src/stages.js` | the six stages, their switches, and the contract every layer keeps |
| `src/stages/1-blockout.js` to `6-finishing.js` | one stage each, as a list of layers |
| `src/visual/palette.js` | the colours of the art bible and the lightness the value ladder is read by |
| `src/visual/textures.js` | the textures of stages 2 to 4, drawn in code from a seed |
| `src/visual/placement.js` | where the contact patches, the lantern posts, the ridges and the dust stand |
| `src/visual/kit.js` | what the layers of stages 2, 3, 4 and 6 share: a layer that draws, changes that are put back, repeated pieces as one instanced mesh |
| `src/visual/finish.js` | the one composer of stage 6: render pass, bloom, grade and vignette, output pass |
| `src/feel/values.js` | the stage 5 values to try: hit stop, slow motion, flash, arc, sparks, shake |
| `src/feel/arc.js`, `src/feel/sparks.js` | the staff arc and the sparks as fixed pools of numbers |
| `src/audio.js` | the sound layers of stage 5, synthesised |
| `src/hud.js` | the start, fail and win plates, the stage label |
| `src/record.js` | record mode |
| `src/selftest.js` | the check behind `?selftest=1` |
| `src/main.js` | builds the modules and owns the one animation loop |
| `tools/` | `capture-server.mjs`, `capture-points.mjs`, `make-media.mjs` |
| `tests/` | `node:test` files for all of the above that node can run |

The pure modules import no three.js and touch no DOM, no clock and no `Math.random`;
`tests/purity.test.mjs` reads their source to check it.

## Plans, records and findings

| Where | What |
| --- | --- |
| `design/vision.md`, `gdd.md`, `tdd.md`, `art-bible.md`, `audio-direction.md`, `levels.md`, `ux.md`, `test-plan.md`, `production-plan.md` | the nine design documents, one for each role of `studio-team` that this game needs. They are plans. The game has no story beyond one line, so there is no `narrative.md` |
| `design/owner-answers.md` | the owner's answers to the questions the documents left open, given on 2026-12-28 by the lead of the build for the owner. It is not a role document |
| `game-records/baseline.json` | the fixed test conditions: seed 7341, the follow camera, 1280x720, the capture points, the device. The refresh rate and the frame time are null, because nobody measured them |
| `game-records/iterations.md` | 51 entries, one for each change: Change, Player should notice, Check, Result, Decision. 46 are kept and 5 reverted |
| `game-records/frames/` | 25 before and after pairs, for the stage steps and for the drawn layers. The header of `iterations.md` says where each comes from |
| `game-records/asset-ledger.json` | an empty list: no asset comes from outside the project |
| [plugin-findings.md](plugin-findings.md) | 30 findings about the plugins that building this game produced, and what was changed in the plugins afterwards |
| `docs/media/duskway/` of the repository | the stills and clips the READMEs show |

There is no `game-records/perf-log.jsonl`: no frame time was measured.

## What was verified, and what was not

Everything below is from one macOS laptop and one Chromium-based browser pane, on 2026-12-28 and
2026-12-29. "Synthetic" means the scripted demo, the self-test, a node test, a fake or offline audio
context, or ticks driven by a script.

Run, with its result:

- Synthetic, node (Node 24.22.0, 2026-12-29): `node --test` in this folder, 155 pass and 0 fail.
  The demo's event list has the digest `47de70a9` in node.
- Synthetic, browser: the demo wins at step 2700 with 13 swings, 1 miss and 12 hits.
  `?selftest=1` and `eventsDigest()` gave the digest `47de70a9` at stages 1 to 6; `eventsDigest()`
  gave it again on 2026-12-29, after the last code change.
- Synthetic, record mode: sets recorded twice gave the same files byte for byte, at stages 1, 4, 5
  and 6. On 2026-12-29, after the last code change, the nine sets behind the README media (264
  frames, stages 1 to 6) were recorded again and equalled the first ones. Switching from stage 6 down to 1 in the middle of a recording gave, from the switch on,
  the frames of a fresh stage 1 recording.
- Real key events, sent through the pane's key action: Enter and R start and retry, and the record
  after a retry equals a fresh one; a swing that hits; a fail on a husk; the stage keys 1 to 6; M. With a script driving the ticks between and during the key events: steering, and the fails on
  a stone block and on the road edge. The builders and the lead report no console error on their
  loads.
- Looked at, by the lead: the comparison frame (step 1487) at all six stages. Both kerbs and the
  next husks stay readable at every stage. A lantern post stands in the lower right corner of that
  frame from stage 4 on.
- Read afterwards by three agents of the plugins: `hit-feel:hit-contract-auditor`,
  `studio-core:evidence-auditor` and `render-pipeline:frame-reviewer`. What they found is in the
  sentences of `game-records/iterations.md` that start with "Audit", and in its entry 50.

Not run:

- A real loss of window focus during a recording. The fix for it (entry 51 of
  `game-records/iterations.md`) is covered by node tests with hand-made events.
- No person played the game, and no run was played through with real keys in real time. The pane's
  key action cannot hold a key and cannot be timed against the run, and the pane held animation
  frames back for most of the build.
- Nobody won a run with real keys in real time. One run was won with real key events while a script
  drove the ticks (entry 14 of `game-records/iterations.md`); that is not a playtest.
- Nobody listened to the sound. Every level is a start value set from sample peaks of offline
  renders; no loudness was measured, and whether the contact sound lands on the contact frame for a
  listener is unknown.
- No frame time was measured. Draw calls are the only cost figures, and the totals for stage 6 were
  counted before stage 5 was finished and not counted again.
- The touch buttons, a held key, a real window resize and the browser's
  reduced-motion setting were not exercised in a browser. Node tests with hand-made events cover
  the wiring of the buttons and the keys, and nothing more.
- Other browsers, other machines, and Node 18 and 20.
- Difficulty: whether a first-time player reaches the gate within about five tries.
