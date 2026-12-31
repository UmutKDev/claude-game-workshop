---
name: surface-detail
description: >-
  Chooses between displacement, a normal map and a collision change for surface relief, and sets
  metalness and roughness so wet ground does not read as metal. Use when tyre tracks look painted
  on, a slope looks right but drives flat, or a wet road looks like chrome. Not for shadows
  (light-and-grounding).
---

# Surface detail

Each kind of relief is made with the technique that can deliver it: an outline change comes from
geometry, fine relief from a normal map, and anything the vehicle must feel from the collision
surface. Shine is set with roughness and metalness as two separate decisions, so wet never turns
into metal.

Source notes: post 01 (00:05.8, 00:10.5, 00:13.6), post 04 (00:05, 00:13.1, 00:15.6), post 03
(00:07.9), the comparison table rows Displacement, Normal map and PBR, and step 3 of the driving
and flight test route.

## Three ways to add relief

| Technique | What it changes | Silhouette | At a grazing angle | Does the vehicle feel it? |
| --- | --- | --- | --- | --- |
| Displacement | Moves the points of the mesh by a height value. It needs enough points to move. | Changes: the hill has a new outline | Bumps cover what lies behind them | Only if the collision surface changes too |
| Normal map | Changes the surface direction used in the light calculation. No point moves. | Unchanged: the edge stays a straight line | The relief flattens and the straight edge gives it away | No |
| Collision surface | The shape the physics uses | Not drawn | Not drawn | Yes |

The "At a grazing angle" column is general rendering knowledge, not from the source notes. The
source says only to look at the edge to tell a real hollow from surface shading (comparison table,
Normal map).

Two warnings from the source notes:

- **A normal map does not dig a rut.** Relief that is visible does not show that a real hollow was
  opened (post 01, 00:10.5).
- **A tyre track is not vehicle physics.** The track pattern can show while the wheel's interaction
  with it stays the same. Real depth and vehicle physics are separate problems (post 04, 00:13.1).

Displacement moves surface points. It does not decide where buildings, windows and signs go
(post 01, 00:05.8). Placement is a different job: `procedural-worlds`.

## Metalness and roughness

| Parameter | What it sets | Example from the source notes |
| --- | --- | --- |
| Metalness | How far the surface behaves like metal | The car body is metal. The wet road is not. |
| Roughness | How widely the reflection spreads | Wet mud shines like a mirror: wetness can be shown with low roughness (post 04, 00:15.6) |

Both a metal body and a wet road can shine. The shine of a wet road does not make it metal. A
reflective surface collects the light of its surroundings (post 01, 00:13.6), so it needs
something to reflect: set the environment light in `light-and-grounding` before judging metal.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Name what the player must get from this surface: see a new outline, see fine texture, feel it
   through the vehicle, or tell wet from dry. Pick the matching row above. Two needs are two steps.
3. Shape first. Change geometry or displacement, then look at the outline. If the slope or rut
   affects driving, change the collision surface in the same step and drive over it.
4. Fine relief second. Use a normal map for thin marks such as asphalt grain or a tread pattern.
   Bricks or planks that stand out by centimetres are better built as geometry: clean edges at windows.
   For a thin asphalt mark a normal map can be enough.
5. Material last. Decide metalness from what the thing is. Then set roughness from how wide its
   reflection should be. Test wetness by changing roughness only.
6. Make one of these changes per step and capture the frame from the baseline view after each one,
   with the loop in `studio-core:one-variable-iteration`.
7. For the property names in the project's engine, use the engine plugin for it. If it is
   installed, load `engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`,
   `engine-unreal:unreal-layer-switches` or `engine-web:web-layer-switches`. If it is not, name
   it as a suggestion and find the switch in the project's own code.
   Formulas for wetness, snow, slope masks, waves and fur, and two Blender scripts for bevel and
   baking, are in `${CLAUDE_SKILL_DIR}/references/formulas.md`.
   For deeper API detail: if the threejs-skills plugin is installed, load
   `threejs-skills:threejs-materials` and `threejs-skills:threejs-textures`; if the gamedev plugin
   is installed, load `gamedev:threejs-materials-lighting` or `gamedev:godot-3d-essentials` for
   the engine in use. If they are not installed, name them to the user as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Outline against the sky from the baseline camera, before and after displacement | The outline differs |
| Camera placed low, looking along a normal-mapped track | The edge is straight and the relief is shading only. If the design needs a real rut, this is a fail: use geometry. |
| Drive across the slope or rut | With the collision updated the vehicle reacts. With a visual change only, it does not. State which one was intended. |
| Change roughness only, metalness fixed | The reflection gets narrower and sharper as roughness falls. The surface does not start to look like metal. |
| Glass, paint and mud in one frame | Three different reflection widths |
| The same wet ground in a sunlit and in a dark area | It reflects differently in the two (post 04, 00:15.6). Look at both before accepting. |

Report which of these you ran and which you could not. A drive test you did not perform is not a result.

## Common mistakes

- Using a normal map where the player drives through the rut. The wheel does not react.
- Displacing a mesh that has too few points. There is nothing to move.
- Raising metalness to make a road look wet.
- Changing the model and the material in one step and crediting the material. In post 03 the jet's
  silhouette changed together with its paint, so the difference cannot be put down to the material
  alone (00:07.9).
- Reading the tracks in post 04 as proof of deforming ground. The video does not show that the
  tracks deform.
