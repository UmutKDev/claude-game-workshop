# Hit event contract in three.js and plain JavaScript

Written against three.js r188 (`three@0.188.0`) ES module imports. `Box3.setFromObject`,
`Box3.intersectsBox`, `Box3.intersect`, `Box3.getCenter` and `Object3D.getWorldPosition` are
long-standing methods. The three.js part was not run here; the kit it imports has its own passing
tests. Read the installed revision from `package.json` and the lockfile
(`studio-core:engine-version-check`) and confirm each method in that revision's documentation.

three.js draws the scene. It has no collision events, so the game loop tests for overlap on every
frame. That per-frame test is where the double-hit bug comes from: an overlap that lasts six frames
is reported six times. The kit's `HitLedger` turns those six reports into one hit event.

## Bring the kit into the project

Copy `kit/hit-kit.mjs` from this skill's directory (SKILL.md gives the full path) into the game's
source tree, for example `src/combat/hit-kit.mjs`, and import it from there. Do not import it from
the plugin's install folder: that folder is replaced on plugin updates and is not part of the
game's build. The file has no dependencies and reads no clock.

`HitLedger` in short:

| Call | Effect |
| --- | --- |
| `beginAttack()` | Returns a new attack id and opens an empty hit set for it |
| `contact(attackId, targetId, info)` | First call per target emits the hit event and returns it. Repeats return `null`. An unknown or ended attack returns `null` |
| `endAttack(attackId)` | Closes the swing. Later contact for that id is ignored |
| `onHit(listener)` | Subscribes to the hit event. Returns a function that unsubscribes |

The event is frozen. It carries `attackId`, `targetId` and every field passed in `info`.

## The pattern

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
    targetBox.setFromObject(target.mesh)
    if (!bladeBox.intersectsBox(targetBox)) continue
    const point = overlap.copy(bladeBox).intersect(targetBox).getCenter(new THREE.Vector3())
    hits.contact(swing, target.id, { damage, point, direction })
  }
}
```

Why each part is there:

| Part | Reason |
| --- | --- |
| `swing === null` | Nothing fires outside a swing. Contact before `beginSwing` or after `endSwing` is not even tested. |
| `target.id` | The ledger counts a hit per id. Give a character one id, however many meshes it has. |
| `point` | A box test gives no contact point. The centre of the two boxes' intersection stands in for it. |
| `direction` | The hitbox's movement since the last frame: the direction sparks should fly. |
| Plain box mesh as hitbox | The bounds of a skinned mesh may not follow the animated pose, depending on the three.js revision. A small box parented to the weapon or hand does. |

## One event, many listeners

```js
import { hits } from './combat.js'

// Every reaction to a hit is subscribed here and nowhere else.
hits.onHit((hit) => applyDamage(hit.targetId, hit.damage))
hits.onHit((hit) => playContactSound(hit.point))
hits.onHit((hit) => spawnSparks(hit.point, hit.direction))
hits.onHit((hit) => playReaction(hit.targetId, hit.direction))
```

`applyDamage`, `playContactSound`, `spawnSparks` and `playReaction` are the project's own functions.
The swing sound and the weapon trail start in `beginSwing()`. They belong to the swing, so they also
play on a miss.

## Checks specific to the web

- Call `beginSwing` and `endSwing` from the attack's own timeline (the animation's active frames),
  and call `endSwing` wherever the attack can be interrupted and on restart.
- `Box3` is axis-aligned. A long blade swung diagonally has a large box and can report contact
  early. If that shows in play, use several small boxes along the blade, or a physics library's
  collision events. If the threejs-skills plugin is installed, load `threejs-skills:threejs-physics`
  for that; if it is not, name it to the user as a suggestion and continue. Either way, feed the
  contact into `hits.contact()` so the once-per-swing rule stays in one place.
- At low frame rates a fast blade can pass through a thin target between two frames. Test the
  swing at the lowest frame rate the game supports before trusting a zero.
- `intersectsBox` or `intersectsSphere` followed directly by a health change, with no ledger in
  between, is the double-hit bug.

## Expected counts

The kit's tests assert these four with `HitLedger` alone. Run them with `node --test` on
`kit/hit-kit.test.mjs` in this skill's directory, then assert the same four in the game.

| Situation | Damage events |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | 1 each |
