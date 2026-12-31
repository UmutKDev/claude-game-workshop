---
name: web-hit-events
description: >-
  Applies the hit contract in three.js and plain JavaScript: a per-frame box overlap test feeds a
  per-swing ledger, so one swing gives one hit event that damage, sound and sparks all read. Use
  when a web game's swing damages on every frame of an overlap, or hit detection is wired without
  a physics library. Not for how a hit feels (hit-feel:impact-layers).
---

# Web hit events

three.js draws the scene. It has no collision events, so the game loop tests for overlap on every
frame. That per-frame test is where the double-hit bug comes from: an overlap that lasts six frames
is reported six times. This skill turns those six reports into one hit event per swing and target.

Source notes: post 14 (00:05.9 to 00:13.9), post 15 (00:08.8), and the melee hit test table.

Written against three.js r188 (`three@0.188.0`) ES module imports. `Box3.setFromObject`,
`Box3.intersectsBox`, `Box3.intersect`, `Box3.getCenter` and `Object3D.getWorldPosition` are
long-standing methods. The three.js part was not run here; the kit it imports has its own passing
tests in the `hit-feel` plugin.

## Do this

1. Read the installed revision from `package.json` and the lockfile
   (`studio-core:engine-version-check`, `engine-web:web-version-facts`) and confirm each method in
   that revision's documentation. Keep the existing controls and effects.
2. Bring a hit ledger into the project. If hit-feel is installed, load
   `hit-feel:hit-event-contract`, copy its kit `hit-kit.mjs` as that skill says and import it from
   the game's source tree. The file has no dependencies and reads no clock. If hit-feel is not
   installed, name it to the user as a suggestion and write a ledger with the four calls below: one
   set of already-hit target ids per attack, dropped when the attack ends.

   | `HitLedger` call | Effect |
   | --- | --- |
   | `beginAttack()` | Returns a new attack id and opens an empty hit set for it |
   | `contact(attackId, targetId, info)` | First call per target emits the hit event and returns it. Repeats return `null`. An unknown or ended attack returns `null` |
   | `endAttack(attackId)` | Closes the swing. Later contact for that id is ignored |
   | `onHit(listener)` | Subscribes to the hit event. Returns a function that unsubscribes |

   The event is frozen. It carries `attackId`, `targetId` and every field passed in `info`.
3. Feed the ledger from the per-frame overlap test:

   ```js
   import * as THREE from 'three'
   import { HitLedger } from './hit-kit.mjs'

   export const hits = new HitLedger()

   const bladeBox = new THREE.Box3()
   const targetBox = new THREE.Box3()
   const overlap = new THREE.Box3()
   const position = new THREE.Vector3()
   const previous = new THREE.Vector3()

   let swing = null

   // hitbox: a plain invisible box mesh parented to the weapon.
   export function beginSwing(hitbox) {
     swing = hits.beginAttack()
     hitbox.getWorldPosition(previous)
   }

   export function endSwing() {
     hits.endAttack(swing)
     swing = null
   }

   // Call once per frame, after animation has moved the weapon.
   // targets: [{ id, mesh }] where id identifies the character, not one of its meshes.
   export function updateHits(hitbox, targets, damage) {
     if (swing === null) return
     hitbox.getWorldPosition(position)
     const direction = position.clone().sub(previous).normalize()
     previous.copy(position)
     bladeBox.setFromObject(hitbox)
     for (const target of targets) {
       target.mesh.updateWorldMatrix(true, false) // setFromObject does not ask the parents: a moved parent leaves the box behind
       targetBox.setFromObject(target.mesh)
       if (!bladeBox.intersectsBox(targetBox)) continue
       const point = overlap.copy(bladeBox).intersect(targetBox).getCenter(new THREE.Vector3())
       hits.contact(swing, target.id, { damage, point, direction })
     }
   }
   ```

   | Part | Reason |
   | --- | --- |
   | `swing === null` | Nothing fires outside a swing. Contact before `beginSwing` or after `endSwing` is not even tested. |
   | `target.id` | The ledger counts a hit per id. Give a character one id, however many meshes it has. |
   | `point` | A box test gives no contact point. The centre of the two boxes' intersection stands in for it. |
   | `direction` | The hitbox's movement since the last frame: the direction sparks should fly. |
   | Plain box mesh as hitbox | The bounds of a skinned mesh may not follow the animated pose, depending on the three.js revision. A small box parented to the weapon or hand does. |

4. Subscribe every reaction to the one event. `applyDamage`, `playContactSound`, `spawnSparks` and
   `playReaction` are the project's own functions.

   ```js
   import { hits } from './combat.js'

   // Every reaction to a hit is subscribed here and nowhere else.
   hits.onHit((hit) => applyDamage(hit.targetId, hit.damage))
   hits.onHit((hit) => playContactSound(hit.point))
   hits.onHit((hit) => spawnSparks(hit.point, hit.direction))
   hits.onHit((hit) => playReaction(hit.targetId, hit.direction))
   ```

   The swing sound and the weapon trail start in `beginSwing()`. They belong to the swing, so they
   also play on a miss.
5. Call `beginSwing` and `endSwing` from the attack's own timeline (the animation's active frames),
   and call `endSwing` wherever the attack can be interrupted and on restart.
6. Check the box test against the game. `Box3` is axis-aligned. A long blade swung diagonally has a
   large box and can report contact early. If that shows in play, use several small boxes along the
   blade, or a physics library's collision events. If the threejs-skills plugin is installed, load
   `threejs-skills:threejs-physics` for that; if it is not, name it to the user as a suggestion and
   continue. Either way, feed the contact into `hits.contact()` so the once-per-swing rule stays in
   one place.

## Verify

| Situation | Damage events |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | The game's rule decides: 1 each when a swing may strike several, 1 in all when it may strike one |

If hit-feel is installed, the kit's own tests assert these four with `HitLedger` alone, and
`hit-feel:hit-event-contract` gives the command that runs them. The ledger alone counts 1 each: for a
one-target rule call `endSwing()` on the first hit event. Then assert the same four in the game. At
low frame rates a fast blade can pass through a thin target between two frames: test the swing at the
lowest frame rate the game supports before trusting a zero. The cure is to test the poses in between:
advance the attack's animation in pieces of at most 1/120 s inside the frame and call `updateHits` after
each. In a model of a 0.1 s swing at a target 0.5 m wide, 42 percent of the swings missed at 20 frames a
second and 16 percent at 30; in pieces none did.

Report which of the four you ran and which you could not. A count you did not observe is not a
result.

## Common mistakes

- `intersectsBox` or `intersectsSphere` followed directly by a health change, with no ledger in
  between. That is the double-hit bug.
- Importing the kit from the plugin's install folder instead of copying it into the game.
- One id per mesh instead of one per character, so a character with two meshes takes two hits.
- Using a skinned mesh's bounds as the hitbox.
- Leaving a swing open across a restart or an interrupted attack.
