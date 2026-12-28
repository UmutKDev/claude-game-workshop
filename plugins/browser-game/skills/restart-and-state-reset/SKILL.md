---
name: restart-and-state-reset
description: >-
  Makes a restart return a browser game to its initial state and proves it by comparing snapshots. Use
  when score, timer or speed carries over, the player moves without input after a retry, a sound
  doubles, or the game runs faster after every restart. Türkçe: yeniden başlatınca skor sıfırlanmıyor,
  restart sonrası oyun hızlanıyor, oyun sıfırlanmıyor. Not for the playtest sequence
  (browser-game:real-input-playtest).
---

# Restart and state reset

After a restart the game is in the state a fresh page load gives, and that is shown by comparing two
snapshots, not by looking. The retry the player uses is the restart key, so that is the path under
test.

Source notes: post 03 (task table row "03 · Web sürümünde yeniden başlama"), the melee hit test table (finisher row: time scale after restart), and the driving and flight test route, step 1 (the reset action).

## What must return to its initial value

| State | How it survives a restart | What the player notices |
| --- | --- | --- |
| Score, collected items, lives | counters kept outside the run's state, or only the HUD text is cleared | the new run starts with old points, or an item is already gone |
| Timers and elapsed time | a timeout or interval from the last run is still pending | the clock starts above zero; a late callback hits the new run |
| Time scale | a restart during slow motion or a freeze | the new run is slow or frozen |
| Velocity and smoothing | a body keeps its velocity; a camera or blend filter keeps its previous position | the player drifts at start; the view slides in from the old spot |
| Held input | the key is still down, or its key-up was lost when the window lost focus | the player moves before any key is pressed |
| Buffered input | a press queued before the fail is still waiting in an input buffer | an attack or a jump fires at the start of the new run with no press |
| Spawned objects | meshes, bodies or particles added during the run stay in the scene | leftovers on screen, and memory and draw calls that grow per restart |
| Event listeners | start code attaches listeners again | one press acts twice, then three times |
| The loop | restart begins a second animation loop | the game runs faster after every restart |
| Audio | a loop keeps playing and is started again | doubled or overlapping sound |
| Random sequence | the generator carries on from where the last run stopped | "the same seed" gives a different level |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`) and keep the
   existing controls, including the restart key the game already has.
2. Reproduce on a fixed seed. Start, play until every row you can reach has changed (score above 0,
   moving, a key held), fail, restart. Write down what is wrong before editing.
3. Take inventory. Search the code for what a run can touch: variables outside the state object,
   `setTimeout`, `setInterval`, `addEventListener`, `requestAnimationFrame`, `setAnimationLoop`,
   `scene.add`, and audio play calls. Each hit is either created once at boot or belongs to a run.
4. Prefer the structural fix. Keep everything a run changes in one state object built by one
   function, and let restart replace the object. The view copies state onto meshes every frame and
   holds nothing of its own. Then there is no list of fields to forget. A slice made from this
   plugin's template works this way: `reset(seed)` in `src/game.js`, and the restart branch of
   `update()`.
5. Clear what lives outside that object in one restart path, once each: pending timers, the time
   scale, buffered presses, view smoothing, spawned objects, and audio. If `hit-feel` is installed,
   also load `hit-feel:hitstop-and-time` for the time scale and `hit-feel:input-through-freeze` for
   the buffer, whose `clear()` is made for restart; if it is not, name them as suggestions and
   continue.
6. Create listeners and the loop once at boot. A restart never adds a listener or starts a loop.
7. Settle held input with two layers. The input layer drops everything held when restart is
   pressed and when the window loses focus, and ignores key auto-repeat. The rules ignore a channel
   until they have seen it released. Either layer alone leaves a gap.
8. Change one thing at a time and rerun the same sequence on the same seed.

For removing three.js objects and freeing their geometry and materials: if the threejs-skills plugin
is installed, also load `threejs-skills:threejs-fundamentals`; if it is not, name it to the user as
a suggestion and continue. Confirm any API it names against the installed revision
(`browser-game:web-version-facts`).

## How to test it

- **Snapshot comparison.** Load the page and save the state. Start, fail, restart, read the state
  again. The two must be equal field by field. In a slice made from this plugin's template that is
  `JSON.stringify(window.__game)` read twice; in node it is
  `assert.deepEqual(stateAfterRestart, reset(seed))`, as in `tests/game.test.js`.
- **Every phase.** Restart from ready, from playing, after a fail and after a win.
- **A key held across the restart.** Hold a direction, restart, start. The player stays put until
  the key is released and pressed again.
- **Many restarts.** Restart five times, then check that one press still acts once and that game
  time advances one second per real second. This catches added listeners and extra loops.
- **Restart during an effect.** If the game has slow motion or a freeze, restart while it is active
  and read the time scale afterwards.

## Why a page reload is not a restart test

A reload rebuilds the module, the listeners, the audio graph and the loop from nothing. Every leak
in the table disappears, so the check cannot fail. It tests loading. The player's retry is the
restart key, which reuses the page, and that reuse is where the leaks are.

## Verify

- The snapshot after restart equals the fresh snapshot (state the seed and both readings).
- A direction held across the restart does not move the player until it is pressed again.
- After five restarts one key press acts once, and the timer runs at real-time speed.
- No console error appears during restart.

Report which of these were run with real input, which were run in node or by the self-test, and
which were not run. The full start, fail and restart sequence with real keys is
`browser-game:real-input-playtest`.

## Common mistakes

- Clearing fields one by one in a `restart()` function. The next field someone adds is forgotten.
- Clearing the HUD text and leaving the counter behind it.
- Resetting the state and forgetting the view: camera smoothing or a blend between steps then
  slides in from the last run's position.
- Calling the start function on restart when it also attaches listeners or starts the loop.
- Testing with a reload, or with all keys released, and calling restart verified.
