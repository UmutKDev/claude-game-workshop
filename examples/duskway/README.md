# Duskway

An example game built with the method of this marketplace. The dead are walking again. A warden runs
by itself along an old road at dusk; the player steers across the road and swings the staff. The road
leads through an autumn wood, a graveyard and a ruined court to a gate, and the keeper stands before
it. One swing strikes one enemy once. The warden has three hearts: an enemy that gets through costs
one, and so do a bolt, an obstacle on the road and the road edge. With the last heart the run is lost.
It is won when the keeper has fallen to its fourth hit and the warden passes the gate: 540 m, 72
seconds without a stop, with a checkpoint at the start of each region and one before the keeper.

![The title screen: the warden before a closed gate in an autumn wood at dusk](../../docs/media/duskway/title.jpg)

The game is built in eight stages that can be switched on and off while it runs: 1 blockout, 2 light
and grounding, 3 surface, 4 characters and animation, 5 world, 6 atmosphere, 7 hit feel and sound,
8 finishing. A stage changes how the run looks and sounds, never what happens.

![The same moment at the eight stages, from a cone and boxes on a gray plane to the finished game](../../docs/media/duskway/stages.jpg)

It was built twice. The first build, on 2026-12-28, had six stages and ended in cones and boxes under
a good light. The owner's answer was that this is not a finished game. The second build, on
2026-12-29, added the characters, the world, two more kinds of enemy, checkpoints, the screens and
the music. The owner played that one and asked for more speed, better animation, smarter enemies and a
tidier menu, and a pass on the same day added them: a faster run, hearts, an archer, a mind for every
kind of enemy, three strikes, a cape that moves, dust and bones, a pause and settings.
[design/finished-game.md](design/finished-game.md) says what changed.

Nothing is installed and nothing is built: three.js 0.188.0 loads through the import map in
`index.html` from `cdn.jsdelivr.net`, so the page needs the network the first time it loads. The
characters, their animations and the pieces of the world come from three CC0 packs by
[Kay Lousberg](https://www.kaylousberg.com) (KayKit Adventurers, Skeletons and Halloween Bits), packed
from 19 MB to 2.8 MB by `tools/pack-assets.mjs`. The ground and road textures, the sky, the effects
and all sound and music are made in code.

## Serve

Any static file server works. A `file://` address does not load module scripts.

```bash
cd examples/duskway
python3 -m http.server 8770 --bind 127.0.0.1
```

Then open `http://localhost:8770/`. It needs a browser with WebGL 2.

A run that starts from the title begins with an opening of eight seconds: the shut gate behind the warden, a
husk that gets up from the road, the warden, and one line of text. Enter, and Enter again, skips it; Escape
pauses it. It plays at stages 5 to 8, where its cast is there, and never on a retry, in the demo or in a
recording.

## Play

| Key | Action |
| --- | --- |
| Space or J | swing the staff. A press a moment too early still counts |
| Left arrow or A, Right arrow or D | steer across the road while the key is held; the warden stays where it is let go |
| Escape or P | pause: go on, back to the last checkpoint, how to play, settings, leave |
| R | back to the last checkpoint, at any time |
| N | start again from the first region |
| M | sound off and on. Sound starts with the first key or pointer press |
| 1 to 8 | switch the stages on as 1 to n while the game runs |

In a menu the up and down arrows move, Enter chooses, the left and right arrows change a setting and
Escape goes back. The mouse does the same. Settings hold the sound switch, the levels of music and
effects, camera shake, less motion and picture quality, and stay in the browser between visits. The game
pauses when its tab is hidden or its window is no longer the one in use. Keys are matched by their position on the keyboard. A touch screen has buttons for steering
and for the swing.

| Enemy | What it does |
| --- | --- |
| Husk | gets up from the road or digs its way out of it, walks at the warden and leaps from 7 m. It cannot turn in the leap, so a step aside is an answer too |
| Stalker | runs, cuts in, and jumps to another line when the staff is swung too early to reach it. It does that once |
| Archer | stands still. A line on the road shows where its bolt will fly: thin while the aim follows the warden, wide once it is held. A bolt can be sidestepped or struck out of the air |
| The keeper | bars the whole road and takes four hits. Each throws it back, and it comes again on another line. In the last two exchanges it holds a shield, which comes down only when the warden is close |

## Switch stages and layers

The page opens at stage 8. `?stage=<n>` or the keys 1 to 8 switch the stages. One layer is switched
off alone with `?off=<ids>`, for example `?off=14` for the finished game without bloom. In the browser
console `window.__duskway.setStage(n)` and `window.__duskway.setLayer(id, on)` are the same switches,
and `window.__duskway.layers` lists every layer with its stage and whether it is on.

| Option | Effect |
| --- | --- |
| `?stage=<1 to 8>` | the stages switched on, as 1 to n. Default 8 |
| `?off=<layer ids>` | layers switched off alone, separated by commas: a number of the layer table in `design/art-bible.md`, `warden`, `foes`, `ground`, `scenery`, `lanterns`, `dust`, `bones`, `hit-stop`, or a sound layer (`sound`, `body`, `attack`, `tail`, `fall`, `ambience`, `music`, `steps`) |
| `?demo=1` | plays the scripted demo list in place of the swing and steer keys; the run starts on load |
| `?selftest=1` | plays the demo before the first frame and shows the counted events against the expected ones, with a digest of the event list |
| `?shake=0`, `?sound=0`, `?shadows=0` | camera shake, all sound, or the shadow map off |
| `?instancing=0` | the contact patches of stage 2 as separate meshes, to compare draw calls |
| `?capture=<width>x<height>` | fixes the canvas to that size at pixel ratio 1 and hides the screens and the touch buttons |
| `?record=<set>&post=<origin>` | record mode, see below |
| `?mask=1` | record mode: after each frame its mask, sent as the set `<set>-mask`: standing enemies white; the runner, sleepers and the fallen grey; the rest black. The script of `render-pipeline` reads one frame at a time: `frame-values.mjs <set>/0000.png --mask <set>-mask/0000.png` |
| `?fromStep=<s>`, `?frames=<n>`, `?every=<n>`, `?caption=<text>` | record mode: the first step shown, the number of frames sent, a frame every nth tick, a label drawn into each frame |

The browser's reduced-motion setting turns off the shake and every decorative camera move. A value an
option does not take changes nothing and is named in the browser console.

## Tests

```bash
cd examples/duskway
node --test
```

Node 18 or later. `npm run check` in the repository root runs the same files with the rest. They cover
the rules, the route and its fairness limits, checkpoints and retries, the poses each moment shows, the
camera shots, the layout of the world (nothing solid on the road, nothing tall in the camera's way),
the packed models, the sound on a fake audio context, the screens, the stage switches and the tools.
They are synthetic: a passing test says that the rules hold in node, and nothing about the picture or
the sound.

In the browser `window.__duskway.eventsDigest()` plays the demo once at each stage and returns the
digest of each event list. `same` must be true: a stage changes no rule.

## Record

Record mode does not depend on the display. It plays the demo in ticks of 1/60 s, draws each frame,
sends it to the capture server as a PNG and waits for the answer.

```bash
# 1. The step number of each capture point
node tools/capture-points.mjs

# 2. The capture server, in a terminal of its own. It listens on 127.0.0.1 only.
node tools/capture-server.mjs --out ~/duskway-frames --port 8766

# 3. Open the page. The title becomes "recorded <set> <frames>" when the set is done.
#    http://localhost:8770/?stage=8&record=p3-a&post=http://127.0.0.1:8766&fromStep=1025&frames=40&every=3

# 4. Record the same set again under another name and compare the two, byte for byte.
node tools/make-media.mjs compare ~/duskway-frames/p3-a ~/duskway-frames/p3-b
```

`tools/make-media.mjs` turns recorded sets into the files a README shows; run it with no argument for
its commands. All but `compare` and `report` need `ffmpeg` on PATH. The addresses and commands behind
the pictures here are in [docs/media/duskway/README.md](../../docs/media/duskway/README.md).

## Pack the models again

The repository holds the packed files in `assets/`, not the packs. To make them again, download the
packs at the commits that `game-records/asset-ledger.json` names, put their `Characters/gltf` and
`Assets/gltf` files into `adventurers/`, `skeletons/` and `halloween/` of one folder, and run:

```bash
node tools/pack-assets.mjs <that folder>
```

It keeps the clips and pieces in use and merges each character into two meshes: a body and its eyes.

## Files

| File | Role |
| --- | --- |
| `index.html` | the page, the import map, every screen and its style |
| `assets/` | the packed models: five characters, one file of clips for all of them, and the world |
| `src/route.js`, `src/state.js`, `src/run.js` | the road and its three regions; the rules in whole steps of 1/60 s; the one owner of the time scale, the freeze, the input buffer, checkpoints and restart. Pure |
| `src/demo.js`, `src/options.js`, `src/shot.js` | the demo list, the address options, and where the camera stands. Pure |
| `cutscenes/opening.json`, `src/cutscene.js` | the opening: its plan, with the shots, cues, sounds and the line as they play, and what the plan shows at a moment. Pure |
| `src/cast/poses.js` | which clip each character plays, from the step count alone: a pose stands still in a hit stop and is the same in every recording. Pure |
| `src/world/` | the ground, the surfaces, and where every piece of the world stands |
| `src/stages.js`, `src/stages/` | the eight stages, their switches, and the contract every layer keeps |
| `src/visual/` | palette, textures, the mood of each region, the sky, the finishing pass |
| `src/feel/` | the values of a hit, the trail of the staff, and the pool behind sparks, dust and bones |
| `src/audio.js`, `src/sound/` | the sound layers, the wind and the music, synthesised |
| `src/hud.js`, `src/menu.js`, `src/settings.js` | what a run shows, the stack of menus, and what a player has set |
| `src/input.js`, `src/scene.js`, `src/assets.js` | keys and buttons, renderer, model loader |
| `src/record.js`, `src/selftest.js`, `src/main.js` | record mode, the self-test, and the one animation loop |
| `tools/`, `tests/` | capture, media and packing tools; `node:test` files |

## Plans, records and findings

| Where | What |
| --- | --- |
| `design/finished-game.md` | the second build: what changed, the stages, the new rules and the level design by region |
| the other pages of `design/` | the plans of the first build, one for each role of `studio-team`, and `owner-answers.md`. Where they disagree with `finished-game.md`, that page is right |
| `game-records/` | `baseline.json`, `iterations.md` (entries 52 to 65 are the second build), the before and after frames, and `asset-ledger.json` with an entry for each file of `assets/` |
| [plugin-findings.md](plugin-findings.md) | what building the game showed about the plugins |

## What was verified, and what was not

Everything below is from one MacBook Pro (Apple M5 Max) and one Chromium-based browser pane, on
2026-12-29.

Run, with its result:

- Node 24.22.0: `node --test` in this folder, 331 pass and 0 fail. The demo wins at step 4320 with
  29 hits, 1 miss, 4 bolts struck away, 3 checkpoints and all three hearts.
- Browser: `eventsDigest()` gave the digest `1986168a` at stages 1 to 8.
- Looked at: captured frames of the demo run at stage 8 and of a dodge, a blow taken, a leap, a bolt, the
  shield and the last strike; the title, pause, settings, how to play, stages, a loss and the win at
  846x907, and most of them at 1280x720 and 390x844 too.
- Four independent reviews. The last one and the writers of the tests reported 25 different defects in the
  third pass. All were fixed, and each that a node test can reach has one.
- Fairness, by simulated players and not by people. Each sees the road 250 ms late and misses the right
  moment by some error. With 50 ms of error 71 of 80 win at the first try. With 83 ms the median is the
  second try, with 117 ms the third, and with 300 ms of delay and 167 ms of error the eighth. The keeper
  ends most of the lost runs. On 60 other seeds of the road the demo wins every time.
- The longest fight with the keeper, four hits and two blows taken in any order, ends 14 m before the gate.
- Cost at stage 8 with shadows, in a background page at 960x540: 152 draw calls at the median and 173
  at most, 444,000 triangles at the median, and 5.9 ms a frame at the median and 9.2 ms at the 95th
  percentile, one tick of the game plus drawing plus a read-back. That is a fast machine: it says nothing
  about a slow one.
- Loudness of rendered audio: the whole demo run at -24.9 LUFS with a true peak of -3.3 dBTP.
- Real key presses: the arrows, Enter and Escape went through every menu, changed a setting, paused a
  run, held it still and let it go on. A script moved the time on in between.

Added on 2026-12-31 with the opening, on the same machine in a headless Chromium at 1280x720:

- Node 24.22.0: `node --test` in this folder, 349 pass and 0 fail. `eventsDigest()` is still `1986168a` at every stage.
- The opening left with real key presses on its first tick, on a cut, during the line, on its last tick, with
  five presses, with keys held, from the pause, with the tab hidden and after a reload: the first step of the
  run is the same as after watching it, in 931 values.
- What `src/main.js` and `src/scene.js` do with the opening has no test in node: the tests stand on a copy of that wiring.
  It was tried in the browser only, with 19 trials by real key presses.
- Looked at: stills of every shot and of both sides of every cut, also at 390x844 and 1024x768 and with less motion.

Not run:

- Nobody has watched the opening with sound, and nobody has approved its order and timing.
- No person has reported playing it from start to gate in real time, so difficulty, timing and the
  feel of the controls are unjudged by people.
- Nobody has judged the sound and the music by ear.
- Frame times in a visible window since the last pass (before it: 75 frames a second, the display's rate,
  for 20 seconds), other browsers, phones, slower machines, a screen reader, and Node 18 to 22 outside
  continuous integration.
