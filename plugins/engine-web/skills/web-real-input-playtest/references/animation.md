# Figures that move in three.js

The three.js form of `character-motion:figure-motion`. Load that skill first if the `character-motion` plugin is installed; if it is not, name it to the user as a
suggestion. It holds the rules, the lengths of changes and the check. This page says what three.js does with them.

Written against r188 (0.188.0), the newest release on 2026-12-31. Rows marked "run" were run that day in a muted headless Chromium; the others were read in the source.

## What the mixer does behind your back

| Behaviour of r188 | What the player sees | Do |
| --- | --- | --- |
| `fadeOut` always begins at full weight and `fadeIn` at 0, whatever the weight was (run) | a change that is broken off jumps. A fade of 0.3 s moves 6 percent in a step; broken off half way it moved 15 at once, turned back to the first clip 44 | no chain of `crossFadeTo` on key presses: use `Figure` below, or keep the weights yourself |
| a clip with `LoopOnce` switches itself off at its end (run) | the rest pose for one step, and a mix with it until the next clip is in: 12 steps in the trial | `clampWhenFinished = true`, and fade it out together with the next one coming in |
| weights that add up to less than 1 are filled with the value from before the first clip began, usually the rest pose; above 1 they are averaged (run) | limbs drift towards the rest pose | weights add up to 1 on every joint |
| there are no layers: two clips at weight 1 on one joint give their middle (run) | an attack over a run is half an attack | one clip for the legs and one for the arms, by filtering `clip.tracks`, with the weights shared out for each half |
| a value that has not changed since the last update is not written (run) | what code adds to a joint after `update()` grows step by step while the clip is held: 11, 12, 13 where 11 was meant | put the clip's value back before `update()`, as `Figure` does |
| events: only `loop` and `finished`. None inside a clip, and none when a clip is broken off | steps without sound, a state that never ends | steps, blows and ends come from the rules' own count |
| `crossFadeTo` with `warp` changes speeds only; nobody aligns the feet | legs shuffle between walk and run | same share of both clips: `time = share * clip.duration` |

`setTime()` is no short cut: after a finished clip it shows the first frame or the rest pose.

## One routine for all changes (run)

The pose comes from the rules: which clips, at which time, how strongly. A change fades from the pose that was on the screen, so it may be broken off at any step. A freeze
passes `dt` 0 and everything stands still.

```js
import * as THREE from 'three'

export class Figure {
  constructor(root, clips) {
    this.mixer = new THREE.AnimationMixer(root)
    this.clips = clips // by name
    this.actions = new Map()
    this.joints = []
    root.traverse((o) => { if (o.isBone) this.joints.push({ o, q: o.quaternion.clone(), p: o.position.clone(), seenQ: o.quaternion.clone(), seenP: o.position.clone(), fromQ: new THREE.Quaternion(), fromP: new THREE.Vector3(), length: 0, left: 0 }) })
  }

  // plays: [{ name, time, weight, loop }], weights adding up to 1 on every joint. change: seconds to come over, given in the step in which a new
  // movement begins. only: a Set of joint names, when the rest goes on as before, such as the legs under a blow.
  show(plays, dt, change = 0, only = null) {
    for (const j of this.joints) {
      if (change && (!only || only.has(j.o.name))) { j.fromQ.copy(j.seenQ); j.fromP.copy(j.seenP); j.length = j.left = change } // from the pose on the screen, without what code added to it
      j.o.quaternion.copy(j.q); j.o.position.copy(j.p) // back to the clip's value: the mixer writes only what has changed
    }
    for (const action of this.actions.values()) action.enabled = false
    for (const { name, time, weight = 1, loop = false } of plays) {
      const clip = this.clips[name]
      if (!this.actions.has(name)) this.actions.set(name, this.mixer.clipAction(clip).play())
      const action = this.actions.get(name)
      action.enabled = true
      action.time = loop ? time % clip.duration : Math.min(time, clip.duration - 1e-4)
      action.setEffectiveWeight(weight)
    }
    this.mixer.update(0)
    for (const j of this.joints) {
      j.left = Math.max(0, j.left - dt)
      const t = j.length ? 1 - j.left / j.length : 1, k = t * t * (3 - 2 * t)
      j.q.copy(j.o.quaternion); j.p.copy(j.o.position)
      if (k < 1) { j.o.quaternion.slerpQuaternions(j.fromQ, j.q, k); j.o.position.lerpVectors(j.fromP, j.p, k) }
      j.seenQ.copy(j.o.quaternion); j.seenP.copy(j.o.position)
    }
  }
}
```

After `show()` code may turn joints (a look, a lean): the next `show()` puts them back first. Turn `loop` clips by the distance walked for a walk, by the step count for the rest.
A clip name may appear once in `plays`. For arms over legs add two filtered clips under names of their own, leave the tracks of root and hips out of the one for
the arms (they would swing the legs along), and name the arms' joints in `only`: a fade of the whole body holds the running legs back and lets them go again.
Writing your own: `q.slerpQuaternions(a, q, k)` overwrites `q` before it is read. The goal has to be another object, as `j.q` here.

Tried with a figure of the worked example: walk, attack and hit in turn, the attack broken off after 1 to 12 steps and the hit after 1 to 5, every change 0.2 s long. The check found no jump. The same presses
through `crossFadeTo` gave 8, the largest 53 degrees in one step. With `dt` 0 for 60 steps and `head.rotation.y += 0.1` after each `show()` the head stayed at 0.1. A look of 30 degrees
added through all these changes moved by at most 3.5 degrees in a step. With the arms in `only` the legs under a blow were the same as in a plain walk.

## The pose log for the check (run)

```js
const at = new THREE.Vector3()
export function poseLine(step, who, state, joints, more = {}) {
  const out = {}
  for (const bone of joints) { bone.getWorldPosition(at); out[bone.name] = [at.x, at.y, at.z, ...bone.quaternion.toArray()].map((v) => Math.round(v * 1e4) / 1e4) }
  return JSON.stringify({ step, who, state, ...more, joints: out })
}
```

`joints` is a list of the bones themselves, the root or the hips first, without helper joints. Call it after `show()`, collect the lines in an array, and read them out of the page: with a browser tool, or with `evaluate` of the driver in
`${CLAUDE_SKILL_DIR}/kit/browser.mjs`. In a development build step the game by a fixed `dt` and no clock, so that the second log is the same run.

## Loading and copying

- `GLTFLoader` changes joint names: spaces become `_`, and `[ ] . : /` are removed. `foot.l` arrives as `footl`; the old name is in `userData.name`.
- A skinned model is copied with `SkeletonUtils.clone`. It gives each skinned part of the copy a skeleton of its own (run: one became two), so join the parts of a figure first.
- Clips are shared by all copies. At the end: `mixer.stopAllAction()`, `mixer.uncacheRoot(root)`, and `skeleton.dispose()` for each skinned part.
- The bounding sphere of a skinned mesh is measured once. A clip that moves the figure far from its first pose lets it vanish at the edge: set `boundingSphere` yourself, or `frustumCulled = false`
  for the few figures that matter.
- Four weights for a vertex are used, never more.
- `SkeletonUtils.retargetClip` writes tracks for the skinned mesh: play the result with `mixer.clipAction(clip, skinnedMesh)`. Scale and differences of the rest pose are yours to give.
- Clips in the rest: `AnimationUtils.makeClipAdditive` changes the clip it is given, so hand it a copy.

## Feet, springs, crowds

No root motion, no two-bone leg solver and no springs are built in. `CCDIKSolver` is part of the addons (two faults of its joint limits were mended in r184 and r187). `three-zoo` has foot placement and declares
three below 0.188; `@pixiv/three-vrm-springbone` has springs with a `reset()`. Neither was run. Name them to the user, do not install them.

What figures cost was measured on an Apple M5 Max: `perf-budget:draw-calls-and-instancing` has the table, if that plugin is installed.

## Sources

[AnimationAction](https://github.com/mrdoob/three.js/blob/r188/src/animation/AnimationAction.js), [PropertyMixer](https://github.com/mrdoob/three.js/blob/r188/src/animation/PropertyMixer.js),
[the official walk example](https://github.com/mrdoob/three.js/blob/r188/examples/webgl_animation_walk.html), which goes round the first row with a private function,
[SkeletonUtils](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/utils/SkeletonUtils.js), [GLTFLoader](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/loaders/GLTFLoader.js),
[three-zoo](https://registry.npmjs.org/three-zoo). For clips, tracks and morph targets: `threejs-skills:threejs-animation`, if that plugin is installed.
