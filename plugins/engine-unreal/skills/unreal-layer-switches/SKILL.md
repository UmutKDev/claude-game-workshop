---
name: unreal-layer-switches
description: >-
  Lists where the on and off switch of each visual layer lives in Unreal Engine 5: Post Process
  Volume settings, shadow flags, fog and cloud actors, and Niagara. Use when an Unreal layer needs
  an off and on capture of the same frame, or a toggle test has nothing to flip. Not for choosing
  or ordering layers (render-pipeline:staged-scene-build, if installed).
---

# Unreal layer switches

This skill lists where the off and on switch of each visual layer usually is in Unreal Engine 5.
The toggle test of a layer, the same frame captured with the layer off and on, then has something
to flip.

Editor names, written against Unreal Engine 5 without one minor version in hand. They were written
from general knowledge of the engine and were not run against any project while this skill was
written. None of them is a reason to change the project's engine version.

Source notes: step 4 of the driving and flight test route (turn the effect off and compare with the
same frame).

## Where the switches are

Most full-screen layers are settings of a Post Process Volume.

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

## Do this

1. Read the engine version from the project's `.uproject` first
   (`studio-core:engine-version-check`). Keep the existing controls.
2. Find the row of the one layer in hand and flip only that switch.
3. Confirm every name against the installed version before relying on it. Search the project and
   the installed copy of the engine for the name. If it is not there, do not guess a replacement:
   load the upstream skill named in step 5, or ask the user. Looking a name up online is the
   user's decision; ask before doing it.
4. Take the two frames from the same view, switch off and switch on. With this plugin's bridge
   connected and the editor running, its viewport capture tool `unreal_capture_viewport` can take
   the two frames; `unreal-editor-loop` gives the order. Otherwise ask the user for them.
5. For API detail: if the gamedev plugin is installed, load `gamedev:unreal-niagara` for particle
   effects and `gamedev:game-visuals` for lighting and atmosphere choices. If it is not installed,
   name them as suggestions and continue.
6. For which layer comes next, what to do when a layer has no switch, and how a layer is kept or
   reverted: if the render-pipeline plugin is installed, load `render-pipeline:staged-scene-build`.
   If it is not, name it to the user as a suggestion and record the change in the format
   `studio-core:one-variable-iteration` gives.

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
