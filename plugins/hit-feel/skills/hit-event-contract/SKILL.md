---
name: hit-event-contract
description: >-
  Makes one attack damage one target exactly once, and drives damage, contact sound, sparks and
  the reaction pose from one hit event. Use when a swing deals damage twice, a miss still plays
  the impact sound, or before adding juice to a hit. Türkçe: vuruş iki kez hasar veriyor, ıskada
  temas sesi çıkıyor, isabet belirsiz. Not for tuning how a hit feels (impact-layers).
---

# Hit event contract

One attack damages one target once. Everything the player perceives about that hit comes from the
same event, so damage, sound and effects cannot drift apart.

Source notes: post 14 (00:05,9 to 00:13,9), post 15 (00:08,8), and the melee hit test table.

## The contract

1. **An attack has an identity.** A swing gets an id when it starts and loses it when it ends.
2. **A hit is (attack, target), counted once.** The weapon overlaps the target for several frames.
   Only the first frame is a hit.
3. **One event, many listeners.** Damage, contact sound, sparks, hit flash and the reaction pose all
   subscribe to that event and read the same contact point and direction from it.
4. **No event, no feedback.** A miss may play the swing sound and the weapon trail. It never plays
   the contact sound and never applies damage.
5. **Nothing fires outside a swing.** Contact reported after the swing ended is ignored.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and effects.
2. Reproduce the fault first. Hold the weapon inside the target for several frames and count how
   many times damage is applied. Write the number down.
3. Find every place that applies damage or plays impact feedback. If they are triggered from
   different callbacks, that is the bug: route them through one event.
4. Apply the pattern for the engine in use. Read only the file for that engine:
   - `references/godot.md`, `references/unity.md`, `references/unreal.md`, `references/threejs.md`
   - Engine-neutral reference with tests: `${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs`
5. Re-run the same reproduction and compare the count.

In a JavaScript game `HitLedger` from the kit can be imported directly. In any other engine, port the
idea, not the file: a per-attack set of already-hit targets, cleared when the attack ends.

## Verify

Expected counts. The first three are the source notes' example task; the fourth is this marketplace's addition:

| Situation | Damage events |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | 1 each |

Write these as automated tests where the project has a test runner (`melee-hit-test`). The kit's own
tests show the shape: `node --test "${CLAUDE_SKILL_DIR}/kit/hit-kit.test.mjs"`.

Report which of the four you actually ran and which you could not. A count you did not observe is
not a result.

## Common mistakes

- Deduplicating by time ("ignore hits for 200 ms") instead of by attack. A fast second swing is then
  swallowed, and a slow one still double-hits.
- Clearing the hit set every frame, which removes the protection entirely.
- Playing the contact sound from the animation timeline. It then plays on a miss.
- Fixing damage but leaving sparks on a separate overlap callback, so effects still double up.
