---
name: unity-layer-switches
description: >-
  Says where each visual layer's switch lives in Unity, for URP and HDRP, and how some 75 graphics
  techniques are built there, from fur to fog. Use when a layer needs an off and on capture, or
  one visible thing needs the exact component, override or setting. Not for choosing or ordering
  layers (render-pipeline:staged-scene-build).
---

# Unity layer switches

This skill names where the off and on switch of each visual layer usually is in Unity, so the
toggle test of a layer has something to flip. It has every name confirmed in the installed editor
before anyone relies on it.

Source notes: post 02 (00:10), one thing per step, which is why each layer needs its own switch.
The editor labels below are not in the source notes.

The labels were written from general knowledge of Unity, without one editor version in hand, and
were not run against any project. Which settings exist depends on the Unity version and on the
render pipeline of the project (Built-in, URP or HDRP). None of them is a reason to change the
project's editor version or its render pipeline.

## Do this

1. Read the editor version from `ProjectSettings/ProjectVersion.txt`
   (`studio-core:engine-version-check`). Keep the existing controls.
2. Find out which render pipeline the project uses before naming a switch: read it from the
   project's settings, or ask the user. In URP and HDRP the full-screen layers are overrides on a
   Volume.
3. Find the layer in the table and locate that switch in the project.

   | Layer | Switch |
   | --- | --- |
   | Directional shadow | Shadow type on the Light component; cast and receive settings on the Mesh Renderer |
   | Contact darkening | URP: the Screen Space Ambient Occlusion renderer feature, switched on and off as a whole. Its settings sit on the feature up to 6.6 and in a Volume override since 6.7. HDRP: the ambient occlusion override on a Volume, intensity 0. |
   | Environment light | Environment lighting and skybox in the Lighting window |
   | Fog | Fog in the Lighting window's environment settings (`RenderSettings.fog` from code); HDRP: a fog override on a Volume |
   | Instancing | The GPU instancing option on the material |
   | Bloom, tone mapping, colour adjustments, depth of field, motion blur, chromatic aberration | Volume overrides. Off is the neutral value of the override (mode None or Off, or intensity 0) and not the active checkbox: see below. |
   | Particles | The Particle System component, or a VFX Graph asset |

   Unticking the active checkbox of an override does not switch its layer off. The layer falls back to the
   other Volumes and then to the default profile, and there it may be on: HDRP ships a default profile with
   tone mapping, bloom and motion blur, and in URP 6.7 ambient occlusion and screen-space reflections are on
   by default as long as their renderer feature is there. For the off frame, override the neutral value in
   the Volume with the highest priority. Put the old value back afterwards, and a renderer feature that was
   switched off as well: it belongs to the renderer asset, which every camera and scene shares. This paragraph and the
   version numbers above were read in Unity's manual and public source on 2026-12-31 and not run.
4. Confirm the name against the installed version before relying on it. Search the project and the
   installed packages for it. If it is not there, do not guess a replacement: load the upstream
   skill named in step 6, or ask the user. Looking a name up online is the user's decision; ask
   before doing it.
5. Flip the switch off and on from the same view and capture both frames. With this plugin's bridge
   connected, `engine-unity:unity-editor-loop` says how to take the two frames. If the
   `render-pipeline` plugin is installed, load `render-pipeline:staged-scene-build` for adding one
   layer, judging it, and what to do when a layer has no switch; if it is not, name it to the user
   as a suggestion and continue.
6. For API detail: if the gamedev plugin is installed, load `gamedev:game-visuals` and
   `gamedev:shader-programming`. If it is not installed, name them as suggestions and continue.

## How a technique is built

A switch turns a layer off; these pages say how it is made in Unity, with exact names, starting values, the usual fault and what must differ in the frame. Read the one
page you need, in `${CLAUDE_SKILL_DIR}/references/`:

| Page | Techniques |
| --- | --- |
| `techniques-shape.md` | high poly mesh, bevel, baking, level of detail, impostors, normal map, detail map, displacement, parallax, decals, trim sheet, triplanar mapping |
| `techniques-material.md` | textures made by code, masks by height and slope, PBR channels, clearcoat, sheen, transmission, subsurface scattering, wetness, snow, toon shading, outline, rim light |
| `techniques-fur-and-grass.md` | fur, hair, feathers, moss, grass, wind |
| `techniques-reflection-and-water.md` | environment map, reflection probe, planar and screen-space reflection, glass, wet street, waves, water depth, caustics |
| `techniques-light-and-picture.md` | global illumination, soft and contact shadows, ambient occlusion, light shafts, fog, clouds, bloom, tone mapping, grading, depth of field, anti-aliasing |

## Verify

- The render pipeline named in the report was read from the project or stated by the user.
- Each switch that was used was found in the installed editor under the name given here, or is
  reported as not confirmed.
- With the switch off the layer is gone from the frame, and with it on the layer is back. Both
  frames come from the same view.
- Nothing but that one switch changed between the two frames.

Report which of these you checked and which you could not. A frame nobody saw is "not seen".

## Common mistakes

- Naming a Volume override before knowing whether the project uses URP or HDRP.
- Guessing a renamed setting instead of searching the installed version for it.
- Upgrading the editor or switching the render pipeline to get a layer.
- Unticking the active checkbox and taking that frame for the one without the layer.
- Flipping two switches for one comparison.
