# The camera in three.js

The browser form of `render-pipeline:camera-faults` and `render-pipeline:follow-camera-readability`. Load them first if the `render-pipeline` plugin is installed;
if it is not, name it to the user as a suggestion. They hold the faults, the numbers and the checks. This page says how three.js does it.

Read on 2026-12-31 in the source of three.js 0.188.0. The camera below ran that day with 0.188.0 in headless Chrome on macOS, on a level with walls, a corner,
a low ceiling and posts, at 30, 60, 75 and 144 frames a second: in no frame inside a wall, no jump on the way out, the paths within 0.17 m of each other. Confirm names against the project's revision (`engine-web:web-version-facts`).

## A camera behind the hero

Keep the camera as two angles and a distance. `wanted` is the distance the player asked for, `arm` is what the walls leave of it: one variable for both, and a camera
that was once pushed in never comes back. In the frame: input, fixed steps of the game, the hero at the blended place between two steps, this, draw.

```js
const cam = { yaw: 0, pitch: 0.35, wanted: 5, arm: 5, height: 1.5, clear: 0.2 } // clear: at least 1.55 x near at 60 degrees and 16:9
const ray = new THREE.Raycaster()
const [focus, back, side, up, from] = Array.from({ length: 5 }, () => new THREE.Vector3())

// `walls`: the meshes that push the camera. Posts, leaves, enemies and the hero are not among them.
function moveCamera(camera, hero, walls, dt) {
  focus.copy(hero.position)
  focus.y += cam.height // stays inside the hero's own body, so it is never in a wall
  back.setFromSphericalCoords(1, Math.PI / 2 - cam.pitch, cam.yaw)
  side.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw))
  up.crossVectors(back, side)
  let free = cam.wanted
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // four lines side by side, wider than the near plane
    ray.set(from.copy(focus).addScaledVector(side, a * cam.clear).addScaledVector(up, b * cam.clear), back)
    ray.far = cam.wanted + cam.clear
    const hit = ray.intersectObjects(walls, true)[0]
    if (hit) free = Math.min(free, Math.max(0, hit.distance - cam.clear))
  }
  cam.arm = free < cam.arm ? free : THREE.MathUtils.damp(cam.arm, free, 6, dt) // in at once, out softly
  camera.position.copy(focus).addScaledVector(back, cam.arm)
  camera.lookAt(focus)
}
```

- A ray does not hit a front-sided wall from behind and does not care about `visible`: simple invisible boxes make good `walls`, planes need `DoubleSide`.
- Every ray tests every triangle of the meshes it comes near. For detailed walls give it boxes, or [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh). With Rapier in the
  game, `world.castShape` with a ball does the four lines in one.
- On the same level, one line from the middle instead of four put the camera into the ceiling for 98 frames, and posts among the `walls` made it leap at the hero eight times in ten seconds instead of once.
- Posts and trunks that are not among the `walls` need a fade when the camera is near them, and `soft: true` in the log.
- With `arm` under about 1 m hide or fade the hero, or the picture shows the inside of a head.
- Limit `dt` to about 0.1: the first frame after a hidden tab brings the whole pause.
- After a teleport or a restart set `cam.arm` and the hero's previous place in the same frame.

## Turning by hand

- Mouse: `cam.yaw -= e.movementX * 0.002`, never times `dt`. Stick: `cam.yaw -= x * 3.5 * dt` (radians a second), always times `dt`.
- Limit the pitch, for example from -0.3 to 1.2.
- `element.requestPointerLock({ unadjustedMovement: true })` gives the mouse without the system's acceleration. Where the option is refused, ask again without it.
- For 1.25 s after Escape, Chrome refuses a new lock. The "continue" button of a pause menu has to catch that error and stay on the screen.
- `prefers-reduced-motion` is the starting value for shake, sway and field-of-view effects; the game keeps its own switches.

## What is ready, and what it is for

| Part | Use |
| --- | --- |
| `OrbitControls`, `MapControls` | viewers and editors. They know no walls, and with `enableDamping` the glide depends on the frame rate |
| `PointerLockControls` | mouse look in first person. It logs a refused lock and catches nothing |
| [camera-controls](https://github.com/yomotsu/camera-controls) (MIT, 3.1.2) | an orbit with time-based smoothing, bounds and simple walls (`colliderMeshes`). No lock-on, no answer to what hides the hero |
| `THREE.MathUtils.damp`, `Quaternion.rotateTowards` | smoothing by time; a turn with a top speed |
| `THREE.Timer` with `connect(document)` | frame time without the gap of a hidden tab. `Clock` is deprecated |

## When something hides the hero

- **Outline through walls:** draw the hero a second time in a flat colour with `depthFunc: THREE.GreaterDepth`, `depthWrite: false`, and a `renderOrder` after the walls and before
  the hero. An animated second mesh shares the first one's `skeleton`. Read, not run.
- **Walls that dissolve:** the official example `webgpu_tsl_occlusion_dither` does it with a cone from camera to hero and keeps the wall's shadow. It needs `WebGPURenderer`. With
  `WebGLRenderer` the short way is `material.alphaHash = true`, a lower `opacity` and `material.needsUpdate = true`, on a copy of the material, or every wall with it fades.
- `alphaHash` leaves grain and the full shadow. For a few walls that is fine.

## Shapes of the picture

`fov` is vertical, so an upright phone keeps the height and loses the sides: 50 degrees are 79 across at 16:9 and 24 at 9:19.5. There is no switch for it. In `resize()`:

```js
const wide = 16 / 9
camera.fov = BASE_FOV * Math.min(1.4, Math.max(1, Math.sqrt(wide / camera.aspect)))
camera.updateProjectionMatrix()
```

That is a compromise after Luanti's, not a cure: move the camera back as well, and look at the result on the shape itself.

- **Two players:** for each part `setViewport`, `setScissor`, `setScissorTest(true)`, the part's own `aspect` with `updateProjectionMatrix()`, then `render`. Everything is drawn twice.
- **A weapon with its own angle:** a second scene and camera, `autoClear = false`, `clearDepth()` between the two. A background colour in the second scene erases the first.

## The log

`render-pipeline`'s `scripts/camera-log.mjs` reads one line for each drawn frame. In the page, behind a switch for tests:

```js
log.push({ t, eye: camera.position.toArray(), aim: camera.getWorldDirection(new THREE.Vector3()).add(camera.position).toArray(), fov: camera.fov, aspect: camera.aspect, near: camera.near,
  hero: { at: hero.position.toArray(), size: [0.7, 1.8, 0.7] }, things, look: handOnCamera, cut })
```

`t` is the number of the drawn frame divided by the rate. `camera` is the one that is drawn, after shake and sway: with `focus` as `aim` no turning effect would be in the log. `things` are boxes: `{ id, at, size, yaw }` with `at` in the middle of the foot, and `must: true` on what the player has to avoid. Move the game with a fixed frame time from a script, at 30, 75
and 144 a second, as `${CLAUDE_SKILL_DIR}/references/script-driven-time.md` does, and take the lines out with `evaluate` of `${CLAUDE_SKILL_DIR}/kit/browser.mjs`.
