# Godot: fur, hair, feathers, grass and wind

Read at Godot 4.8, in the source, the class reference and the manual. Nothing here was run in Godot, so confirm each name in the installed version. The formulas
for shells, lag and fins stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed.

"All renderers" means Forward+, Mobile and Compatibility; a web export runs in Compatibility.

## Fur shells

By hand, all renderers: a `MultiMeshInstance3D` with `cast_shadow` off and a spatial shader. In `vertex()` write
`h = float(shells - INSTANCE_ID) / float(shells)` and `VERTEX += NORMAL * len * h`, and hand `h` on as a `varying`; in `fragment()` test for a hair and
`discard`. `shells` and `len` are uniforms. On the `MultiMesh` set `transform_format` to `TRANSFORM_3D` while `instance_count` is 0, then the count, then
`set_instance_transform(i, Transform3D.IDENTITY)` for each layer, or all collapse to a point. Enlarge `custom_aabb` by the length of the fur.

## Fur on a moving character

All renderers. A MultiMesh cannot follow a skeleton: chain 8 to 16 `ShaderMaterial`s by `next_pass` (Compatibility 8 to 12), all with one shader, each with
its own value for the uniform `shell`. The lag goes to each of them by `set_shader_parameter`. Set `extra_cull_margin` to the length of the fur.

**Trap** *The coat is drawn into the shadow maps*: each pass goes there too, and `cast_shadow` counts for the whole node. Write
`if (IN_SHADOW_PASS) { discard; }` in `fragment()`; the vertices are still sent.

## Fur fins

Nothing built in, and nothing open found for Godot 4. Rigid things: a `MultiMesh` of cards. Characters: use more layers and thicker tips instead (own
judgement).

## Hair cards

`StandardMaterial3D`, `cull_mode` disabled, anisotropy and backlight switched on. Forward+ and Mobile: `TRANSPARENCY_ALPHA_HASH`, or
`TRANSPARENCY_ALPHA_SCISSOR` with `alpha_scissor_threshold` 0.5, `alpha_antialiasing_mode` on, `alpha_antialiasing_edge` 0.3 and MSAA 3D. Compatibility: Alpha
Scissor or Depth Pre-Pass, since alpha hash has no discard code there.

**Trap** *Thin hair far away*: switch on Preserve Alpha Test Coverage among the mipmap settings in the import of the texture.

## Strand hair

Only by the extension TressFX for Godot (MIT, Godot 4.7 or newer, Forward+; Mobile untested, not on the web): name it to the user. Node `TressFXHair` with
`tfx_path`, for a character also `hair_skeleton` and `tfxbone_path`; `TressFXCollisionMesh` for head and body. 8 points on a strand for fur, 16 for hair, 2 to
3 follow hairs, `cast_hair_shadows` off.

**Off and on** the node `TressFXHair` hidden and shown, with the GPU time of both.

## Short fluff without geometry

No sheen. Rim of `StandardMaterial3D`, all renderers: `rim_enabled`, `rim` 0.4, `rim_tint` 0.5, `roughness` 0.8. The exponent is (1 - roughness) x 16, so at
roughness 1 the whole surface gets brighter.

**Trap** *A bright edge in the shade*: rim ignores the shadow and, for a `DirectionalLight3D`, the side turned away; lower `rim`, or write the edge in an own
`light()` (own judgement).
**Off and on** `rim_enabled`.

## Feathers

Nothing built in. All renderers: skinned cards with `StandardMaterial3D`, `TRANSPARENCY_ALPHA_SCISSOR` with a threshold of 0.5, `cull_mode` disabled,
`backlight`; the body feathers as albedo and normal map.

## Moss and carpet

MultiMesh shells as under "Fur shells", all renderers: 8 layers, 0.01 m. Without shells: `rim`, a normal map and a green material blended in by the world
normal.

## Grass

One `MultiMeshInstance3D` for each tile, with `visibility_range_end`; its `MultiMesh` is filled in the order given under "Fur shells", with a transform for
each blade. `visibility_range_fade_mode` fades only in Forward+; in Mobile and Compatibility tiles pop, so fade in the shader. GodotGrass (MIT, 4.3,
Forward+), blades for each square metre: 100 up to 12 m, 25 up to 40 m, 7 up to 70 m, 1 up to 100 m.

**Costs** GodotGrass calls the shadows of the blades very expensive: try `cast_shadow` off first.

## Wind

All renderers: `render_mode world_vertex_coords`, move `VERTEX` by `TIME` with `COLOR` as weight; values of the manual: `sway_speed` 1.0, `sway_strength`
0.05, `sway_phase_len` 8.0. Direction and strength as `global uniform` (Project Settings, Shader Globals), so that all plants and the fur read one wind.
Shadows follow. Set `extra_cull_margin`.

## In this engine

- **Soft edges.** The Compatibility renderer ignores `alpha_to_coverage`, so on the web edges stay hard: thicker hairs or a higher render scale.
- **Temporal anti-aliasing and motion blur.** Forward+ knows sway by `TIME`, but not a lag handed in as a uniform, so a lagging coat can smear.

## Sources

Read on 2026-12-31.

**Godot**: [MultiMesh](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/MultiMesh.xml),
[GeometryInstance3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/GeometryInstance3D.xml),
[Material](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Material.xml),
[BaseMaterial3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/BaseMaterial3D.xml),
[spatial shaders](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/shader_reference/spatial_shader.rst),
[Making trees](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/shaders/making_trees.rst),
[Using MultiMesh](https://github.com/godotengine/godot-docs/blob/4.8/tutorials/performance/using_multimesh.rst),
[the Compatibility scene shader](https://github.com/godotengine/godot/blob/4.8-stable/drivers/gles3/shaders/scene.glsl),
[GodotGrass](https://github.com/2Retr0/GodotGrass) (MIT),
[SimpleGrassTextured, paints grass in the editor](https://github.com/IcterusGames/SimpleGrassTextured) (MIT, renderers not stated),
[TressFX for Godot](https://github.com/ismailivanov/TressFX-Godot) (MIT) and
[its measurements](https://github.com/ismailivanov/TressFX-Godot/blob/HEAD/docs/Performance.md), [GodotHair](https://github.com/2Retr0/GodotHair) (code MIT,
meshes CC BY-NC 4.0: not for a game that is sold), [shell-texturing, fur and moss](https://github.com/Neokoldstudio/shell-texturing) (MIT, Godot version not
checked), [ShellFur](https://github.com/Arnklit/ShellFurGodot) (MIT, Godot 3.4), [squiggles-fur](https://github.com/QueenOfSquiggles/squiggles-fur) (MIT,
archived, reading only).
