# Unreal Engine: light, air and the finished picture

Read at Unreal Engine 5.9 in the documentation and the engine source. Nothing on this page was run: confirm each name in the installed version.

Names that begin with `r.` or `sg.` are console variables. "Low", "Medium", "High" and "Epic" are the levels of engine scalability. Settings of the finished
picture stand in a Post Process Volume.

## Global illumination

Lumen, on in new projects (`r.DynamicGlobalIlluminationMethod=1`). Epic asks for walls of at least 10 cm; a thinner one lets the sky in.
`sg.GlobalIlluminationQuality 0` leaves a sky light without shadows.

## Bounce light

Not needed while Lumen runs. At Low or with GI method None: a Sky Light and a weak directional light with Cast Shadows off.

## Soft shadows

Virtual Shadow Maps, on in new projects, harden at the contact by themselves: Source Angle 0.5357 on the sun, Source Radius on lamps. Rays
(`r.Shadow.Virtual.SMRT.RayCountDirectional`): 0 at Low, a hard edge, 4 at Medium, 8 at High.

## Cascaded shadows

Only without Virtual Shadow Maps, which make them needless: Dynamic Shadow Cascades 4, Dynamic Shadow Distance 40000 cm.

## Contact shadows

Epic calls them unnecessary while Virtual Shadow Maps run. Without those: Contact Shadow Length on the light, 0 by default, a share of the screen unless In
World Space Units is ticked. Start 0.02 to 0.05 (own judgement).

## Ambient occlusion

With Lumen: Lumen Global Illumination > Ambient Occlusion Intensity. The classic settings count without Lumen, or with `r.Lumen.DiffuseIndirect.SSAO` 1 and
`r.Lumen.ScreenProbeGather.ShortRangeAO` 0.

## Volumetric light

Exponential Height Fog > Volumetric Fog, Volumetric Scattering Intensity on each light, View Distance 6000 cm; off at Low and Medium shadow quality. Screen
blur: Light Shaft Bloom on the sun, off at Low and Medium post-processing. Cones: `/Engine/EngineVolumetrics/LightBeam`.

## Atmospheric fog

Exponential Height Fog: Fog Density 56 / V, where V is the distance in metres at which 2 % of a thing is left (0.02 by default, which is 2 % at 2.8 km), Height
Falloff 0.2, Directional Inscattering for the side of the sun; Local Fog Volume for one spot; Sky Atmosphere for real aerial perspective.

## Clouds

Volumetric Cloud actor with Sky Atmosphere, Sky Light and a sun marked Atmosphere Sun Light. View Sample Count Scale 1, try 0.5. Off at Low effects quality, not
on mobile. **Off and on** the visibility of the actor.

## The chain of effects

Post Process Volume with Infinite Extent (Unbound); a value counts only when its box is ticked. Own effects: Post Process Materials.

## Bloom

On by default: Intensity 0.675, Threshold -1, so every pixel gives some. 0.2 to 0.4 for a cleaner picture (own judgement).

## Tone mapping

Filmic by default. **Trap** Automatic exposure is on: fix it with Min equal to Max in an unbound volume. New projects start with local exposure 0.8 for
highlights and shadows; set 1.0 for a clean comparison.

## Colour grading

Color Grading > Misc > Color Grading LUT, a 256 x 16 strip, intensity 0.5 to 1; or Temperature, Saturation, Contrast.

## Depth of field

Lens > Depth of Field starts only with Focal Distance above 0, in centimetres; begin with an aperture of f/4. Off at Low.

## Motion blur

*On* by default at 0.5, scaled to 30 frames a second. 0.2 to 0.3 for a game, 0 when aiming; `r.DefaultFeature.MotionBlur 0` for the project. Off at Low.

## Lens flare

Lens > Lens Flares, 0.1 to 0.4, threshold 8. It starts at 0, since `r.DefaultFeature.LensFlare` is 0. Off at Low and Medium.

## Vignette and grain

Vignette is *on* at 0.4, fringe and grain are 0. At Low all three are off; at Medium the vignette is back, fringe and grain only from High.

## Dithering

Built in. `r.BackbufferQuantizationDitheringOverride` 0 reads the number of bits from the target: one 8-bit step on an 8-bit target, 1/1023 on others, none for
linear HDR output.

## Anti-aliasing

`r.AntiAliasingMethod`: 0 off, 1 FXAA, 2 TAA, 3 MSAA (forward renderer), 4 TSR, the default, 5 SMAA.

## Upscaling and sharpening

TSR is the default: `r.ScreenPercentage` 67 on a laptop. Sharpening: Sharpen, 0 by default, 0.3 to 0.6 (own judgement).

## In this engine

- Lumen silences the classic ambient occlusion, which comes back when Lumen is off. So "Lumen off" is no clean comparison: switch the classic occlusion off as
  well.
- Several of these effects are off at Low or Medium, so name the scalability level with every frame.
- Leave out MegaLights in a small game.

## Sources

**Documentation**: [Lumen technical
details](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine?application_version=5.9), [Lumen performance
guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine?application_version=5.9), [Virtual Shadow
Maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine?application_version=5.9), [volumetric
fog](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-fog-in-unreal-engine), [volumetric
clouds](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-cloud-component-in-unreal-engine?application_version=5.9), [auto
exposure](https://dev.epicgames.com/documentation/en-us/unreal-engine/auto-exposure-in-unreal-engine?application_version=5.9), [lookup
tables](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-lookup-tables-for-color-grading-in-unreal-engine?application_version=5.9), [Temporal
Super Resolution](https://dev.epicgames.com/documentation/en-us/unreal-engine/temporal-super-resolution-in-unreal-engine?application_version=5.9).

**Files of Unreal 5.9**: `Engine/Config/BaseScalability.ini`, `Engine/Content/EngineVolumetrics/LightBeam`, `Engine/Shaders/Private/PostProcessTonemap.usf`,
`Engine/Source/Editor/GameProjectGeneration/Private/GameProjectUtils.cpp`; in `Engine/Source/Runtime/Engine/Private/`: `Scene.cpp`, `SceneView.cpp`,
`Components/DirectionalLightComponent.cpp`, `Components/LightComponent.cpp`, `Components/ExponentialHeightFogComponent.cpp`,
`Components/VolumetricCloudComponent.cpp`; in `Engine/Source/Runtime/Engine/Classes/`: `Components/LocalFogVolumeComponent.h`, `Engine/PostProcessVolume.h`; in
`Engine/Source/Runtime/Renderer/Private/`: `Lumen/LumenDiffuseIndirect.cpp`, `PostProcess/PostProcessTonemap.cpp`, `PostProcess/DiaphragmDOFUtils.cpp`.
