---
name: light-and-grounding
description: >-
  Fixes objects that seem to float (contact, directional shadow, contact darkening) and lights places such
  as night, a cave or a room. Use when a car or character hovers, a shadow is missing, flickers or starts
  away from the object, a scene is dark, flat or washed out, or a model does not match its
  surroundings. Not for fog, haze and clouds (atmosphere-depth).
---

# Light and grounding

An object reads as standing on the ground when three things agree: it touches the ground, it casts
a shadow in the light's direction, and the place where it meets the ground is darker. This skill
fixes the three in that order and proves the result from one camera angle, in sun and in shade.

Source notes: post 01 (00:13.6, 00:18.3, 00:20.5), post 04 (00:18.1, 00:20.6), post 13 (00:02.6),
the symptom table row for the car that floats above the ground, the comparison table rows Shadow
map and Ambient occlusion, and the skill selection table rows for the dark flight scene and for
the model that does not match its surroundings.

## Three cues, in this order

| # | Cue | What it is | What it tells the player | Where to look |
| --- | --- | --- | --- | --- |
| 1 | Contact | The wheel or base meets the surface | Nothing hovers and nothing sinks | The bottom of the wheel against the ground |
| 2 | Directional shadow (shadow map) | Depth recorded from the light's point of view decides which points are in shadow | Where the light comes from, and how high the body is above the surface | Under and beside the vehicle. The shadow appears on the side where the light is cut off. |
| 3 | Contact darkening (ambient occlusion) | An approximation of the ambient light lost where surfaces come close to each other | That two surfaces touch | The base of rocks and kerbs, tight corners |

A directional shadow and contact darkening are two different cues (post 01, 00:20.5). One does not
replace the other. The order matters because a correct shadow shows a real gap more clearly, so the
gap has to be closed first.

**Environment light.** An HDRI is an image with a wide brightness range. In panoramic form it can
give the scene its ambient light and its reflections. It is not a grounding cue. It makes the
object's shading belong to the place.

**A model that does not match its surroundings.** The source notes name two checks: inspect the
model's scale and texture at the same position, and keep camera and model fixed while the lighting
is changed. The source does not rank them. This skill does the scale and texture check before any
light is changed, and tries environment light as the lighting change after it.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Fix the view. Use the camera from `game-records/baseline.json` and pick two spots on the route: one in
   direct sun and one in shade. The camera angle is the same at both.
3. Contact first. Compare the lowest visible point of the wheel with the ground under it, at rest
   and again after a reset. Read the numbers where the project has them: visible wheel radius
   against the physics radius, suspension rest length, the model's pivot, and whether the collision
   surface follows the visible ground (`surface-detail`). Close the gap in the geometry or the
   physics set-up. Do not cover it with a shadow. A pivot that moved during an export from Blender
   is a separate check: if the blender-bridge plugin is installed, load
   `blender-bridge:blender-export-check`; if it is not, name it as a suggestion and continue.
4. Directional shadow second. One directional light casts, the object casts, the ground receives.
   Look at where the shadow begins. A shadow that starts a short distance away from the wheel reads
   as floating; in most engines that offset comes from the shadow bias setting (general knowledge,
   not from the source notes; confirm the setting's name in the installed version).
5. Contact darkening third. Add it under the vehicle and at the base of rocks and kerbs. Keep it
   thin: the source notes describe thin contact shadows at the join, not a dark halo around the object.
6. Environment light when shading is the complaint. If materials look flat or a metal body looks
   dark, add environment light before touching the materials. An HDRI is an asset. Use a file the
   project already has or one the user names; do not download one before the user has said yes to
   that download. Record its source and licence before using it: if the asset-pipeline plugin is
   installed, load `asset-pipeline:license-ledger`; if it is not, name it as a suggestion and
   state source and licence in the report. A panorama with a full-strength sun in it, next to a directional
   light, counts the sun twice, and the one in the picture throws no shadow: use an overcast panorama or one
   without its sun.
7. For a scene that is too dark, keep direction and camera fixed and change the light first, then
   the material. Check the vehicle's silhouette and the approaching obstacle in the same frame.
   For a model that does not match its surroundings, inspect its scale and texture at the same
   position first. Only then change the light, with camera and model fixed.
8. Make one change per step and capture the frame after each, with the loop in
   `studio-core:one-variable-iteration`. To run steps 3 to 5 as a recorded diagnosis on one object,
   the user can start `/render-pipeline:grounding-check`.
9. For the switch names in the project's engine, use the engine plugin for it. If it is
   installed, load `engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`,
   `engine-unreal:unreal-layer-switches` or `engine-web:web-layer-switches`. If it is not, name
   it as a suggestion and find the switch in the project's own code.
   For shadow artefacts and light set-up: if the threejs-skills plugin is installed, load
   `threejs-skills:threejs-lighting`; if the gamedev plugin is installed, load
   `gamedev:threejs-materials-lighting`, `gamedev:godot-3d-essentials` or `gamedev:game-visuals`
   for the engine in use. If they are not installed, name them to the user as suggestions and
   continue.

## Night, a cave and other dark places

A blue moon or weak cool fill, one warm lamp and a bright way out carry most dark places. What is left over shows only when the
camera turns. Take four stills around the player, a quarter turn apart, and look for these; players who were shown trial scenes
stumbled over each of them:

- **A figure loses its colour.** Where the lamp is behind the camera, warm light turns a cool figure grey, close to the ground it
  stands on; a dark enemy becomes a black cut-out. Give each a weak light in its own hue that goes with it and not with the
  starting place. Keep its shadow, or it floats.
- **A shadow that is taken for somebody.** A low lamp throws the enemy large on the back wall, and long shadows lie across the way
  like holes. Raise the lamp, or let it throw shadows for a few metres only.
- **Nothing there when one turns away from the lamp.** Let weak light catch some landmarks: a wall edge, a rock, a tree. One or two
  hues that belong to the place; purple and green without a visible source look like a nightclub.
- **The way on in the colour of its surroundings.** It has to be the brightest thing in its view and differ in hue from the lamp.
- **Too dull or too bright.** Night still has green trees and red roofs, and it has to work on a phone outside. But a sky as bright
  as the ground is read as dusk.

## Shadows that flicker or crawl

Stop the game's time and let one thing move at a time: nothing, only the camera, only the sun, only the object. The first step in
which a shadow edge jumps names the cause. A shadow pixel is as wide as the covered area divided by the size of the map: 84 m on 2048
make 4.1 cm. [Moving that area in whole shadow pixels](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps) cures the camera's case and not the sun's.

## Verify

The success test from the source notes: at the same camera angle the vehicle sits on the ground in
both shade and sun.

| Check | Expected |
| --- | --- |
| Sun spot, baseline camera | The shadow falls on the side away from the light and touches the wheels |
| Shade spot, same camera angle | No directional shadow is visible, and the join between tyre and ground is still darker. Contact darkening carries the cue here. |
| Shadow switched off, same frame | The height of the body above the ground becomes harder to read (post 04, 00:18.1) |
| Contact darkening switched off, same frame | The dark join at the base of the rocks disappears (post 04, 00:20.6) |
| After a reset | The vehicle comes to rest on the surface, with no gap and no sinking |
| Model that does not match, same position | Its scale and texture were inspected before any light was changed |
| Light changed while camera and model stay fixed | The model's shading moves towards the scene's; silhouette and obstacle are still readable |

Report which of these you ran and which you could not. If you did not see the frames, say so.

## Common mistakes

- Adding contact darkening to hide a gap that is physical.
- Treating shadow and ambient occlusion as one effect and adding only one of them.
- Judging grounding in sun only. In shade the directional shadow gives no cue.
- Tuning materials before any shadow exists and calling the scene done. Post 01 notes at its PBR
  step that the metal looks right but there is no shadow (00:13.6).
- Changing light and material in the same step in a dark scene.
- Moving the camera between the sun and shade captures. The test needs the same angle.
