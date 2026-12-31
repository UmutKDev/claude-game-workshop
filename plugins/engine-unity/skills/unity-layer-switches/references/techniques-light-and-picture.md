# Unity: light, air and the finished picture

Read at Unity 6.3 and 6.7 with URP and HDRP 17.3 and 17.7, in manuals and package source. Nothing on this page was run: confirm each name in the installed
version.

"Override" means an entry in a Volume profile; a value in it counts only when its box is ticked. A renderer feature is added to the Renderer asset of URP. Where
a card names an override, that override is also the switch for a frame without and with the technique. The 17.7 manual calls HDRP deprecated.

## Global illumination

URP: light maps, plus Adaptive Probe Volumes for what moves (URP Asset > Lighting > Light Probe System). A web build has the baked form only. HDRP: Global
Illumination override.

URP 6.7: Surface Cache Global Illumination, renderer feature plus Volume override, no bake; needs compute shaders, Static Batching off, Default Mesh Buffer
Target = Raw. **Costs** much video memory. **Trap** It lights opaque surfaces only, and those then ignore light maps and probe volumes; transparent things get
only the ambient probe. It is missing in Reflection Probes, counts cut-out leaves as solid and gets no light back from skinned figures.

## Bounce light

URP: Lighting > Environment, Source Gradient or Color, which follow at once; Source Skybox needs `DynamicGI.UpdateEnvironment()` after a change at run time.
Plus a directional light without shadows. HDRP: Visual Environment and Indirect Lighting Controller, both overrides.

## Soft shadows

URP: Soft Shadows in the URP Asset (off in a hand-made one) and shadow type Soft on the light; blurs evenly. HDRP: filtering quality in the HDRP Asset; High is
PCSS and hardens at the contact, Low and Medium blur evenly.

## Cascaded shadows

URP Asset > Shadows: Cascade Count, Max Distance, Last Border. A hand-made asset has 1 cascade over 50 m. Start: 4 on a desktop, 1 of 1024 on a phone. One
directional light casts. HDRP: Shadows override.

## Contact shadows

URP: none in 6.3 and 6.7; a small ambient occlusion or a blob decal takes their place. HDRP: allow them in HDRP Asset and Frame Settings and tick them on each
light; the override is already on in the shipped default profile, length 0.15 m. **Off and on** turn that override off by hand.

## Ambient occlusion

URP 6.3: renderer feature. URP 6.7: the feature *and* the Volume override, each value ticked; upgraded projects stay on SSAO, new ones have GTAO. HDRP:
override. **Trap** In URP, Direct Lighting Strength 0.25 also dims sunlight: set 0.

## Volumetric light

URP 6.3 and 6.7: none; cones or an own Full Screen Pass. HDRP: Fog override with Volumetric Fog, `meanFreePath` 50 to 200, `depthExtent` 64.

## Atmospheric fog

V is the distance in metres at which 2 % of a thing is left. URP: `RenderSettings.fog`, mode Exponential Squared, density 1.98 / V; height fog is an own Full
Screen Pass with depth. HDRP: Fog override, Sky Color, `meanFreePath` = V / 3.9, `baseHeight`, `maximumHeight`; it ignores `RenderSettings.fog`.

## Clouds

URP 6.3 and 6.7: none, take a skybox. HDRP: allow them in HDRP Asset and Frame Settings, then the Volumetric Clouds override (64 steps, bottom 1200 m, thickness
2000 m, density 0.4); Cloud Layer is the flat kind.

## The chain of effects

URP: a Volume with overrides, *and* Post Processing ticked on the camera, off by default. An own effect: Full Screen Pass Renderer Feature. HDRP: the shipped
profile already holds ACES, bloom 0.2, motion blur 0.5, occlusion and automatic exposure, so even the first frame of a project carries effects.

## Bloom

URP: Bloom override, intensity 0 until raised: threshold 0.9 to 1, intensity 0.2 to 0.5, scatter 0.7; for phones Filter Kawase or Dual, Downscale Quarter. HDRP:
threshold 0, on at 0.2 in the shipped profile.

## Tone mapping

URP: Tonemapping override, default None, with HDR on in the URP Asset; Neutral or ACES, in 6.7 also AgX. Brightness: Color Adjustments > Post Exposure (plus is
brighter). HDRP: ACES and automatic exposure in the shipped profile. **Trap** The Exposure override of URP 6.7 (plus is darker) does nothing until Use Exposure
is ticked in Project Settings > Graphics > Pipeline Specific Settings > URP > Lighting, and unlit colours ignore it.

## Colour grading

URP: Color Lookup, contribution 0.5 to 0.8. Without a file: Color Adjustments, White Balance, Split Toning. HDRP: Tonemapping mode External with a log-encoded
table. **Trap** In URP the strip must be as high as the asset's LUT size and as wide as its square (1024 x 32) and *not* marked sRGB, or the override does
nothing and says nothing. **Off and on** contribution 0 and its value.

## Depth of field

URP: Depth Of Field override; Gaussian is fast and blurs only the far side (start = figure + 2 m, end + 15 m), Bokeh blurs both (aperture 5.6, 50 mm). HDRP: the
same override with a manual focus or the physical camera.

## Motion blur

URP: Motion Blur override, Camera Only or Camera And Objects, intensity 0 until raised: 0.2 to 0.4. HDRP: on at 0.5 in the shipped profile. **Off and on**
intensity 0 and its value.

## Lens flare

Component Lens Flare (SRP) with a data asset on the light, also for lights outside the picture; or the Screen Space Lens Flare override, 0.1 to 0.3, which needs
Bloom intensity above 0. **Off and on** intensity 0 and its value.

## Vignette and grain

Overrides Vignette 0.2 to 0.3, Chromatic Aberration 0.05 to 0.15, Film Grain 0.1 to 0.2; all start at 0.

## Dithering

URP and HDRP: Dithering on the camera, off by default. URP also: HDR Precision 64 bits in the URP Asset.

## Anti-aliasing

URP: MSAA in the URP Asset (Disabled in a hand-made one), or FXAA, SMAA, TAA per camera; TAA excludes MSAA, camera stacking and dynamic resolution. Start: 4x
MSAA in Forward, FXAA on phones. HDRP: the same four, per camera.

## Upscaling and sharpening

URP Asset, Render Scale 0.67 to 0.8. 6.3: one filter; 6.7: a list, Upscaler Priority, STP first. MetalFX: macOS 13, iOS 16; DLSS and FSR 2 to 4: Windows, some
from a package of their own. **Trap** STP is skipped *in silence* when Post Processing is off on the camera (the default), or with MSAA, camera stacking or
Allow Dynamic Resolution; it does not run on OpenGL ES.

## In this engine

- With Low Dynamic Range grading URP puts grading and table after the curve. A table made for that does not fit a renderer that grades before it.
- Before you compare frames in HDRP, fix the automatic exposure of the shipped profile, or it changes both frames.

## Sources

Graphics source: Unity Companion License.

**Light**: [Surface Cache GI](https://docs.unity3d.com/6000.7/Documentation/Manual/surface-cache-gi-introduction.html), [probe
volumes](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/probevolumes-use.html), [feature
comparison](https://docs.unity3d.com/6000.7/Documentation/Manual/render-pipelines-feature-comparison.html), [upgrade guide
6.7](https://docs.unity3d.com/6000.7/Documentation/Manual/UpgradeGuideUnity67.html), [shadow resolution in
URP](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/shadow-resolution-urp.html), [URP asset
source](https://raw.githubusercontent.com/Unity-Technologies/Graphics/6000.7/staging/Packages/com.unity.render-pipelines.universal/Runtime/Data/UniversalRenderPipelineAsset.cs),
[SSAO in URP](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/add-ssao-renderer-feature-to-renderer.html), [HDRP
asset](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/HDRP-Asset.html), [HDRP shadow
filters](https://raw.githubusercontent.com/Unity-Technologies/Graphics/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Runtime/Lighting/Shadow/HDShadowAlgorithms.hlsl),
[HDRP contact shadows](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/Override-Contact-Shadows.html), [HDRP default
profile](https://raw.githubusercontent.com/Unity-Technologies/Graphics/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Editor/RenderPipelineResources/DefaultSettingsVolumeProfile.asset).

**Air**: [HDRP fog
source](https://raw.githubusercontent.com/Unity-Technologies/Graphics/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Runtime/Lighting/AtmosphericScattering/Fog.cs),
[HDRP clouds](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/create-realistic-clouds-volumetric-clouds.html), [HDRP
clouds
source](https://raw.githubusercontent.com/Unity-Technologies/Graphics/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Runtime/Lighting/VolumetricClouds/VolumetricClouds.cs).

**Picture**: [post-processing in URP](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/add-post-processing.html), [Full Screen
Pass](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/renderer-features/renderer-feature-full-screen-pass.html),
[bloom](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/post-processing-bloom.html), [tone
mapping](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/post-processing-tonemapping.html), [exposure
override](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/exposure-volume-override-reference.html), [Color Lookup
source](https://raw.githubusercontent.com/Unity-Technologies/Graphics/6000.7/staging/Packages/com.unity.render-pipelines.universal/Runtime/Overrides/ColorLookup.cs),
[HDRP tone mapping](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/Post-Processing-Tonemapping.html), [HDRP
state](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.7/manual/Anti-Aliasing.html), [depth of
field](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/depth-of-field-volume-override.html), [motion
blur](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/Post-Processing-Motion-Blur.html), [lens flare
types](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/shared/lens-flare/choose-a-lens-flare-type.html), [screen space lens
flare](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/shared/lens-flare/post-processing-screen-space-lens-flare.html), [camera
settings](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/camera-component-reference.html), [URP
asset](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/universalrp-asset.html),
[anti-aliasing](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/anti-aliasing.html),
[upscaling](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/upscaling/upscaling-introduction.html), [what upscalers
need](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/upscaling/upscaling-requirements.html),
[STP](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/stp/stp-upscaler.html).
