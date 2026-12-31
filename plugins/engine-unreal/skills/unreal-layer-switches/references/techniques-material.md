# Unreal Engine: materials, made textures and the drawn look

Read at Unreal Engine 5.9, in the headers, shaders and settings files of an installed engine. Nothing was run in Unreal, so confirm each name in the installed
version; of the material functions only the names were read. Look first in `Config/DefaultEngine.ini` whether the project uses Substrate: the cards name both
ways where there are two. Formulas that a card here calls general stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is
installed.

## Layered noise

Material node Noise: Levels 3 to 4 (own judgement; the default is 6), Level Scale 2, Turbulence on by default. Fast Gradient - 3D Texture is marked as bad for
bumps and as not working on mobile. **Trap** Half the area is black: the noise runs from -1 to 1, so multiply by 0.5 and add 0.5.

## Cellular noise and warping

Noise with Function Voronoi, Quality 1, Levels 1 (own judgement). Vector Noise, Cellnoise gives a colour for each cell cheaply; Vector Noise, Perlin 3D, scaled
to half a cell and added to Position, is the warp. **Costs** 8, 16, 27 or 32 cells for Quality 1 to 4, about 20 instructions each.

## Masks by height and slope

Material functions that ship with the engine: SlopeMask, WorldAlignedBlend, HeightLerp.

## Baking a texture

The TextureGraph plugin makes textures from graphs; it is 1.0 Beta and off by default.

## Seams and tile breaking

Noise node: Tiling is locked while Function is Simplex - Texture Based, the default. Choose Gradient, Value or Voronoi, then Repeat Size (default 512, at least
4). Fast Gradient always repeats every 16 units, Gradient - Texture Based every 128. Against repetition: the material functions TextureVariation and
TextureBomb_SingleSample.

## Texture filtering

Noise node: connect FilterWidth with `max(length(ddx(Position)), length(ddy(Position)))`; it then limits the levels for each pixel.

## PBR material channels

Substrate Slab: Diffuse Albedo 0.18, F0 0.04, roughness 0.5 (defaults); the node Substrate Metalness-To-DiffuseColorF0 converts. Game templates start with
Substrate and the Blendable GBuffer, some architecture and product templates with `r.Substrate.ProjectGBufferFormat=1` (Adaptive).

## Clearcoat

Shading model Clear Coat, or Substrate Simple Clear Coat. A coat built with Substrate Vertical Layer needs more than one closure; the Blendable GBuffer allows
one and simplifies it.

## Sheen

Shading model Cloth (Fuzz Color, Cloth), or FuzzAmount and FuzzColor on the Substrate Slab. In the Blendable GBuffer FuzzRoughness is ignored, a slab with a
subsurface type loses its fuzz, and fuzz wins over the simple clear coat. The material functions FuzzyShading and FuzzyShadingGrass are a cheap stand-in.

## Anisotropy

Anisotropy and Tangent on the Substrate Slab: 0.7 along the tangent, negative values turn it by 90 degrees. `r.AnisotropicMaterials` is 0 at shading quality 0
and 1, so the line is gone on low settings.

## Iridescence

Node Substrate Thin-Film into F0 and F90 of a Slab. Thickness 1 stands for 10 micrometres, so 0.03 to 0.05 is 300 to 500 nm (computed).

## Transmission

Blend mode Translucent, Surface ForwardShading, Refraction Method Index Of Refraction (glass 1.5) or Pixel Normal Offset (water). Shading model Thin Translucent
tints what is behind. `r.Refraction.Blur` is off by default.

## Subsurface scattering

Shading models Subsurface, Preintegrated Skin, Two Sided Foliage and Subsurface Profile; on a Substrate Slab Sub-Surface Type Wrap, Two-Sided Wrap or Diffusion.
The Subsurface Profile must be set on the slab node and on the material node. Diffusion becomes Wrap in blend modes that are not opaque. `r.SSS.Scale` is 0 at
the lowest effects quality.

## Emissive

Emissive Color. Tick Emissive Light Source (`bEmissiveLightSource`) on small lamps and signs, so that Lumen keeps track of them; `bUseEmissiveForStaticLighting`
for baked light.

## Wetness

No ready function was found: build the general formula in the material, with the wetness in a Material Parameter Collection, which every material can read.

## Snow or moss cover

WorldAlignedBlend or SlopeMask for the mask; or an Overlay Material, which draws the mesh twice.

## Toon shading

Substrate Toon BSDF with a Toon Profile (experimental, needs Substrate): Diffuse Ramp with steps at 0.25, 0.5, 0.75 and 1.0. Older way: a post-process material
that puts the lighting into steps.

## Outline

Hull: Overlay Material that pushes the vertices out and shows back faces; it is translucent and has no shadow. Screen: post-process material with SceneDepth and
WorldNormal; for one thing CustomDepth and `r.CustomDepth` 3 for the stencil. **Trap** Do not count on the overlay on Nanite meshes.

## Rim light

Fresnel node into Emissive Color: Exponent 5.0, Base Reflect Fraction 0.04 (defaults); 0 for the fraction keeps the middle dark.

## Matcap

No ready function was found: Unlit, turn the pixel normal from world to view space, take two channels times 0.5 plus 0.5 as UV. A Toon Profile takes a
sphere-mapped reflection texture.

## Dissolve

Blend mode Masked, noise minus progress into Opacity Mask. The cut is at 0.3333 (Opacity Mask Clip Value), so add that much to the difference. For each object:
`SetCustomPrimitiveDataFloat`.

## Gradient map

Material functions GradientMap_Multi (Engine_MaterialFunctions02/Gradients) and 3ColorBlend (Engine_MaterialFunctions01/ImageAdjustment); Curve Atlas Row
Parameter shares one ramp texture among many materials.

## In this engine

- Left out as work for large teams: stacks of several Substrate closures.

## Sources

Paths in the installed 5.9:

- `Engine/Source/Runtime/Engine/Public/Materials/`: `MaterialExpressionNoise.h`, `MaterialExpressionVectorNoise.h`, `MaterialExpressionSubstrate.h`,
  `MaterialExpressionFresnel.h`, `MaterialExpressionCurveAtlasRowParameter.h`; `Engine/Source/Runtime/Engine/Private/Materials/`: `MaterialExpressionNoise.cpp`,
  `Material.cpp`
- `Engine/Source/Runtime/Engine/Classes/`: `Engine/ToonProfile.h`, `Engine/RendererSettings.h`, `Components/PrimitiveComponent.h`, `Components/MeshComponent.h`;
  `Engine/Source/Runtime/Engine/Private/`: `Rendering/ToonProfile.cpp`, `Rendering/NaniteResources.cpp`, `StaticMeshSceneProxy.cpp`
- `Engine/Source/Runtime/Renderer/Private/`: `Lumen/LumenScene.cpp`, `DistortionRendering.cpp`; `Engine/Source/Runtime/RenderCore/Private/RenderUtils.cpp`,
  `Engine/Shaders/Private/Substrate/SubstrateExport.ush`
- `Engine/Source/Editor/GameProjectGeneration/Private/GameProjectUtils.cpp`, `Templates/*/Config/DefaultEngine.ini`, `Engine/Config/BaseScalability.ini`,
  `Engine/Plugins/TextureGraph/TextureGraph.uplugin`, `Engine/Content/Functions` (names only)
