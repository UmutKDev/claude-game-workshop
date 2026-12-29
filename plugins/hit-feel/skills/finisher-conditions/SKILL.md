---
name: finisher-conditions
description: >-
  Ties slow motion, fracture and combo finishers to one final-blow condition, raised once from the
  hit event and undone on restart. Use when the final blow should get slow motion or fracture, a
  finisher fires on ordinary hits or more than once, or the game stays slow or the enemy stays
  broken after a restart. Not for time-scale mechanics (hitstop-and-time).
---

# Finisher conditions

A finisher fires when its end condition is true and at no other time. The end condition says which
hit is the final blow. It does not end the slow motion: that ends with its duration or a restart. The
condition is written down, evaluated in one place, and raised once per target. After a restart the
time scale is 1 and the enemy is whole.

Source notes: post 14 (00:26.8, 00:30.9) and its prompt, post 15 (00:26.9), and the finishing-blow row of the melee hit test table.

## What the source notes show

| Source | Effect | Condition as given |
| --- | --- | --- |
| Post 14 prompt | Slow motion | "on the final blow" |
| Post 14 prompt | Fracture physics | "when the enemy dies" |
| Post 15 (00:26.9) | Combo: ground strike with fire | Health is low. The condition is spoken; no threshold number is shown |

None of these gives a number to copy. The condition is the project's own design decision.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and effects.
2. Confirm the hit contract (`hit-event-contract`). A finisher hangs off the hit event; if hits
   double up, finishers do too.
3. Write the condition of the final blow as one sentence that code can test. Examples of the form:
   "this hit brings the target's health to zero", "the target's health is below the project's
   threshold when the hit lands", or "no enemy is left after this hit" for the last one of a fight. If the project does not define it, ask the user for it. This is
   the one question whose answer changes the solution. Do not take a threshold from a video.
4. Evaluate it in exactly one place: the damage listener of the hit event, right after damage is
   applied, because that is where health after the hit is known. When it is true, raise one
   `finisher` event carrying the same contact point and direction. A hit event that already carries
   the result of the damage (the health left, or that the target fell) is itself that one place:
   write one function that reads the condition from it, use it in every finisher effect, and raise
   no second event.
5. Subscribe the finisher effects to that event, one at a time (`impact-layers`):
   - Slow motion: a named request to the time-scale owner with a duration on that owner's clock
     (`hitstop-and-time`). Motion continues during it; that is what separates it from a freeze.
   - Fracture: decide between a prepared break animation and simulated pieces. The footage does not
     show which one post 14 used. Measure the cost of the choice under the same conditions: if
     the `perf-budget` plugin is installed, load `perf-budget:benchmark-route`; if it is not, name
     it to the user as a suggestion, continue, and report the cost as not measured.
   - Combo finisher: a new attack with its own attack id. Its hit obeys the hit contract like any
     other.
6. Raise the finisher once per target. A target that has already been finished accepts no further
   hits, or is flagged so the condition cannot be true twice.
7. In the restart and scene-change paths: reset the time-scale owner, restore the fractured enemy,
   clear the finished flag and the pending presses (`input-through-freeze`).

## Verify

The comparison the source notes ask for:

| Case | Slow motion | Fracture | Time scale afterwards |
| --- | --- | --- | --- |
| Normal hit, condition false | None | None | 1 once any hit stop has ended |
| Final hit, condition true | Once | Once | 1 after the slow motion's duration |
| Restart during the finisher | Cancelled | Enemy is whole again | 1 in the first frame of the new run |

Further checks:

| Check | Expected |
| --- | --- |
| Hit the remains of a finished target | No second finisher |
| A swing that misses a low-health target | No finisher. There was no hit event |
| Final hit with a hit stop inside the slow motion | Stop first, then slow motion, then 1 (`hitstop-and-time`) |
| A command given during the slow motion | Handled once, by the chosen policy (`input-through-freeze`) |

The kit asserts the time-scale half of this (overlap and restart):
`node --test "${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.test.mjs"`. The condition
itself is the project's logic; assert it in the project's own tests (`melee-hit-test`).

Report which cases were actually run and which were not. A finisher that was only seen once, on the
final hit, has not been checked on a normal hit or after a restart.

## Common mistakes

- Triggering the finisher from the attack animation, so it also plays when the blow does not kill.
- Evaluating the condition in several listeners. They read health at different moments and disagree.
- Writing the time scale directly for the slow motion instead of requesting it from the owner.
- Leaving fracture pieces, the finished flag or the slow motion alive across a restart.
- Reading a health threshold or a slow-motion factor off the video.
- Treating the fracture in the footage as proof of a physics simulation.
