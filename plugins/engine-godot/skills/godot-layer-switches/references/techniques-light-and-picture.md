# Godot: light, air and the finished picture

Read at Godot 4.8 in its manual, class reference and source. Nothing on this page was run: confirm each name in the installed version. "All renderers" means
Forward+, Mobile and Compatibility; a web build runs in Compatibility.

Names such as `ssao_enabled`, `fog_density` or `glow_enabled` are properties of the `Environment` in the `WorldEnvironment`, names such as `shadow_blur` or
`light_size` properties of the light. Paths that begin with `rendering/` are project settings. An add-on that the project lacks is named to the user as a
suggestion.

## Global illumination

All renderers: `LightmapGI`, baked in the editor, needs UV2; `interior` on indoors. A web build has this baked form only. Forward+ only: `VoxelGI` for small
levels (`bake()` works in an exported game too), `sdfgi_enabled` for generated or large ones; indoors `sdfgi_use_occlusion` on, `sdfgi_read_sky_light` off.

## Bounce light

The manual's recipe, all renderers: a second `DirectionalLight3D` turned by 180 degrees, `shadow_enabled` off, 10 to 40 % of the sun's `light_energy`,
`light_specular` 0. Rooms: a `ReflectionProbe` with a set ambient colour.

## Soft shadows

`shadow_blur` 1, even, all renderers. Hardening at the contact: `light_angular_distance` 0.5 on the sun (Forward+), `light_size` on lamps (Forward+, Mobile);
neither works in Compatibility, so not on the web.

## Cascaded shadows

On by default, all renderers: 4 splits over 100 m in one 4096 texture. Set `directional_shadow_max_distance` to 30 to 60, and move `directional_shadow_split_1`
to `_3` with it. An orthographic camera ignores the distance: lower `Camera3D.far`.

## Contact shadows

New in 4.8, Forward+, sun only, with `shadow_enabled`: `rendering/lights_and_shadows/contact_shadow/enabled`. In the same place `contact_shadow/shadow_length`
is a step 0, 1 or 2, not metres. Elsewhere a soft dark quad or a `Decal` (in Compatibility since 4.8). **Trap** A mesh with `cast_shadow` off still casts one.

## Ambient occlusion

`ssao_enabled` in Forward+ and, since 4.6, in Compatibility with the web; not in Mobile. Radius 1, intensity 2. **Trap** Compatibility darkens the finished
picture, so sunlit and glowing surfaces, such as the rims of lamps, darken too. Only radius and intensity count there: start with intensity 1 (own judgement).

## Volumetric light

Forward+: `volumetric_fog_enabled`, density 0.01 to 0.05, length 64 m, `FogVolume` for local mist. Beams without haze: density 0.0001 and
`light_volumetric_fog_energy` 200 to 5000 on the light. Mobile and web: cones.

## Atmospheric fog

All renderers: `fog_enabled`, `fog_density` 3.9 / V (V is the distance in metres at which 2 % of a thing is left), `fog_height`, `fog_height_density`,
`fog_sun_scatter` 0.1 to 0.3. `fog_aerial_perspective` 0.5 to 1 takes the colour from the sky, in Compatibility only for the sky itself. By default fog paints
the sky in one flat colour: raise that value or lower `fog_sky_affect`.

**Trap** Height fog also covers the player's own feet. **Off and on** `fog_enabled`: in 4.8 near things change too, as fog also tints the light from the sky.

## Clouds

Not built in. Forward+: the add-on SunshineClouds2, or a dense `FogVolume` for one bank. Forward+ and Mobile, seen from below: `godot-volumetric-cloud-demo-v2`.
Web: a sky shader with a noise texture.

## The chain of effects

The built-in effects are switches on the `Environment`. Own effects, all renderers: a full-rect `ColorRect` on a `CanvasLayer` with a shader that reads
`hint_screen_texture`; it stands after the curve. An effect that needs depth: a `MeshInstance3D` with a 2x2 `QuadMesh` and `hint_depth_texture`.
`CompositorEffect` works only in Forward+ and Mobile.

## Bloom

`glow_enabled`, all renderers; since 4.6 blend mode Screen and intensity 0.3. Compatibility ignores levels, strength, blend mode and map. Mobile clips at 2.0:
threshold near 0.9, intensity near 1.5.

## Tone mapping

`tonemap_mode`; Linear, the default, clips, and Filmic and ACES clip too while `tonemap_white` is 1. Forward+: AgX, or Filmic with white 6 to 8. Mobile: white
2.0 or lower, and with HDR 2D off `tonemap_agx_white` is ignored. Auto exposure (`CameraAttributes`): Forward+ only. **Off and on** Linear against the curve.

## Colour grading

`adjustment_enabled`, all renderers, always after the curve; saturation 0.9 to 1.1, contrast 1 to 1.1, or `adjustment_color_correction` with a `Texture3D`,
imported as such with the right number of slices. Not for HDR output.

## Depth of field

`CameraAttributesPractical` on the camera: `dof_blur_far_enabled`, distance = figure + 2 m, transition 5 m, `dof_blur_amount` 0.05 to 0.1. Forward+ and Mobile;
on the web an own shader with `hint_depth_texture`.

## Motion blur

Not built in. Forward+: the add-on Godot-Motion-Blur-Addon, which needs Easy-Compositor-Addon. All renderers: a radial blur on a full-rect `ColorRect`.

## Lens flare

None built in. Lens dirt: `glow_map`, strength 0.3 to 0.8 (not in Compatibility). A flare is an own `CanvasLayer` shader with `Camera3D.unproject_position()`
for its place and a ray test for the cover.

## Vignette and grain

None built in: write them as one shader on a full-rect `ColorRect` with `hint_screen_texture`, all renderers. With `d = SCREEN_UV - 0.5` the vignette multiplies
the colour by `1.0 - vignette * 2.0 * dot(d, d)`, `vignette` 0.2 to 0.3. The fringe reads red at `SCREEN_UV + d * dot(d, d) * fringe` and blue at the same step
the other way, `fringe` 0.002 to 0.004. Grain adds a moving noise around 0 of 0.01 to 0.03 (own recipe, not run).

## Dithering

`rendering/anti_aliasing/quality/use_debanding`, off by default, Forward+ and Mobile. In Compatibility and on the web it does nothing for walls and fog: put the
noise into their shader. The sky is covered there: `ProceduralSkyMaterial` and `PhysicalSkyMaterial` have `use_debanding` on, an own sky shader needs
`render_mode use_debanding`.

## Anti-aliasing

All off by default, under `rendering/anti_aliasing/quality/`. `msaa_3d` 2 (4x) in all renderers, on the web without alpha to coverage; `screen_space_aa` 1 FXAA
or 2 SMAA in Forward+ and Mobile; TAA and FSR2 in Forward+ only.

## Upscaling and sharpening

`rendering/scaling_3d/scale` 0.67 to 0.77 with `mode`: Bilinear and Nearest everywhere, FSR 1 and 2 only in Forward+. MetalFX is not in that setting:
`rendering/scaling_3d/mode.macos` or `.ios`, or `Viewport.scaling_3d_mode`. The interface stays at full size; FSR2 overrides TAA.

## In this engine

- Volumetric fog ends at its length, the 64 m above, so distance fog has to take over from there. Use both and give each less.
- Since Godot grades after the curve, a colour table made for an engine that grades before it does not fit.

## Sources

**Manual, 4.8**: [introduction to
GI](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/global_illumination/introduction_to_global_illumination.rst),
[SDFGI](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/global_illumination/using_sdfgi.rst), [faking
GI](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/global_illumination/faking_global_illumination.rst), [lights and
shadows](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/lights_and_shadows.rst),
[renderers](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/rendering/renderers.rst), [volumetric
fog](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/volumetric_fog.rst), [environment and
post-processing](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/environment_and_post_processing.rst), [own
effects](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/shaders/custom_postprocessing.rst), [own effects with
depth](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/shaders/advanced_postprocessing.rst),
[anti-aliasing](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/3d_antialiasing.rst), [resolution
scaling](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/3d/resolution_scaling.rst).

**Class reference, 4.8**: [Environment](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/Environment.xml),
[LightmapGI](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/LightmapGI.xml),
[Light3D](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/Light3D.xml),
[DirectionalLight3D](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/DirectionalLight3D.xml),
[ProjectSettings](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/ProjectSettings.xml),
[CameraAttributesPractical](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/CameraAttributesPractical.xml),
[ProceduralSkyMaterial](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/ProceduralSkyMaterial.xml).

**Source, 4.8, and reports**: [shadow distance](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/servers/rendering/renderer_scene_cull.cpp),
[Compatibility scene drawing](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/drivers/gles3/rasterizer_scene_gles3.cpp), [its scene
shader](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/drivers/gles3/shaders/scene.glsl), [its sky
shader](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/drivers/gles3/shaders/sky.glsl), [scaling
modes](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/servers/rendering/rendering_server.cpp), [contact shadow
report](https://github.com/godotengine/godot/issues/126356), [fog and sky light in 4.8](https://github.com/godotengine/godot/pull/107958).

**Add-ons**: [SunshineClouds2](https://github.com/Bonkahe/SunshineClouds2) (MIT, not checked on 4.8),
[godot-volumetric-cloud-demo-v2](https://github.com/clayjohn/godot-volumetric-cloud-demo-v2) (MIT wording for two shaders with two copyright holders: keep both
notices), [Godot-Motion-Blur-Addon](https://github.com/sphynx-owner/Godot-Motion-Blur-Addon) (MIT, written for 4.7; the Easy-Compositor-Addon it needs is
MIT too).
