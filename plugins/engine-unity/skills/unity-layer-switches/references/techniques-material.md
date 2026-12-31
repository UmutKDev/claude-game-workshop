# Unity: materials, made textures and the drawn look

Read at Unity 6.7 with Shader Graph, URP and HDRP 17.7, and at 6.3 where a card names it, in the manuals and the source. Nothing was run in Unity, so confirm
each name in the installed version. First find out whether the project uses URP or HDRP: many cards differ. Samples are imported in the Package Manager, on the
page of the package Shader Graph. Formulas that a card here calls general stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin
is installed.

## Layered noise

URP and HDRP: sum 3 to 4 Gradient Noise nodes by hand (own judgement). Simple Noise already holds three octaves, so do not stack it. The nodes give 0 to 1
already: do not multiply by 0.5 and add 0.5.

## Cellular noise and warping

URP and HDRP: Voronoi node, Angle Offset 2, Cell Density 5 (own judgement). No warp node was found: add one Gradient Noise, times 0.05 to 0.2, to the UV of the
next.

## Masks by height and slope

URP and HDRP: the Shader Graph sample Feature Examples (17.3 and 17.7) holds AltitudeMask, AngleMask and a Height Mask example. AngleMask Max and Min 0.8 and
0.3 give a soft border, 0.5 and 0.48 a sharp one.

## Baking a texture

No asset that holds noise was found: fill a texture from C#, or import a map made in Blender or Material Maker.

## Seams and tile breaking

The Shader Graph sample Terrain Shaders shows tile breaking by rotation, by hexagons and by a procedural pattern.

## Texture filtering

Computed: DDXY node on the noise coordinate, fade each octave by it, between 0.25 and 0.5 cycles for each pixel. Baked: mipmaps in the import settings.

## PBR material channels

URP Lit: `_BaseMap`, `_BumpMap`, `_Smoothness` 0.5. Smoothness is roughness turned round and is read from the alpha of the Metallic Map. HDRP Lit starts with a
Material Type.

## Clearcoat

URP: only in Complex Lit, `_ClearCoatMask` 0.0 and `_ClearCoatSmoothness` 1.0 (defaults); map: mask red, smoothness green. HDRP: in Lit. **Trap** A mask of 0
costs without showing: untick the feature.

## Sheen

HDRP: Fabric shader. URP has none: Fresnel Effect added to the base colour.

## Anisotropy

HDRP: Material Type Anisotropy. URP: none, only a custom lighting graph.

## Iridescence

HDRP: Material Type Iridescence. URP: none, so Fresnel Effect into Sample Gradient.

## Transmission

URP has none built in: transparent Shader Graph with Scene Color, read 0.02 to 0.05 beside the pixel (own judgement), and Opaque Texture on in the URP asset.
HDRP: Refraction Model in Lit. **Costs** in URP a copy of the picture. **Trap** That copy holds opaque things only: no other glass, no transparent outline, no
particles.

## Subsurface scattering

HDRP: Material Type Subsurface Scattering or Translucent with a Diffusion Profile. URP: none; AdditionalLightsHalfLambert in the Custom Lighting sample is a
stand-in. **Costs** The manual gives the High quality as about two and a half times the default. **Trap** Magenta things in HDRP: the profile is missing from
the Diffusion Profile List of an active Volume.

## Emissive

URP Lit, 6.3 and 6.7: HDR `_EmissionColor` and `_EmissionMap`; `_EmissionIntensity` does not exist there. HDRP: `_EmissiveIntensity` with a unit. From a script
also enable the keyword `_EMISSION` and set `globalIlluminationFlags`: 6.7 tests RealtimeDirectEmission, 6.3 AnyEmissive.

## Wetness

The Shader Graph sample Production Ready Shaders holds Wet, Puddles, Rain Floor and Rain Props; Rain is the most expensive of them.

## Snow or moss cover

Shader Graph sample Production Ready Shaders: the subgraph Snow, and Deposition Moss in the rock shader, whose textures can be swapped for sand, ash or snow.

## Toon shading

URP, 6.3 and 6.7: Shader Graph sample Custom Lighting, template Custom Lighting Toon. The package `com.unity.toonshader` (0.16, preview, URP and HDRP) has Base
Color Step, Shading Color Step and feather. **Trap** In 6.7 `GetMainLight(shadowCoord)` in HLSL needs two more arguments, `receiveShadows` and
`isSurfaceTypeTransparent`.

## Outline

Hull, URP: Render Objects feature with Override Mode Material, or the outline built into `com.unity.toonshader`. Screen, URP: Full Screen Pass feature with
Depth and Normal, Edge Detection from the sample Production Ready Shaders. HDRP: Custom Pass.

## Rim light

URP and HDRP: Fresnel Effect node, Power 3 to 5 (own judgement), into Emission.

## Matcap

Shader Graph sample Feature Examples: Mat Cap with the subgraph UVSphereMap. The toon shader package has a MatCap section. **Costs** The sample calls sphere
maps the cheapest form of reflection.

## Dissolve

URP and HDRP, Shader Graph: Alpha Clipping on, noise into Alpha, the progress as threshold, a narrow Smoothstep into Emission.

## Gradient map

URP and HDRP: Gradient into Sample Gradient; whole picture: Full Screen Pass.

## In this engine

- URP has clear coat, but no scattering, anisotropy, iridescence, fabric or built-in refraction. HDRP has them all; its 17.7 manual calls it deprecated and
  supported through the first Unity 7.x LTS. A small game begins in URP with the stand-ins (own judgement).

## Sources

- Shader Graph: [Gradient Noise](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Gradient-Noise-Node.html), [Simple
  Noise](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Simple-Noise-Node.html),
  [Voronoi](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Voronoi-Node.html), [Scene
  Color](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Scene-Color-Node.html), [Fresnel
  Effect](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Fresnel-Effect-Node.html), [Sample
  Gradient](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Sample-Gradient-Node.html)
- Its samples: [Feature Examples](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Feature-Examples.html), [Terrain
  Shaders with cost table](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Terrain-Performance.html),
  [weather](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Production-Ready-Weather.html),
  [rock](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Production-Ready-Rock.html), [edge
  detection](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Production-Ready-Post.html), custom lighting
  [components](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Custom-Lighting-Components.html) and
  [templates](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.7/manual/Shader-Graph-Sample-Custom-Lighting-Templates.html)
- URP: [Lit.shader on the 6.7
  branch](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Shaders/Lit.shader), [Lit reference
  with alpha clipping](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/built-in/shaders-in-universalrp/reference/lit-shader), [Complex
  Lit](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/built-in/shaders-in-universalrp/reference/shader-complex-lit), [Render
  Objects](https://docs.unity.com/en-us/engine/6000.7/manual/render-pipelines/universal-render-pipeline/customizing-urp/urp-renderer-feature/renderer-feature-render-objects),
  [Full Screen
  Pass](https://docs.unity.com/en-us/engine/6000.7/manual/post-processing-and-full-screen-effects/urp/custom-post-processing/renderer-feature-full-screen-pass),
  emission flags in
  [6.7](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Editor/ShaderGUI/BaseShaderGUI.cs) and
  [6.3](https://github.com/Unity-Technologies/Graphics/blob/6000.3/staging/Packages/com.unity.render-pipelines.universal/Editor/ShaderGUI/BaseShaderGUI.cs)
- [URP and HDRP compared](https://docs.unity3d.com/6000.7/Documentation/Manual/render-pipelines-feature-comparison.html); HDRP: [Material
  Type](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/Material-Type.html),
  [Fabric](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/fabric-master-stack-reference.html),
  [refraction](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/create-a-refractive-material.html),
  [scattering](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/skin-and-diffusive-surfaces-subsurface-scattering.html)
- [Unity Toon Shader](https://github.com/Unity-Technologies/com.unity.toonshader) (Unity Companion License, preview, Unity projects only): [steps and
  feather](https://docs.unity3d.com/Packages/com.unity.toonshader@0.16/manual/ShadingStepAndFeather.html),
  [outline](https://docs.unity3d.com/Packages/com.unity.toonshader@0.16/manual/Outline.html)
