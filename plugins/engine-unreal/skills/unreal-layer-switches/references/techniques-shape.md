# Unreal Engine: shape and relief

Read in the manual and the source files of Unreal Engine 5.9. Nothing here was run: confirm each name in the installed version. The two Blender scripts, for
bevel and baking, stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed.

## High poly mesh

By default the import throws Blender's normals away: untick `bRecomputeNormals` and `bRecomputeTangents`. For very dense meshes see Nanite below.

## Bevel

From the model, with `bRecomputeNormals` unticked at import (on by default); the Blender script stands in `formulas.md`. Or leave it on and add
`bComputeWeightedNormals` (off by default).

## Baking high to low

GLB: bake with `POS_Y` (`normal_g` in the script in `formulas.md`) and touch nothing, the importer flips green by itself. Loose image file: `NEG_Y` or
`bFlipGreenChannel`, not both: flipped twice, bumps become dents. Without Blender: Bake Textures and Bake All in Modeling Mode.

## Level of detail

Nanite does it. Without it: LOD Group on the mesh (SmallProp, LargeProp: 4 levels, 50 % each), Dithered LOD Transition on the material. Large maps:
`UHLODLayer`, whose actor is `AWorldPartitionHLOD`.

**Off and on** `stat scenerendering` shows the number of triangles.

## Nanite and meshlets

Needs DirectX 12, or a Mac with M2 or newer, macOS 15 or newer and METAL_SM6; anything older falls back to SM5, where there is no Nanite, with only a log line.
Not with forward shading, which rules it out in VR that uses it, and not in the web export. On by default for every static mesh at import (`bBuildNanite`,
`NaniteTriangleThreshold` 0; the project's pipeline asset may differ): switch it off for small props and leaf cards. `r.Nanite.MaxPixelsPerEdge` 1; 2 on a
laptop (own judgement). Thinning leaves: Shape Preservation = PreserveArea; Voxelize needs `r.Nanite.Foliage` or `r.Nanite.AllowVoxels` in the ini, both 0.
`r.Nanite.AllowTranslucency` is 0 too, and the manual lists only Opaque and Masked.

**Trap** Nothing changes, or reflections and the web build look coarse: Nanite is off there and the fallback mesh is seen. Check in the view Nanite Overview.
Finer fallback: Fallback Target = Relative Error, Fallback Relative Error below 1 (default). **Off and on** `r.Nanite 0` and `r.Nanite 1` with `stat unit`.

## Impostors

Enable the plugin ImpostorBaker (Plugins/Experimental), then use its asset action on a static mesh; for web and phone, seldom needed with Nanite. An alternative
stands under Sources.

## Normal map

Expects Y-. Tick `bFlipGreenChannel` only for loose image files in GL style; the glTF importer flips by itself. Sampler type Normal. `FlattenNormal` weakens,
`BlendAngleCorrectedNormals` joins two.

## Detail map

Material function `DetailTexturing`: Scale 8 to 12, intensities 0.3 to 0.5 (own judgement).

**Trap** Everything gets darker: turn sRGB off on the texture of the detail colour.

## Displacement

Nanite meshes only, so not with forward shading, Metal SM5 or on the web. Live: Enable Tessellation on the material, Displacement pin 0 to 1, Magnitude 4 cm,
Center 0.5 (defaults); `r.Nanite.Tessellation` is already 1, the manual's `r.Nanite.AllowTessellation` is gone. Magnitude counts before the mesh is scaled;
Landscape needs 64 times less. Baked: `DisplacementMaps` in the Nanite settings (Magnitude starts at 0), `TrimRelativeError` above 0.02. Both ways are
experimental.

**Trap** It vanishes at the screen edge: raise Max World Position Offset Displacement on the material.

## Parallax mapping

Material function `ParallaxOcclusionMapping`: Height Ratio 0.05 to 0.1, Min Steps 8, Max Steps 32 (own judgement), Heightmap Channel alpha by default, its
shadow off. `BumpOffset` is one step. Faults are possible on Nanite meshes: use displacement there.

## Decals

Material domain Deferred Decal, blend Translucent, as Decal Actor or `SpawnDecalAtLocation`. `DecalSize` (10, 16, 16) cm for a bullet hole (own judgement).
`r.DBuffer` is 1; mobile has `r.Mobile.DBuffer`, 0 by default, which needs a restart and a full depth prepass. Works on Nanite meshes; a decal material on a
Nanite mesh does not.

**Trap** Floor dirt on the hero's boots: Receives Decals off on the mesh of the character.

## Trim sheet

One master material with instances for colours; works with Nanite; no feature of this name.

## Triplanar mapping

`WorldAlignedTexture` and `WorldAlignedNormal`, output XYZ Texture, `TextureSize` 200 cm (own judgement). Leave Tangent Space Normal ticked on the material: the
input `WorldSpace` of the function is false by default and it returns tangent normals. Untick it only with `WorldSpace` true. Read from the asset, so look once
in the material editor.

## Vertex colours

Vertex Color node into Base Color or as a mask, also on Nanite meshes; AO texture into the Ambient Occlusion pin. Bake Vertex Colors in Modeling Mode.

## In this engine

- **Excludes:** Nanite tessellation and Pixel Depth Offset, which it ignores.
- **Without Nanite:** in the web export, with forward shading and on Metal SM5 plan hand-made levels, impostors and the bake again.

## Sources

Read on 2026-12-31. Values marked "own judgement" have no source.

**Unreal, manual**: [Nanite](https://dev.epicgames.com/documentation/unreal-engine/nanite-virtualized-geometry-in-unreal-engine), [Nanite content](https://dev.epicgames.com/documentation/unreal-engine/working-with-naniteenabled-content),
[5.9 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes), [texturing functions](https://dev.epicgames.com/documentation/unreal-engine/texturing-material-functions-in-unreal-engine),
[decal materials](https://dev.epicgames.com/documentation/unreal-engine/decal-materials-in-unreal-engine)

**Files of Unreal 5.9**: Engine/Source/Runtime/Engine/Classes/Engine/EngineTypes.h and Texture.h; Engine/Source/Runtime/Renderer/Private/Nanite/NaniteCullRaster.cpp; Engine/Source/Runtime/Engine/Private/Rendering/NaniteResources.cpp;
Engine/Source/Runtime/RenderCore/Private/RenderUtils.cpp; Engine/Source/Runtime/Apple/MetalRHI/Private/MetalRHI.cpp; Engine/Source/Runtime/Engine/Public/WorldPartition/HLOD/HLODActor.h; Engine/Config/BaseEngine.ini;
Engine/Plugins/Interchange/Runtime/Source/Pipelines/Public (InterchangeGenericMeshPipeline.h, InterchangeGenericAssetsPipelineSharedSettings.h); Engine/Plugins/Interchange/Runtime/Source/Import/Private/Gltf/InterchangeGltfTranslator.cpp;
Engine/Plugins/Editor/ModelingToolsEditorMode; Engine/Plugins/Experimental/ImpostorBaker; Engine/Content/Functions/Engine_MaterialFunctions01/Texturing (WorldAlignedNormal, DetailTexturing, ParallaxOcclusionMapping, FlattenNormal);
Engine/Source/Runtime/Engine/Public/Materials/Material.h and MaterialExpressionBumpOffset.h; Engine/Source/Runtime/Engine/Classes/Components/DecalComponent.h; Engine/Source/Runtime/Core/Private/HAL/ConsoleManager.cpp

**Plugin**: [OpenImpostor for Unreal](https://github.com/OpenLevelKit/OpenImpostor) (MIT, preview releases; it draws impostors and leaves the baking to Unreal's Impostor Baker)
