# Godot: materials, made textures and the drawn look

Read at Godot 4.8, in the manual, the class pages and the source. Nothing was run in Godot, so confirm each name in the installed version. "All renderers" means
Forward+, Mobile and Compatibility; a web build runs in Compatibility. Formulas that a card here calls general stand in `references/formulas.md` of
`render-pipeline:surface-detail`, if that plugin is installed.

## Layered noise

All renderers: `FastNoiseLite` in a `NoiseTexture2D`. `fractal_type` FRACTAL_FBM or FRACTAL_RIDGED; defaults `frequency` 0.01, `fractal_octaves` 5,
`fractal_gain` 0.5. `as_normal_map` gives a normal map, `color_ramp` colours the noise. It is made on a thread: `await texture.changed` before `get_image()`.
**Trap** The texture gives 0 to 1 already: do not multiply by 0.5 and add 0.5. `normalize` stretches each texture by its own extremes, so two seeds differ in
level.

## Cellular noise and warping

All renderers, `FastNoiseLite`: TYPE_CELLULAR with `cellular_return_type` RETURN_CELL_VALUE (tint), RETURN_DISTANCE (bubbles) or RETURN_DISTANCE2_SUB (cracks),
`fractal_type` FRACTAL_NONE for clean cells (own judgement). Warp: `domain_warp_enabled`, `domain_warp_amplitude` 30.0, `domain_warp_frequency` 0.05 (defaults).

## Masks by height and slope

Spatial shader, all renderers: slope is `(INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y` in `fragment()`; pass the height from `vertex()` with `MODEL_MATRIX`. Without
code: `detail_enabled` with `detail_mask`.

## Baking a texture

`NoiseTexture2D` is the baked form: 512 x 512 with mipmaps by default. `DrawableTexture2D` (`setup`, `blit_rect`) is marked experimental in 4.8.

## Seams and tile breaking

`NoiseTexture2D.seamless` with `seamless_blend_skirt` 0.1 (default). Repetition: by a shader of your own. **Trap** Pale strips along the joints: the skirt is
too wide.

## Texture filtering

`texture_filter` TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC, or the hint `filter_linear_mipmap_anisotropic` in a shader; without it the mipmaps of
`NoiseTexture2D` do nothing. Project setting `rendering/textures/default_filters/anisotropic_filtering_level` 2 means 4 samples (default).

## PBR material channels

All renderers: `StandardMaterial3D` with `metallic` 0.0, `metallic_specular` 0.5, `roughness` 1.0 (defaults). `roughness_texture_channel` and
`metallic_texture_channel` read packed maps. Rough metal is a little darker in Mobile and Compatibility. **Trap** A model that is right in the browser looks
dull here: the glTF importer does not read coat, sheen, transmission, iridescence and anisotropy (judged from its source), so set them again.

## Clearcoat

Forward+ and Compatibility (Mobile was not checked): `clearcoat_enabled`, `clearcoat` 1.0, `clearcoat_roughness` 0.5 (defaults); 0.05 for paint (own judgement).
Texture: strength in red, gloss in green.

## Sheen

No sheen. `rim_enabled`, `rim` 0.5, `rim_tint` 0.5, `roughness` 0.8 (own judgement); its limits are on the card Rim light below.

## Anisotropy

`anisotropy_enabled`, `anisotropy` 0.7 (own judgement), `anisotropy_flowmap`; also in Compatibility. The mesh needs tangents.

## Iridescence

By shader, all renderers: read a rainbow `GradientTexture1D` at `1.0 - dot(NORMAL, VIEW)` and add it to `EMISSION`, strength 0.3 (own judgement). `SPECULAR` is
a single number and carries no colour; in `light()` use `SPECULAR_LIGHT`.

## Transmission

All renderers: `refraction_enabled`, `refraction_scale` 0.05 (default); lower the alpha of the albedo so that it shows. Roughness blurs it. **Costs** a copy of
the picture. **Trap** The copy holds opaque things only: no other glass, no transparent outline, no particles.

## Subsurface scattering

Forward+ only: `subsurf_scatter_enabled`, strength 0.3 (own judgement). Also in Compatibility: `backlight_enabled` for leaves and ears, `diffuse_mode`
DIFFUSE_LAMBERT_WRAP for a soft shadow edge.

## Emissive

`emission_enabled`, `emission`, `emission_energy_multiplier` 2 to 4 (own judgement). It lights others through LightmapGI, and in Forward+ through VoxelGI, SDFGI
(not from things that move) and, close by, `ssil_enabled`. Compatibility stores 8 bits, Mobile up to 2.0 unless HDR 2D is on: lower `glow_hdr_threshold` (0.9 on
Mobile).

## Wetness

The general formula in a spatial shader on `ALBEDO`, `ROUGHNESS` and `NORMAL_MAP_DEPTH` (towards 0 in the puddles), all renderers.
`global uniform float wetness`, created under Project Settings, Shader Globals, reaches every material.

## Snow or moss cover

The general formula in a spatial shader on `ALBEDO`, `ROUGHNESS` and `METALLIC`, all renderers; or `material_overlay` on the mesh, which draws a cover over any
material without changing it.

## Toon shading

All renderers: `diffuse_mode` DIFFUSE_TOON gives one border; start at `roughness` 0.05 and `metallic_specular` 0 (own judgement). For a ramp write `light()`:
`DIFFUSE_LIGHT += texture(ramp, vec2(0.5 + 0.5 * dot(NORMAL, LIGHT), 0.0)).r * ATTENUATION * LIGHT_COLOR / PI;`. **Trap** It looks like soft clay: the border of
DIFFUSE_TOON runs from minus to plus the roughness, which is 1.0 by default.

## Outline

Hull: `stencil_mode` STENCIL_MODE_OUTLINE, `stencil_outline_thickness` 0.01 (from 4.5, experimental), or `next_pass` with an unshaded material, `cull_mode`
front, `grow`. Screen: a 2 x 2 quad with `POSITION = vec4(VERTEX.xy, 1.0, 1.0)` and `hint_depth_texture`; `hint_normal_roughness_texture` is Forward+ only.
**Trap** Lines are right in Forward+ and wrong on the web: Compatibility has a clip depth of -1 to 1, the others 0 to 1 reversed. Let the shader branch by
`OUTPUT_IS_SRGB`, as Godot's own material code does. The stencil outline sorts like a transparent object, and changes to `next_pass` are lost on reload. **Off
and on** Far away `grow` gets thinner.

## Rim light

All renderers: `rim_enabled`, `rim` 0.5, `rim_tint` 0.5, `roughness` 0.6 to 0.8. For a clean edge in a shader:
`EMISSION += rim_color * pow(1.0 - dot(NORMAL, VIEW), 3.0);`. **Trap** The whole object turns pale: the exponent is (1 - roughness) * 16, and the default
roughness of 1.0 makes it 0. The rim is missing on dark cloth and metal, because it is multiplied by the albedo and by 1 - metallic; it needs a light, and in
Forward+ and Mobile it also shows in shadow. The line on `EMISSION` has none of these limits.

## Matcap

By shader, all renderers: `render_mode unshaded;` and `ALBEDO = texture(matcap, NORMAL.xy * vec2(0.5, -0.5) + 0.5).rgb;`.

## Dissolve

Spatial shader, all renderers: `instance uniform float progress;`, then `if (n < progress) discard;` with `n` from the noise, and the edge,
`1.0 - smoothstep(0.0, 0.06, n - progress)`, on `EMISSION`; drive it with `set_instance_shader_parameter`.

## Gradient map

Noise: `color_ramp` of `NoiseTexture2D`. Material: `texture(ramp, vec2(grey, 0.0))` with a `GradientTexture1D`. Whole picture: a full-screen quad;
`adjustment_color_correction` with a 1D gradient works on red, green and blue apart and is no gradient map.

## In this engine

- Writing `ALPHA` sends the thing to the transparent queue, without shadow: use `discard` or `ALPHA_SCISSOR_THRESHOLD` instead. Transparent outlines are missing
  behind refracting glass.
- A sharp toon border and a rough surface in one material need `light()` code, because DIFFUSE_TOON takes the border from the roughness.

## Sources

- [FastNoiseLite](https://github.com/godotengine/godot/blob/4.8-stable/modules/noise/doc_classes/FastNoiseLite.xml),
  [NoiseTexture2D](https://github.com/godotengine/godot/blob/4.8-stable/modules/noise/doc_classes/NoiseTexture2D.xml), [how seamless
  works](https://github.com/godotengine/godot/blob/4.8-stable/modules/noise/noise.cpp),
  [DrawableTexture2D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/DrawableTexture2D.xml), [project
  settings](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/ProjectSettings.xml)
- [BaseMaterial3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/BaseMaterial3D.xml), [its
  code](https://github.com/godotengine/godot/blob/4.8-stable/scene/resources/material.cpp),
  [Environment](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Environment.xml),
  [GeometryInstance3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/GeometryInstance3D.xml), [types in
  shaders](https://github.com/godotengine/godot/blob/4.8-stable/servers/rendering/shader_types.cpp)
- [shader of Compatibility](https://github.com/godotengine/godot/blob/4.8-stable/drivers/gles3/shaders/scene.glsl), [light code of Forward+ and
  Mobile](https://github.com/godotengine/godot/blob/4.8-stable/servers/rendering/renderer_rd/shaders/scene_forward_lights_inc.glsl), [colour
  correction](https://github.com/godotengine/godot/blob/4.8-stable/servers/rendering/renderer_rd/shaders/effects/tonemap.glsl)
- Manual: [spatial shaders](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/shader_reference/spatial_shader.rst), [shading
  language](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/shader_reference/shading_language.rst), [full-screen quad and
  depth](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/advanced_postprocessing.rst), [what each renderer can
  do](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/rendering/renderers.rst), [standard
  material](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/3d/standard_material_3d.rst), [environment and
  effects](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/3d/environment_and_post_processing.rst),
  [SDFGI](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/3d/global_illumination/using_sdfgi.rst)
- [Godot 4 Complete Cel Shader](https://github.com/eldskald/godot4-cel-shader) (MIT): a finished toon shader; it needs entries in Shader Globals and was not
  checked against 4.8 or Compatibility
