# Godot: reflections, glass and water

Read at Godot 4.8, in its class reference, manual and source. Nothing here was run: confirm each name in the installed version before you rely on it. The
formula for waves stands in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed. "All renderers" means Forward+, Mobile
and Compatibility.

## Environment map

All renderers. A `WorldEnvironment` node with `background_mode` = `BG_SKY` and a `Sky`. Its material is a `PanoramaSkyMaterial` for a picture, or a
`ProceduralSkyMaterial`, which follows the `DirectionalLight3D`. To keep the light of the sky behind another background, set `ambient_light_source` =
`AMBIENT_SOURCE_SKY` and `reflected_light_source` = `REFLECTION_SOURCE_SKY`. `Sky.radiance_size` is 256 by default.

**Off and on** those two sources set to `AMBIENT_SOURCE_DISABLED` and `REFLECTION_SOURCE_DISABLED`, then back to the sky; the background stays.

## Reflection probe

`ReflectionProbe`, all renderers: `size` = the room, `box_projection` on, `interior` on for a closed room, `update_mode` = `UPDATE_ONCE`. One mesh takes 2
probes in Compatibility and 8 in Mobile; Forward+ takes 64 in the scene. **Trap** The probe takes its sky from a `WorldEnvironment` only, not from an
`Environment` on the camera.

## Planar reflection

There is no node for it. Build it from a `SubViewport` of half the screen size with a `Camera3D` of its own, and a floor shader that reads the picture. Mirror
the camera's position at the plane, let it look straight at the plane, and call `set_frustum()` with `z_near` = distance to the plane + 0.05 m, so that nothing
below the floor gets into the picture. An add-on that does this is Mirror3D (MIT, see Sources); name it to the user as a suggestion.

**Trap** Glow and tone mapping applied twice: give the mirror camera an `Environment` of its own without both (own judgement). A mirror duller than the scene:
Compatibility clips lamps to 1 in that picture.

## Screen-space reflection

Forward+ only, so not on the web. `Environment.ssr_enabled`; defaults are `ssr_max_steps` 64, `ssr_fade_in` 0.15, `ssr_fade_out` 2.0, `ssr_depth_tolerance` 0.5
and half size.

**Trap** It does not work in a viewport with a transparent background, and see-through things that read the screen, such as water, are missing from it. **Off
and on** `ssr_enabled`.

## Traced reflections

Not available. 4.8 has only an experimental low-level interface in `RenderingDevice`.

## Glass

All renderers. `StandardMaterial3D` with `transparency` = `TRANSPARENCY_ALPHA`, alpha 0.1 to 0.3 (own judgement), `refraction_enabled`, `refraction_scale` 0.05
(default).

**Trap** Refraction reads a copy of the screen that holds opaque things only: smoke, water or another glass vanishes behind it (and a glass bottle vanishes
under water that reads the screen). A pane with alpha and no refraction keeps them. **Off and on** `refraction_enabled`.

## Wet street

In the ground shader the puddle mask sets `ROUGHNESS` 0.05 in puddles and 0.4 where it is damp, darkens `ALBEDO` and flattens `NORMAL_MAP`. The mirror is SSR
with a `ReflectionProbe` in Forward+, elsewhere a probe or a planar mirror.

**Trap** A puddle made as a `Decal` stays dull: SSR does not see the roughness of a decal, only probes do. A decal also needs an albedo texture (`albedo_mix` 0
keeps the ground's colour).

## Water waves

There is no node for it. All renderers: a spatial shader on a subdivided `PlaneMesh` that moves `VERTEX`, computes `NORMAL` from two neighbouring points, and
reads two scrolling maps into `NORMAL_MAP`; `METALLIC` 0, `ROUGHNESS` 0.01.

**Trap** Boat and water drift apart: the shader runs on `TIME`. Pass a time of your own as a uniform and use the same one in the script that moves the boat (own
judgement).

## Water depth and foam

All renderers. Read the scene behind the water with `hint_depth_texture` and `hint_screen_texture`. Rebuild the position of the ground with
`INV_PROJECTION_MATRIX`; its z against `VERTEX.z` is the thickness of the water. Without a shader `proximity_fade_enabled` on a `StandardMaterial3D` softens the
shore.

**Trap** The depth is wrong in one renderer: the point to multiply with the matrix is `vec3(SCREEN_UV, depth) * 2.0 - 1.0` in Compatibility and
`vec3(SCREEN_UV * 2.0 - 1.0, depth)` elsewhere; ask `CURRENT_RENDERER`.

## Caustics

All renderers: add the pattern to `EMISSION` in the floor's shader, below the water height only. It then ignores shadows. Forward+ and Mobile can put it on a
light: `light_projector` on a `SpotLight3D` with `shadow_enabled`.

## In this engine

- **Web export** is Compatibility: no screen-space reflection and no light projector, but probes with box projection, `SubViewport` mirrors and, in 4.8, decals.

## Sources

**Godot 4.8, reflections:** [Environment](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Environment.xml),
[Sky](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Sky.xml),
[ReflectionProbe](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/ReflectionProbe.xml),
[reflection probes, manual](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/3d/global_illumination/reflection_probes.rst),
[what each renderer can do](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/rendering/renderers.rst),
[Camera3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Camera3D.xml),
[SSR rebuilt, with times](https://github.com/godotengine/godot/pull/111210),
[BaseMaterial3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/BaseMaterial3D.xml),
[Decal](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Decal.xml).

**Mirrors:** [Mirror3D](https://github.com/Joy-less/Mirror3D) (MIT, newest version marked unstable by its author),
[Smart Planar Reflector](https://github.com/KipJM/smart_planar_reflector) (MIT, 4.8 not confirmed),
[Godot-PlanarReflector-CPP](https://github.com/DanTrz/Godot-PlanarReflector-CPP) (MIT, compiled, no web build mentioned).

**Godot 4.8, water:** [water shader tutorial](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/your_first_shader/your_second_3d_shader.rst),
[reading the screen](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/screen-reading_shaders.rst),
[depth for each renderer](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/advanced_postprocessing.rst),
[Light3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Light3D.xml).
