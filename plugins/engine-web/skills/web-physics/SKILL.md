---
name: web-physics
description: >-
  Gives a browser game physics that holds: an engine or a few own lines, the traps of the project's
  Rapier version, a walking figure for stairs and lifts, and a check that plays the game without a
  picture. Use when things fall through or hop on the ground, a figure fails on a lift, or a game
  differs at 144 Hz. Not for hits (engine-web:web-hit-events).
---

# Web physics

Physics faults hide from a still picture: a ball that falls through the floor in one of three drops, a
figure that cannot walk on a lift, a game that runs twice as fast on a fast screen. This skill picks the
engine, avoids its known traps and lets a script play the game and look for the rest.

Source notes: none. This skill is this marketplace's addition.

Written against [Rapier](https://github.com/dimforge/rapier) 3D (Apache-2.0, npm
`@dimforge/rapier3d-compat`) 0.19.3, 0.20.0 and 0.21.0. The three files in `kit/` and every number here
were run with all three in Node 24 on one computer; no phone was measured. The 2D package
`rapier2d-compat` was not tried.

## An engine or own lines

What the player steers closely is written in own lines. What falls, topples, piles up or hangs is left
to the engine. A mix in one figure, half steered and half pushed around, is the worst of both.

| Game | Movement |
| --- | --- |
| Runner, 2D platformer, grid, cards, world of cubes | Own lines: upright boxes, one axis at a time. No engine to load |
| Hundreds of enemies | Own circles that push each other apart |
| A 3D room of upright boxes: stairs, a lift, crates that slide and never tip | Own lines too. In a trial of four such rooms two judges found the one without an engine the smoothest |
| A figure on foot in 3D where crates tip and tumble, or with slopes, turning doors and meshes | `kit/walker.mjs` on Rapier |
| Towers, dominoes, slingshot, rolling and falling things | Rapier bodies |
| A toy car | Collision from the engine, driving feel from curves. If `game-genres` is installed, load `game-genres:genre-playbook` and its racing page; if it is not, name it as a suggestion |

## Do this

1. Read the version the project loads and keep it. Then ask that very file which traps it has; the
   three versions trade faults, so neither the newest nor the oldest is the safe one:

   ```bash
   node "${CLAUDE_SKILL_DIR}/kit/rapier-card.mjs" node_modules/@dimforge/rapier3d-compat/rapier.mjs
   ```

   From 0.20.0 on the file is `dist/rapier.mjs`. Each line says yes or no, what was seen and what to do. A
   page that loads Rapier from a CDN has no such file: read the version in the address, take the page
   `references/rapier.md`, and offer to download that one file for the trial.
   For a new project take the version from the table in `${CLAUDE_SKILL_DIR}/references/rapier.md`, and
   ask the user before anything is downloaded.
2. Keep the rules and the physics in a module that touches neither the page nor three.js, with one
   function for a drawn frame. Forces, input and events belong inside the step, never in the frame:

   ```js
   const STEP = 1 / 60
   function frame(seconds, keys) {
     rest += Math.min(seconds, 0.1)            // a slow frame may not ask for ever more steps
     for (; rest >= STEP; rest -= STEP) {
       rememberPlaces()                        // for drawing between two steps; also after a restart or a teleport
       movePlatforms(); walker.move(wish(keys), jumpPressed()) // a press waits here until a step has used it
       world.step(events); readEvents(events)  // after every step: read once a frame, half of them were gone
     }
     draw(rest / STEP)                         // between the remembered place and the new one
   }
   ```

3. Build the ground from few pieces. One box, or one mesh or height field with the flag
   `FIX_INTERNAL_EDGES`; a row of separate boxes makes a rolling ball hop by 19 to 25 cm. Read the three
   warnings about that flag in `references/rapier.md` first.
4. Give small or fast things `setCcdEnabled(true)`, make floors and walls thick, and give loose things a
   sphere, a capsule or a few boxes. A triangle mesh is for things that stand still.
5. For a figure on foot copy `kit/walker.mjs` into the game and read
   `${CLAUDE_SKILL_DIR}/references/walking-figure.md`. If the `threejs-skills` plugin is installed, its
   `threejs-skills:threejs-physics` shows Rapier in three.js. Its short figure code was run here: trigger
   zones stop it, a held jump climbs a slope of 85 degrees, and it hardly walks on a lift.
6. Avoid the four ways to end the whole physics world, listed in `references/rapier.md`. The most
   common: reading a body after it was removed.
7. Restart by freeing the world and building it again with the same function, in the same order. Putting
   things back one by one forgets speeds, sleep and joints; `walker.place()` is for a teleport in play.
8. Write a small adapter as the head of `kit/play-check.mjs` describes, and let it play:

   ```bash
   node "${CLAUDE_SKILL_DIR}/kit/play-check.mjs" tests/physics-adapter.mjs
   ```

   When the game cannot run without a page, copy the script to where the page is served from, import it
   there and call `playCheck(create)`. Name in `bodies()` everything that moves: what is not named, for
   example an enemy that runs too fast at 144 Hz, is not checked.

## Verify

- Plant a fault first: call the physics once a frame, or leave out a wall that stands at an edge (where the
  ground goes on behind it, give the adapter `inside`). The check must say FAIL. Then take the fault out again. A check that has never failed proves nothing.
- `play-check` ends with no FAIL, and each line marked `--` is reported to the user as not run.
- The figure walks the user's own level: every stair, slope, lift, door and coin, once by script and
  once with real keys (`engine-web:web-real-input-playtest`).
- A new speed, size or Rapier version runs both scripts again.
- How it feels (weight, jump height, speed) was not judged by any script. Say so and ask the user to
  play; if they find it floaty, change gravity and jump height together, not one alone.

## Common mistakes

- One drop from one height as the test for falling through. Faults sit at certain speeds: take twenty
  heights that are not whole numbers.
- "It did not hop" when it fell through the ground instead. Look at the lowest point too.
- Friction as `speed *= 0.96` in the frame. Use `speed *= Math.exp(-c * STEP)` in the step.
- An impulse, a timer or a random number taken once a drawn frame.
- Making the splinters in the moment something breaks. In two of four test games the picture stood still for 40
  to 60 ms there, while the physics took under 5. Make and draw them once at the start, out of sight.
- Recording input by the second for a replay. Record it by the number of the step.
- A bounded energy sum as proof. It called sound bounces faulty and missed a real fault.
