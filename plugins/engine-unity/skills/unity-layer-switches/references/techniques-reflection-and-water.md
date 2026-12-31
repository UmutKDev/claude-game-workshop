# Unity: reflections, glass and water

Read at Unity 6.7 LTS (6000.7), with a look at 6.3 LTS where a line says so, in manuals and package sources. Nothing here was run: confirm each name in the
installed version before you rely on it. The formula for waves stands in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is
installed.

## Environment map

URP: `RenderSettings.skybox` with a material of the panoramic skybox shader, and `RenderSettings.reflectionIntensity` for the mirrored part. After a change at
run time call `DynamicGI.UpdateEnvironment()`. HDRP: on a Volume, Visual Environment > Sky Type = HDRI Sky, plus the HDRI Sky override with the picture.

## Reflection probe

A Reflection Probe of type Baked; Box Size and Box Offset fit the room, Box Projection is on. HDRP has an influence volume and a proxy volume in place of the
box.

**Trap** In URP the reflection swims although the probe has Box Projection on: it must also be on in the URP Asset, as must Probe Blending for soft changes
between probes; both are off there by default. Two probes act on one object in Forward and Deferred; Forward+ and Deferred+ with Probe Atlas Blending have no
such limit.

## Planar reflection

URP has none. Build it with a second camera: its `worldToCameraMatrix` times the mirror matrix, its projection from `CalculateObliqueMatrix(plane)`, which cuts
off what lies below the floor. Draw it at a third of the screen size and without shadows, as BoatAttack does (see Sources), with
`RenderPipeline.SubmitRenderRequest` and `UniversalRenderPipeline.SingleCameraRequest`; `RenderSingleCamera` in older code is obsolete. The floor's shader reads
the picture by screen position. HDRP: the Planar Reflection Probe.

## Screen-space reflection

URP from 6.7 LTS, not on WebGL: on the renderer asset Add Renderer Feature > Screen Space Reflection, then the Volume override of that name; preset Balanced for
laptops (own judgement). HDRP: a Volume override, also in 6.3.

**Trap** Missing in the build only: shader stripping; the feature must sit on a renderer the build uses. See-through things that read the screen, such as water,
are missing in URP unless the mode is OpaquesAndTransparents. URP skips an orthographic camera without a message. **Off and on** the renderer feature, in HDRP
the override.

## Traced reflections

URP: not available. HDRP, for strong graphics cards: the Screen Space Reflection override with Tracing set to ray tracing; Ray Miss chooses what a ray that hits
nothing shows: probes, sky or nothing.

## Glass

URP: Lit with Surface Type Transparent and smoothness 0.95 (own judgement). Bending needs a Shader Graph that reads Scene Color at a shifted screen position,
with Opaque Texture on in the URP Asset. HDRP: a transparent Lit material with a Refraction Model.

**Trap** Smoke, water or another glass vanishes behind it: in URP, Scene Color holds opaque things only (a glass bottle vanishes under water that reads it,
too). In HDRP set the rear object's Rendering Pass to Before Refraction. **Off and on** the shift of Scene Color at 0 and back, in HDRP the Refraction Model.

## Wet street

URP and HDRP: the Shader Graph sample Production Ready Shaders brings the sub-graphs Rain Floor, Puddles, Wet and RainRipples for the ground's Lit graph. The
mirror is SSR in URP from 6.7 and in HDRP; URP 6.3 has only probes. **Costs** The full Rain graph is the most expensive of the sample; take Rain Floor for a
street.

## Water waves

URP: the Shader Graph sample Production Ready Shaders holds WaterLake (ripples) and WaterSimple_FoamMask (three Gerstner waves). HDRP: a Water Surface; Water
must be on in the HDRP Asset and in the Frame Settings, and the Volume needs the Water Rendering override.

Something floats: in HDRP `ProjectPointOnWaterSurface` answers with the height, if Script Interactions is on.

## Water depth and foam

URP: turn on Depth Texture and Opaque Texture in the URP Asset. In the graph, Scene Depth (Eye) minus the water's own depth is the thickness, and Scene Color at
a shifted position is the bent view; the sample WaterSimple_FoamMask holds all of it. HDRP: Refraction Color, Absorption Distance (5 m) and Foam (off by
default) on the Water Surface.

## Caustics

URP 6.7: `Light.cookie` on the sun, with `lightCookieSize` and `lightCookieOffset` on `UniversalAdditionalLightData`; moving the offset moves the net. HDRP: on
by default on the Water Surface. **Trap** In HDRP the net shines in shadow too: `causticsDirectionalShadow` is off by default.

## In this engine

- **URP or HDRP:** planar reflection and the water system exist only in HDRP, which is in maintenance; Unity recommends URP for new projects. That leaves a new
  small game with probes, with SSR from 6.7, and with the water samples.

## Sources

**Unity 6.7** (6000.7; many manual pages moved from docs.unity3d.com to docs.unity.com), reflections:
[feature table of the pipelines](https://docs.unity.com/en-us/engine/6000.7/manual/render-pipelines/choose-a-render-pipeline/feature-comparison),
[RenderSettings](https://docs.unity3d.com/6000.7/Documentation/ScriptReference/RenderSettings.html),
[Reflection Probe](https://docs.unity3d.com/6000.7/Documentation/Manual/class-ReflectionProbe.html),
[probes in URP, source](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/ShaderLibrary/GlobalIllumination.hlsl),
[SSR in URP](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/ssr-introduction.html),
[SSR faults](https://docs.unity3d.com/6000.7/Documentation/Manual/urp/ssr-troubleshooting.html),
[SSR in HDRP](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/reference-screen-space-reflection.md),
[Planar Reflection Probe](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/Planar-Reflection-Probe.md),
[refraction models](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/refraction-models.md),
[surface type, HDRP](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/Surface-Type.md),
[rain samples](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Shader-Graph-Sample-Production-Ready-Weather.md),
[pipeline strategy 2026](https://unity.com/topics/render-pipelines-strategy-for-2026). The mathematics of a URP mirror:
[BoatAttack](https://github.com/Unity-Technologies/BoatAttack) (Unity Companion License; written for Unity 2019 to
2020).

**Unity 6.7, water:**
[water samples for Shader Graph](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Shader-Graph-Sample-Production-Ready-Water.md),
[Scene Depth](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Scene-Depth-Node.md),
[Scene Color](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.shadergraph/Documentation~/Scene-Color-Node.md),
[light cookies in URP](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Runtime/LightCookieManager.cs),
[water in HDRP](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/water-use-the-water-system-in-your-project.md),
[floating things in HDRP](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/float-objects-on-a-water-surface.md),
[caustics in HDRP](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Documentation~/water-caustics-in-the-water-system.md),
[HDRP water defaults](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.high-definition/Runtime/Water/WaterSurface/WaterSurface.cs).
