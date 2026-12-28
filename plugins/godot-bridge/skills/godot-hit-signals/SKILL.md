---
name: godot-hit-signals
description: >-
  Applies the hit contract in Godot: a hitbox that monitors only during active frames, a per-swing
  set of targets, one signal carrying the hit data. Use when a Godot melee swing damages twice, a
  miss plays the contact sound, or sparks and damage disagree. Türkçe: Godot'ta kılıç iki kez hasar
  veriyor, ıskada temas sesi çıkıyor, Area3D isabet algılama. Not for collision layers or shapes
  (gamedev:godot-physics).
---

# Godot hit signals

In Godot, one swing damages one target once, and damage, sound and sparks read the same signal
payload. This skill is the engine side and the counting. The contract, its expected counts and the
hitbox script live in `hit-feel:hit-event-contract`.

Source notes: post 14 (00:05,9 to 00:13,9), post 15 (00:08,8 and 00:14,2), the melee hit test
table, and the engine-choice paragraph (Godot, `godot-physics`).

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and effects. The names below are Godot 4. For Godot 3 or C#, keep the idea and
   confirm every name against the installed version.
2. If the hit-feel plugin is installed, load `hit-feel:hit-event-contract` and read its
   `references/godot.md`; it holds the hitbox script with the reason for each part. If it is not
   installed, name it to the user and write the hitbox from the three parts below.
3. Reproduce and count before changing anything. The weapon stays inside the target for several
   frames; count the damage events. With the bridge connected: add a temporary `print` where damage
   is applied, call `run_project`, ask the user to make the swing and leave the game window open,
   then `get_debug_output` and `stop_project`, and count the lines. The server drops the captured
   lines when the game exits and then answers `No active Godot process.`; that answer is not a
   count of 0.
4. Search the project for every place that applies damage or plays impact feedback (`body_entered`,
   `area_entered`, `get_overlapping_bodies`, the damage function). More than one trigger is the bug.
5. Apply the three parts one at a time and re-count after each.

| Part | What the player notices | How | Test |
| --- | --- | --- | --- |
| Monitor only during active frames | A resting weapon never hurts anyone. | The hitbox `Area3D` has `monitoring` off by default. The attack turns it on at the first active frame and off at the last, from code or a Call Method track. | Walk the idle weapon into the target: 0 events. |
| Per-swing set | One swing costs the target one hit, however long the blade stays inside. | A dictionary keyed by target, cleared when a swing starts. The overlap handler returns early for a target already in it. | Hold the blade inside for several frames: 1 event. |
| One signal with data | Sound, sparks and the reaction agree on where the hit was. | One signal, `hit_landed(hit)`, whose dictionary holds attack id, target, point and direction. Damage, contact sound, sparks and reaction are separate listeners. | A miss plays no contact sound. Sparks start at the reported point. |

6. Get these Godot details right. Each one changes the count or the place of the effect.
   - Change `monitoring` with `set_deferred`. Keep a plain flag beside it and test the flag in the
     handler, because the deferred change lands at the end of the frame.
   - An overlap signal passes the node that entered, not a contact point. Use the hitbox position
     as the point, and put the hitbox origin on the striking part of the blade.
   - Key the set by the enemy, not by the collider. An enemy with a body and two hurtbox areas is
     one target.
   - Direction is the hitbox's movement since the previous physics step. Sparks read it from the
     payload; they do not compute their own.
7. Start the swing sound and the weapon trail where the swing starts, not in a `hit_landed`
   listener. They belong to the swing and also play on a miss.
8. If the gamedev plugin is installed, also load `gamedev:godot-physics` for layers, masks, shapes
   and an exact contact point. If it is not, name it to the user as a suggestion and continue.

## Verify

| Situation | Expected `hit_landed` count |
| --- | --- |
| One swing, target stays inside for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| Idle weapon pushed into the target, no swing | 0 |
| One swing through two targets | 1 each |
| A swing that starts with the target already inside the hitbox | 1 |

The last row depends on the engine reporting an overlap that already exists when monitoring turns
on. Test it in the installed version. If it gives 0, say so and solve it with the physics skill. Do
not move damage into a per-frame overlap query.

Count with `get_debug_output` when the bridge is connected and the game is still running. Otherwise
ask the user to run the scene and read the Output panel. Remove the temporary `print` afterwards. Report which rows were run and
which were not.

## Common mistakes

- Applying damage in `_physics_process` from `get_overlapping_bodies()`. That is one hit per frame.
- Connecting both `body_entered` and `area_entered` for a target that has a body and a hurtbox
  area, without keying the set by the enemy.
- Clearing the set every frame, which removes the protection.
- Deduplicating by time instead of by swing. A fast second swing is swallowed.
- Changing `monitoring` directly inside the area's own signal handler instead of with `set_deferred`.
- Playing the contact sound from the animation track. It then plays on a miss.
- Counting from memory of the run instead of from the debug output.
