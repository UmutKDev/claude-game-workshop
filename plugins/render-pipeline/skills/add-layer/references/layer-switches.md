# Where each layer's switch lives

A layer is only testable when it can be switched off and on for the same frame. This file lists
where that switch usually is, per engine, so the toggle test in each skill has something to flip.

How to use it:

1. Read the engine and version from the project first (`studio-core:engine-version-check`).
2. Read only the section for that engine.
3. Confirm every name against the installed version before relying on it. Search the project and
   the installed copy of the engine or library for the name. If it is not there, do not guess a
   replacement: load the upstream skill named at the end of the section, or ask the user. Looking
   a name up online is the user's decision; ask before doing it.

The names below were written from general knowledge of each engine, against the version each
section states. They were not run against any project while this file was written. None of them
is a reason to change the project's engine version.

## three.js

Written against the `WebGLRenderer` API and the post-processing passes shipped in the three.js
addons folder, as they were up to r187. A project that renders with `WebGPURenderer` does not use
`EffectComposer`; it uses a node-based pipeline instead, and the pass names below do not apply to it.

Pass availability depends on the revision. The linked skills target r188, and browser-game's slice
template pins `three@0.188.0`. The gamedev catalog reports that r188 removed `SSAOPass`, `SAOPass`,
`GTAOPass`, `SSRPass` and `TAARenderPass`, and that `UnrealBloomPass` and `OutputPass` remain. The
two rows that name a removed pass are marked. This file names no replacement for them. Read the
installed revision first (`studio-core:engine-version-check`), look for the class in the installed
package (`node_modules/three/examples/jsm/postprocessing/`, or the revision in the import map), and
take the current name from `threejs-skills:threejs-postprocessing` if that plugin is installed.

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

For current API detail: if the threejs-skills plugin is installed, load
`threejs-skills:threejs-postprocessing` for any composer pass, and `threejs-skills:threejs-lighting`,
`threejs-skills:threejs-materials` or `threejs-skills:threejs-geometry` for the layer in hand.
If the gamedev plugin is installed, `gamedev:threejs-materials-lighting` covers lights, shadows,
environment light and tone mapping. If neither is installed, name them to the user as suggestions
and continue with what the project's code shows.

## Godot 4

Written against Godot 4. Godot 3 uses other node and property names; do not carry these over to a
Godot 3 project. Most full-screen layers are properties of the `Environment` resource used by the
scene's `WorldEnvironment` node. Which of them are available depends on the rendering method the
project uses. Read the rendering method from `project.godot` before promising a layer.

| Layer | Switch |
| --- | --- |
| Directional shadow | `shadow_enabled` on the `DirectionalLight3D`; `cast_shadow` on each mesh instance |
| Contact darkening | `ssao_enabled` on the `Environment` |
| Environment light | The sky and ambient light settings of the `Environment` |
| Fog | `fog_enabled` and `volumetric_fog_enabled` on the `Environment` |
| Normal map, metalness, roughness | `normal_enabled` with `normal_texture`, `metallic`, `roughness` on `StandardMaterial3D` |
| Instancing | `MultiMeshInstance3D` with a `MultiMesh` resource |
| Screen-space reflections | `ssr_enabled` on the `Environment` |
| Bloom | `glow_enabled` on the `Environment` |
| Tone mapping and grading | `tonemap_mode` and `adjustment_enabled` on the `Environment` |
| Particles | `GPUParticles3D` or `CPUParticles3D`; `emitting` is the switch, `lifetime` sets how long a particle lives |

For current API detail: if the gamedev plugin is installed, load `gamedev:godot-3d-essentials`, or
`gamedev:godot-shaders` for shader work. If it is not installed, name them as suggestions and
continue. If the godot-bridge plugin is installed and connected, it can run the project and read
its debug output. The godot-mcp tool list read for this marketplace has no screenshot tool, so
the frame still comes from the game's own screenshot code or from the user.

## Unity

Editor labels, written without one editor version in hand. Which settings exist depends on the
Unity version and on the render pipeline of the project (Built-in, URP or HDRP). Find out which
ones are in use before naming a switch. In URP and HDRP the full-screen layers are overrides on a Volume.

| Layer | Switch |
| --- | --- |
| Directional shadow | Shadow type on the Light component; cast and receive settings on the Mesh Renderer |
| Contact darkening | URP: the screen space ambient occlusion renderer feature. HDRP: an ambient occlusion override on a Volume. |
| Environment light | Environment lighting and skybox in the Lighting window |
| Fog | Fog in the Lighting window's environment settings (`RenderSettings.fog` from code); HDRP: a fog override on a Volume |
| Instancing | The GPU instancing option on the material |
| Bloom, tone mapping, colour adjustments, depth of field, motion blur, chromatic aberration | Volume overrides. Each override has an active checkbox, which is the toggle. |
| Particles | The Particle System component, or a VFX Graph asset |

For API detail: if the gamedev plugin is installed, load `gamedev:game-visuals` and
`gamedev:shader-programming`. If it is not installed, name them as suggestions and continue.

## Unreal Engine 5

Editor names, written against Unreal Engine 5 without one minor version in hand. Most full-screen
layers are settings of a Post Process Volume.

| Layer | Switch |
| --- | --- |
| Directional shadow | Cast Shadows on the light; Cast Shadow on the mesh component |
| Contact darkening | Ambient Occlusion settings in the Post Process Volume |
| Environment light | Sky Light; Sky Atmosphere for the sky itself |
| Fog | Exponential Height Fog actor, with its Volumetric Fog option |
| Clouds | Volumetric Cloud actor |
| God rays | Light Shaft Occlusion and Light Shaft Bloom on the Directional Light |
| Instancing | Instanced Static Mesh or Hierarchical Instanced Static Mesh components; the Foliage tool places instances |
| Reflections | Reflections method in the Post Process Volume |
| Bloom, lens flares, depth of field, colour grading, chromatic aberration, motion blur | Post Process Volume settings |
| Particles | Niagara systems |

For API detail: if the gamedev plugin is installed, load `gamedev:unreal-niagara` for particle
effects and `gamedev:game-visuals` for lighting and atmosphere choices. If it is not installed,
name them as suggestions and continue. If the unreal-bridge plugin is installed and the editor is
connected, its viewport capture tool can take the two frames.

## When the layer has no switch

Add one as part of the step: a boolean in the scene's settings object, an exported property, or a
debug key. The switch is part of the layer's change and is listed on the entry's `Change` line. A
layer that cannot be switched off cannot be compared again later.
