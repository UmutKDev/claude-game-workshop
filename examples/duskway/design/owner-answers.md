# Owner's answers: Duskway

> Written for the first build: six stages, 270 m, no outside assets. The second build is in [finished-game.md](finished-game.md), which is right where the two disagree.

Given on 2026-12-28 by the lead of this build, for the owner, who asked for the example and left its
design choices to the lead. Each line settles a question or a conflict that the role documents in
this folder left open. A role that reads this file may mark the matching statement [decided] and
name this file as its source. This file is the owner's word; it is not one of the role documents.

## The game

1. Slice and order. The first playable slice stays as design/vision.md has it: the swing, the husk's
   touch, the retry. Steering, stone blocks and the road-edge fail follow at once as milestone 2,
   still in the blockout and before any other stage. The game the README shows has all the owner's
   rules at every stage.
2. The keeper's touch ends the run, as a husk's does.
3. R or Enter also starts the first run. Start and retry are one input.
4. Difficulty: a first-time player should reach the gate within about five tries. Mashing the swing
   key need not lose, and there is no fixed mash test.
5. The quiet approach before the keeper is wanted.
6. Milestone 2 values are the game designer's to add to design/gdd.md: the road's width, the steer
   speed, a block's size, the offsets of enemies and the width of the swing. The level designer then
   places the blocks.

## Stages

7. Stages switch as 1 to N only. No other combination needs a look or a test. Inside a stage every
   layer has its own switch.
8. A stage changes no rule. The same scripted inputs raise the same events at the same steps at
   every stage. A hit stop may give a player more real time.
9. A stage switched on in the middle of a run builds its look from the current state. What a stage
   starts at `run-started`, such as the wind, starts when the stage is switched on if a run is in
   progress. Full equality with a fresh load is required only from the next `run-started`.
10. Extra keys are allowed: 1 to 6 switch the stage while the game runs, and M turns the sound off
    and on. Camera shake is turned off with `?shake=0` and by the browser's reduced-motion setting;
    it needs no key.

## Look and sound

11. The look: yes to "pale stone to steer by, a dark figure with a warm light to strike", with a
    pale teal runner. Stage 1 may use several grays and carries the marks, the staff pose and the
    fallen pose.
12. The keeper shows its hit points on its body only, as three marks. There is no number on the HUD.
13. README frames carry no plate. A stage label is drawn only by `?caption=` in record mode.
14. All sound belongs to stage 5; stages 1 to 4 are silent. No music and no footsteps. The mix is
    judged on laptop speakers and on headphones, and the one fixed line is no clipping.

## Technology and checks

15. three.js loads from the host the template's import map names, so the game needs the network the
    first time it loads; no copy of three.js lives in the project. The import map gets a
    `three/addons/` entry at the same 0.188.0.
16. Serving: any static file server from the project folder, for example
    `python3 -m http.server 8770`. Node 18 or later runs the tools and the tests.
17. Measuring machine: the lead's work machine, a macOS laptop, in a Chromium-based browser, at a
    frame of 1280 by 720 with pixel ratio 1. The refresh rate is read from the browser when the
    baseline is recorded. Frame times are measured after each stage with stages 1 to N on. The exit
    line is stage 6 within 16.7 ms at the 95th percentile. If a layer has to yield, the order is
    the vignette, then the dust, then the bloom, then the size of the shadow map.
18. Readability is judged on captured frames, by the lead and by render-pipeline:frame-reviewer.
    Nothing in the project measures a pixel.
19. Playtests: the lead plays with real keys in a browser. A scripted demo is reported apart, as
    synthetic.
20. README media: one still of the comparison frame for each stage, shown as an animation and as a
    sheet; one clip of a hit without and with stage 5, side by side; one clip of the finished run.

## Technical settlements

The technical director may reword these in design/tdd.md. The conflict numbers are those of
design/production-plan.md.

21. `run.js` raises `run-started`; `state.js` raises the other five events (C12).
22. Times in `tuning` are whole steps of 1/60 s, and design/gdd.md states them as steps (C5).
23. `swing-started` carries `windupSteps`, `activeSteps` and `recoverySteps`, so the sound needs
    nothing else (C13).
24. `hit.point` carries a distance and an offset; the view adds the height from the body it draws
    (C14).
25. `input.js` hands every key or pointer gesture to an optional gesture callback, which the sound
    uses to resume its audio context (C9).
26. The event log and the press log of `window.__duskway` run on through a restart. Each entry
    carries its run number, and a restart is logged as a press (C11).
27. Record mode addresses a frame by step: `?fromStep=<s>` runs the demo without drawing until that
    step, then sends `?frames=<n>` ticks. Capture points are named by event, and a tool prints their
    step numbers (C16).
28. The hit stop is a stage 5 layer with the id `hit-stop`. Its lengths live with the other stage 5
    values, not in `tuning` (C20). The slow motion on the final blow asks the same owner of time
    for a scale between 0 and 1.
29. A command of tools/make-media.mjs compares two recorded sets byte for byte (C10).
30. The follow camera's distance, height, look-ahead and field of view are constants of `scene.js`,
    set on capture point P2 of design/levels.md by the method of
    render-pipeline:follow-camera-readability (C19).
