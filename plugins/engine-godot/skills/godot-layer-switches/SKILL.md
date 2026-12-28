---
name: godot-layer-switches
description: >-
  Lists where the on and off switch of each visual layer lives in Godot 4: Environment properties,
  shadow flags, material maps, MultiMesh and particles. Use when a Godot layer needs an off and on
  capture of the same frame, or a toggle test has nothing to flip. Not for choosing or ordering
  layers (render-pipeline:staged-scene-build, if installed).
---

# Godot layer switches

This skill lists where the off and on switch of each visual layer usually is in Godot 4. The toggle
test of a layer, the same frame captured with the layer off and on, then has something to flip.

Written against Godot 4. Godot 3 uses other node and property names; do not carry these over to a
Godot 3 project. The names below were written from general knowledge of the engine. They were not
run against any project while this skill was written. None of them is a reason to change the
project's engine version.

Source notes: step 4 of the driving and flight test route (turn the effect off and compare with the
same frame).

## Where the switches are

Most full-screen layers are properties of the `Environment` resource used by the scene's
`WorldEnvironment` node. Which of them are available depends on the rendering method the project
uses.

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

## Verify

| Check | Expected |
| --- | --- |
| The name of the switch | found in the project or in the installed engine before it was used |
| Switch off, same view | the layer is gone and nothing else in the frame changed |
| Switch on, same view | the layer is back |
| `project.godot` | the engine version and the rendering method are unchanged |

Report which of these checks were run and which were not. A frame nobody looked at is reported as
not seen.

## Common mistakes

- Carrying a Godot 4 name over to a Godot 3 project.
- Promising a layer before reading the rendering method. Not every `Environment` property is
  available in every method.
- Guessing a replacement when a name is missing from the installed version.
- Taking the off and on frames from two different views.
- Expecting the editor bridge to take the frame. None of its tools captures the screen.
- Upgrading the engine to get a switch. A missing name is not a reason to change the version.
