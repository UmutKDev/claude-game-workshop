---
name: web-layer-switches
description: >-
  Says where each visual layer is switched off in three.js, which passes r188 removed and how
  some 75 graphics techniques are built, with working files for fur, a mirror floor and light
  shafts. Use when a layer must be toggled, a pass import fails, or one visible thing needs
  exact names. Not for choosing or ordering layers (render-pipeline:staged-scene-build).
---

# Web layer switches

This skill names where the off and on switch of each visual layer usually is in three.js, so the
toggle test of a layer has something to flip. It has every name confirmed in the installed revision
before anyone relies on it.

Source notes: post 02 (00:10), one thing per step, which is why each layer needs its own switch,
and the paragraph on version mismatch. The API names below are not in the source notes.

What is marked "0.188.0" below was used in a browser game at that version. The other names were
written from general knowledge, against the `WebGLRenderer` API and the post-processing passes shipped
in the three.js addons folder as they were up to r187, and were not run against any project. A project
that renders with `WebGPURenderer` does not use `EffectComposer`; it uses a node-based pipeline
instead, and the pass names below do not apply to it.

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
   | Directional shadow | For an off and on pair `light.shadow.intensity`, 0 and 1: nothing is rebuilt, and the shadow is still paid for (0.188.0). To save its cost as well, `castShadow` on the light; `castShadow` and `receiveShadow` choose the meshes. `renderer.shadowMap.enabled` counts before the first frame only: switched off later, `WebGLRenderer` leaves the last shadows standing where they were until every lit material gets `needsUpdate = true` (0.188.0) |
   | Contact darkening | A baked map on the material as `aoMap`. Up to r187 only: an ambient occlusion pass in the composer (`SSAOPass` or `GTAOPass`), switched with the pass's `enabled`. r188 removed both passes; do not import them on r188 or later. With no baked map: a contact patch, see below (0.188.0). |
   | Background or sky | `scene.background`: a `Color` or a texture; a panorama texture also needs `mapping = THREE.EquirectangularReflectionMapping` (0.188.0) |
   | Fill or hemisphere light | `visible` on the light, for example a `HemisphereLight` (0.188.0) |
   | Environment light | `scene.environment` |
   | Fog | `scene.fog = new THREE.Fog(color, near, far)` or `new THREE.FogExp2(color, density)`; `scene.fog = null` turns it off |
   | Normal map | `normalMap` and `normalScale` on `MeshStandardMaterial` |
   | Metalness and roughness | `metalness` and `roughness` on `MeshStandardMaterial` |
   | Displacement | `displacementMap` and `displacementScale` on the material. It moves vertices of the drawn mesh only; collision is a separate object. |
   | Instancing | `THREE.InstancedMesh(geometry, material, count)`. Draw calls for the last frame: `renderer.info.render.calls`; with `WebGPURenderer` `renderer.info.render.drawCalls`. After moving or adding copies call `computeBoundingSphere()` on the `InstancedMesh` or `BatchedMesh`, or it is culled by its old place (read in r186 to r188). A copy with a negative scale is drawn inside out: export a mirrored model |
   | Screen-space reflections | Up to r187 only: `SSRPass` in the composer. r188 removed it. On r188 or later take the current way from the installed revision and the upstream skill; do not propose a replacement from memory. |
   | Composer chain | `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `ShaderPass` and `OutputPass`, each from `three/addons/postprocessing/<name>.js`. All five are present at 0.188.0. Without the chain, `renderer.render(scene, camera)` draws the frame. |
   | Bloom | `UnrealBloomPass` in the composer (0.188.0) |
   | Tone mapping and grading | `renderer.toneMapping` and `renderer.toneMappingExposure`; a lookup-table pass (`LUTPass`) in the composer. `LUTPass` was written against r187; confirm it in the installed revision. |
   | Depth of field | `BokehPass` in the composer. Written against r187; confirm it in the installed revision. |
   | Particles | No built-in particle system. Look for `THREE.Points`, instanced quads, or a particle library already listed in `package.json`. |

   Every composer pass has an `enabled` property; that is the toggle for the off and on captures. At
   0.188.0 `EffectComposer` updates a timer of its own on each render and hands the passes the time it
   measured, unless a delta is passed. A project whose frames must repeat passes a fixed one, so the
   clock reaches no pass: `composer.render(0)` when no pass uses time.

   After a map (`map`, `normalMap`, `aoMap`) is switched on or off at run time, set
   `material.needsUpdate = true`: three.js compiles the shader for the maps a material has.
4. Confirm the name against the installed revision before relying on it. Look for the class in the
   installed package (`node_modules/three/examples/jsm/postprocessing/`, or the revision in the
   import map) and search the project for it. If it is not there, do not guess a replacement: take
   the current name from the upstream skill named in step 7, or ask the user. Looking a name up
   online is the user's decision; ask before doing it.
5. When you write the switch, make off undo on. Switching a layer on records every property it
   changes. Switching it off puts each one back, last change first, and removes and disposes what the
   layer made (geometry, material, texture, render target). Nested layers are switched off in the
   reverse order: to switch one off in the middle, the later ones leave first and enter again. The
   proof is a frame after off and on again, or after going down to an earlier layer, that equals a
   fresh one.
6. Flip the switch off and on for the same frame and capture both. In a slice made from this
   plugin's template, `?shadows=0` is the shadow switch and `?capture=<width>x<height>` fixes the
   frame; `engine-web:web-real-input-playtest` has the capture steps. If the `render-pipeline` plugin
   is installed, load `render-pipeline:staged-scene-build` for adding one layer, judging it, and
   what to do when a layer has no switch; if it is not, name it to the user as a suggestion and
   continue.
7. For current API detail: if the threejs-skills plugin is installed, load
   `threejs-skills:threejs-postprocessing` for any composer pass, and
   `threejs-skills:threejs-lighting`, `threejs-skills:threejs-materials` or
   `threejs-skills:threejs-geometry` for the layer in hand. If the gamedev plugin is installed,
   `gamedev:threejs-materials-lighting` covers lights, shadows, environment light and tone mapping.
   If neither is installed, name them to the user as suggestions and continue with what the
   project's code shows.

## Contact patches

For primitives with no baked map, contact darkening is a mesh of its own: one soft dark patch on the
ground under each body. Its switch is adding it to the scene and removing it.

```js
// Black, opaque over the inner half and gone just inside the rim, so the square shows no edge.
const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
const paint = canvas.getContext('2d')
const falloff = paint.createRadialGradient(32, 32, 16, 32, 32, 29)
falloff.addColorStop(0, 'rgba(0, 0, 0, 1)')
falloff.addColorStop(1, 'rgba(0, 0, 0, 0)')
paint.fillStyle = falloff
paint.fillRect(0, 0, 64, 64)
const material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.6, depthWrite: false })
const patch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material)
patch.scale.set(bodyWidth, 1, bodyDepth + 0.5) // metres; z is the direction the camera looks along
patch.position.set(x, groundY + 0.01, z)
```

- The body hides the middle of the patch. A patch no larger than the body does not show, so let it
  reach past the body on the side the camera sees.
- Lift it by a small height. A polygon offset instead drew the patch over the foot of the body.
- Place the patch of a moving body again on every step. Many patches can be one `InstancedMesh`.

The material, the sizes and the lift are as used in a game on 0.188.0, where the falloff was painted
pixel by pixel; this shorter gradient was seen on 0.188.0 under one box in a test scene. Compare in a crop at the foot of a body, not in a small frame.

## How a technique is built

A switch turns a layer off; these pages say how it is made in three.js, with exact names, starting values, the usual fault and what must differ in the frame. Read the one
page you need, in `${CLAUDE_SKILL_DIR}/references/`:

| Page | Techniques |
| --- | --- |
| `techniques-shape.md` | high poly mesh, bevel, baking, level of detail, impostors, normal map, detail map, displacement, parallax, decals, trim sheet, triplanar mapping |
| `techniques-material.md` | textures made by code, masks by height and slope, PBR channels, clearcoat, sheen, transmission, subsurface scattering, wetness, snow, toon shading, outline, rim light |
| `techniques-fur-and-grass.md` | fur, hair, feathers, moss, grass, wind |
| `techniques-reflection-and-water.md` | environment map, reflection probe, planar and screen-space reflection, glass, wet street, waves, water depth, caustics |
| `techniques-light-and-picture.md` | global illumination, soft and contact shadows, ambient occlusion, light shafts, fog, clouds, bloom, tone mapping, grading, depth of field, anti-aliasing |

`${CLAUDE_SKILL_DIR}/kit/` holds working files for `WebGLRenderer`, run in a browser at 0.188.0: `fur.js` (fur with markings and a direction, also on a skeleton), `mirror-floor.js` (a
polished floor or a wet street that mirrors the scene), `air.js` and `dust.js` (fog, light shafts from the real openings, motes in them), `surface.js` (stone, marble and other surfaces without a picture file) and `lab.html` (a room
with twelve techniques, a switch for each). Copy what you need into the project; options and traps are in `references/kit.md`.

## Verify

- The installed revision named in the report was read from the project, and it is unchanged.
- Each switch that was used was found in the installed package or the project's code under the name
  given here, or is reported as not confirmed.
- With the switch off the layer is gone from the frame, and with it on the layer is back. Both
  frames have the same seed, view and size.
- Nothing but that one switch changed between the two frames.
- The frame after off and on again equals the first "on" frame, at the same seed and moment.

Report which of these you checked and which you could not. A frame nobody saw is "not seen".

## Common mistakes

- Taking the off frame with `renderer.shadowMap.enabled = false` in a running game. The old shadows are still in it.
- Importing `SSAOPass`, `GTAOPass` or `SSRPass` on r188 or later.
- Proposing a replacement for a removed pass from memory.
- Applying composer pass names to a project that renders with `WebGPURenderer`.
- Changing the project's three.js revision to get a pass.
- Reading `renderer.info.render.calls` after a frame with several passes as that frame's total;
  `engine-web:web-frame-capture` says why it is not.
