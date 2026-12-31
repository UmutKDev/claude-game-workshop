# Unreal Engine: reflections, glass and water

Read at Unreal Engine 5.9, in Epic's documentation and the engine source. Nothing here was run: confirm each name in the installed version before you rely on
it. The formula for waves stands in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed. Look first whether the project
uses Lumen Global Illumination, because it decides which of the reflections below appear at all (see "In this engine").

## Environment map

A Sky Light with `SLS_SpecifiedCubemap` and a `Cubemap`, or with `SLS_CapturedScene`, which takes the sky of the level. Turn on `bRealTimeCapture` (off by
default) when the hour changes. `CubemapResolution` is 128; 256 to 512 if mirrors look blurred (own judgement). The Sky Light draws no picture: the HDRI
Backdrop plugin does, off by default. **Off and on** hide the Sky Light.

## Reflection probe

A Sphere or Box Reflection Capture, then Build Reflection Captures; the box type is the box projection. `r.ReflectionCaptureResolution` is 128. **Trap** The
capture changes nothing: Lumen Global Illumination runs. All baked captures are gone: `r.ReflectionCapture.Runtime` is 1, which hides every one of them.

## Planar reflection

Turn on `r.AllowGlobalClipPlane` (project setting), restart, and place a Planar Reflection actor on the surface; `ScreenPercentage` is 50. **Costs** The clip
plane adds about 15 percent triangle cost to the base pass, even with no mirror in view. **Trap** No mirror in the picture: Lumen Global Illumination runs.

## Screen-space reflection

Post Process Volume > Reflections > Method = Screen Space; Quality 50, Max Roughness 0.6. The default method, Lumen, searches the screen first anyway.
Reflection quality Medium falls back to SSR; Low draws none. **Off and on** Method None and Screen Space.

## Traced reflections

Method = Lumen, the default, so a new project has them already: the screen first, then a simplified scene. Sharp mirrors need all of these:

- `r.RayTracing` and `r.Lumen.HardwareRayTracing`
- Ray Lighting Mode = Hit Lighting for Reflections
- global illumination quality Epic or Cinematic, because Medium and High forbid hit lighting

Mirrors within mirrors need Max Reflection Bounces above 1. Max Roughness To Trace is 0.4. On a Mac this works only with Metal SM6.

**Trap** A mirror like melted wax: Lumen shows its simplified scene. Switch on all of the above; a planar reflection does not help under Lumen. **Off and on**
`r.Lumen.Reflections.Allow` 0 and 1.

## Glass

A material with Blend Mode Translucent and Lighting Mode Surface ForwardShading, or the shading model Thin Translucent; Refraction Method Index Of Refraction,
1.5.

Sharp Lumen reflections on it need High Quality Translucency Reflections: forbidden at quality High, allowed but off at Epic. Ray Traced Translucent Refractions
does nothing without Max Refraction Bounces of at least 1 (default 0) and Hit Lighting, so global illumination at Epic.

Smoke, water or another glass does not vanish behind it as in other engines (read in the source). **Off and on** the Refraction Method.

## Wet street

In the ground material a Lerp goes from dry to wet, driven by a puddle mask and one wetness value in a Material Parameter Collection. Roughness 0.05 in puddles,
0.35 where it is damp and 0.8 where it is dry (own judgement): Lumen traces below 0.4, so damp ground gets rays and dry ground does not.

## Water waves

The Water plugin, off by default and experimental in 5.9, has 16 waves by default. Own judgement: 4 to 8 for a lake, and for a pond only a plane with World
Position Offset. Something floats: `GetWaterSurfaceInfoAtLocation` of the plugin's water body answers with the height.

## Water depth and foam

A material with Shading Model SingleLayerWater, Blend Mode Opaque or Masked, and the node Single Layer Water Material. Absorption = 1 / distance in centimetres:
for a clear lake red 1/300, green 1/1500, blue 1/2500. Foam is a mask of your own (own judgement).

**Trap** Water black or clear by a factor of 100: Epic's page says reciprocal metres, the 5.9 source 1/cm.

## Caustics

Two ways: a moving texture in Color Scale Behind Water of the Single Layer Water node, 1 to 2 (own judgement; 1 changes nothing), or a Light Function on the
sun; the Water plugin ships `M_Caustics_LightFunction_Sun`.

## In this engine

- **Lumen Global Illumination leaves out planar reflections and reflection captures.** What counts is global illumination, not the reflection method; both
  return only at Low global illumination quality.

## Sources

**Epic's documentation:** [reflection captures](https://dev.epicgames.com/documentation/en-us/unreal-engine/reflections-captures-in-unreal-engine),
[planar reflections](https://dev.epicgames.com/documentation/en-us/unreal-engine/planar-reflections-in-unreal-engine),
[Lumen, technical details](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine),
[Lumen, performance](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine),
[Single Layer Water](https://dev.epicgames.com/documentation/en-us/unreal-engine/single-layer-water-shading-model-in-unreal-engine).

**Unreal 5.9 source, reflections:** Engine/Config/BaseScalability.ini, Engine/Source/Runtime/Engine/Classes/Engine/Scene.h,
Engine/Source/Runtime/Engine/Classes/Components/SkyLightComponent.h, Engine/Source/Runtime/Engine/Classes/Components/ReflectionCaptureComponent.h,
Engine/Source/Runtime/Engine/Classes/Components/PlanarReflectionComponent.h, Engine/Source/Runtime/Renderer/Private/IndirectLightRendering.cpp,
Engine/Source/Runtime/Renderer/Private/Lumen/LumenHardwareRayTracingCommon.cpp.

**Unreal 5.9 source, water:** Engine/Plugins/Experimental/Water/Water.uplugin, Engine/Plugins/Experimental/Water/Source/Runtime/Public/GerstnerWaterWaves.h,
Engine/Plugins/Experimental/Water/Content/Caustics, Engine/Source/Runtime/Engine/Public/Materials/MaterialExpressionSingleLayerWaterMaterialOutput.h,
Engine/Shaders/Private/SingleLayerWaterShading.ush.
