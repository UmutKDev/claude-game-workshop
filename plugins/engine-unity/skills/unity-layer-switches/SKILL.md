---
name: unity-layer-switches
description: >-
  Lists where each visual layer's on and off switch lives in Unity: Light and Mesh Renderer
  settings, the Lighting window, the material, and Volume overrides in URP and HDRP. Use when a
  layer must be toggled for a before and after frame in Unity, or its switch cannot be found. Not
  for choosing or ordering layers (render-pipeline:staged-scene-build).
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
   | Contact darkening | URP: the screen space ambient occlusion renderer feature. HDRP: an ambient occlusion override on a Volume. |
   | Environment light | Environment lighting and skybox in the Lighting window |
   | Fog | Fog in the Lighting window's environment settings (`RenderSettings.fog` from code); HDRP: a fog override on a Volume |
   | Instancing | The GPU instancing option on the material |
   | Bloom, tone mapping, colour adjustments, depth of field, motion blur, chromatic aberration | Volume overrides. Each override has an active checkbox, which is the toggle. |
   | Particles | The Particle System component, or a VFX Graph asset |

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
- Flipping two switches for one comparison.
