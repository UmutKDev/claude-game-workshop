# Godot: shape and relief

Read in the manual, the class pages and the source of Godot 4.8. Nothing here was run: confirm each name in the installed version. "All renderers" means
Forward+, Mobile and Compatibility. The two Blender scripts, for bevel and baking, stand in `references/formulas.md` of `render-pipeline:surface-detail`, if
that plugin is installed.

## High poly mesh

All renderers. `meshes/generate_lods` and `meshes/ensure_tangents` are on at import. In code: `SurfaceTool.set_smooth_group()` (-1 is flat), then
`generate_normals()`, `generate_tangents()`, `commit()`.

## Bevel

All renderers, but no bevel at run time: the model brings it. The Blender script stands in `formulas.md`.

## Baking high to low

All renderers. Bake in Blender (the script stands in `formulas.md`) and import the GLB. Tangents come from the exporter, otherwise `meshes/ensure_tangents`
makes them.

## Level of detail

Automatic for imported scenes (OBJ only if imported as Scene), all renderers. `rendering/mesh_lod/lod_change/threshold_pixels` 1.0, on weak machines 2 to 4;
`lod_bias` per node. A MultiMesh has one level for all copies: cut fields into tiles. Whole things: `visibility_range_begin` and `visibility_range_end`. The
change between them is soft in Forward+ only; elsewhere set `visibility_range_fade_mode` to `FADE_DISABLED` and the two margins
(`visibility_range_begin_margin`, `visibility_range_end_margin`) to 1 to 2 m.

**Off and on** View Information in the 3D view of the editor shows the number of triangles.

## Nanite and meshlets

Not in 4.8. Nearest: level of detail and occlusion culling.

## Impostors

No baker. Draw the model once in a transparent `SubViewport`, save it, put it on a quad: `billboard_mode` Fixed Y, `billboard_keep_scale`, alpha scissor,
`mipmaps/preserve_alpha_test_coverage` (new in 4.8); switch by visibility range at 60 to 80 m (own judgement). An add-on that bakes them stands under Sources
with its licence: name it to the user.

## Normal map

All renderers. `normal_enabled`, `normal_texture`, `normal_scale` 1.0. Without tangents the surface only gets darker. Expects Y+; for a DirectX map set
`process/channel_remap/green` to Green Inverted at import (`normal_map_invert_y` is deprecated). `mipmaps/generate` on.

**Trap** Wet floors glitter far away: besides more roughness there is `roughness/src_normal` in the import settings of the roughness texture; it takes the
normal map.

## Detail map

All renderers. `detail_enabled`, `detail_albedo`, `detail_normal`, `detail_uv_layer` UV2, `uv2_scale` (8, 8, 8), `uv2_triplanar` for a mesh without a second UV
set. `detail_normal` replaces the base normal map: the mix is the alpha of `detail_albedo` times the red of `detail_mask`, so give one of them 0.3 to 0.5 (own
judgement). `detail_blend_mode` starts at Mix.

**Trap** Everything gets darker: with `detail_blend_mode` Multiply there is no factor of two, the neutral colour is white, and middle grey darkens to a fifth.
Paint the detail mostly white.

## Displacement

All renderers, no tessellation in 4.8. Move `VERTEX` in a ShaderMaterial on a `PlaneMesh` with `subdivide_width` and `subdivide_depth` 200 for 10 m (own
judgement), and set `NORMAL_MAP`. Collision: `HeightMapShape3D`.

**Trap** It vanishes at the screen edge: `extra_cull_margin` = greatest height. Imported meshes lose vertices to automatic levels: raise `lod_bias` (built-in
shapes have no levels).

## Parallax mapping

All renderers. `heightmap_enabled`, `heightmap_texture` (red), and `heightmap_deep_parallax` for the real search, layers 8 and 32. `heightmap_scale` 5 is 5 % of
one texture repeat: divide by the metres per repeat to keep centimetres. Ignored with `uv1_triplanar`. If it swims: `heightmap_flip_tangent` or
`heightmap_flip_binormal`.

## Decals

`Decal` node, projects down its own Y inside `size`. Compatibility and web since 4.8, although the class page denies it: 8 per mesh, 64 per view
(`rendering/limits/opengl/max_decals`). Mobile: 8 per mesh. Forward+: 512 elements in view. `normal_fade` 0.5 against streaks around corners, `cull_mask`
without the characters. Roughness or normal only: `albedo_mix` 0, but keep an albedo texture for its alpha.

## Trim sheet

All renderers. One StandardMaterial3D as a resource, set as external material in the Advanced Import Settings of every model; `texture_repeat` is on by default.

## Triplanar mapping

All renderers, normals handled. `uv1_triplanar`, `uv1_world_triplanar` for one pattern over many blocks, `uv1_scale` 0.5, `uv1_triplanar_sharpness` 4 (default
1; both values own judgement). Switches the height map off.

## Vertex colours

All renderers. Ignored until `vertex_color_use_as_albedo` is on. `vertex_color_is_srgb` has no effect in Compatibility: store linear. AO texture: `ao_enabled`,
`ao_texture`, `ao_on_uv2`; `ao_light_affect` 0, up to 0.2 to darken lamps too (own judgement).

## In this engine

- **Excludes:** the height map and a detail layer on UV2; the detail then slides or has the wrong size. Put the detail on UV1 or write a shader.
- **Levels and shaders:** the automatic levels respect vertex colours, but on imported meshes they remove vertices that a displacement shader needs; the cure
  stands under Displacement.

## Sources

Read on 2026-12-31. Values marked "own judgement" have no source.

**Godot 4.8 (MIT)**: [scene importer](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/ResourceImporterScene.xml), [SurfaceTool](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/SurfaceTool.xml),
[mesh LOD](https://docs.godotengine.org/en/4.8/tutorials/3d/mesh_lod.html), [visibility ranges](https://docs.godotengine.org/en/4.8/tutorials/3d/visibility_ranges.html),
[GeometryInstance3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/GeometryInstance3D.xml), [ProjectSettings](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/ProjectSettings.xml),
[texture importer](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/ResourceImporterTexture.xml), [BaseMaterial3D](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/BaseMaterial3D.xml),
[its shader source](https://github.com/godotengine/godot/blob/4.8-stable/scene/resources/material.cpp), [first 3D shader](https://docs.godotengine.org/en/4.8/tutorials/shaders/your_first_shader/your_first_3d_shader.html),
[PlaneMesh](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/PlaneMesh.xml), [built-in shapes, source](https://github.com/godotengine/godot/blob/4.8-stable/scene/resources/3d/primitive_meshes.cpp),
[tessellation proposal](https://github.com/godotengine/godot-proposals/issues/5995), [release 4.8](https://godotengine.org/releases/4.8/), [using decals](https://docs.godotengine.org/en/4.8/tutorials/3d/using_decals.html),
[renderers compared](https://docs.godotengine.org/en/4.8/tutorials/rendering/renderers.html), [Decal](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Decal.xml),
[standard material](https://docs.godotengine.org/en/4.8/tutorials/3d/standard_material_3d.html)

**Add-on**: [octahedral-impostor-lod-godot](https://github.com/hdrsniped/octahedral-impostor-lod-godot) (Godot 4.7 and later; own licence, only in the tags 0.1, v1.0.0 and v2.1.0, the main branch has had none since 2026-10-19: free also for sale if the game visibly credits "hdrsniped" and keeps the notice)
