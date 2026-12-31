---
name: hit-event-contract
description: >-
  Makes one attack damage one target exactly once, and drives damage, contact sound, sparks and the
  reaction pose from one hit event. Use when a swing deals damage twice, a miss still plays the
  impact sound, hits register unreliably, or before adding juice to a hit. Not for tuning how a hit
  feels (impact-layers).
---

# Hit event contract

One attack damages one target once. Everything the player perceives about that hit comes from the
same event, so damage, sound and effects cannot drift apart.

Source notes: post 14 (00:05.9 to 00:13.9), post 15 (00:08.8), and the melee hit test table.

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
4. Apply the pattern. Give the weapon a per-attack set of targets already hit. Open it at the
   first active frame of the swing and close it at the last, and wherever the attack can be
   interrupted, the attacker's death included. A target that is dead takes no further hit. On first contact (the engine's begin-overlap event, or the game's own per-frame
   overlap test where the engine has no such event) raise the hit event only when the target is
   not yet in the set. Count the character, not each of its colliders. Subscribe damage, contact
   sound, sparks and the reaction to that one event; the swing sound and the trail start with the
   swing. Engine-neutral reference with tests: `${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs`.
5. For the engine's own form of the pattern (the script, the callback to use and the checks
   specific to that engine), use the engine plugin for the engine in use:

   | Engine | Plugin | Skill |
   | --- | --- | --- |
   | Godot | `engine-godot` | `engine-godot:godot-hit-signals` |
   | Unity | `engine-unity` | `engine-unity:unity-hit-triggers` |
   | Unreal Engine | `engine-unreal` | `engine-unreal:unreal-hit-overlaps` |
   | three.js or plain JavaScript | `engine-web` | `engine-web:web-hit-events` |

   If that plugin is installed, load the skill. If it is not, name it to the user as a suggestion
   and apply step 4 with the engine's own events.
6. Re-run the same reproduction and compare the count.

In a JavaScript game copy `${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs` into the game's source tree, for
example `src/combat/hit-kit.mjs`, and import `HitLedger` from that copy. Do not import it from the
plugin's install folder: that folder is replaced on plugin updates and is not part of the game's
build. In any other engine, port the idea, not the file: a per-attack set of already-hit targets,
cleared when the attack ends.

## Verify

Expected counts. The first three are the source notes' example task; the fourth is this marketplace's addition:

| Situation | Damage events |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | The game's rule decides: 1 each when a swing may strike several, 1 in all when it may strike one |

Write these as automated tests where the project has a test runner (`melee-hit-test`). The kit's own
tests show the shape: `node --test "${CLAUDE_SKILL_DIR}/kit/hit-kit.test.mjs"`.

Report which of the four you actually ran and which you could not. A count you did not observe is
not a result.

## Common mistakes

- Deduplicating by time ("ignore hits for 200 ms") instead of by attack. A fast second swing is then
  swallowed, and a slow one still double-hits.
  A weapon that stays, such as a ring of blades or burning ground, may hit again: each time its wait is over it
  makes a new attack with an id of its own, and that attack still hits each target once.
- Clearing the hit set every frame, which removes the protection entirely.
- Playing the contact sound from the animation timeline. It then plays on a miss.
- Fixing damage but leaving sparks on a separate overlap callback, so effects still double up.
