---
name: godot-layer-switches
description: >-
  Says where the switch of each visual layer lives in Godot 4 and how some 75 graphics techniques
  are built there, from fur to fog. Use when a layer needs an off and on capture, or one visible
  thing needs the exact node, property or shader function. Not for choosing or ordering layers
  (render-pipeline:staged-scene-build, if installed).
---

# Godot layer switches

This skill lists where the off and on switch of each visual layer usually is in Godot 4. The toggle
test of a layer, the same frame captured with the layer off and on, then has something to flip.

Written against Godot 4. Godot 3 uses other node and property names; do not carry these over to a
Godot 3 project. The names, off values and renderers below were read in the manual, the class reference
and the source of Godot 4.8 on 2026-12-31. They were not run. None of them is a reason to change the
project's engine version.

Source notes: step 4 of the driving and flight test route (turn the effect off and compare with the
same frame).

## Where the switches are

Most full-screen layers are properties of the `Environment` resource used by the scene's
`WorldEnvironment` node. The rendering method decides which of them draw at all: a layer outside its
column is left out of the picture, with one warning in the log of a debug build for most of them. A web export always uses Compatibility.

| Layer | Switch; off is `false` unless named | Forward+ | Mobile | Compatibility |
| --- | --- | --- | --- | --- |
| Shadow of a light | `shadow_enabled` on the light | yes | yes | yes |
| Shadow of one mesh | `cast_shadow` on the instance; off is `SHADOW_CASTING_SETTING_OFF` | yes | yes | yes |
| Contact shadow of the sun, new in 4.8 | `shadow_contact_shadows_allow` on the light; the project setting `rendering/lights_and_shadows/contact_shadow/enabled` is off by default | yes | no | no |
| Contact darkening | `ssao_enabled` | yes | no | since 4.6 |
| Environment light | `ambient_light_source` and `reflected_light_source`; off is `AMBIENT_SOURCE_DISABLED` and `REFLECTION_SOURCE_DISABLED` | yes | yes | yes |
| Fog | `fog_enabled` | yes | yes | yes |
| Fog that catches light | `volumetric_fog_enabled` | yes | no | no |
| Bounced light at run time | `sdfgi_enabled`, `ssil_enabled`; for a `VoxelGI` node `visible` | yes | no | no |
| Baked light | `light_data` on the `LightmapGI`; off is `null` | yes | yes | yes |
| Reflection of a room | `visible` on the `ReflectionProbe` | yes | yes | yes |
| Screen-space reflections | `ssr_enabled` | yes | no | no |
| Bloom | `glow_enabled` | yes | yes | simpler |
| Tone mapping | `tonemap_mode`; off is `TONE_MAPPER_LINEAR`, the default | yes | yes | yes |
| Grading | `adjustment_enabled` | yes | yes | yes |
| Automatic exposure | `auto_exposure_enabled` on the `CameraAttributes`; keep it off in both frames of a pair | yes | no | no |
| Normal map, metalness, roughness | `normal_enabled` with `normal_texture`, `metallic`, `roughness` on `StandardMaterial3D` | yes | yes | yes |
| Instancing | `MultiMeshInstance3D` with a `MultiMesh` resource; `visible` | yes | yes | yes |
| Particles | `visible` on the `GPUParticles3D` or `CPUParticles3D`. `emitting` stops new ones only; those in the air stay for up to `lifetime` | yes | yes | yes |
| 2D light | `enabled` on the `Light2D`; a `CanvasModulate` node darkens the scene for it | yes | yes | yes |

Four switches change more than their layer in 4.8:

- **A shadow in Compatibility.** Where ambient light or another lamp also falls, a surface gets brighter when a light's
  shadow is switched on. A web build therefore looks brighter than the same scene in Forward+. Judge light in the
  rendering method the game ships with; `--rendering-driver opengl3` shows Compatibility on a desktop.
- **Fog under a sky.** `fog_enabled` also changes the reflections and the ambient light that come from the sky. With
  `fog_sky_affect` at 0 in both frames the pair is clean.
- **Bloom, contact darkening and grading in Compatibility.** The first of them that is switched on moves the tone curve
  behind the light passes, so what lamps with shadows light changes too, unless the tone curve is Linear.
- **`cast_shadow`.** A mesh that casts no shadow still throws contact shadows where those are on.

## Do this

1. Read the engine and version from the project first (`studio-core:engine-version-check`). Keep
   the existing controls. On Godot 3, say that these names do not apply and stop.
2. Read the rendering method from `project.godot` before promising a layer.
3. Find the row of the one layer in hand and flip only that switch.
4. Confirm every name against the installed version before relying on it. Search the project and
   the installed copy of the engine for the name. If it is not there, do not guess a replacement:
   load the upstream skill named in step 6, or ask the user. Looking a name up online is the
   user's decision; ask before doing it.
5. Take the two frames from the same view, switch off and switch on. With this plugin's server
   connected, `godot-run-fix-loop` can run the project and read its debug output. The godot-mcp
   tool list read for this marketplace has no screenshot tool, so the frame still comes from the
   game's own screenshot code or from the user.
6. For current API detail: if the gamedev plugin is installed, load `gamedev:godot-3d-essentials`,
   or `gamedev:godot-shaders` for shader work. If it is not installed, name them as suggestions and
   continue.
7. For which layer comes next, what to do when a layer has no switch, and how a layer is kept or
   reverted: if the render-pipeline plugin is installed, load `render-pipeline:staged-scene-build`.
   If it is not, name it to the user as a suggestion and record the change in the format
   `studio-core:one-variable-iteration` gives.

## How a technique is built

A switch turns a layer off; these pages say how it is made in Godot, with exact names, starting values, the usual fault and what must differ in the frame. Read the one
page you need, in `${CLAUDE_SKILL_DIR}/references/`:

| Page | Techniques |
| --- | --- |
| `techniques-shape.md` | high poly mesh, bevel, baking, level of detail, impostors, normal map, detail map, displacement, parallax, decals, trim sheet, triplanar mapping |
| `techniques-material.md` | textures made by code, masks by height and slope, PBR channels, clearcoat, sheen, transmission, subsurface scattering, wetness, snow, toon shading, outline, rim light |
| `techniques-fur-and-grass.md` | fur, hair, feathers, moss, grass, wind |
| `techniques-reflection-and-water.md` | environment map, reflection probe, planar and screen-space reflection, glass, wet street, waves, water depth, caustics |
| `techniques-light-and-picture.md` | global illumination, soft and contact shadows, ambient occlusion, light shafts, fog, clouds, bloom, tone mapping, grading, depth of field, anti-aliasing |

## Verify

| Check | Expected |
| --- | --- |
| The name of the switch | found in the project or in the installed engine before it was used |
| Switch off, same view | the layer is gone. Anything else that changed is explained by one of the four cases above, or the pair is not clean |
| Switch on, same view | the layer is back |
| `project.godot` | the engine version and the rendering method are unchanged |

Report which of these checks were run and which were not. A frame nobody looked at is reported as
not seen.

## Common mistakes

- Carrying a Godot 4 name over to a Godot 3 project.
- Promising a layer before reading the rendering method. Volumetric fog, screen-space reflections and
  bounced light at run time draw in Forward+ only.
- Guessing a replacement when a name is missing from the installed version.
- Taking the off and on frames from two different views.
- Expecting the editor bridge to take the frame. None of its tools captures the screen.
- Upgrading the engine to get a switch. A missing name is not a reason to change the version.
