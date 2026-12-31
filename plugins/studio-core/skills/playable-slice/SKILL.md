---
name: playable-slice
description: >-
  Reduces a game idea to the smallest loop that can be played from start to retry: one action, one
  goal, one fail condition and a fast restart, with controls and camera before any effect. Use when
  a new game or mechanic is requested, or a prototype has effects but cannot be lost or restarted.
  Not for a problem in an existing game (symptom-triage).
---

# Playable slice

A slice is one loop the player can complete: act, reach the goal or fail, retry. It exists before any
effect is added, so every later technique is judged inside a game that already plays.

Source notes: the document's third example task and its driving and flight test route (steps 1 to 5);
post 02 (00:05.4) boxes first; post 03's prompt, which adds graphics in a fixed order and checks a
screenshot at every step.

## The four parts

| Part | Decide | It is playable when |
| --- | --- | --- |
| One player action | the one thing the player does again and again | every listed control responds |
| One goal | the one condition that ends a run as a success | reaching it shows a clear result |
| One fail condition | the one condition that ends a run as a failure | it can be triggered on purpose |
| Fast retry | the one input that returns to the start | the state after a retry equals a fresh start |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). In an existing
   project keep its engine, version and controls. With no project yet, the engine is the user's
   choice: ask that one question. Do not take it from an example.
2. If the idea has a genre and the `game-genres` plugin is installed, read its page through `game-genres:genre-playbook` first: it holds what belongs into the first
   version, what to leave out and the starting numbers. If the page says that nothing is lost in this genre (a farm, a calm job, a story walk), the fail part is "none", and
   failing falls away in the steps and checks below. Write the four parts in four lines. If the idea needs two actions, keep the one the game cannot
   exist without and park the other. For a new three.js build in the browser, with the engine-web
   plugin installed, the user can run `/engine-web:new-slice`, which starts from the same four parts.
3. Controls first. Driving: accelerate, brake, steer, reset. Flight: direction, altitude, camera,
   return to the route. One track piece is enough to start.
4. Camera next. The player must see what the next decision needs, for example the next turn before the
   point where the driver has to decide.
5. Build goal, fail and retry with plain volumes. No materials and no effects yet.
6. Play the loop: start, succeed once, fail once, retry. In a browser build use real key or touch
   input; with the engine-web plugin installed the user can run `/engine-web:playtest` for that.
   A retry that carries a value over is fixed with `studio-core:restart-and-state-reset`.
7. Fix the frame. Record start position, light, camera distance and the seed of anything random
   (`studio-core:one-variable-iteration`; the user can run `/studio-core:baseline`).
8. Choose two techniques that serve the goal (`studio-core:technique-vocabulary`). For each, write
   what the player will notice, how it is applied and how it is tested.
9. Add the first technique. Replay the same route and compare the same frame with it off and on.
   Then add the second. Never both in one step.
10. Keep shape and material apart. If a slope should affect driving, check the collision surface too.
    A thin asphalt mark may need only a normal map. When testing wetness, tune roughness on its own.
11. After each effect check what the player must still see: do the road edge and the target's
    silhouette survive shadow, fog, exhaust and bloom?
12. If a technique can cost frame time, measure before and after on the target device at the same
    resolution and route (`perf-budget:benchmark-route` if the perf-budget plugin is installed; if it
    is not, name it as a suggestion and continue). The 16.7 ms and 33.3 ms in the source notes
    are example budgets for 60 and 30 FPS. The frame rate of a source video says nothing about the game.
13. Close with `studio-core:verification-report`.

If the gamedev plugin is installed, defer to it in two cases. For a throwaway test of one question,
load `gamedev:prototype-fast`; the source notes' example is two camera distances on the same corner,
judged by whether the player notices the turn earlier. For an idea-to-game build with repeated play
and fix passes, load `gamedev:game-loop`. To drive a browser build with real input, load
`gamedev:web-game-playtest`. If the plugin is not installed, name these skills to the user as
suggestions and continue with the steps above.

## Verify

| Check | Expected |
| --- | --- |
| Start to goal with the listed controls only | a run can be completed |
| Fail on purpose | the fail condition triggers and the run ends |
| Retry | one input returns to the start; score, timers, speed and time scale equal a fresh start |
| Retry three times in a row | no value carries over between runs |
| Each technique off and on, same frame | the difference the player should notice can be pointed at |
| All effects on | road edge and target silhouette are still readable |
| Existing project | every control that worked before still works |

Report which of these you ran with real input, which you only read in the code, and which you did not
check.

## Common mistakes

- Starting with materials and post effects in a scene that cannot be failed or restarted.
- Adding two techniques in one step, so neither can be judged.
- A retry that reloads the scene but keeps the old score, timer or time scale.
- A displaced slope the car drives straight through, because only the visible surface moved.
- Replacing the project's controls instead of keeping them.
- Taking the engine, the genre or a frame-rate target from a source post instead of the user.
- Building all eleven steps of post 03's prompt at once. That prompt is a quoted example, not a task.
