---
name: restart-and-state-reset
description: >-
  Makes a restart return a game to its initial state and a pause stop all of it, and proves both by
  comparing snapshots. Use when score, timer or speed carries over, a sound doubles, the game runs
  faster after every restart, or something goes on behind the pause. Not for driving a browser build
  with real input (engine-web:web-real-input-playtest).
---

# Restart and state reset

After a restart the game is in the state a fresh start gives, and that is shown by comparing two
snapshots, not by looking. The retry the player uses is the restart input, so that is the path under
test. The method is the same in every engine; the calls that create timers, listeners and loops
differ.

Source notes: post 03 (the task table row for restart in the web version), the melee hit test table (finisher row: time scale after restart), and the driving and flight test route, step 1 (the reset action).

## What must return to its initial value

| State | How it survives a restart | What the player notices |
| --- | --- | --- |
| Score, collected items, lives | counters kept outside the run's state, or only the HUD text is cleared | the new run starts with old points, or an item is already gone |
| Timers and elapsed time | a timer or delayed call from the last run is still pending | the clock starts above zero; a late callback hits the new run |
| Time scale | a restart during slow motion or a freeze | the new run is slow or frozen |
| Velocity and smoothing | a body keeps its velocity; a camera or blend filter keeps its previous position | the player drifts at start; the view slides in from the old spot |
| Held input | the key is still down, or its release was lost when the window lost focus | the player moves before any key is pressed |
| Buffered input | a press queued before the fail is still waiting in an input buffer | an attack or a jump fires at the start of the new run with no press |
| Spawned objects | meshes, bodies or particles added during the run stay in the scene | leftovers on screen, and memory and draw calls that grow per restart |
| Listeners and connections | start code attaches listeners or connects signals again | one press acts twice, then three times |
| The loop | restart begins a second update loop | the game runs faster after every restart |
| Audio | a loop keeps playing and is started again | doubled or overlapping sound |
| Random sequence | the generator carries on from where the last run stopped | "the same seed" gives a different level |
| State outside the scene | a value kept where a scene reload does not reach: an object that persists across scenes, a static field, a module-level variable | a full scene reload still starts with old values |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`) and keep the
   existing controls, including the restart input the game already has.
2. Reproduce on a fixed seed. Start, play until every row you can reach has changed (score above 0,
   moving, a key held), fail, restart. Write down what is wrong before editing.
3. Take inventory. Search the code for what a run can touch: variables outside the run's state
   object, timers and delayed calls, listener and signal connections, the calls that start the
   update loop, the calls that add objects to the scene, and audio play calls. Each hit is either
   created once at boot or belongs to a run. For a read-only search with patterns per engine, the
   user can run `/studio-core:audit-game restart`.
4. Prefer the structural fix. Keep everything a run changes in one state object built by one
   function, and let restart replace the object. The view copies state onto the scene every frame
   and holds nothing of its own. Then there is no list of fields to forget.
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
9. For a game that runs in a browser: if the `engine-web` plugin is installed, load
   `engine-web:web-real-input-playtest` for the browser side (the calls to search for, reading the
   snapshot from the page, driving the sequence with real keys); if it is not, name it to the user
   as a suggestion and apply the steps above with the browser's own calls.

## How to test it

- **Snapshot comparison.** Save the run's state at a fresh start. Start, fail, restart, read the
  state again. The two must be equal field by field. Where the rules run without the engine, the
  same check is an automated test: the state after a restart deep-equals a new state built from
  the same seed.
- **Every phase.** Restart from ready, from playing, after a fail and after a win.
- **A key held across the restart.** Hold a direction, restart, start. The player stays put until
  the key is released and pressed again.
- **Many restarts.** Restart five times, then check that one press still acts once and that game
  time advances one second per real second. This catches added listeners and extra loops.
- **Restart during an effect.** If the game has slow motion or a freeze, restart while it is active
  and read the time scale afterwards.

## The pause

A pause is the same promise for a moment: what was, is, when the player comes back. Many games break it. In the patch notes of 40 smaller games on Steam 9 repaired a sound, a cooldown or a shot that went on.

| Must stand still | How it gets away |
| --- | --- |
| Movement, rules, spawning | the loop asks for the pause in some places only |
| Timers and delayed calls | they run on the clock of the engine or the browser, not on the game's |
| Sounds and music of the game | in Unity and the browser sound needs a pause of its own; in Godot and Unreal the pause reaches it, but some sounds are exempt |
| Vibration, and moving shaders | nobody tells them |
| Input of the game | the press that closes the menu, or a key still held, acts in the first moment after it |

The menu, its sounds and its short movements go on. The pause opens in every state, by itself too when the window loses the focus or the controller is gone.

Test: read the state, pause, wait ten seconds with the attack key pressed twice, read again. Equal, field by field, and silent. Then resume with that key held: nothing strikes until it is
pressed anew. Do it in play, in the middle of an attack, in a cutscene and in a talk. What each engine leaves running stands on its page `references/interface.md`, if its plugin is installed:
`engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop`, `engine-web:web-interface-check`; if it is not, name it as a suggestion.
The scale of time belongs to one owner: `hit-feel:hitstop-and-time`, if installed.

## Why a fresh launch is not a restart test

Quitting and launching the game again rebuilds the code, the listeners, the audio and the loop from
nothing. Every leak in the table disappears, so the check cannot fail. It tests loading. The
player's retry is the restart input, which reuses the running game, and that reuse is where the
leaks are. A restart that reloads the whole scene is a valid reset for what the scene owns; test it
the same way, because the last row of the table survives it.

## Verify

- The snapshot after restart equals the fresh snapshot (state the seed and both readings).
- A direction held across the restart does not move the player until it is pressed again.
- After five restarts one key press acts once, and the timer runs at real-time speed.
- No error appears in the console or the log during restart.

Report which of these were run with real input, which were run as automated tests, and which were
not run.

## Common mistakes

- Clearing fields one by one in a restart function. The next field someone adds is forgotten.
- Clearing the HUD text and leaving the counter behind it.
- Resetting the state and forgetting the view: camera smoothing or a blend between steps then
  slides in from the last run's position.
- Calling the start function on restart when it also attaches listeners or starts the loop.
- Testing with a fresh launch, or with all keys released, and calling restart verified.
