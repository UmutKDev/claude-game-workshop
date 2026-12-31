# Unreal Engine: fur, hair, feathers, grass and wind

Read at Unreal Engine 5.9, in the files of the engine, since Epic's web manual could not be read. Nothing here was run in Unreal, so confirm each name in the
installed version. The formulas for shells, lag and fins stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed.
Those formulas count in metres, Unreal in centimetres.

## Fur shells

By hand (the wiring is own judgement): an `InstancedStaticMeshComponent` with 16 to 32 instances on one spot, `NumCustomDataFloats` 1 and
`SetCustomDataValue(i, 0, h)`; `h` is the height of the layer. In the masked material `PerInstanceCustomData` gives `h`; `VertexNormalWS` times length (2.5 to
4.5 cm) times `h` goes into World Position Offset, the hair test into Opacity Mask (clip value 0.3333). Raise `BoundsScale`, and set Cast Shadow off.

**Trap** *All layers lie on each other*: the material lacks the flag Used with Instanced Static Meshes.

## Fur on a moving character

By hand: 8 to 16 `SkeletalMeshComponent`s with `SetLeaderPoseComponent(body)`, Cast Shadow off; `SetCustomPrimitiveDataFloat(0, h)` feeds a scalar parameter
with Use Custom Primitive Data. `OverlayMaterial` gives one layer only. The plugins gFur Pro and ShellFur (not the Unity component of that name) name neither
5.9 nor the Mac.

## Fur fins

Nothing built in. Place hair cards on ears, tail and cheeks and keep shells on the body (own judgement).

## Hair cards

Shading Model Hair (pins Scatter, Backlit, Hair Tangent), Blend Mode Masked with `DitherTemporalAA`. Or a Groom level of detail with Geometry Type Cards;
`r.HairStrands.UseCardsInsteadOfStrands 1` forces them. The experimental Hair Card Generator makes 2000 cards by default; aim for 200 to 600 (own judgement).
It lists Python packages as requirements: ask the user before the first use.

## Strand hair

Built in: the plugins Groom and Alembic Groom Importer, a Groom asset, a Groom component under the skeletal mesh and a Binding asset. Defaults: `HairWidth`
0.01 cm, tip scale 1 (0.2 to 0.4 tapers, own judgement), solver off. Mac: only with SM6. `r.HairStrands.Nanite` is experimental, off, and without simulation
or binding.

**Trap** *Hair does not follow the skin*: the skin cache is off (`r.SkinCache.CompileShaders`). *Gone on another device*: iOS and Android switch strands off,
so add a level of detail with Cards.
**Off and on** `r.HairStrands.Strands` 0 and 1, with the GPU time of both.

## Short fluff without geometry

Shading Model Cloth with the pins Fuzz Color and Cloth. Or the material function `FuzzyShading` into Base Color, with Default Lit; change `CoreDarkness`
first. Substrate: Fuzz Amount 0.5 to 1 and Fuzz Color; Fuzz Roughness is fixed at 0.5 with `r.Substrate.ProjectGBufferFormat=0`, which new projects get.

## Feathers

No feather system found in the 5.9 plugin folders. Skinned cards with Shading Model Two Sided Foliage (light shines through) or Hair, the body feathers as a
normal map.

## Moss and carpet

First `FuzzyShading` or Cloth in the ground material. For near rocks 6 to 8 instanced shells of 1 cm, built as under "Fur shells", with a mask from the world
normal. On a landscape scatter small moss meshes by a Landscape Grass Type.

## Grass

A Landscape Grass Type and a Grass Output node in the landscape material, `GrassDensity` 400 for each 10 square metres. Nanite blades: Shape Preservation
Preserve Area or Voxelize.

**Trap** *A hard line where it ends*: `StartCullDistance` and `EndCullDistance` are both 10000; set 2000 and 4000 (centimetres, own judgement) and use
`PerInstanceFadeAmount`. *All grass is gone*: `grass.DensityScale` (painted foliage: `foliage.DensityScale`) is 0 at foliage quality Low.

## Wind

`SimpleGrassWind` last before World Position Offset, `WindWeight` from the vertex colour, `WindIntensity` 5 to 10, `WindSpeed` 0.3 to 0.6 (own judgement).
Beyond 30 to 50 m switch it off: `WorldPositionOffsetDisableDistance`, for grass `InstanceWorldPositionOffsetDisableDistance`. Leave out the plugin Dynamic
Wind: it calls itself extremely experimental.

## In this engine

- **Temporal anti-aliasing and motion blur.** Unreal writes the movement of World Position Offset by itself (`r.Velocity.EnableVertexDeformation` 2).

## Sources

Read on 2026-12-31.

**Unreal**: files of Unreal 5.9, since Epic's web manual could not be read: `Engine/Source/Runtime/Engine/Classes/Components/InstancedStaticMeshComponent.h`
and `SkinnedMeshComponent.h`, `Engine/Source/Runtime/Engine/Private/Materials/HLSLMaterialTranslator.cpp` and `MaterialAttributeDefinitionMap.cpp`,
`Engine/Source/Runtime/Landscape/Classes/LandscapeGrassType.h`, `Engine/Config/BaseScalability.ini`, `Engine/Plugins/Runtime/HairStrands/`,
`Engine/Plugins/Experimental/HairCardGenerator/`, `Engine/Content/Functions/Engine_MaterialFunctions01/`. On the web:
[measurements by the maker of ShellFur](https://forums.unrealengine.com/t/lucky-dart-shellfur-real-time-fur-hair-grooming-for-ue5/2877570),
[gFur Pro](https://github.com/GiM-GamesInMotion/gFurPro) (own licence: free in games, no reuse of its code; Win64, 5.5).
