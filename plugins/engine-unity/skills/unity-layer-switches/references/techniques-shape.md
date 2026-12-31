# Unity: shape and relief

Read in the manual and the Graphics repository of Unity 6.7 (6000.7), the Mesh LOD pages also for 6.3. Nothing here was run: confirm each name in the installed
version. URP and HDRP are kept apart, because many settings exist in one of them only. The two Blender scripts, for bevel and baking, stand in
`references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed.

## High poly mesh

URP and HDRP alike, model importer: Normals = Import if Blender smoothed the model (Calculate uses one angle for all of it).

## Bevel

URP and HDRP: from the model, Normals = Import; the Blender script stands in `formulas.md`. If the file has no normals: Calculate, Normals Mode = Area and
Angle Weighted.

## Baking high to low

URP and HDRP. Bake in Blender (the script stands in `formulas.md`). Texture Type = Normal map, model with Normals = Import. AO: URP has the slot Occlusion
Map, HDRP takes the green channel of the Mask Map.

## Level of detail

URP and HDRP. Mesh LOD (6.3 and 6.7): Generate Mesh LODs in the importer, from 256 triangles; its cross-fade needs the GPU Resident Drawer. LOD Group: own
meshes `_LOD0`, `_LOD1` at 60, 25 and 5 % of the screen height (own judgement), may end in a card. Not both on one model. Mesh LOD stays at level 0 with static
batching, particles and VFX Graph, and in `Graphics.RenderMeshInstanced` and `Graphics.RenderMeshPrimitives` until `RenderParams` sets `forceMeshLod`.

**Trap** Characters tear at the knees, because the generator of Mesh LOD ignores skin weights, and they save little, because the full mesh is still deformed.
**Off and on** Statistics in the Game view shows the number of triangles.

## Nanite and meshlets

Not in 6.3 or 6.7. Nearest: Mesh LOD with the GPU Resident Drawer.

## Impostors

No general baker. A quad with a baked picture as last level of a LOD Group, below 5 % of the screen height (own judgement). `BillboardRenderer` is for
SpeedTree, upright only, not in HDRP. Two packages that bake impostors stand under Sources.

## Normal map

URP and HDRP: Texture Type = Normal map; Flip Green Channel for the other convention. URP Lit: `_BumpMap`, `_BumpScale` 1. HDRP Lit: `_NormalMap`,
`_NormalScale` 1 (0 to 8).

## Detail map

URP Lit, Detail Inputs: `_DetailAlbedoMap`, `_DetailNormalMap`, mask in alpha; Tiling leaves the mask alone. HDRP: one packed `_DetailMap` (red grey, green
normal Y, blue smoothness, alpha normal X), masked by the blue of the Mask Map. Scales 0 to 2, default 1; tiling 8 to 12 (own judgement).

**Trap** Everything gets darker: turn sRGB off in the import settings of the detail colour, in HDRP also for the Mask Map. With sRGB left on, neutral is about
188 instead of 128.

## Displacement

URP: no tessellation, and the Height Map slot moves nothing; dense mesh, moved in the vertex stage of a Shader Graph. HDRP: HDRP/LitTessellation, Displacement
Mode = Tessellation displacement (factor 4, amplitude 2 cm; flat in ray tracing), or Lit with Vertex displacement on a dense mesh, often cheaper.

**Costs** HDRP tessellation costs even at factor 0. **Trap** It vanishes at the screen edge: with displacement in world space the bounds must be enlarged by
hand in HDRP.

## Parallax mapping

URP: the Height Map slot is one step (green, `_Parallax` 0.005 to 0.08); use the Shader Graph node Parallax Occlusion Mapping, its Parallax UVs into every
texture, Amplitude 2 to 5 cm, Steps 8 to 16 (own judgement). HDRP Lit: Displacement Mode = Pixel displacement, 2 cm, 5 to 15 samples (defaults), with Depth
Offset.

## Decals

URP: Decal Renderer Feature, material Shader Graphs/Decal, Decal Projector; opaque surfaces only. DBuffer does not run on OpenGL or OpenGL ES, so WebGL builds
take Screen Space, which blends normals wrongly in Deferred with Accurate G-buffer normals. HDRP: Decal Projector, also on transparent surfaces.

**Trap** Streaks around corners: Angle Fade on the Decal Projector.

## Trim sheet

One URP Lit or HDRP Lit material for the kit; no feature of this name.

## Triplanar mapping

URP: Shader Graph node Triplanar, once with Type Default and once with Type Normal, fragment stage, Input Space AbsoluteWorld by default, Object for moving
things; Tile 0.5, Blend 4 to 8 (own judgement). HDRP Lit: Base UV Mapping = Triplanar.

## Vertex colours

URP Lit does not read vertex colours: Shader Graph with the Vertex Color node, or Particles/Lit. Import Vertex Colors on in the importer. AO map:
`_OcclusionMap` in URP, the green channel of the Mask Map in HDRP.

## In this engine

- **Excludes:** the Shader Graph nodes Triplanar and Parallax Occlusion Mapping. Triplanar takes a position and no UVs, so parallax cannot feed it (own
  judgement).

## Sources

Read on 2026-12-31. Values marked "own judgement" have no source. The Graphics repository has Unity's own licence.

**Unity, manual**: [model importer](https://docs.unity.com/en-us/engine/6000.7/manual/assets-and-media/asset-types/models/importing/fbximporter-model),
[Mesh LOD in 6.7](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/graphics-performance-profiling/lod/mesh-lod/mesh-lod-introduction),
[Mesh LOD in 6.3](https://docs.unity.com/en-us/engine/6000.3/manual/analysis/graphics-performance-profiling/lod/mesh-lod/mesh-lod-introduction),
[its generator](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/graphics-performance-profiling/lod/mesh-lod/mesh-lod-generator),
[LOD Group transitions](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/graphics-performance-profiling/lod/lod-group/lod-transitions-lod-group),
[BillboardRenderer](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/billboardrenderer),
[pipelines compared](https://docs.unity.com/en-us/engine/6000.7/manual/render-pipelines/choose-a-render-pipeline/feature-comparison),
[normal map import](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/built-in/shader-built-in-configure-properties/standard-shader-texture-maps/material-parameter-normal-map/import),
[URP Lit](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/built-in/shaders-in-universalrp/reference/lit-shader),
[URP decal feature](https://docs.unity.com/en-us/engine/6000.7/manual/visual-effects/decals/renderer-feature-decal/reference)

**Unity, Graphics repository**: [shader of URP Lit](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Shaders/Lit.shader),
[its detail map](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Shaders/Utils/DetailMap.hlsl),
[its vertex input](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Shaders/LitForwardPass.hlsl),
[HDRP Mask Map and Detail Map](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/Mask-Map-and-Detail-Map.md),
[HDRP tessellation](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/Tessellation.md),
[HDRP displacement modes](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/Displacement-Mode.md),
[HDRP Lit inspector](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/lit-material-inspector-reference.md),
[parallax node](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Parallax-Occlusion-Mapping-Node.md),
[Triplanar node](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Triplanar-Node.md),
[Vertex Color node](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Vertex-Color-Node.md),
[HDRP decals](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/understand-decals.md)

**Packages**: [unity-sliced-impostors](https://github.com/GerrardShin/unity-sliced-impostors) (MIT, very small), Amplify Impostors for Unity in the Asset Store (paid; support
for Unity 6 was not seen on the page)
