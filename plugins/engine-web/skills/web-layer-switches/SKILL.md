---
name: web-layer-switches
description: >-
  Lists where each visual layer's on and off switch lives in three.js: renderer, light, material
  and scene properties and each composer pass, with the passes r188 removed marked. Use when a
  layer must be toggled for a before and after frame in three.js, or a pass import fails. Not for
  choosing or ordering layers (render-pipeline:staged-scene-build).
---

# Web layer switches

This skill names where the off and on switch of each visual layer usually is in three.js, so the
toggle test of a layer has something to flip. It has every name confirmed in the installed revision
before anyone relies on it.

Source notes: post 02 (00:10), one thing per step, which is why each layer needs its own switch,
and the paragraph on version mismatch. The API names below are not in the source notes.

The names were written from general knowledge, against the `WebGLRenderer` API and the
post-processing passes shipped in the three.js addons folder as they were up to r187. They were not
run against any project. A project that renders with `WebGPURenderer` does not use
`EffectComposer`; it uses a node-based pipeline instead, and the pass names below do not apply to it.

## Do this

1. Read the installed revision first (`studio-core:engine-version-check`,
   `engine-web:web-version-facts`). Nothing below is a reason to change it. Keep the existing
   controls.
2. Check pass availability for that revision. The linked skills target r188, and this plugin's
   slice template pins `three@0.188.0`. The gamedev catalog reports that r188 removed `SSAOPass`,
   `SAOPass`, `GTAOPass`, `SSRPass` and `TAARenderPass`, and that `UnrealBloomPass` and `OutputPass`
   remain. The two rows that name a removed pass are marked. This skill names no replacement for
   them.
3. Find the layer in the table and locate that switch in the project.

   | Layer | Switch |
   | --- | --- |
   | Directional shadow | `renderer.shadowMap.enabled`; on the light `castShadow`; on each mesh `castShadow` and `receiveShadow` |
   | Contact darkening | A baked map on the material as `aoMap`. Up to r187 only: an ambient occlusion pass in the composer (`SSAOPass` or `GTAOPass`), switched with the pass's `enabled`. r188 removed both passes; do not import them on r188 or later. |
   | Environment light | `scene.environment` |
   | Fog | `scene.fog = new THREE.Fog(color, near, far)` or `new THREE.FogExp2(color, density)`; `scene.fog = null` turns it off |
   | Normal map | `normalMap` and `normalScale` on `MeshStandardMaterial` |
   | Metalness and roughness | `metalness` and `roughness` on `MeshStandardMaterial` |
   | Displacement | `displacementMap` and `displacementScale` on the material. It moves vertices of the drawn mesh only; collision is a separate object. |
   | Instancing | `THREE.InstancedMesh(geometry, material, count)`. Draw calls for the last frame: `renderer.info.render.calls` |
   | Screen-space reflections | Up to r187 only: `SSRPass` in the composer. r188 removed it. On r188 or later take the current way from the installed revision and the upstream skill; do not propose a replacement from memory. |
   | Bloom | `UnrealBloomPass` in the composer (reported as still present in r188) |
   | Tone mapping and grading | `renderer.toneMapping` and `renderer.toneMappingExposure`; a lookup-table pass (`LUTPass`) in the composer. `LUTPass` was written against r187; confirm it in the installed revision. |
   | Depth of field | `BokehPass` in the composer. Written against r187; confirm it in the installed revision. |
   | Particles | No built-in particle system. Look for `THREE.Points`, instanced quads, or a particle library already listed in `package.json`. |

   Every composer pass has an `enabled` property; that is the toggle for the off and on captures.
4. Confirm the name against the installed revision before relying on it. Look for the class in the
   installed package (`node_modules/three/examples/jsm/postprocessing/`, or the revision in the
   import map) and search the project for it. If it is not there, do not guess a replacement: take
   the current name from the upstream skill named in step 6, or ask the user. Looking a name up
   online is the user's decision; ask before doing it.
5. Flip the switch off and on for the same frame and capture both. In a slice made from this
   plugin's template, `?shadows=0` is the shadow switch and `?capture=<width>x<height>` fixes the
   frame; `engine-web:web-real-input-playtest` has the capture steps. If the `render-pipeline` plugin
   is installed, load `render-pipeline:staged-scene-build` for adding one layer, judging it, and
   what to do when a layer has no switch; if it is not, name it to the user as a suggestion and
   continue.
6. For current API detail: if the threejs-skills plugin is installed, load
   `threejs-skills:threejs-postprocessing` for any composer pass, and
   `threejs-skills:threejs-lighting`, `threejs-skills:threejs-materials` or
   `threejs-skills:threejs-geometry` for the layer in hand. If the gamedev plugin is installed,
   `gamedev:threejs-materials-lighting` covers lights, shadows, environment light and tone mapping.
   If neither is installed, name them to the user as suggestions and continue with what the
   project's code shows.

## Verify

- The installed revision named in the report was read from the project, and it is unchanged.
- Each switch that was used was found in the installed package or the project's code under the name
  given here, or is reported as not confirmed.
- With the switch off the layer is gone from the frame, and with it on the layer is back. Both
  frames have the same seed, view and size.
- Nothing but that one switch changed between the two frames.

Report which of these you checked and which you could not. A frame nobody saw is "not seen".

## Common mistakes

- Importing `SSAOPass`, `GTAOPass` or `SSRPass` on r188 or later.
- Proposing a replacement for a removed pass from memory.
- Applying composer pass names to a project that renders with `WebGPURenderer`.
- Changing the project's three.js revision to get a pass.
- Reading `renderer.info.render.calls` after a frame with several passes as that frame's total;
  `engine-web:web-frame-capture` says why it is not.
