---
name: unreal-layer-switches
description: >-
  Says where the switch of each visual layer lives in Unreal Engine 5 and how some 75 graphics
  techniques are built there, from fur to fog. Use when a layer needs an off and on capture, or
  one visible thing needs the exact actor, property or console variable. Not for choosing or
  ordering layers (render-pipeline:staged-scene-build, if installed).
---

# Unreal layer switches

This skill lists where the off and on switch of each visual layer usually is in Unreal Engine 5.
The toggle test of a layer, the same frame captured with the layer off and on, then has something
to flip.

Editor names, written against Unreal Engine 5 without one minor version in hand. They were written
from general knowledge of the engine and were not run against any project while this skill was
written. The two rows on contact darkening were run in 5.9.0 on one Mac on 2026-12-31, in the
post-process settings of a scene capture. None of them is a
reason to change the project's engine version.

Source notes: step 4 of the driving and flight test route (turn the effect off and compare with the
same frame).

## Where the switches are

Most full-screen layers are settings of a Post Process Volume.

| Layer | Switch |
| --- | --- |
| Directional shadow | Cast Shadows on the light; Cast Shadow on the mesh component |
| Contact darkening while Lumen global illumination is on, the default of new projects | Ambient Occlusion Intensity in the Post Process Volume, under Global Illumination > Lumen Global Illumination, among the advanced settings; 0 is off. The setting came with 5.8. For one pair without touching a volume: `r.Lumen.ScreenProbeGather.ShortRangeAO 0` in the console, and `1` to go back |
| Contact darkening while it is off | Ambient Occlusion settings in the Post Process Volume, under Rendering Features. With Lumen global illumination on they change nothing |
| Environment light | Sky Light; Sky Atmosphere for the sky itself |
| Fog | Exponential Height Fog actor, with its Volumetric Fog option |
| Clouds | Volumetric Cloud actor |
| God rays | Light Shaft Occlusion and Light Shaft Bloom on the Directional Light |
| Instancing | Instanced Static Mesh or Hierarchical Instanced Static Mesh components; the Foliage tool places instances |
| Reflections | Reflections method in the Post Process Volume |
| Bloom, lens flares, depth of field, colour grading, chromatic aberration, motion blur | Post Process Volume settings |
| Particles | Niagara systems |

A scene capture (`SceneCapture2D`, and tools that use one) is not the player's picture: it renders without Lumen unless
its own post-process settings ask for it, and it ignores the `ShowFlag` commands of the console (5.9.0).

## Do this

1. Read the engine version from the project's `.uproject` first
   (`studio-core:engine-version-check`). Keep the existing controls.
2. Find the row of the one layer in hand and flip only that switch. For contact darkening read first
   whether Lumen is on: Method under Global Illumination in the Post Process Volume, and Dynamic Global
   Illumination Method in the Project Settings. At the quality level Low for Global Illumination it is off,
   whatever these say, and Low for Post Processing switches the other ambient occlusion off as well (5.9).
3. Confirm every name against the installed version before relying on it. Search the project and
   the installed copy of the engine for the name. If it is not there, do not guess a replacement:
   load the upstream skill named in step 5, or ask the user. Looking a name up online is the
   user's decision; ask before doing it.
4. Take the two frames from the same view, switch off and switch on. With the editor connected,
   the capture tool that `unreal-editor-loop` names for this engine version can take the two frames;
   that skill gives the order. Otherwise ask the user for them.
5. For API detail: if the gamedev plugin is installed, load `gamedev:unreal-niagara` for particle
   effects and `gamedev:game-visuals` for lighting and atmosphere choices. If it is not installed,
   name them as suggestions and continue.
6. For which layer comes next, what to do when a layer has no switch, and how a layer is kept or
   reverted: if the render-pipeline plugin is installed, load `render-pipeline:staged-scene-build`.
   If it is not, name it to the user as a suggestion and record the change in the format
   `studio-core:one-variable-iteration` gives.

## How a technique is built

A switch turns a layer off; these pages say how it is made in Unreal Engine, with exact names, starting values, the usual fault and what must differ in the frame. Read the one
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
| Switch off, same view | the layer is gone and nothing else in the frame changed |
| Switch on, same view | the layer is back |
| `EngineAssociation` in the `.uproject` | unchanged |

Report which of these checks were run and which were not. A frame nobody looked at is reported as
not seen.

## Common mistakes

- Treating an editor label as exact for every minor version. The names were written without one
  minor version in hand.
- Guessing a replacement when a name is missing from the installed version.
- Taking the off and on frames from two different views.
- Changing several Post Process Volume settings at once and calling it one layer.
- Upgrading the engine to get a switch. A missing name is not a reason to change the version.
