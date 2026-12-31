# Duskway: iterations

One entry for each change, in the format of `studio-core:one-variable-iteration`, numbered in the
order the four builders worked: core-1 (01 to 10), core-2 (11 to 26), visual (27 to 37) and feel (38
to 49). The visual and the feel builder worked at the same time, so the stage 6 entries (35 to 37)
have lower numbers than the stage 5 entries (38 to 49). Entry 50 is the one change to the code that
the audit of 2026-12-29 made. Entry 51 is the one change to the page's behaviour that the code review
after it made. That review also corrected two comments under src/ and added limits to
tools/capture-server.mjs and tools/make-media.mjs, which change no frame and have no entry.

- Change, Player should notice and Check are the builder's own lines, as reported on 2026-12-28. A
  Check line says what the builder set out to compare. Result says what was observed, and the two
  can differ. Five Check lines of the feel builder (entries 38, 44, 45, 46 and 48) name clips with
  one layer off that the builder did not record; the audit recorded them, and each Result says what
  they show.
- Result was written on 2026-12-29 by the record keeper, from that builder's report and from the
  lead's notes of 2026-12-28. The record keeper observed nothing itself except where a line says
  "record keeper". A sentence that starts with "Audit" was added later on 2026-12-29, after three
  agents of the plugins had read the game and its reports: hit-feel:hit-contract-auditor,
  studio-core:evidence-auditor and render-pipeline:frame-reviewer. What such a sentence reports was
  run for it on the game as entry 50 leaves it: node tests, the builders' scratch scripts, and
  record mode in the same browser pane on the same machine, which is synthetic, with frames compared
  byte for byte by `tools/make-media.mjs compare`. The audit's recorded sets lie in a scratch
  folder, as the builders' do; what it filed is under `frames/`.
- "Synthetic" means the scripted demo, the self-test, a node test, a fake or offline audio context,
  or ticks driven by a script. "Real keys" means key events sent to the page through the browser
  pane's key action. That action cannot hold a key down, and the pane held animation frames back for
  most of the build, so no run was played through with real keys in real time: the real-key runs of
  entry 01 ran at the page's own pace, and none of them reached the gate. No person played the game
  and nobody listened to it.
- The test conditions are in `baseline.json`. Everything was run on that one machine.
- `frames/` holds one before and after pair for each of the five stage steps, under the number of
  that stage's first entry: 27, 30, 32, 38 and 35. They are the lead's recordings of capture point
  P2 (step 1487) at 1280x720, scaled to 640 wide. A frame with `stage` in its name holds a whole
  stage step, not one layer. The audit added, from its own recordings at 1280x720: one pair for each
  drawn layer alone (`NN-layer-<row>-...`, entries 27 to 38, 44 and 45), the stage steps 2, 4 and 6
  again on P3 (step 1063), where two stone blocks stand in the frame, one pair at step 1480, seven
  steps before the hit of P2, where husk 11 stands before the runner with its mark still lit, and
  for entries 29 and 34 a crop at the recorded size for what 640 wide cannot show. A full frame is
  640 wide; the 1280x720 recordings are not filed, for their size. The six stage frames of the
  audit's run are the same files as the lead's, byte for byte, and its single-layer frames of stages
  2, 3, 4 and 6 are the same files as the ones the visual builder looked at on 2026-12-28.
- No frame time was measured, so there is no `perf-log.jsonl`. Draw calls are the only cost figures.

## 01 · 2026-12-28 · the playable loop: swing, touch, gate, restart
- Change: The rules of the slice in state.js and run.js: auto-run, one swing (windup 3, active 7,
  recovery 24 steps), one hit per swing on the nearest live enemy in reach, knockback of the keeper,
  touch ends the run, gate wins, restart replaces the run record.
- Player should notice: The staff answers a press; a husk in reach falls; a husk that reaches the
  runner ends the run; R or Enter starts the same road again at once.
- Check: node: 16 state and 13 run tests pass. Real keys at ?stage=1: Enter started, Space at step
  229 hit husk-1 at step 232, no input lost to husk-1 at step 247, and recordAtStart equalled a
  fresh record after each of four retries.
- Result: Synthetic, node (Node 24.22.0): `node --test` in the game folder gave 95 pass and 0 fail
  at the end of this builder's work, 16 of them in the state file and 13 in the run file. Real keys
  (builder, `?stage=1`): Enter raised run-started; Space 3.8 s later was logged at step 229 and gave
  swing-started 229 and a hit on husk-1 at step 232; with no further input the run failed, cause
  husk, by husk-2 at step 433; after R and no input at all it failed by husk-1 at step 247;
  `recordAtStart` equalled a fresh record as JSON after each of four retries (five runs, no reload).
  Lead, real keys, on the finished game: Enter started run 1 and R started run 2, each logged as a
  restart press. Not run by this builder: a win with real keys, which is milestone 1's "done when"
  (entry 14 has the one run won with real key events, on ticks driven by a script); a held key; a
  tab hidden for 5 s; the touch buttons.
- Decision: keep

## 02 · 2026-12-28 · the input buffer of 9 steps
- Change: One held swing press with a window of 9 steps, owned by run.js; a later press replaces it;
  a restart drops it.
- Player should notice: A press that is slightly early is not lost; a press from the last run never
  fires in the next.
- Check: node: a press 9 steps before a swing can start is taken, one step earlier is not; two
  presses in one tick give one swing. Real keys: Space then R at once left run 2 with no swing until
  a new Space.
- Result: Synthetic, node: the run tests pass (13 in the run file, within 95 pass and 0 fail). Real
  keys (builder): Space then R with no gap, and the buffered press did not fire in the new run. Not
  run with real input: key repeat and a key held across a restart, because the pane's key action
  sends a press and a release only; node tests with hand-made event objects cover them.
- Decision: keep

## 03 · 2026-12-28 · the route for seed 7341
- Change: route.js: the centre line with four bends of 0.4 to 0.7 rad, 18 husks in nine slots each
  shifted by at most 2 m, the keeper 24 m before the gate at 270 m.
- Player should notice: The same winding road and the same husks on every run.
- Check: node: 7 route tests, including 200 seeds that keep the 6 m gap and the beat order. Husk
  distances: 29.7 51.4 72.4 91.3 101.3 118.5 126.5 134.5 154.9 160.9 176 183 190 197 214.6 220.6
  226.6 237.4.
- Result: Synthetic, node: the 7 route tests pass (within 95 pass and 0 fail). Nothing in the
  browser checks this entry by itself. Record keeper, 2026-12-29: `createRoute()` of the finished
  game gives the same 18 husk distances; entry 16 later put the husks on three lines and added four
  blocks without moving a husk. The bend range and the rounding of a shift to 0.1 m are the
  builder's choices: no design document gives them.
- Decision: keep

## 04 · 2026-12-28 · stage 1, layer 1: the gray blockout
- Change: Stage 1, row 1 of the art bible: gray volumes on the value ladder under a flat fill and
  one white light with no shadow; raised road strip, dashed kerbs, runner cone and staff pose, husks
  and keeper with marks, fallen pose, gate.
- Player should notice: Whether road, kerb, enemy, mark and gate can be read at running speed, with
  no colour and no effect.
- Check: Browser frame at P2 (step 1487, 1280x720): both kerbs through bends 3 and 4, husks 12 to 14
  with a mark each inside 24 m, fallen husk 11, keeper as a T under the gate. Judged by me; no pixel
  measured.
- Result: Synthetic (record mode, the demo's input): the builder recorded P2 at stage 1 and
  describes it: a flat light gray sky, a dark verge, the mid-gray raised road through bends 3 and 4
  with pale dashed kerbs on both edges, the runner as a pale cone with the staff ahead, husk 11
  fallen with its mark out, husks 12, 13 and 14 upright with one white mark each inside the 24 m
  read zone, and the keeper as a T with marks under the gate. 69 draw calls at stage 1. Lead, on the
  finished game, after entries 11 to 25 changed the road width, the lines and the camera: stage 1 at
  P2 shows gray volumes, kerbs, husks with one mark each and the gate; road edge and targets read.
  Judged on stills by the builder and by the lead; no pixel was measured for this entry. Not run:
  the exit of the blockout layer, which has no switch; a window resize in live play.
- Decision: keep

## 05 · 2026-12-28 · the staff extended at the first active step
- Change: The staff pose reaches full extension in the first step of the active window (it did so
  two steps later).
- Player should notice: At the moment of a hit the staff points at what it strikes.
- Check: P2 frame before (staff still drawn back at the hit step) and after (staff extended ahead of
  the runner), same step and camera.
- Result: Synthetic (record mode): the builder's P2 frame after the change shows the staff at full
  extension ahead of the runner in the step of the hit. The frame from before the change is
  described in the Check line only, and neither frame is filed. The lead's notes do not speak of the
  staff pose at stage 1.
- Decision: keep

## 06 · 2026-12-28 · follow distance 8 to 11
- Change: FOLLOW_DISTANCE 8 to 11, nothing else, on capture point P2.
- Player should notice: More road in view near the runner, at the price of a smaller runner.
- Check: Two recorded frames of step 1487 (sets cam-d8 and cam-d11). At 11 the husk in reach is
  almost fully hidden behind the runner and the husks ahead are slightly smaller; at 8 its upper
  half and mark show above the runner's head.
- Result: Synthetic (record mode): the two frames were recorded and looked at by the builder, with
  the finding in the Check line; as a control, `make-media.mjs compare` on the two printed "1 of 1
  frames differ: 0000.png" and exited 1. Reverted because at 11 m the runner hides the husk in
  reach; FOLLOW_DISTANCE went back to 8. Height, look-ahead and field of view were not compared at
  this point: entries 19 to 24.
- Decision: revert

## 07 · 2026-12-28 · the demo list derived by rule
- Change: demo.js derives the press list from the route: one press at step 60, then one for each hit
  point, in the step after the enemy first stands in reach.
- Player should notice: With ?demo=1 the run plays itself and reaches the gate.
- Check: node: 22 swing-started, 1 swing-missed, 21 hit, run-won at step 2700. Browser:
  ?demo=1&stage=1 reached run-won at step 2700; ?selftest=1 gave digest a2dc5e58 at stage 1 and
  stage 6.
- Result: Synthetic, node: the list won with 22 swing-started, 1 swing-missed, 21 hit (18 husks,
  then the keeper with hpLeft 2, 1 and 0), 0 run-failed and run-won last at step 2700; digest
  a2dc5e58. Synthetic, browser: `?demo=1&stage=1` reached run-won at step 2700 with keeper hits at
  steps 2434, 2497 and 2559 and showed the win plate; `?selftest=1` at stage 1 and at stage 6 gave
  ok true, 2700 steps in 2700 ticks and digest a2dc5e58, equal to node's. These are the counts of
  milestone 1. Entry 17 replaced the list, and the finished game gives 13, 1 and 12 with digest
  47de70a9. Not run by this builder: a win with real keys (entry 14).
- Decision: keep

## 08 · 2026-12-28 · record mode
- Change: record.js: an async loop of 1/60 s ticks that draws, posts a PNG and waits; ?fromStep,
  ?frames, ?every, ?caption; title "recorded <set> <frames>"; make-media.mjs compare.
- Player should notice: Nothing in play. The same set recorded twice is the same files.
- Check: Sets rep-a and rep-b (40 frames from step 1470, every third tick, captioned):
  `make-media.mjs compare` printed "identical: 40 frames" and exited 0.
- Result: Synthetic (record mode at stage 1, capture server on port 8791): both loads ended with the
  title "recorded <set> 40", and `node tools/make-media.mjs compare` on the two sets printed
  "identical: 40 frames" and exited 0. Lead, on the finished game: each record load ended with the
  title `recorded <set> <frames>` and no console error. Shown on this machine and in this browser
  pane only, and at this point for one 40-frame set at stage 1. Sets recorded twice by the later
  builders were also identical: 48 frames at stage 1 (entry 17), P2 at stages 4 and 6 and a 30-frame
  clip at stage 4 (entries 34 and 35), 40 frames at stage 5 (entry 45). Audit, 2026-12-29: the sets
  of 48 frames at stage 1, 30 frames at stage 4 and 40 frames at stage 5 were each recorded twice
  again, and `compare` printed "identical" and exited 0 for each pair; P2 recorded at stages 1 to 6
  gave the same six files as the lead's recording of 2026-12-28.
- Decision: keep

## 09 · 2026-12-28 · stage and layer switches
- Change: stages.js: six stages as 1 to n, 23 layer ids, ?stage, ?off, keys 1 to 6, M for the sound
  layer; stages 2 to 6 and audio.js declare their layers and do nothing.
- Player should notice: The stage label changes; the picture does not yet.
- Check: node: 5 stage tests pass. Browser: keys 6 and 2 switched stage and label with ?off=3 kept
  off; ?stage=6 showed 23 layers entered and the stage 1 picture, with no console message.
- Result: Synthetic, node: the stage tests pass (in the view file; 95 pass and 0 fail in all).
  Synthetic, browser: `?stage=1` and `?stage=6` loaded with no console message; stage 6 entered all
  23 layers and showed the label "6 finishing" and, with the later stages still empty, the stage 1
  picture (69 draw calls in both); `?off=3,nope` logged the intended warning for "nope" and kept
  layer 3 off. Real keys (builder): 6 and 2 switched the stage and the label; M switched the options
  line to "M: sound off" and back. Lead, real keys, on the finished game: 3 switched the running
  game to stage 3 and 6 to stage 6, where the label read "6 finishing"; no console error. The byte
  check of the way down from stage 6 to stage 1 is in entry 27.
- Decision: keep

## 10 · 2026-12-28 · the HUD plates
- Change: hud.js: start, fail and win plates of design/ux.md, the stage label and the options line,
  as DOM text hidden under ?capture=.
- Player should notice: The page says which keys act, what ended the run and how to run again.
- Check: Browser: start plate on load, "A husk reached you" after a loss, "The keeper fell. You are
  through the gate." after the demo's win, no plate after a restart, no plate in a recorded frame.
- Result: Real keys (builder): Enter cleared the start plate; a run lost with no input showed "A
  husk reached you / Enter or R: run again". Synthetic: the win plate showed when `?demo=1&stage=1`
  reached run-won; the recorded P2 frame has no plate and no label. Later, in entries 12 and 13, the
  plates "You left the road" and "You ran into a stone block" showed. Record keeper: the lead's six
  P2 frames carry no plate and no label. Not run: a unit test of the HUD, left out on purpose by the
  builder.
- Decision: keep

## 11 · 2026-12-28 · steering
- Change: state.js: a held steer value of -1 or 1 moves the runner's offset by steerSpeed / 60 (0.05
  m) a step; no acceleration, no return to the centre, no buffer.
- Player should notice: The runner slides across the road while A, D or an arrow is held and stays
  where the key is let go.
- Check: node: steering tests in tests/state.test.mjs and tests/run.test.mjs pass. Browser, real key
  events with script-driven ticks: D 10 steps gave offset 0.5, A 20 steps -0.5, ArrowRight 10 steps
  0, ArrowLeft 10 steps -0.5. Not run: a person holding a key in real time.
- Result: Synthetic, node: 116 pass and 0 fail in the game folder at the end of this builder's work.
  Real key events with script-driven ticks (builder, `?stage=1`): D for 10 steps gave offset 0.5,
  with the press log showing steer 1 and 0 by KeyD, and 5 steps later still 0.5; A for 20 steps gave
  -0.5; ArrowRight for 10 gave 0; ArrowLeft for 10 gave -0.5. The key events, the page's listeners
  and the rules were the real path; time was not: the pane's key action delivers keydown and keyup
  in the same millisecond and the pane held animation frames back, so a script ran the ticks through
  `window.__duskway.advance` inside each keydown. Not run: a key held in real time by a person;
  steering by the lead.
- Decision: keep

## 12 · 2026-12-28 · the road edge
- Change: state.js: the run ends with cause edge and an empty byId in the first step in which the
  runner's middle is more than roadWidth / 2 (3.0 m) from the centre line.
- Player should notice: The run ends as the runner's middle crosses the kerb, and the plate says
  'You left the road'.
- Check: node: edge at step 61 of a hold from the centre, on both sides, not before. Browser, real
  ArrowRight: run-failed cause edge, byId '', offset 3.05, plate shown.
- Result: Synthetic, node: the tests pass (116 pass and 0 fail), and a scratch mutation run caught a
  broken road edge, an edge one step early and an edge tested before a block. Audit, 2026-12-29:
  that scratch script copies the game folder, breaks one rule in the copy and counts the tests that
  then fail; run again on the finished game it printed "19 of 19 mutants caught", the broken rules
  named in entries 12 to 17 and 26 among them. The script and its output are scratch files outside
  the project. Real key events with script-driven ticks (builder): ArrowRight held on ended run 1
  with run-failed, cause edge, byId '', at step 182 with offset 3.05 and the plate "You left the
  road". From the centre line the run ends in step 61; at step 60 the offset is exactly 3.0. Not
  run: in real time by a person; by the lead.
- Decision: keep

## 13 · 2026-12-28 · stone blocks
- Change: state.js: a block ends the run with cause block and its id when the runner is within
  blockDepth / 2 + runnerHalfWidth along the road and blockWidth / 2 + runnerHalfWidth across it;
  the hit test never looks at a block.
- Player should notice: Pale stone on the road has to be steered round, and the staff does nothing
  to it.
- Check: node: block on the line ends the run, 28 steps of steering clear it and 27 do not, a swing
  at it raises swing-missed and no hit, a husk beyond a block is still struck. Browser, real Space
  at block 1: swing-started 673, swing-missed 682, run-failed block block-1 at 692.
- Result: Synthetic, node: the tests pass, and the mutation run caught a broken block touch, block
  offset and inclusive clear. Real key events with script-driven ticks (builder, run 2): Space with
  block 1 at a gap of 2.8 m and no husk in reach gave swing-started 673, swing-missed 682 and no
  hit, then run-failed, cause block, byId block-1, at step 692 with the plate "You ran into a stone
  block". Run 3 also ended on block 4, at step 1412, through a fault of the builder's key sequence
  and not of a rule. Not run: in real time by a person; by the lead.
- Decision: keep

## 14 · 2026-12-28 · enemy offsets and the width of a touch
- Change: state.js: a husk touches only within touchHalfWidth (0.8 m) of the runner's offset and
  touchDistance along the road, in front or behind; the keeper's touch takes no account of offset.
  keeperTouchEndsRun is gone.
- Player should notice: A husk on another line goes by; one on the runner's line must be struck; the
  keeper cannot be passed.
- Check: node: a husk on an outer line passes, touches a runner steered to within 0.8 m, does not
  touch once it is behind; runner at the kerb with the keeper standing: cause keeper. Browser: in
  the real-key win run nine husks went by with no touch.
- Result: Synthetic, node: the tests pass, and the mutation run caught a broken husk touch offset, a
  touch reaching behind and a broken keeper line. Real key events with script-driven ticks (builder,
  run 4): the run was won with 13 swing-started, 1 swing-missed, 12 hit and 0 run-failed, so the
  nine husks that were not struck went by with no touch. This is the only run won with real key
  events, and a script drove its ticks: nobody won a run in real time. Not run: the keeper's touch
  with real keys.
- Decision: keep

## 15 · 2026-12-28 · the width of the swing
- Change: state.js: the hit test counts a live enemy only within swingHalfWidth (1.2 m) of the
  runner's offset, the keeper included; at the same gap the lower id is struck.
- Player should notice: The staff covers the runner's own line and a little to each side; the keeper
  is met near the middle of the road.
- Check: node: swing-missed at a husk on another line, hit once within 1.2 m, of two in reach the
  one inside the width, keeper missed from 1.25 m off the centre. Browser, real keys: husk 4 struck
  from line L with the runner at offset -2.
- Result: Synthetic, node: the tests pass, and the mutation run caught a broken swing width and tie
  order; in the demo run the hit on husk 4 carries offset -2. Real key events with script-driven
  ticks (builder, run 4): A was held for 40 steps from step 641, and the builder reports husk 4
  struck from line L with the runner at offset -2. Not run: in real time by a person.
- Decision: keep

## 16 · 2026-12-28 · husks on three lines and four blocks
- Change: route.js: each husk on the line the GDD gives its slot (laneOffset 2 m), four blocks at 70
  C, 97 (side drawn last from the seed: L for seed 7341), 126 R and 142 C.
- Player should notice: Husks come down the left, the middle or the right of the road, and four
  stone blocks stand in the rests between groups.
- Check: node: lines, block distances, the 15th draw on 40 seeds, and the GDD's route limits on 200
  seeds pass. Frames at steps 460, 730, 1020, 1180 show each block on its line.
- Result: Synthetic, node: the route tests pass, and the mutation run caught a wrong line for block
  1, a wrong line for husk 3 and a changed draw order (the draw-order test was tightened after the
  first run caught 18 of 19). Synthetic (record mode, stage 1, frames looked at by the builder):
  blocks 2, 3 and 4 at the step their gap is 24 m (steps 730, 1020 and 1180) are pale and low, their
  line can be named, road shows to the free kerb and no husk stands in front. Block 1 holds at step
  640 and only in part at step 460, where husk 3 on the right line is 5 m nearer and overlaps the
  block's right edge on screen; no camera value the builder tried changes that. Record keeper:
  `createRoute()` gives blocks at 70 m centre, 97 m left, 126 m right and 142 m centre for seed
  7341. Audit, 2026-12-29: the builder's frames were recorded before src/scene.js was last written;
  recorded again at stage 1 on the finished game, the frames of steps 460, 640, 730, 1020 and 1180
  are the same files as the builder's.
- Decision: keep

## 17 · 2026-12-28 · the demo list steers
- Change: demo.js: the list is derived from the route with steer holds: left for 40 steps when a
  block on the runner's line is 6 m ahead, back when 1 m past it and the next enemy to answer is not
  on the runner's own line.
- Player should notice: The scripted run steps left round blocks 1 and 4, strikes husk 4 from the
  left line, lets nine husks by and still wins.
- Check: node: 13 swing-started, 1 swing-missed, 12 hit, run-won at 2700; holds from steps 641, 762,
  1361, 1431; four fails on purpose. Browser: ?stage=1&demo=1 won at step 2700 with digest 47de70a9
  on the page's own loop; ?selftest=1 ok at stage 1 and stage 6.
- Result: Synthetic, node: 13 swing presses and 4 steer holds of 40 steps (left from step 641, right
  from 762, left from 1361, right from 1431) give 13 swing-started, 1 swing-missed, 12 hit (husks 1,
  2, 4, 5, 7, 11, 14, 16 and 18, then the keeper with hpLeft 2, 1 and 0), 0 run-failed and run-won
  at step 2700; a scratch run won with the same counts on 300 of 300 seeds, and the test suite
  checks 40. Audit, 2026-12-29: the same scratch script, run again on the finished game, printed
  "300 of 300 seeds win with 13 swings and 12 hits". Synthetic, browser: `?stage=1&demo=1` on the
  page's own animation loop reached run-won at step 2700 with digest 47de70a9 and the win plate;
  `?selftest=1` at stage 1 and at stage 6 gave ok true, counts equal to the expected ones, 2700
  steps in 2700 ticks and digest 47de70a9. Record mode: sets m2-a and m2-b (48 frames from step
  1355, every third tick) are identical. They were recorded before src/scene.js was last written;
  the audit recorded the set twice again at stage 1 on the finished game, and both recordings are
  the same 48 files as the builder's. `node tools/capture-points.mjs`: P1 to P7 kept their steps and
  P8 is 761. Lead, on the finished game: a stretch recorded at stage 6 (from step 690, 120 frames,
  every fourth tick) shows the runner steering round blocks and striking husks.
- Decision: keep

## 18 · 2026-12-28 · the blockout's blocks and the road at 6 m
- Change: 1-blockout.js: four pale boxes 2.0 by 0.9 by 1.0 m in the stone gray, and the road slab,
  kerbs and gate drawn at tuning.roadWidth (6 m, was 8).
- Player should notice: A block reads as pale, low and still against the road, and the kerb is where
  the run ends.
- Check: Canvas samples at step 1180: enemy 37, verge 73, road 124, block front 178, block top 198,
  kerb 198, runner 218. Frames looked at by me only. Not run: a judgement by the lead or the frame
  reviewer.
- Result: Synthetic (record mode, stage 1): the builder sampled the canvas of the frame at step 1180
  (5 by 5 medians, gray 0 to 255): enemy body 37, verge 73, road 124, block front 178, block top
  198, kerb top 198, runner cloak 218, runner head 226, husk mark 223, flat sky 156, so the order is
  enemy, verge, road, stone, runner. Draw calls at stage 1, read once: 73. Lead, on the stage 1
  frame at P2: gray volumes, kerbs, husks and gate; road edge and targets read. Record keeper: no
  block stands in the P2 frame, so the lead's frames show none. Audit, 2026-12-29: the sampled frame
  was recorded before src/scene.js was last written; the frame of step 1180 recorded on the finished
  game is the same file, and the audit did not sample it again. The P3 pairs of entries 27, 32 and
  35 show blocks 3 and 4 at stages 1 to 6. Not run: a judgement by render-pipeline:frame-reviewer.
- Decision: keep

## 19 · 2026-12-28 · follow distance 8 to 6
- Change: scene.js FOLLOW_DISTANCE 8 to 6, nothing else, on P2 (step 1487).
- Player should notice: The runner fills more of the frame and the road ahead is larger.
- Check: Frame cam-01-distance-6 against cam-00-base: the runner's base leaves the bottom of the
  frame.
- Result: Synthetic (record mode, one frame of P2 for each value, looked at by the builder): at 6
  the runner's base is out of the frame. Reverted for that reason; FOLLOW_DISTANCE stays 8.
- Decision: revert

## 20 · 2026-12-28 · follow distance 8 to 10
- Change: scene.js FOLLOW_DISTANCE 8 to 10, nothing else, on P2.
- Player should notice: More road around a smaller runner.
- Check: Frame cam-02-distance-10 against cam-00-base: the runner covers the husk in reach and the
  read zone is smaller on screen. Distance stays 8.
- Result: Synthetic (record mode, P2): at 10 the runner covers the husk in reach and the read zone
  is smaller on screen. Reverted for that reason; FOLLOW_DISTANCE stays 8.
- Decision: revert

## 21 · 2026-12-28 · follow height 5 to 6.5
- Change: scene.js FOLLOW_HEIGHT 5 to 6.5, distance 8, nothing else, on P2.
- Player should notice: Each husk ahead stands against the road, and husks on different lines of a
  bend sit apart.
- Check: Frame cam-03-height-6-5 against cam-00-base: husk 12 is against the road instead of the
  verge, husks 13 and 14 separate, both kerbs unbroken; the runner's base is 9 px from the bottom
  edge.
- Result: Synthetic (record mode, P2): at 6.5 each husk in the read zone stands against the road
  instead of the verge, and the husks on the bend separate. A height of 8 was not captured: by the
  builder's arithmetic the runner's base leaves the frame. Lead, on the finished game: at every
  stage both kerbs and the next husks stay readable at P2.
- Decision: keep

## 22 · 2026-12-28 · look-ahead 14 to 10
- Change: scene.js LOOK_AHEAD 14 to 10, distance 8 and height 6.5, nothing else, on P2.
- Player should notice: The runner sits clear of the bottom edge and the read zone is nearer the
  middle of the screen.
- Check: Frame cam-04-lookahead-10 against cam-03-height-6-5: runner base about 60 px clear, horizon
  83 px from the top, gate and keeper still in frame.
- Result: Synthetic (record mode, P2): at 14 the runner's base is 9 px from the bottom edge; at 10
  it is about 60 px clear and the horizon is 83 px from the top, 11.5 percent of the frame. P2
  recorded in three separate loads with the final values is identical each time. Two of the
  builder's P2 frames at these values are from before the last write of src/scene.js and one is from
  a second after it; all three, the lead's stage 1 frame and the audit's are the same file. Audit,
  2026-12-29: the builder's stage 1 frames of P1, P3, P4, P5 end, P6 and P8 also predate that write,
  and each is the same file as the frame recorded on the finished game. The final values are
  distance 8, height 6.5, look-ahead 10 and field of view 50, as src/scene.js has them.
- Decision: keep

## 23 · 2026-12-28 · field of view 50 to 58
- Change: scene.js FIELD_OF_VIEW 50 to 58, nothing else, on P2.
- Player should notice: More verge at the sides and a stronger sense of speed.
- Check: Frame cam-05-fov-58 against cam-04-lookahead-10: marks and bodies smaller, nothing new
  comes into the frame.
- Result: Synthetic (record mode, P2): at 58 marks and bodies are smaller and nothing new comes into
  the frame. Reverted for that reason; FIELD_OF_VIEW stays 50. The sense of speed the builder
  expected was not judged: nothing was watched in motion.
- Decision: revert

## 24 · 2026-12-28 · field of view 50 to 44
- Change: scene.js FIELD_OF_VIEW 50 to 44, nothing else, on P2.
- Player should notice: Larger husks and marks in the read zone.
- Check: Frame cam-06-fov-44 against cam-04-lookahead-10: 18 px under the runner and 41 px of sky;
  the gate is at the top edge. Field of view stays 50.
- Result: Synthetic (record mode, P2): at 44 there are 18 px under the runner and 41 px of sky.
  Reverted for that reason; FIELD_OF_VIEW stays 50.
- Decision: revert

## 25 · 2026-12-28 · the camera stays over the centre line
- Change: scene.js: the follow camera stays over the centre line and does not follow the runner's
  offset (no code change; the open point is now a stated decision).
- Player should notice: The kerbs keep their place in the frame and the runner moves between them
  when steered.
- Check: Frame final-p8 (step 761, runner on line L): the left kerb is beside the runner, husk 5 and
  block 2 are in frame. Not run: a comparison with a camera that follows the offset.
- Result: Synthetic (record mode, P8 at stage 1, looked at by the builder): with the runner on line
  L the left kerb is beside the runner. The visual builder's stage 6 frame of P8 shows husk 5's
  mark, block 2 and the left kerb beside the runner. That frame was recorded before
  src/visual/finish.js was last written and is not the frame the finished game draws (entry 35); the
  audit's stage 6 frame of P8, recorded on 2026-12-29, shows the same three things. No code changed
  and no camera that follows the offset was built, so nothing was compared: this is a stated
  decision, not a tried one.
- Decision: keep

## 26 · 2026-12-28 · the events digest across stages
- Change: selftest.js stageDigests and window.__duskway.eventsDigest(): plays the demo list once at
  each stage from 1 to 6 on the page's run and returns each digest and whether they are the same.
- Player should notice: Nothing in play; a builder of a stage sees in one call whether the stage
  changed what happens.
- Check: node: same true on a plain run, same false for a stand-in stage that swings by itself.
  Browser: same true, six digests 47de70a9, on a ?stage=6 page and a ?stage=1 page; ?selftest=1
  gives the same digest at stage 1 and stage 6.
- Result: Synthetic, node: the tests pass, and the mutation run caught a parity check that always
  answers true. Synthetic, browser, with stages 2 to 6 still empty:
  `window.__duskway.eventsDigest()` returned same true and digest 47de70a9 at stages 1 to 6, 2700
  steps in 2700 ticks each, on a `?stage=6` page and on a live `?stage=1` page. With the stages
  built: the visual builder read same true and 47de70a9 at stages 1 to 6 on a `?stage=1` and a
  `?stage=6` page, with 2771 ticks at stages 5 and 6; the feel builder read the same on a `?stage=4`
  and a `?stage=5` page. Record keeper, node, 2026-12-29: the demo run of the finished game gives
  digest 47de70a9. Audit, 2026-12-29, browser, on the game as entry 50 leaves it: `eventsDigest()`
  on a `?stage=6` page returned same true and 47de70a9 at stages 1 to 6, 2700 steps each, in 2700
  ticks at stages 1 to 4 and 2771 at stages 5 and 6. Not run by the lead.
- Decision: keep

## 27 · 2026-12-28 · stage 2, layer 2: sky gradient and sky fill light
- Change: Sky gradient as the scene background (a panorama drawn on a canvas: horizon #f0a55c,
  middle #6b3f6f, top #1b1a3a) and a sky fill light (hemisphere, #c9bfe2 above, #9d92a6 below,
  strength 0.7) in place of the flat gray background and the flat fill; nothing else touched.
- Player should notice: The time of day: an amber band on the horizon under a mauve sky, and a lilac
  cast on the gray volumes.
- Check: P2 (step 1487) recorded with `?stage=2&off=2,3,4` and `?stage=2&off=3,4`; both frames
  looked at. Sampled on the first version: husk body L 8.5, verge 27, road 47, kerb side 58.5 and
  top 72, runner 75.6 (flank 68.3), staff 90.7, mark 68.4. The sides that face the camera keep the
  ladder order. The ground colour and the strength were then raised to give the sides more margin;
  that frame was looked at, not sampled again. Both kerbs and every mark read.
- Result: Synthetic (record mode, the demo's input): the off and on frames of P2 were recorded and
  looked at by the builder, with the samples in the Check line; the final version was looked at and
  not sampled again. Lead, on the stage 2 frame at P2: the dusk sky and one long shadow for each
  body; both kerbs and the next husks stay readable. Filed here as the stage step:
  `frames/27-stage-2-light-before.png` is stage 1 and `frames/27-stage-2-light-after.png` is stage
  2, with layers 2, 3 and 4 together. Audit, 2026-12-29: `frames/27-layer-2-sky-before.png` is
  `?stage=2&off=2,3,4`, which is the stage 1 frame byte for byte, and
  `frames/27-layer-2-sky-after.png` is `?stage=2&off=3,4`: this layer alone.
  `frames/27-stage-2-light-p3-before.png` and `frames/27-stage-2-light-p3-after.png` are stages 1
  and 2 on P3, where blocks 3 and 4 stand 19.7 m and 35.7 m ahead: both are pale on the road at both
  stages, and at stage 2 block 3 throws a long shadow and stays pale beside it. Exit of all eleven
  visual layers: the builder recorded 301 frames from step 1187 at stage 6 with `?off=hit-stop` and
  switched down to stage 1 in the page, which landed at step 1218; against a fresh stage 1 recording
  of the same range `make-media.mjs compare` printed "32 of 301 frames differ", frames 0000 to 0031,
  the ones drawn before the switch, and frames 0032 to 0300 are byte-identical. Both sets were
  recorded before src/stages/2-light.js was last written. Audit, 2026-12-29, on the finished game:
  the fresh stage 1 set recorded again is the same 301 files as the builder's; a new set switched
  down at step 1217 gave "31 of 301 frames differ" and exit 1, frames 0000 to 0030, the ones drawn
  at stage 6, and frames 0031 to 0300 are byte-identical to the fresh set. Single `setLayer`
  switches ran without error and were not byte-compared. Not run: a look in motion at any of stages
  2 to 6; frame time.
- Decision: keep

## 28 · 2026-12-28 · stage 2, layer 3: key light and one shadow
- Change: The key light made warm (#ffc890, strength 0.7), low (24 degrees) and from behind the
  runner's left shoulder, with one directional shadow (2048 map, 84 m square that follows the runner
  in whole texels); `?shadows=0` leaves the shadow out. Marks neither cast nor take a shadow.
- Player should notice: Forms turn, and long shadows lie across the road, falling away from the
  camera.
- Check: P2 with `?stage=2&off=4` against the layer 2 frame; both looked at. Sampled: lit road Y
  0.118, road in shadow Y 0.078 to 0.081, so a shadow keeps 0.66 to 0.69 of the road's value (about
  a third darker), against a husk body at L 12.6. Kerb L 63 to 65, runner 77.8 lit and 61.9 on the
  flank away from the light, staff 83.2, mark 81.6. The road never turns towards the light on this
  route. At P3, inside bend 2, block 3 stays pale against its own shadow.
- Result: Synthetic (record mode): both frames were recorded and looked at by the builder, with the
  samples in the Check line; `?shadows=0` recorded without error and was looked at on P2 only. Lead,
  at stage 2: one long shadow for each body. In src/stages/2-light.js the strength handed to
  three.js is 0.7 times pi, for this light and for the sky light of entry 27. Audit, 2026-12-29:
  `frames/28-layer-3-key-light-before.png` is `?stage=2&off=3,4` and
  `frames/28-layer-3-key-light-after.png` is `?stage=2&off=4`. Block 3 beside its own shadow is in
  the P3 pair of entry 27. Not run: the cost of the 2048 shadow map; the shadow edge while running;
  the sun and shade pair of render-pipeline:light-and-grounding.
- Decision: keep

## 29 · 2026-12-28 · stage 2, layer 4: contact darkening
- Change: Contact darkening: one soft black patch (strength 0.6, drawn on a canvas) under the
  runner, each enemy, each block and each gate pillar, as wide as the body and 0.5 m longer along
  the road; a fallen enemy's patch lies along it. One InstancedMesh (`?instancing=0`: 26 meshes).
- Player should notice: Things stand on the road: a thin dark join at the foot of the runner and of
  each husk.
- Check: P2 with `?stage=2` against the layer 3 frame, in 3x to 5x crops of the runner, the near
  husk and the far husks. First version: nearly invisible, because the body hid the patch; the
  falloff was moved outwards. Second version: a polygon offset drew the patch over the cone's base;
  the offset was removed and the lift set to 0.01 m. Third version: the join shows under the runner
  and the husks, with no flicker in the far crop. Marks and kerbs unchanged.
- Result: Synthetic (record mode): three versions were recorded and looked at in crops by the
  builder; the third is kept. Draw calls on P2 at stage 4, read from `renderer.info.render.calls`:
  79 with instancing and 224 with `?instancing=0`; the 26 patches account for 25 of that difference
  and the lantern posts of entry 33 for 120. The two forms draw the same picture: 5 of 921600 pixels
  differ, by at most 7 of 255. The lead's notes do not speak of the patches. Audit, 2026-12-29:
  `frames/29-layer-4-contact-before.png` is `?stage=2&off=4` and
  `frames/29-layer-4-contact-after.png` is `?stage=2`; `frames/29-layer-4-contact-crop-before.png`
  and `frames/29-layer-4-contact-crop-after.png` are the same two recordings cut at their own size,
  260 by 300 pixels from x 480, y 270. In the crop a soft dark band lies at the foot of husk 12 with
  the layer on and not with it off. Over the whole 1280x720 frame 1188 pixels differ between the
  two, 223 of them by more than 24 of 255. render-pipeline:frame-reviewer could not resolve the
  patches on the 640 wide stage frames, and saw the grounding carried by the cast shadows from stage
  2 on. Not run: frame time with and without instancing, so the lower count alone does not show that
  instancing paid off.
- Decision: keep

## 30 · 2026-12-28 · stage 3, layer 5: base colours
- Change: Base colours of the palette on every material role (verge #2f2b47, road #6f6878, stone
  #cdbfa6, cloak #b4e3da, staff #f3ead6, enemy #1d1820); the mark becomes black with the ember
  #ff7a2e as its emitted colour.
- Player should notice: Stone, cloak and enemy differ by hue, and every mark is an ember, the same
  in light and in shadow.
- Check: P2 with `?stage=3&off=6` against the stage 2 frame; both looked at. Sampled lightness: husk
  body 12.4, verge 21.1, road 30.5 in shadow and 37.4 lit, kerb 62 to 64, runner 73.7 (58.7 on the
  flank away from the light), staff 77.5, mark 66.5 at 255,124,53 on both husks sampled. The order
  of the ladder holds on the lit sides. A node test holds the order of the base colours.
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder, with the
  samples in the Check line. Synthetic, node: 17 tests in tests/visual.test.mjs pass (153 pass and 0
  fail in the game folder), one of them the order of the base colours. Lead, on the stage 3 frame at
  P2: colours, road joints and ember marks. Filed here as the stage step:
  `frames/30-stage-3-surface-before.png` is stage 2 and `frames/30-stage-3-surface-after.png` is
  stage 3, with layers 5 and 6 together. Audit, 2026-12-29:
  `frames/30-layer-5-base-colours-before.png` is `?stage=2` and
  `frames/30-layer-5-base-colours-after.png` is `?stage=3&off=6`: this layer alone. Not run: the
  frame turned to gray that the art bible's row asks for; the builder sampled lightness at points
  instead. On the flank turned away from the key light the cloak is at L 58.7, below a lit kerb top
  at L 62 to 64.
- Decision: keep

## 31 · 2026-12-28 · stage 3, layer 6: canvas textures and roughness
- Change: Canvas textures and roughness: road slabs of 4 m with a joint across the direction of
  travel, coarse stone joints on kerb, block and gate, soft grain on the verge and the iron,
  vertical streaks on enemy bodies; cloak roughness 0.55 and staff 0.75 with no pattern. Seeds 7343
  to 7347.
- Player should notice: Speed from the road joints passing; stone, road, cloak and body differ as
  surfaces.
- Check: P2 with `?stage=3` against the layer 5 frame; both looked at. First version: the verge
  grain read as static; it was replaced with soft tiling grain. Node test: no pixel of any texture
  moves its role colour by more than 10 points of L*, in the gray and the base palette. Kerbs, marks
  and the road edge read as before.
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder; the second
  version of the verge grain is kept. Synthetic, node: the 10-point rule holds on the multiplier
  arithmetic for both palettes, not on rendered pixels. Lead, at stage 3: road joints show. Audit,
  2026-12-29: `frames/31-layer-6-textures-before.png` is `?stage=3&off=6` and
  `frames/31-layer-6-textures-after.png` is `?stage=3`. Not run: a look in motion, which "speed from
  the road joints passing" needs.
- Decision: keep

## 32 · 2026-12-28 · stage 4, layer 7: distance fog
- Change: Distance fog in #84708a, linear from 38 m to 420 m from the camera; the sky is not fogged.
- Player should notice: Depth: the far road and the far verge fade towards the horizon.
- Check: P2 with `?stage=4&off=8,9` against the stage 3 frame; both looked at. The read zone ends
  about 33 m from the camera, before the fog starts: the three husks, their marks and both kerbs are
  unchanged in it. At P3 block 3, about 18 m ahead, stays pale; at P4 the gate, about 56 m away,
  still spans the road.
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder; at stage
  6, P3 shows block 3 pale against road, shadow and fog, and P4 shows the gate spanning the road.
  Those two stage 6 frames were recorded before src/visual/finish.js was last written (entry 35);
  the audit's frames of the finished game, recorded on 2026-12-29, show the same. Lead, on the stage
  4 frame at P2: two ridges, haze, lantern posts and dust, with both kerbs and the next husks
  readable. Filed here as the stage step: `frames/32-stage-4-atmosphere-before.png` is stage 3 and
  `frames/32-stage-4-atmosphere-after.png` is stage 4, with layers 7, 8 and 9 together. Audit,
  2026-12-29: `frames/32-layer-7-fog-before.png` is `?stage=3` and `frames/32-layer-7-fog-after.png`
  is `?stage=4&off=8,9`: this layer alone. `frames/32-stage-4-atmosphere-p3-before.png` and
  `frames/32-stage-4-atmosphere-p3-after.png` are stages 3 and 4 on P3: blocks 3 and 4 are pale
  against the road in both.
- Decision: keep

## 33 · 2026-12-28 · stage 4, layer 8: far ridges and lantern posts
- Change: Two far ridge outlines round the route (760 m and 1150 m away, seeds 7348 and 7349),
  sinking where the gate stands, and the lantern posts along the road (31 dark unlit posts, a pole
  and a head, each one InstancedMesh).
- Player should notice: The bends have a backdrop, and posts pass at the roadside.
- Check: P2 with `?stage=4&off=9` against the layer 7 frame; both looked at. First version: the
  ridges covered most of the horizon band and a post stood 1.5 m from the kerb, close to a husk on
  the right line. Ridges lowered to about 0.3 to 2.6 degrees, posts moved to 2.2 m beyond the kerb.
  Then: both ridges are darker than the sky behind them, the band is open above the gate, and no
  post covers a mark at P1, P2, P3, P4, P6 or P8.
- Result: Synthetic (record mode): two versions were recorded and looked at by the builder; the
  second is kept. This entry holds two things under the one switch of layer 8, the ridges and the
  posts: the art bible has no row for posts and a test fixes the layer ids, so the posts have no
  switch of their own. The 62 post pieces are 2 batches, in the main pass and again in the shadow
  pass, which is 120 fewer draws at stage 4 than with `?instancing=0`. Lead: from stage 4 on a
  lantern post near the camera stands in the lower right corner of the P2 frame. The builder looked
  at P1, P2, P3, P4, P6 and P8 only. Audit, 2026-12-29: `frames/33-layer-8-ridges-posts-before.png`
  is `?stage=4&off=8,9` and `frames/33-layer-8-ridges-posts-after.png` is `?stage=4&off=9`.
  render-pipeline:frame-reviewer on the stage 4 frame of P2: in the upper right the head of a post
  touches the foot of a husk, so the two dark shapes read as one, and its pole covers a kerb dash at
  the apex of the bend; the husk's mark is not covered. The single-layer pair shows the same: it is
  the post at 170 m on the right and husk 15, 41 m ahead of the runner, and with layer 8 off that
  husk's outline and every apex dash are clear. That is beyond the read zone of design/art-bible.md,
  the 24 m the runner covers in 4.0 s. For the read zone the whole demo run is now checked by
  arithmetic, not by looking: a test in tests/visual.test.mjs puts a box round every post, live
  enemy and block on the 1280x720 frame of the follow camera at each of the 2700 steps, and inside
  the read zone no post comes within 1 pixel of an enemy or a block; the nearest is 3.5 pixels. A
  scratch script with tighter boxes names step 1830 as the nearest, at 5.3 pixels; that frame
  (`?stage=4&off=9`) was recorded and looked at: the post at 218 m stands above and to the right of
  husk 18 and does not touch it. Between 24 m and 48 m ahead the same script finds five stretches in
  which a post's box touches a live husk's (steps 30 to 108, 210 to 286, 313 to 378, 1428 to 1510
  and step 1480), and P2 lies in the fourth. The posts were not moved: with the distance from the
  kerb at 3, 3.5, 4, 5 and 6 m in the script, not in the game, the stretches move and no value
  removes them all, and at the builder's first 1.5 m a post meets a husk inside the read zone.
  Whether the posts stay as they stand is open question 2 of design/art-bible.md. Not checked: the
  posts while running, and a look at each of the stretches beyond the read zone.
- Decision: keep

## 34 · 2026-12-28 · stage 4, layer 9: drifting dust
- Change: Drifting dust: 140 additive points in a box that travels with the runner (1.5 m to 60 m
  ahead, 7 m to each side, no higher than 0.9 m), placed from the run's clock and the runner's
  distance alone. Seed 7350.
- Player should notice: Air and speed: small dim specks drift low over the road and pass the runner.
- Check: P2 with `?stage=4` against the layer 8 frame; both looked at: specks of 1 to 2 pixels,
  gray-lilac, none over the runner or a mark. Node test: every mote stays ahead of the runner and
  below 0.9 m (the lowest mark is at 1.1 m) for 5 clocks by 4 distances. A 30-frame clip recorded
  twice is byte-identical.
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder; P2
  recorded twice at stage 4 is identical, and a 30-frame clip at stage 4 (from step 1400, every
  third tick) recorded twice gave "identical: 30 frames". The clip was recorded before
  src/stages/2-light.js was last written; the audit recorded it twice again on the finished game on
  2026-12-29: "identical: 30 frames", exit 0, and the same 30 files as the builder's. Found by the
  feel builder: the dust drifts in tick time and a hit stop adds ticks, so a stage 4 set and a stage
  5 set differ in the dust on every frame after the first hit of the run (PSNR 47 dB on frame 3 of
  the P2 clip, before its hit); with `&off=9` on both sets the frames before the hit are
  byte-identical. Lead, at stage 4: dust shows. Audit, 2026-12-29:
  `frames/34-layer-9-dust-before.png` is `?stage=4&off=9` and `frames/34-layer-9-dust-after.png` is
  `?stage=4`; `frames/34-layer-9-dust-crop-before.png` and `frames/34-layer-9-dust-crop-after.png`
  are the same two recordings cut at their own size, 400 by 300 pixels from x 440, y 180, with the
  marks of husks 12, 13 and 14 in them. Over the whole 1280x720 frame the dust changes 385 pixels:
  none of them is an ember-coloured pixel, which the marks and the horizon band are, and none lies
  in the rectangle round the runner and the struck husk (x 570 to 665, y 440 to 670).
  render-pipeline:frame-reviewer could not confirm "none over a mark" on the 640 wide stage frame,
  where a speck is about 1 pixel. Not run: the drift watched in motion; its cost. If a layer has to
  yield for frame time the dust goes second, after the vignette (owner's answer 17).
- Decision: keep

## 35 · 2026-12-28 · stage 6, layer 14: bloom
- Change: Bloom through the composer (threshold 0.85, strength 0.42, radius 0.5): the marks emit 2.6
  times, a band of the horizon colour is added to the sky, and the last pass brings a pixel brighter
  than white back to its own hue.
- Player should notice: Embers glow, the flash of a hit glows, and the horizon glows where the road
  ends.
- Check: P2 with `?stage=6&off=15,16` against `?stage=6&off=14,15,16`; both looked at. No halo on
  kerb, block, cloak or staff: the lightest lit surface sampled is at about 0.55 of the threshold's
  scale. Marks keep their orange. At P6 the first strength, 0.55, spread the keeper's flash wide; it
  was lowered to 0.42. At P4 the keeper's three marks are counted by position in a 6x crop.
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder; the
  strength 0.42 is kept after 0.55 spread the keeper's flash wide at P6; P2 recorded twice at stage
  6 is identical. The builder's stage 6 frames of P1, P3, P4, P6 and P8 were recorded before
  src/visual/finish.js was last written, and the finished game draws each of them otherwise (the
  largest difference in a channel is 23 to 32 of 255); its frames of P2 are the files the finished
  game draws. Audit, 2026-12-29, on the five points recorded again: at P4 the keeper's three marks
  are three separate squares in a 6x crop; at P6 the flash of the final blow glows round the
  keeper's body, and the gate's pillars and lintel carry no halo. In the page, each of
  EffectComposer, RenderPass, UnrealBloomPass, ShaderPass and OutputPass was imported from three.js
  0.188.0 and returned its class. With any stage 6 layer on, the composer smooths edges with 4
  samples: in the middle of P2, 2050 of 93600 pixels differ by more than 8 of 255 from the stage 5
  frame for that reason alone. Draw calls for the whole frame on P2 at stage 6, counted on the WebGL
  draw functions while stage 5 was still being written: 104 with instancing and 249 without. Lead,
  on the stage 6 frame at P2: bloom on marks and flash, the grade and the vignette, with both kerbs
  and the next husks readable. Filed here as the stage step:
  `frames/35-stage-6-finishing-before.png` is stage 5 and `frames/35-stage-6-finishing-after.png` is
  stage 6, with layers 14, 15 and 16 together. Audit, 2026-12-29:
  `frames/35-layer-14-bloom-before.png` is `?stage=6&off=14,15,16`, which is the stage 5 frame byte
  for byte, and `frames/35-layer-14-bloom-after.png` is `?stage=6&off=15,16`: this layer alone.
  render-pipeline:frame-reviewer on the stage 6 frame of P2: the flashed husk blooms into a halo in
  which the upper half of the staff cannot be separated from the glow, and the halo reaches the top
  of the runner's head; it reaches no kerb and no other husk. On the 1280x720 recording at 3x the
  audit can still follow the staff as a line through the halo, with less contrast than at stage 5.
  So "no halo on kerb, block, cloak or staff" of the Check line holds for what those surfaces do by
  themselves, by the builder's samples and the audit's look, and not for what lies under the halo of
  a flash. The bloom was not changed: the flash is meant to glow (design/art-bible.md, layer table,
  row 14). No block stands in a P2 frame; `frames/35-stage-6-finishing-p3-before.png` and
  `frames/35-stage-6-finishing-p3-after.png` are stages 5 and 6 on P3, where blocks 3 and 4 carry no
  halo and the flashed husk 7 has one. `frames/35-stage-6-finishing-close-mark-before.png` and
  `frames/35-stage-6-finishing-close-mark-after.png` are stages 5 and 6 at step 1480, with husk 11
  standing 3.3 m ahead of the runner and its mark still lit, which no P2 frame shows: at stage 6 the
  mark keeps its square and its orange, and its glow stays inside the husk's body. The audit looked
  at the same step at stages 1 to 4, where the mark reads as a pale square and then as an ember, and
  did not file those. Not run: frame time of the composer and the bloom.
- Decision: keep

## 36 · 2026-12-28 · stage 6, layer 15: colour grade
- Change: Colour grade in the finishing pass, the same on every frame: shadows towards indigo,
  lights towards amber, colour raised by 12%.
- Player should notice: One dusk tone over the whole picture.
- Check: P2 with `?stage=6&off=16` against the layer 14 frame; both looked at. With all layers on,
  sampled lightness: verge 19.3, road 32 in shadow and 42 lit, kerb 62, runner 74.6. The order of
  the ladder holds after the grade. Shapes in shadow can still be told apart.
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder, with the
  samples in the Check line; the layer alone (`off=14,16`) recorded without error. Audit,
  2026-12-29: `frames/36-layer-15-grade-before.png` is `?stage=6&off=15,16` and
  `frames/36-layer-15-grade-after.png` is `?stage=6&off=16`. Lead, at stage 6: the grade shows. Not
  run: a judgement by render-pipeline:frame-reviewer.
- Decision: keep

## 37 · 2026-12-28 · stage 6, layer 16: vignette
- Change: Vignette in the finishing pass, the same on every frame: up to 30% darker towards the
  corners, nothing in the middle.
- Player should notice: The eye stays on the road.
- Check: P2 with `?stage=6` against the layer 15 frame; both looked at. The kerb nearest the frame's
  side, sampled at the bottom of the read zone, is at L 57.7 against the road at 34.3 and the verge
  at 17.1: it keeps its value step. If a layer has to yield for frame time, this one goes first
  (owner's answer 17).
- Result: Synthetic (record mode): the frames were recorded and looked at by the builder, with the
  samples in the Check line; the layer alone (`off=14,15`) recorded without error. Audit,
  2026-12-29: `frames/37-layer-16-vignette-before.png` is `?stage=6&off=16` and
  `frames/37-layer-16-vignette-after.png` is `?stage=6`. Lead, at stage 6: the vignette shows. Not
  run: frame time, so whether this layer has to yield is not known.
- Decision: keep

## 38 · 2026-12-28 · stage 5, layer 11: flash on the struck body
- Change: Layer 11 on: on each hit the struck enemy's torso, head and bar take one shared unlit
  material in the hit accent #fff3d0 for 0.1 s (FEEL.flash), then get their own materials back.
  Nothing else touched.
- Player should notice: Which target was struck: its body turns pale for an instant, on that body
  only.
- Check: P2 clip (?fromStep=1480&frames=40&off=9) with and without &off=11: frames 7 to 13 differ on
  the husk's body alone. P7 miss clip: no flash. Node: one flash per hit, own materials back after
  0.1 s, on run-started and on exit; 0.1 s is under the 0.25 s knockback.
- Result: Synthetic (record mode): the sets the builder reports are stage 4 against stage 5 from
  step 1480 (40 frames each, with the dust on and with `&off=9`), not a set with layer 11 alone off.
  They were recorded before the files of stages 2 to 4 were last written, and the two sets with the
  dust off differ from the finished game's on every frame. With the dust off, frames 0 to 6 are
  byte-identical and frames 7 to 39 differ; the struck husk's body is in the accent colour on frames
  7 to 13. Audit, 2026-12-29, on the finished game: the clip of the Check line was recorded with and
  without `&off=11` (40 frames from step 1480, `&off=9` in both). Frames 7 to 13 differ and no
  other; on each of them 1941 to 2121 pixels differ, all inside a box of at most 48 by 74 pixels
  round the struck husk's body at 1280x720. Stage 4 against stage 5 gave the builder's pattern
  again: frames 0 to 6 the same files, frames 7 to 39 different.
  `frames/38-layer-11-flash-before.png` is frame 7 of the set with `&off=9,11` and
  `frames/38-layer-11-flash-after.png` is frame 7 of the set with `&off=9`. Miss clip at stage 5
  (from step 58, 20 frames): no flash. Synthetic, node: tests/feel.test.mjs, 13 tests pass; one
  accent material on torso, head and bar of the target only, own materials back after 0.1 s, on
  run-started and on exit. Synthetic, browser, through the first hit: the flash is on for 7 ticks.
  Lead, on the stage 5 frame at P2: the staff arc and the flash on the struck husk. Filed here as
  the stage step: `frames/38-stage-5-feel-before.png` is stage 4 and
  `frames/38-stage-5-feel-after.png` is stage 5 in the first tick of the hit, with every drawn layer
  of stage 5 on: the arc and the flash show and the sparks are not out yet. The sound is in no
  frame.
- Decision: keep

## 39 · 2026-12-28 · stage 5, layer sound: air, fail and win sounds
- Change: Layer sound on, contact layers and wind off (?off=body,attack,tail,fall,ambience): the Web
  Audio graph on a context made in the first key press, the air sound on swing-started (a noise
  sweep from 500 to 2400 Hz over windup plus active window, 0.167 s), a falling thud on run-failed,
  two rising tones on run-won, every voice stopped on run-started.
- Player should notice: A swing is heard cutting air, hit or miss. A fail and a win each have a
  sound of their own that cannot be taken for a hit. A retry is quiet at once.
- Check: soundStats() after one real Space press: air 1. Fake context: one air sound per
  swing-started, none for swing-missed, 1 live voice after ten restarts. Offline render: air alone
  peaks at 0.111 (-19.1 dBFS), run-failed 0.350, run-won 0.196. A person listens for a click at a
  restart and for the air sound covering the contact. Listening not done.
- Result: Real keys (builder, `?stage=5`): Return, then Space; the press log shows a restart by
  Enter and a swing by Space at step 223, and `soundStats()` shows the context running and air 1. A
  script chose the moment for Space by reading the husk's gap, which is a read and not input. Key M:
  the sound layer off and 0 voices; M again: on and 1 voice. Synthetic, node on a fake audio context
  (tests/audio.test.mjs, 7 tests pass): on the demo run air 13 and win 1, nothing for the miss;
  after ten fast restarts 1 live voice, every older source stopped within the 20 ms fade. Synthetic,
  browser, OfflineAudioContext at 48 kHz mono, sample peaks: air 0.111, run-failed 0.350, run-won
  0.196; no clipping in any render. Not run: listening. The real-key checks played sound through the
  machine's output for a few seconds and nobody heard it. No LUFS, LRA or true-peak figure exists:
  plugins/game-audio/scripts/audio-measure.mjs was not run, because no WAV file leaves the browser.
- Decision: keep

## 40 · 2026-12-28 · stage 5, layer body
- Change: Layer body on: a sine thud with a fast pitch drop, started inside the hit reader at the
  context's current time. Husk 165 to 68 Hz over 0.14 s, keeper 115 to 42 Hz over 0.24 s; the start
  pitch moves 4% either way with the swing's id.
- Player should notice: Weight at the contact; the keeper's hit sits lower than a husk's.
- Check: Offline render of a husk hit with body alone: peak 0.316 (-10.0 dBFS), first sample above
  0.0001 at 0.04 ms. Fake context: one body per hit, none on a miss. A person compares the same hit
  with and without &off=body at one volume. Listening not done.
- Result: Synthetic, browser, offline render: body alone peaks at 0.316, and the first sample above
  0.0001 comes at 0.02 to 0.04 ms for body, attack and tail. Synthetic, node, fake context: body 12
  for the demo's 12 hits and nothing on the miss; all contact layers start in one call at the time
  handed in. Real keys (builder): the one real hit, on husk-1 at step 229, gave body 1. Not run:
  listening, with and without `&off=body`; whether the contact sound lands on the contact frame for
  a person, which needs a screen recording with sound.
- Decision: keep

## 41 · 2026-12-28 · stage 5, layer attack
- Change: Layer attack on: a 35 ms noise burst through a high-pass at 2400 Hz (keeper 1800 Hz),
  started in the same call as the body.
- Player should notice: The moment of contact: a short crack of wood that also carries on small
  speakers.
- Check: Offline render with attack alone: peak 0.290 (-10.8 dBFS), first sample at 0.02 ms. With
  body and attack the husk hit peaks at 0.43 to 0.49 over six swing ids. Not run: audio-measure
  'above 1800 Hz' with and without it, and a level-matched listening comparison.
- Result: Synthetic, browser, offline render: attack alone peaks at 0.290. The builder's report
  gives 0.43 to 0.49 over swing ids 1 to 6 for a husk hit with all four contact layers (0.4465 for
  one hit), where the Check line says body and attack. Synthetic, node, fake context: attack 12 on
  the demo run. Real keys (builder): the one real hit gave attack 1. Not run: `audio-measure.mjs`
  above 1800 Hz; listening.
- Decision: keep

## 42 · 2026-12-28 · stage 5, layer tail
- Change: Layer tail on. Husk: 0.245 s of noise through a band-pass at 750 Hz, Q 3. Keeper: a
  triangle tone and a sine partial at 231, 198 and 165 Hz for hpLeft 2, 1 and 0, ringing 0.35, 0.45
  and 0.55 s.
- Player should notice: A husk sounds hollow and dry, the keeper rings dully, and its third hit is
  the lowest and the longest.
- Check: Offline render of the husk tail alone: peak 0.085 (-21.5 dBFS). Fake context: the ring
  falls and lengthens with hpLeft, and every tail ends within 0.7 s. A person tells husk and keeper
  apart with eyes closed and hears the second of two quick hits over the first tail. Listening not
  done.
- Result: Synthetic, browser, offline render: the husk tail alone peaks at 0.085; a keeper hit with
  all layers peaks at 0.535 and 0.554. Synthetic, node, fake context: the keeper's ring is 231, 198
  and 165 Hz for 0.35, 0.45 and 0.55 s at hpLeft 2, 1 and 0; every tail but the keeper's fall ends
  within 0.7 s; tail 12 on the demo run. Real keys (builder): the one real hit gave tail 1. Not run:
  listening.
- Decision: keep

## 43 · 2026-12-28 · stage 5, layer fall
- Change: Layer fall on, only when the hit felled its target. Husk: 0.44 s of noise through a
  low-pass at 480 Hz. Keeper: a sine from 72 to 30 Hz with low-passed noise, 1.42 s, the longest
  tail of the run.
- Player should notice: A husk crumbles after the crack. The keeper goes down heavily and for longer
  than anything else in the run.
- Check: Offline renders: husk fall alone 0.135 (-17.4 dBFS); keeper fall with all layers 0.656
  (-3.7 dBFS); with the air sound and the wind under it 0.698 at the most (-3.1 dBFS), so no
  clipping. Fake context: 10 falls for the demo's 10 felled hits, none on the keeper's first two.
  Listening not done.
- Result: Synthetic, browser, offline renders: the husk fall alone 0.135; the keeper fall with all
  layers 0.656; the worst case of wind, air sound and keeper fall 0.605, 0.698 and 0.657 for swing
  ids 1 to 3, so 0.698 at the most, 3.1 dB under full scale. These are sample peaks, not true peaks.
  Synthetic, node, fake context: fall 10 for the demo's 10 felled hits. Real keys (builder): the one
  real hit, which felled husk-1, gave fall 1. Since entry 50 the keeper's fall is started by
  `isFinalBlow` of src/state.js. Not run: listening. The owner's one fixed line for the mix, no
  clipping, is shown by sample peaks of offline renders only.
- Decision: keep

## 44 · 2026-12-28 · stage 5, layer 10: staff arc
- Change: Layer 10 on: from swing-started, the path of the staff's tip into the first step that can
  strike, drawn as a pale strip 0.35 m wide across the road that tapers to its start, shrinks
  towards the tip and is gone after 0.14 s. Fixed pool of 32 samples, in the runner's space.
- Player should notice: The swing has a path, hit or miss: a pale crescent at the staff's tip for a
  moment.
- Check: P7 miss clip (?fromStep=58&frames=20) with and without &off=10: the arc appears at step 63,
  is gone by frame 14, and nothing else differs. P2 clip: it does not cover the next husk. Node:
  fixed pool, a curve from two poses, every sample ended after 0.14 s, well before the 0.4 s
  recovery ends.
- Result: Synthetic (record mode): miss clip at stage 5 (from step 58, 20 frames): the arc appears
  at step 63 and is gone by frame 14; no flash and no sparks, and every frame differs from the one
  before, so there is no hit stop. A set with layer 10 alone off is not among the sets the builder
  reports. Audit, 2026-12-29, on the finished game: the miss clip was recorded with and without
  `&off=10`. Frames 5 to 12 differ and no other, frame 5 being step 63; the pixels that differ lie
  in a box at the staff's tip (x 625 to 668, y 389 to 478 at 1280x720), 1487 of them on frame 5 and
  59 on frame 12, so the arc is gone by frame 13 and nothing else differs. On the P2 clip with and
  without `&off=10` (`&off=9` in both) frames 7 to 14 differ, inside x 596 to 641, y 388 to 458:
  above the struck husk and clear of husk 12. `frames/44-layer-10-arc-before.png` is frame 5 of the
  miss clip with `&off=10` and `frames/44-layer-10-arc-after.png` is frame 5 without it. On the
  stage 5 clip of P2 a pale tapered crescent stands at the staff's tip at frame 7 and is gone by
  frame 16. A first version that also traced the follow-through left a small flag on the staff tip
  for 0.3 s and was dropped. Synthetic, node: a fixed pool of 32 samples, and the same seed gives
  the same positions on every tick. Synthetic, browser, through the first hit: 18 arc samples. Lead,
  on the stage 5 frame at P2: the staff arc shows. Not run: the arc at a frame rate under 60, where
  one tick runs several steps.
- Decision: keep

## 45 · 2026-12-28 · stage 5, layer 12: sparks
- Change: Layer 12 on: each hit throws 14 sparks from the struck body's chest at hit.point along
  hit.direction, at 8 to 13 m/s with spread, lift and gravity, for 0.18 to 0.34 s. Fixed pool of 48
  points, drawn from the seeded effect generator.
- Player should notice: Where the staff met the body: small pale sparks fly on along the road, away
  from the runner.
- Check: P2 clip with and without &off=12: 14 points leave the husk at frame 7 and are gone by about
  frame 24, none reaches husk 12. Node: same seed, same positions on every tick; slowest spark
  faster than the runner; furthest reach 4.42 m against 6 m to the next husk. Two recordings of the
  set are byte-identical.
- Result: Synthetic (record mode): on the stage 5 clip of P2, 14 small pale squares fly on along the
  road from the husk until about frame 24; the set recorded again gave "identical: 40 frames". A set
  with layer 12 alone off is not among the sets the builder reports. Audit, 2026-12-29, on the
  finished game: the P2 clip was recorded with and without `&off=12` (`&off=9` in both). Frames 8 to
  26 differ and no other, by 14 to 193 pixels each, all inside x 558 to 647, y 383 to 445 at
  1280x720, which does not reach husk 12. On frame 7, the tick of the hit, nothing differs: the
  sparks start on the flashed body and have its colour. The set without `&off=12` recorded twice
  gave "identical: 40 frames" and exit 0. `frames/45-layer-12-sparks-before.png` is frame 14 with
  `&off=9,12` and `frames/45-layer-12-sparks-after.png` is frame 14 with `&off=9`. Synthetic, node:
  a pool of 48, the same seed gives the same positions on every tick, and the furthest reach is 4.42
  m (13 m a second for 0.34 s) against 6 m to the next husk. Synthetic, browser, through the first
  hit: 14 sparks. Lead: at P2 on stage 5 the sparks are out by the second tick; at the final blow
  sparks fly. Not run by the builder: a look at stage 6 over stage 5; only its digest was read
  there.
- Decision: keep

## 46 · 2026-12-28 · stage 5, layer hit-stop
- Change: Layer hit-stop on: each hit asks the owner of time (ctx.freeze) for 3/60 s on a husk, 4/60
  s on the keeper and 6/60 s on the final blow. The layer holds no time scale of its own.
- Player should notice: The contact pose is held for a blink; a little longer on the keeper.
- Check: P2 clip with and without &off=hit-stop: three more frames hold step 1487 and the set ends
  at step 1516 in place of 1519. Digest 47de70a9 at ?stage=4 and ?stage=5 (2700 and 2771 ticks).
  Node: a press in the freeze starts one swing in the next step; restart and layer exit give time
  scale 1. Still to play: 0, 30 and 60 ms on this hit.
- Result: Synthetic (record mode): the stage 4 set runs from step 1480 to 1519 and the stage 5 set
  from 1480 to 1516, with frames 7 to 10 all showing step 1487, the hit frame and three hit-stop
  frames. The builder reports stage 4 against stage 5, not a set with `&off=hit-stop` alone. Audit,
  2026-12-29, on the finished game: the P2 clip was recorded with and without `&off=hit-stop`
  (`&off=9` in both). Frames 0 to 7 are the same files in both sets, and frames 30 to 39 of the set
  with the hit stop are the same files as frames 27 to 36 of the set without it: three more frames
  hold step 1487, and the set ends at step 1516 in place of 1519. Synthetic, browser:
  `eventsDigest()` gave 47de70a9 at every stage, with 2700 ticks at stage 4 and 2771 at stage 5 for
  2700 steps; with `setLayer('hit-stop', false)` the rest of the demo ran 2467 steps in 2467 ticks;
  leaving stage 5 inside a hit stop gave time scale 1 and freezeLeft 0. Synthetic, node: the layers
  asked for 12 freezes (9 of 3/60 s on husks, 2 of 4/60 s on the keeper, 1 of 6/60 s on the final
  blow) and the run took 70 to 71 more ticks. On a one-step swing a press made in the freeze gives
  swing-started in the step after the hit and never again. With the start values the same press
  starts no swing, with or without a freeze: the striking swing has 24 steps of recovery left and
  the buffer holds a press for 9. Real keys (builder): one real swing and one hit at stage 5. Not
  run: 0, 30 and 60 ms played on this hit; a whole run with real keys at stage 5. The three lengths
  are start values that no person has tried.
- Decision: keep

## 47 · 2026-12-28 · stage 5, layer 13: camera shake
- Change: Layer 13 on: each hit moves the camera across the road and up by a swing at 17 Hz that
  dies away over 0.2 s; 0.05 m for a husk, 0.1 m for the keeper, 0.18 m for the final blow. With
  ?shake=0 or reduced motion no shake starts.
- Player should notice: The weight of the hit, through the camera. With the shake off the hit still
  reads from the mark, the fallen pose and the flash.
- Check: ?stage=5&demo=1 against ?stage=5&shake=0&demo=1 through the first hit: 13 ticks with an
  offset of 0.0445 m at the most against zero on all 273 ticks, with the same 3 frozen ticks, 7
  flash ticks, 14 sparks and 18 arc samples. P5 clip: keeper and both kerbs stay in the frame (not
  recorded yet).
- Result: Synthetic, browser (ticks driven by `window.__duskway.advance`): the two runs gave the
  numbers of the Check line, and the offset was zero at the end. Audit, 2026-12-29, on the finished
  game: the P2 clip recorded with and without `&off=13` (`&off=9` in both) differs on frames 7 to 18
  and on no other, 12 frames for the 0.2 s of the shake, and on those the difference runs over the
  whole frame, as a moved camera gives. Synthetic, node: offset (0, 0.06, 0) in the tick of a keeper
  hit, never longer than 0.1 m, exactly zero after 0.2 s; with options.shake false, zero on all 30
  ticks with the same freezes and events. Lead, on the stage 5 and stage 6 frames at P2: both kerbs
  and the next husks stay readable. Not run: the P5 clip, which nobody recorded, so "keeper and both
  kerbs stay in the frame" under the shake of a keeper hit is not shown. The browser's
  reduced-motion setting was not switched: the pane reports it false and the builder found no way to
  set it, so that path is covered through `?shake=0` only.
- Decision: keep

## 48 · 2026-12-28 · stage 5: slow motion on the final blow
- Change: Inside the layer hit-stop: on the one hit that takes the keeper's last hit point
  (isFinalBlow), after that hit's stop, the layer asks ctx.slow for a scale of 0.3 for 0.7 s of tick
  time. It has no switch of its own.
- Player should notice: The final blow lasts longer: the keeper's fall, the sparks and the knock
  play out at a third of the speed, then the run goes on to the gate at full speed.
- Check: P6 clip (?fromStep=2555) with and without &off=hit-stop. Time scale after the final blow at
  step 2559: 0 for 6 ticks, 0.3 for 42 ticks, then 1. Asked for once in the demo, with the last of
  12 hits. A real Enter 12 ticks in: time scale 1 and a fresh record. The sound is not slowed: it
  runs on the audio clock.
- Result: Synthetic, node: after the third blow on the keeper the time scale reads 0 for 6 ticks,
  0.3 for 42 ticks, then 1; the slow motion is asked for once, with the last hit only; a restart one
  tick or 20 ticks into the final blow gives time scale 1 and a record equal to a fresh one.
  Synthetic, browser: at step 2559 the time scale is 0 for 6 ticks, then 0.3. Real key (builder,
  `?stage=5&demo=1`, ticks driven by advance): Return 12 ticks after the final blow, at time scale
  0.3, gave run 2 with time scale 1, `recordAtStart` equal to fresh and 1 live voice. Lead (record
  mode, from step 2529, 66 frames, every second tick, 640x360): at stage 4 the keeper falls with no
  feedback; at stage 5 the keeper flashes, sparks fly and the slow motion holds the runner near the
  keeper at frame 40. The lead's notes also put the stage 4 runner "at the gate by frame 40". Audit,
  2026-12-29, on that frame: it is step 2609, and the runner, at 260.9 m, has passed the fallen
  keeper at 258.4 m and is 9.1 m short of the gate line at 270 m. The P6 clip with and without
  `&off=hit-stop` of the Check line is not among the sets the builder reports. Audit, 2026-12-29, on
  the finished game: that clip was recorded, 70 frames from step 2555 with `&off=9`, with and
  without `&off=hit-stop`. Frames 0 to 4 are the same files in both sets, frame 4 being step 2559,
  and frames 60 to 69 of the set with the layer are the same files as frames 24 to 33 of the set
  without it: the run with the hit stop and the slow motion is 36 frames behind, which is 6 held
  ticks and 42 ticks at 0.3 in which 12 steps run. The slow motion has no switch of its own:
  `?off=hit-stop` switches it together with the hit stop. Not run: the scale 0.3 and the 0.7 s tried
  by a person.
- Decision: keep

## 49 · 2026-12-28 · stage 5, layer ambience: the wind
- Change: Layer ambience on: one wind bed, an 8 s loop of seeded noise with one swell, through a
  low-pass at 420 Hz at a gain of 0.18. It starts once at run-started, or when the layer comes on in
  a run in progress, and drops to 0.3 under run-failed and run-won.
- Player should notice: The road has air around it between events; it never covers the air sound or
  a contact.
- Check: Offline render of the wind alone over 8 s: peak 0.041 (-27.8 dBFS), 17 dB under the air
  sound's peak. Fake context and real page: 1 live voice after a restart, never two; M off gives 0
  voices, M on gives 1. A level-matched listening comparison decides whether it stays. Listening not
  done.
- Result: Synthetic, browser, offline render: the wind alone over 8 s peaks at 0.041. By the
  reported peaks that is 8.7 dB under the air sound (0.111, entry 39) and not the 17 dB of the Check
  line; 17 dB is its distance from the attack layer (0.290, entry 41). Synthetic, node, fake
  context: wind 1 on the demo run, and 3 s after its end 1 voice, the wind. Real keys (builder):
  after Return and Space, wind 1 and 1 live voice 0.9 s later; M off gave 0 voices and M on gave 1,
  the wind started again for the run in progress. Not run: listening. Kept as built; whether the
  wind stays is open until a person compares it at matched level.
- Decision: keep

## 50 · 2026-12-29 · the final blow is one predicate
- Change: `isFinalBlow` moved from src/stages/5-feel.js to src/state.js, which stage 5 and the sound
  both import; 5-feel.js hands the same function on, and src/audio.js starts the keeper's fall by it
  in place of its own copy of the condition (the keeper, and felled). Nothing else touched.
- Player should notice: Nothing. The slow motion, the longest hit stop, the largest shake and the
  keeper's fall read one condition, so they stay together if the end of a run is ever redefined.
- Check: node: the keeper's fall starts for the hit `isFinalBlow` names and for no other; the export
  of 5-feel.js is the function of state.js; the route places one keeper. Browser: the events digest
  at stages 1 to 6, and P2 recorded at stages 1 to 6 against the lead's frames from before the
  change.
- Result: Found by hit-feel:hit-contract-auditor on reading: both copies were true for the same hit,
  so nothing fired wrongly. Synthetic, node (Node 24.22.0): 155 pass and 0 fail in the game folder,
  with one new test in tests/audio.test.mjs, one new assertion each in tests/feel.test.mjs and
  tests/route.test.mjs, and the read zone test of entry 33; `npm run check` in the repository root
  exits 0 with 430 pass and 0 fail. Synthetic, browser: `eventsDigest()` on a `?stage=6` page
  returned same true and 47de70a9 at stages 1 to 6; P2 recorded at stages 1 to 6 gave the same six
  files as the lead's. Not run: listening, as for every sound entry. Not covered:
  a route with two keepers, where the predicate would name each keeper's last hit; the route places
  one, and a test now holds that.
- Decision: keep

## 51 · 2026-12-29 · a window that loses focus leaves the demo's steering alone
- Change: The `blur` listener of src/input.js lets go of the steering only when a key or a touch
  button is held; before, it set the steer value to 0 with nothing held as well. Nothing else
  touched.
- Player should notice: Nothing in live play. The scripted demo and a recording still steer round the
  stone blocks when the window loses focus.
- Check: node: the demo played through src/input.js with one blur 10 steps into its first steer hold,
  on the source from before the change and on the source after it; the source after it with a blur
  after every tick of the run; a test in tests/view.test.mjs that blurs during a steer hold.
- Result: Found by a code review on 2026-12-29. Synthetic, node (Node 24.22.0): with one blur at
  step 651 the source from before the change lost the run, cause block, by block-1 at step 692
  (digest fd1ffc09), and the source after it won at step 2700 with digest 47de70a9, the digest
  without a blur; with a blur after every tick the source after it gave the same step and digest.
  `node --test` in the game folder: 155 pass and 0 fail. Synthetic, browser, by the lead on the changed source: `eventsDigest()`
  gave 47de70a9 at stages 1 to 6, and the nine sets behind the README media, 264 frames recorded
  again, equalled the first recordings byte for byte, with no console error. Real key events: Enter,
  Space, D and the stage keys 4 and 5 answered. The other browser checks in this file are from
  before this change. Not run: a real loss of focus during a recording.
- Decision: keep

# The second build, 2026-12-29

The owner saw the first build and said that its last stage is not a finished game. Entries 52 to 60
are the answer. They are larger than one variable: each adds one stage or one rule, and the frames
hold the same moment, step 1269, before and after. "Looked at" means captured frames, by the lead.

## 52 · 2026-12-29 · three regions, checkpoints and enemies that wake
- Change: The road is 540 m in three regions. Each region starts with a checkpoint. An enemy sleeps
  until the runner is 42 m away, and is placed by where it is met. The stalker is new.
- Player should notice: A journey with a beginning, a middle and an end, and a loss that costs one
  region and not the whole road.
- Check: node: the demo wins; an enemy is met at its place from 0, 180 and 360 m; 200 seeds.
- Result: Digest 02a0c461, run-won at step 5400. The first version met enemies up to 3.3 m late after
  a checkpoint and had a stone in a stalker's way; five failing tests showed both, and both are fixed.
- Decision: keep

## 53 · 2026-12-29 · rigged characters
- Change: The cone and the slabs give way to four rigged characters. The pose is worked out from the
  step count (src/cast/poses.js). The legs keep running while the arms and hips swing.
- Player should notice: Who the warden is, who the enemies are, and what each is about to do.
- Check: frames/53-characters-before.png and -after.png; the staff's path measured from the bones.
- Result: The staff reaches 1.3 m and the rule strikes at 3 m, so entry 56 adds a trail that long.
- Decision: keep

## 54 · 2026-12-29 · the world
- Change: Ground with banks and hills, three pavings, 50 models placed as an autumn wood, a graveyard
  and a ruined court, arches at the checkpoints, a gate with doors that open.
- Player should notice: A place, and which part of the road this is.
- Check: frames/54-world-before.png and -after.png; tests that nothing solid stands on the road and
  nothing tall comes between the camera and the runner.
- Result: 75 more draw calls at most, without shadows. The obstacle at 277 m had the colour of the
  flagstones and could not be read in time: it is a coffin now.
- Decision: keep

## 55 · 2026-12-29 · the air of each region
- Change: Sky with cloud and moon, fog and light that follow the region, lantern light, leaves, wisps
  and embers.
- Player should notice: Gold in the wood, blue over the graves, red before the gate.
- Check: frames/55-atmosphere-before.png and -after.png; nine frames over the three regions.
- Result: The first clouds had a seam behind the start, where the title looks: they are two pictures
  now. Leaves close to the camera were too large and start 2 m behind the runner.
- Decision: keep

## 56 · 2026-12-29 · a trail as long as the rule
- Change: The swing drags a crescent of light from 1 m to 2.9 m. The staff is in front of the body in
  the first step that can strike. The bones of a felled enemy fly to its own side of the road.
- Player should notice: What looks in reach is in reach.
- Check: frames/56-hit-feel-before.png and -after.png; the frames of three swings.
- Result: At first the leading end lay on the road like a sheet of paper: both ends run out to a point.
- Decision: keep

## 57 · 2026-12-29 · finishing for the new scene
- Change: Bloom on eyes, flames, the trail and the moon. The flash of a struck body stays below the
  threshold.
- Player should notice: Light that glows, and a keeper that does not burn out the frame when struck.
- Check: frames/57-finishing-before.png and -after.png; the keeper's three hits.
- Result: With the old flash colour the keeper turned into a white blaze a third of the frame high.
- Decision: keep

## 58 · 2026-12-29 · title, loss and win
- Change: Camera shots for the title, the way into the run, a loss and the win (src/shot.js); screens
  for each; a road line, region names and the keeper's bar.
- Player should notice: That the game begins and ends.
- Check: page screenshots at 1280x720 and 390x844; frames of the camera moves.
- Result: The first move into the run went through the warden's hat and the first win shot lost the
  warden for half a second. Both go round the warden now. Entries of the page in real time: not run.
- Decision: keep

## 59 · 2026-12-29 · music, steps and wind
- Change: A loop at 72 beats a minute in D minor with a part for danger and a pulse for the keeper,
  footsteps tied to the run clip, wind with a colour for each region.
- Player should notice: Where the danger is, before it is seen.
- Check: offline renders measured with the script of game-audio.
- Result: The whole demo run at -25.4 LUFS, true peak -3.0 dBTP. Not run: listening. Nobody has judged
  how it sounds.
- Decision: keep, until a person has listened

## 60 · 2026-12-29 · enemies that strike
- Change: An enemy in reach raises its weapon, timed so that the blow lands at the touch. After a loss
  the others stand guard.
- Player should notice: A hit is being faster, and a loss is being struck.
- Check: node: each moment shows its own clip; frames of a loss and of the keeper fight.
- Result: Before, no enemy attacked until it had already won. No rule changed: the digest is the same.
- Decision: keep

## 61 · 2026-12-29 · a faster run
- Change: runSpeed 6 to 7.5, steerSpeed 3 to 4.5, reach 3 to 3.4 m, one step more in which a swing can
  strike, two steps less recovery. The picture is drawn between two steps (viewOf in src/run.js).
- Player should notice: Speed, with the same time to answer.
- Check: node: the demo wins on the seed and on 60 others; simulated players.
- Result: 72 seconds from start to gate. Not run: a person's judgement of the speed.
- Decision: keep

## 62 · 2026-12-29 · minds and hearts
- Change: A state machine for each kind (MINDS in src/state.js), the archer and its bolts, a keeper with
  four hits and a shield, three hearts.
- Player should notice: That an enemy answers what they do.
- Check: simulated players with 50, 83, 117 and 167 ms of error; every mix of hits and blows taken in the
  keeper fight.
- Result: Before hearts, a player with 83 ms of error needed 11 tries at the median: too hard. With them
  the second. The keeper could still have been standing at the gate after a long fight, so it moved 18 m
  up the road: the longest fight now ends 14 m before the gate.
- Decision: keep

## 63 · 2026-12-29 · movement
- Change: Seventeen more clips from the same pack, three strikes in turn, a full turn for the last hit
  point, lean, capes moved in the vertex shader, dust, bones.
- Player should notice: That no two exchanges look the same.
- Check: frames of a leap, a dodge, a bolt, the shield, a blow taken and the last strike.
- Result: The last strike did not turn at first: the pack keeps that turn on the root joint, which the
  mask for the upper body left out. The first bolt was too small to see and the first dust had the colour
  of the road. The digest is the same at all eight stages.
- Decision: keep

## 64 · 2026-12-29 · menus
- Change: src/menu.js, a stack of screens with title, pause, settings, how to play, stages, loss and win;
  src/settings.js. The stage line left the corner: it shows only when a stage below the last is on.
- Player should notice: One place for everything, with keys or mouse.
- Check: real key presses at 846x907, screenshots at three sizes, node tests on a small fake page.
- Result: The end screens put the warden behind the words in a window as high as it is wide. The camera
  aims beside the figure now. Not run: a screen reader, a phone.
- Decision: keep

## 65 · 2026-12-29 · sounds for the new events
- Change: A string, the crack of a bolt, the ring of the shield, a rush of air, a blow; music and effects
  each on a level of their own.
- Player should notice: An archer before it is seen.
- Check: offline render measured with the script of game-audio.
- Result: The whole demo run at -24.9 LUFS, true peak -3.3 dBTP. Not run: listening.
- Decision: keep, until a person has listened

## 66 · 2026-12-31 · the opening
- Change: Between the title and the run, 7.9 seconds in four shots: through the bars of the shut gate, the
  first husk getting up, the warden lifting the staff, and up from behind the warden into the follow camera.
  cutscenes/opening.json, src/cutscene.js, a screen of its own with Skip and Pause, four sounds.
- Player should notice: That there is no way back, and what is waiting on the road.
- Check: scene-check of the cutscenes plugin on the plan; node: every way out leads to the same run; the same
  with real key presses in a headless browser; stills at three frame shapes.
- Result: The first cut of the shot of the warden began in the middle of the clip's hop, and a bar of the gate
  stood before the warden: both moved. The same digest at all eight stages. The opening's loudest second is at
  -10 dBFS in an offline render, below a hit of the run. Not run: a person who watches it with sound.
- Decision: keep, until the owner has seen it

## 67 · 2026-12-31 · a green flash on the ground
- Change: The ground clamps its vertex colour (src/world/surfaces.js).
- Player should notice: Nothing. Before, a green light flashed for one frame far down the road.
- Check: every frame of the opening and of the whole demo run searched for green by a script, before and after,
  at 1280x720 and the run also at 960x540.
- Result: At 1280x720 two frames of the run flashed (steps 151 and 709) and two of the opening; after, none in 4,448
  frames of the run and 470 of the opening. At 960x540 it never showed. With edge smoothing the colour ran out of its
  range on a triangle seen edge-on, and the bloom spread that one pixel.
- Decision: keep

## 68 · 2026-12-31 · the sound switch is kept, the pause sees a lost window, larger words
- Change: The sound switch is a setting like the others (src/settings.js), so it is stored. The run also pauses when its
  window is no longer the one in use. Words in menus and on the pause button grow with a wide window (index.html). A page
  longer than the window follows the arrow keys (src/menu.js).
- Player should notice: Sound switched off stays off at the next visit. Nobody loses a heart to a window beside the game.
- Check: engine-web:web-interface-check at seven window sizes with real key presses, before and after; node tests.
- Result: Before: the sound was on again after a reload; "Back" on the page of keys was chosen and out of sight in a low
  window; key names were 12 px on a 1080p screen. After: no fault. Not run: a controller, which the game does not read, a
  phone in the hand, and whether effects and music really change with their sliders.
- Decision: keep

## 69 · 2026-12-31 · feet that hold the road
- Change: The run covers 3.4 m a round, as its clip does, and not 4.2. Every enemy walks by the metres it has come and
  not by a clock. The legs keep the run through a swing, and walk on under a chop or a slash. The sideways run counts 17%
  and not 60% (src/cast/poses.js, src/stages/4-characters.js). The first walk of the opening covers 1.6 m, not 1.25.
- Player should notice: Nobody skates, and a stalker does not glide while it slashes.
- Check: a log of every joint in every step of three runs played with key events (the demo run, one with every mistake once,
  one that hammers the keys), read by motion-check of the character-motion plugin, before and after.
- Result: A foot slides 1.6 cm in the runner's run and not 3.8, 4.2 in the strike and not 19.0, 2.2 under a husk and not 9.2.
  10 cm are 8 pixels across under the runner at 1280x720, and 4 under a husk at 6 to 12 m, so what is left is not seen and no foot is locked. The runner takes
  4.4 steps a second and not 3.6, a husk about 3.5: footsteps and dust come that much more often. Not run: listening.
- Decision: keep. The owner watched the old and the new run side by side, without sound, and asked for the pull request

## 70 · 2026-12-31 · one way for every change of movement
- Change: Each pose has a name for what the figure is doing. When it changes, the actor fades from the pose on the screen,
  counted in steps, over 0.03 to 0.3 s. Most fades made by hand are gone. A new run and an enemy out of sight are a cut.
- Player should notice: The archer no longer falls forward for a moment after it has reloaded; the husk no longer nods
  before it leaps.
- Check: the same three logs; a swing broken off by a blow at each of its 33 steps; a second of freeze.
- Result: Jumps at a change of movement: 107 in the three runs, the largest 126 degrees; after, 5, the largest 26. The strike itself is left out: it
  is 85 degrees in one step on purpose. Broken off, the largest step is 49 degrees and not 110. In a freeze nothing moves
  but the idle of the keeper and the archers, as before. One step without drawing takes 0.2 ms and not 0.1.
- Decision: keep. The owner watched the old and the new run side by side, without sound, and asked for the pull request

## 71 · 2026-12-31 · knees that do not snap, and a leap that pushes off
- Change: The clips stretch a leg fully and fold it by up to 60 degrees in the next frame. The last part of the reach is
  now taken smoothly and never to the end (softKnee). A husk walks on until its feet leave the ground, and not
  into a crouch that glides.
- Player should notice: Calmer legs under everybody, and a leap that begins with a push.
- Check: the three logs, tests/cast.test.mjs, and strips of six moments from the side, old and new, judged by an agent that
  did not know which was which.
- Result: With the quicker steps of entry 69 the knees of the husks jumped 55 times in the demo run; after, once. The agent took the new one five times out of six and saw no difference in the
  run. It called the walk of a husk somewhat busy. The events of the three runs are the same as before
  (1986168a, 132855b8, 0b25e4c5), the first at all eight stages. Left as they are: archers and stalkers rise from their bones with jumps of up to
  140 degrees, more than 40 m away; with the steer keys hammered the feet lag behind for some steps.
- Decision: keep. The owner watched the old and the new run side by side, without sound, and asked for the pull request

## 72 · 2027-01-01 · a calmer shamble
- Change: The husks that shamble (every second one) cover 0.99 m in a round of their clip and not 0.8 (src/cast/poses.js). The upright
  ones keep 0.81.
- Player should notice: Half of the husks come on with slower steps at the same speed.
- Check: how far a sole that lies flat slips, worked out from the clip at both strides; the three logs of entry 69 again;
  strips of two husks from the side, old above new.
- Result: 2.8 steps a second and not 3.5. At the end of a footfall the sole is 2.1 cm from where it began and not 7.6;
  what the clip itself slips on the way stays (11 cm a footfall, a fifth less for each metre). The upright walk ends
  within 0.3 cm at 0.81 m. The toe joint in the logs hardly changes: 4.9 cm a footfall and not 4.3, with fewer footfalls. The events of the three runs are the same. Not
  run: a person who watches it.
- Decision: keep, until the owner has seen it
