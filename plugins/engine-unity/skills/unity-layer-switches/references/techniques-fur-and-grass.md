# Unity: fur, hair, feathers, grass and wind

Read at Unity 6.7 with URP and HDRP 17.7, in manuals and in the source of the packages named here. Nothing here was run in Unity, so confirm each name in the
installed version. The formulas for shells, lag and fins stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed.

## Fur shells

Nothing built in. URP: FurRendering (MIT, made on 6000.3, 6.7 not stated): a material with the shader `FurRendering/Shell Fur` and the component `ShellFur`,
32 shells. Forward or Forward+ only, main light only, no WebGL 2; the normals must be 32-bit floats in the vertex stream of the positions.

HDRP, and URP by hand: `Graphics.RenderMeshInstanced` with equal matrices, one for each layer, Enable GPU Instancing on the material, and the Shader Graph
node Instance ID as number of the layer.

**Trap** *Every shell in every shadow map*: the Shadows field of `ShellFur` is On. Set it Off and add a copy of the mesh with Cast Shadows: Shadows Only (own
judgement).

## Fur on a moving character

URP: the same `ShellFur` on a `SkinnedMeshRenderer`, lag 1 to 1.5, response 12 per second; it needs compute shaders. Without them (WebGL 2): N materials on
one renderer, each with its own number of the layer; the last submesh is drawn again for each. FURFLUX (URP, 6000.3.21f1 or newer, no WebGL) asks for a
visible credit. ShellFurURP is another project and has no Render Graph code, so it cannot run from 6.4 on. HDRP: nothing ready was found.

## Fur fins

URP: UnityFurURP (MIT) has fins, but by geometry shaders, which neither Metal nor the web has. There build the card with the formulas of that page by hand and draw it with `Graphics.RenderPrimitives`. HDRP: by hand as well.

## Hair cards

HDRP: `HDRP/Hair` or a Hair Shader Graph, Material Type Approximate, Radial Smoothness 0.7; sort blended cards by hand. Do not begin a small game on HDRP for
the hair: it is deprecated as of 17.7.

URP 6.7 has no hair material and no anisotropy: Lit Shader Graph with alpha clipping and an own highlight (exponent 64, a second one of 16 shifted 0.25
towards the root).

**Off and on** in URP the strength of that highlight, since there is no anisotropy to switch.

## Strand hair

URP and HDRP: `com.unity.demoteam.hair` 0.19.0-preview.1 of 2025 needs compute shaders, and support for 6.7 is not stated. HDRP only: volume override High
Quality Lines. URP from 6000.3.21f1: strands of FURFLUX.

## Short fluff without geometry

HDRP: Fabric, Cotton/Wool, with Thread Map and Fuzz Map. URP 6.3 and 6.7: nothing built in; in a Lit Shader Graph multiply Fresnel Effect (power 3 to 4) by
the fuzz colour, 0.2 to 0.4 and the light (own judgement).

## Feathers

Nothing built in for URP or HDRP. Skinned cards with Alpha Clipping; in URP down by `ShellFur`, 0.004 m, 6 to 8 shells, with `_LengthMap` as mask of where it
grows (own judgement).

## Moss and carpet

URP: `ShellFur` with `_LengthMap` as mask, moss 0.012 m. URP and HDRP without shells: Shader Graph sample Production Ready Shaders, Rock shader with moss
projection.

## Grass

URP and HDRP: Terrain, Paint Details, Add Detail Mesh, Use GPU Instancing; mesh and textures need Read/Write. Ready shaders: sample Production Ready Shaders.

Without Terrain: `Graphics.RenderMeshInstanced`, at most 1,023 blades for each call (511 with the default two matrices); without Enable GPU Instancing it
throws `InvalidOperationException`.

## Wind

URP and HDRP: Shader Graph, Vertex context, Position. A Wind Zone moves only Terrain trees and particles; hand its values to your graph with
`Shader.SetGlobalVector` (own judgement). Instanced terrain details need the wind in their own shader.

## In this engine

- **Soft edges.** The screen-space fuzz of FURFLUX needs MSAA off.
- **Temporal anti-aliasing and motion blur.** For movement made in the Vertex context Shader Graph has the setting Additional Motion Vectors (Time-Based or
  Custom).
- **Older projects.** Many older fur projects draw by geometry shaders and run neither on a Mac nor on the web. Render features without Render Graph code
  cannot run from 6.4 on.
- **HDRP.** Hair, Fabric and High Quality Lines are deprecated with it, but supported through the first Unity 7 LTS.

## Sources

Read on 2026-12-31.

**Unity**: [FurRendering](https://github.com/jose-villegas/FurRendering) (MIT, URP), [FURFLUX](https://github.com/AyberkA0/furflux) (own licence: visible
credit in commercial use), [UnityFurURP](https://github.com/hecomi/UnityFurURP) (MIT, geometry shaders),
[ShellFurURP](https://github.com/jiaozi158/ShellFurURP) (MIT and others, no Render Graph),
[Shell-Texturing by Acerola, the smallest shader to learn from](https://github.com/GarrettGunnell/Shell-Texturing) (MIT, Built-in pipeline),
[demoteam.hair](https://github.com/Unity-Technologies/com.unity.demoteam.hair) (Unity Companion License),
[RenderMeshInstanced](https://docs.unity3d.com/6000.7/Documentation/ScriptReference/Graphics.RenderMeshInstanced.html),
[Metal limits](https://docs.unity3d.com/6000.7/Documentation/Manual/metal-requirements-and-compatibility.html),
[pipeline comparison](https://docs.unity3d.com/6000.7/Documentation/Manual/render-pipelines-feature-comparison.html),
[terrain grass](https://docs.unity3d.com/6000.7/Documentation/Manual/terrain-Grass.html),
[Wind Zone](https://docs.unity3d.com/6000.7/Documentation/Manual/class-WindZone.html),
[Production Ready Shaders sample](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Production-Ready-Detail.html),
[motion vectors in URP](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/features/motion-vectors.html),
[hair and fur in HDRP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/understand-hair-and-fur.html),
[fabrics in HDRP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/understand-fabrics.html),
[High Quality Lines](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/Override-High-Quality-Lines.html).
