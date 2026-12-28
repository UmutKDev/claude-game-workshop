---
name: hitstop-and-time
description: >-
  Gives hit stop and slow motion one owner of the time scale, so a freeze ends on real time and a
  restart or scene change puts the scale back. Use when adding or tuning hit stop, or when the
  game stays frozen or slow after a hit or a restart. Türkçe: oyun donup kalıyor, vuruşta kısa
  durma ekle, yavaş çekim bitmiyor. Not for input during the freeze (input-through-freeze).
---

# Hit stop and time

Every change to the speed of time goes through one owner. A freeze ends when its real-time duration
is over, a restart or scene change always returns to full speed, and two effects that overlap never
leave the game stuck at the slower one.

Source notes: post 14 (00:19, 00:26,8), post 15 (00:21,9), the melee hit test table, and the note under the impact-sound measurements.

## The three leaks

| Leak | What the player sees | Rule |
| --- | --- | --- |
| Expiry on scaled time | The game freezes and never resumes | A freeze is timed on real (unscaled) time. Scaled time stops at scale 0, so a timer running on it never fires |
| No reset | After a restart or a new scene the game is still slow | Restart and scene change clear every request and return to scale 1 |
| Overlapping writers | Slow motion ends early, or the game stays slow after a hit stop | Each effect makes a request. The slowest live request applies. Each request ends on its own |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Find every write to the time scale: search for `Engine.time_scale`, `Time.timeScale`,
   `SetGlobalTimeDilation`, `CustomTimeDilation` and assignments to a `timeScale` property. In a
   web game the `timeScale` of one animation action, mixer, tween or sprite is that animation's
   playback speed, not a writer of the game's time scale. More than one writer is the fault to fix
   first. The user can run `/hit-feel:hit-audit` for a full list.
3. Build one owner on the model of `TimeScale` in the kit:
   `${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.mjs`.

   | Call | Effect |
   | --- | --- |
   | `request(owner, scale, realNowMs, durationMs)` | Asks for a scale from 0 to 1 until `realNowMs + durationMs`. Without a duration it holds until released. Throws a `RangeError` for a scale outside 0 to 1, a time that is not a finite number, or a duration that is not a number of 0 or more |
   | `release(owner)` | Ends that owner's request early |
   | `reset()` | Clears every request. Call on restart and on scene change |
   | `value(realNowMs)` | The slowest live request, or 1. Expired requests are dropped here. Throws a `RangeError` for a time that is not a finite number |

   In a JavaScript game import the class. In another engine, port the idea: a map from owner to
   scale and real-time deadline, and one place that writes the engine's time scale from
   `value(realNowMs)`. Port both refusals too: a deadline computed from a missing time or a text
   duration never passes, and no deadline passes when it is compared with a missing time. Either
   one is the freeze that never ends.
4. Feed it a real clock. The table names the usual sources; confirm each in the installed version.

   | Engine | Scale that gets written | Clock that ignores the scale |
   | --- | --- | --- |
   | Godot 4 | `Engine.time_scale` | `Time.get_ticks_msec()` |
   | Unity | `Time.timeScale` | `Time.unscaledTime`, `Time.unscaledDeltaTime` |
   | Unreal | `UGameplayStatics::SetGlobalTimeDilation`, or `CustomTimeDilation` on one actor | `UWorld::GetRealTimeSeconds()` |
   | Web | The game's own factor multiplied into the frame delta | `performance.now()` |

   Unreal clamps global time dilation to a minimum set in World Settings, so read back the value
   that was applied instead of assuming 0.
5. Request hit stop from the hit event, as one more listener: `request('hit-stop', 0, now, ms)`.
   Never from the animation timeline, or it freezes on a miss.
6. Compare 0, 30 and 60 ms on the same attack, same target, same camera. A freeze is only visible
   in whole frames, so compute what each value means at the game's frame rate:

   ```bash
   node -e "import(require('node:url').pathToFileURL(process.argv[1])).then((kit) => console.log(kit.framesFor(+process.argv[2], +process.argv[3])))" "${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.mjs" 60 30
   ```

   | Freeze | Frames at 30 FPS | Frames at 60 FPS |
   | --- | --- | --- |
   | 0 ms | 0 | 0 |
   | 30 ms | 0.9 | 1.8 |
   | 60 ms | 1.8 | 3.6 |

   60 ms is the value post 14's prompt asked for. Post 15 says only "a blink". Neither is a target:
   the frame rate here is the project's own, and the choice is made by playing the three.
7. Request slow motion through the same owner, under its own name (`finisher-conditions`).
8. Call `reset()` in the restart path and the scene-change path.
9. Keep camera shake separate. It moves the camera, not time. If the gamedev plugin is installed,
   also load `gamedev:game-feel` for shake; if it is not, name it to the user as a suggestion.

## Verify

| Check | Expected |
| --- | --- |
| Freeze of N ms at scale 0 | Scale is 0 right before N ms of real time and 1 at N ms |
| 0, 30 and 60 ms on the same attack | Three recorded impressions, and the chosen value with its frame count |
| Slow motion 0.25 for 800 ms with a 60 ms hit stop inside it (the kit's test case, not a setting) | 0 during the stop, 0.25 after it, 1 at 800 ms |
| Restart during slow motion | Scale is 1 in the first frame of the new run |
| Scene change during a freeze | Scale is 1 in the new scene |
| Camera shake turned off | The hit still reads |
| A request with a missing time or a text duration, or a read of the scale with a missing time | Refused with an error; no freeze is left behind |

The first, third, fourth and last rows are asserted in the kit's tests:
`node --test "${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.test.mjs"`. Passing kit
tests prove the model, not the game: assert the same in the project (`melee-hit-test`).

Measure the freeze inside the game, by logging the real clock when the scale goes to 0 and when it
returns. A video edit cannot prove how long the game froze, and the audio measurements in the source
notes do not measure it either.

Report which checks were run and which were not, and state the frame rate they were run at.

## Common mistakes

- Ending the freeze with a timer that runs on scaled time.
- Each effect saving the old scale and restoring it later. Two overlapping effects then restore in
  the wrong order.
- Writing the engine's time scale from more than one script.
- Resetting on restart but not on scene change, or the reverse.
- Shipping 60 ms because a post used it.
- Judging the freeze length from a recording instead of the game's own clock.
