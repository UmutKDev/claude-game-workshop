# three.js: light, air and the finished picture

Read at three.js 0.188.0 (r188). **Run** ends a card whose code and settings were run in a browser at 0.188.0, off and on; costs, and what follows "not", were
only read. `THREE` comes from `three` for `WebGLRenderer`, from `three/webgpu` for `WebGPURenderer`, functions from `three/tsl`. The "bench" is `kit/lab.js`
(headless Chromium, Apple M5 Max, 1280x720).

Passes come from `three/addons/postprocessing/<Name>.js`, shaders from `three/addons/shaders/<Name>.js`, loaders from `three/addons/loaders/<Name>.js`. WebGPU
nodes lie in `three/addons/tsl/display/`, as `<Name>Node.js`: SSGI, GTAO (`ao`), SSAO, SSS, Godrays, BilateralBlur, Bloom, Lut3D, DepthOfField (`dof`),
Lensflare, ChromaticAberration, Film, RGBShift, TRAA, TAAU, FSR1, Sharpen; without the ending Node: `MotionBlur.js`, `radialBlur.js`, `depthAwareBlend.js`.
Names like `webgl_shadow_contact` are pages in the r188 repository, `examples/<name>.html`. Name a package that the project lacks to the user as a suggestion.

## Global illumination
WebGL: `new LightProbeGridWebGL(width, height, depth, nx, ny, nz)` from `three/addons/lighting/LightProbeGridWebGL.js`, `probes.position` in the middle of the
room, `scene.add(probes)`, once `probes.bake(renderer, scene, { cubemapSize: 16, near: 0.05, far: 30, bounces: 2 })`; a probe for each metre, one box per room
that reaches into the walls (what lies outside gets no light; more in `kit.md`). Both renderers: a Blender Cycles bake (Diffuse without Color, linear .exr) as `material.lightMap` with `lightMap.channel = 1` and
`lightMapIntensity = Math.PI`. WebGPU: `LightProbeGrid` from `LightProbeGrid.js` beside it (`await renderer.init()` first), `ssgi()` with `traa()` and without
MSAA, or `vxgi()` from `three/addons/lighting/vxgi/VXGINode.js` for moving lights, still scene, real WebGPU backend only; see `webgpu_postprocessing_ssgi`,
`webgpu_vxgi`. Gone in r188: `ProgressiveLightMap` for WebGL and lighting through `LightProbe`. **Trap** Light map and probes are *added* to hemisphere, ambient
and environment light: lower those (bench: hemisphere 0.5 to 0.05). **Off and on** `probes.visible` or `lightMapIntensity`. **Run**, not the bake.

## Bounce light
Both renderers: `new THREE.HemisphereLight(0x9ec5ff, 0x6b5a45, 0.6)` and a second `DirectionalLight` from the side opposite the sun, `castShadow` off, in the
colour of the ground. In place of the hemisphere: `scene.environment` from `PMREMGenerator.fromScene(sky).texture` with `scene.environmentIntensity`, 0.3 in the
closed room of the bench. Not both at full strength: since r188 ambient and hemisphere light also reflect on standard materials. Start: sun 3, hemisphere 0.6 to
1, opposite light 0.3 to 0.6 (own judgement). **Off and on** `light.visible`. **Run**.

## Soft shadows
WebGL, `renderer.shadowMap.type`: `PCFShadowMap` (default, 5 samples, widened by `light.shadow.radius`), `VSMShadowMap` (a real blur; leaks where two shadows
overlap, no point lights, every receiver also casts), `BasicShadowMap` (hard). `PCFSoftShadowMap` only warns and gives PCF. None hardens at the contact; the old
PCSS example is gone, and its patch does not fit the new shadow shader (inference). WebGPU: an own filter in `light.shadow.filterNode`. Start: `mapSize` 2048
over 40 m, `radius` 1.5 to 3, `normalBias` 0.02 to 0.04, `bias` 0 (own calculation); VSM: `mapSize` 512, `radius` 4, `blurSamples` 8, `bias` -0.0005. **Trap**
With PCF a wide `radius` shows as grain fixed to the screen: stay at 3 or below, or take VSM (the bench used 5, on shadow pixels of 0.6 cm). An own pass that
reads the map as `sampler2DShadow`, as `kit/air.js` does, needs `PCFShadowMap`: with the VSM or the Basic map the whole picture is black. **Off and on**
`light.shadow.intensity` 0 and 1; for the softness `radius` 1 and 3. **Run**, not `filterNode`.

## Cascaded shadows
WebGL: `sun = new SunLight(0xfff2e3, 3); sun.position.set(1, 1, 1); sun.castShadow = true; sun.shadow.camera.far = 60; sun.shadow.normalBias = 0.05;
scene.add(sun)` from `three/addons/lights/SunLight.js`: two cascades of 1024; `position` is a direction, no target. For more: `new CSM({ camera, parent: scene,
cascades: 4, maxFar, shadowMapSize: 1024, lightDirection })` from `three/addons/csm/CSM.js`, `setupMaterial(m)` for each lit material, `update()` each frame,
`updateFrustums()` after camera changes. WebGPU: `SunLight.registerNode(SunLightNode)` first (`SunLightNode.js`), or, from `three/addons/csm/CSMShadowNode.js`,
`light.shadow.shadowNode = new CSMShadowNode(light, { cascades: 4, maxFar, mode })`. **Trap** Coarse shadows with `SunLight`: at `far` 500, the default, a
shadow pixel is 27 cm wide, at 60 3.4 cm in the first 16 m (calculated). With `CSM` a material without `setupMaterial()` is too bright. `CSMShadowNode` sets the
light 200 m back: leave `light.shadow.camera.far` at 500, at 60 no shadow falls. **Off and on** `far` 500 and 60. **Run**.

## Contact shadows
WebGL has stand-ins: the painted patch under "Contact patches" in the SKILL.md of this skill; the example `webgl_shadow_contact` (a camera under the floor, 512
pixels, height 0.3 m, blur 3.5); or `material.shadowSide = THREE.FrontSide` with `bias` 0 and a `normalBias` of one shadow pixel, without which stripes cover
the lit sides. WebGPU, one directional light: `const s = sss(prePassDepth, camera, sun); s.maxDistance.value = 0.2; s.thickness.value = 0.1`, where
`prePassDepth` is the depth of a pass drawn before the scene, then `scenePass.contextNode = builtinShadowContext(s.getTextureNode().sample(screenUV).r, sun)`.
At the default `thickness` of 0.01 only specks appear. **Run**, not `webgl_shadow_contact`; `sss()` was grainy.

## Ambient occlusion
WebGL, cheapest: a baked `material.aoMap` with `aoMap.channel = 1`, `aoMapIntensity` at most 1. No screen-space pass since r188. Package: `new N8AOPass(scene,
camera, w, h)` of `n8ao` in place of `RenderPass`, with `configuration.gammaCorrection = false`, `aoRadius` 0.5, `distanceFalloff` 1, `intensity` 2 for a scene
of 10 m, `samples` 0 on the target and `SMAAPass` behind it, as MSAA does not work. It also imports `postprocessing` and `three/examples/jsm/`: without the
first, or with an import map for `three/addons/` only, it fails. WebGPU: `ao(depth, normal, camera)` with `traa()`, or `ssao()` with MSAA, into
`scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r)`. **Trap** Hardly visible: since r188 pale and metallic surfaces darken
less; raise `scale` of `ao()` or `intensity` of `ssao()`, or bake darker. `n8ao` darkens lamps and sunlit floor. **Off and on** `aoMapIntensity`; `n8ao` by
`configuration.intensity` 0, not `enabled`: it also draws the scene (inference). `setDisplayMode('AO')` shows it alone. **Run**, not `n8ao`.

## Volumetric light
WebGL, real volume: `AirPass` in `kit/air.js`, see below; or `GodraysPass` of `three-good-godrays` in the composer of the package `postprocessing`, for a point
or directional light, as in the example `webgl_postprocessing_godrays` (npm reports a peer conflict: its range ends below 0.188). Screen blur:
`GodRaysEffect(camera, sunMesh)` of `postprocessing`, the mesh `transparent` with `depthWrite: false`; three's own `GodRaysShader` is gone since r183. Cone:
open `ConeGeometry`, additive, `depthWrite: false`, alpha fading to rim and end, strength 0.1 to 0.25 (own recipe), switched by `visible`. WebGPU:
`godrays(depth, camera, light)`, then `bilateralBlur()` and `depthAwareBlend()`; no spot lights, for those `VolumeNodeMaterial` on a box as in
`webgpu_volume_lighting`, which in turn ignores directional light.
```js
const air = new AirPass(camera, sun, { density: 0.07, height: 5, forward: 0.45, fogColor: 0x20262e, steps: 40, far: 13 })
composer.addPass(air) // right behind the RenderPass; the composer with its depthTexture stands under "The chain of effects"
air.material.uniforms.shafts.value = 0 // fog without beams; air.enabled = false switches both off
```
Bench values for a dark room; `far` is its size. Black picture: see Soft shadows. **Run**, not the packages and `VolumeNodeMaterial`.

## Atmospheric fog
`scene.fog = new THREE.FogExp2(color, 1.978 / V)`, V in metres, leaves 2 % of a thing V metres away. WebGL has no height fog: with a chain take `AirPass` with
`shafts: 0`, `height` and `ground` (it adds no air beyond `far` and still needs the shadow map of its light), without one the shader below. WebGPU:
`scene.fogNode = fog(color(0x8fa3b8), exponentialHeightFogFactor(density, height))`, examples `webgpu_fog_height`, `webgpu_custom_fog_scattering`.
```glsl
// Own code, run in a browser at 0.188.0. fog_vertex: vFogRay = transpose(mat3(viewMatrix)) * mvPosition.xyz; fog_fragment:
float d = length(vFogRay), x = clamp(K * vFogRay.y, -60., 60.); // K 0.2 and D 0.02 per metre, H0 the ground, SUNDIR to the sun
float t = D * exp(-K * (cameraPosition.y - H0)) * d * (abs(x) > 1e-3 ? (1. - exp(-x)) / x : 1. - .5 * x);
vec3 haze = mix(fogColor, SUN, pow(max(dot(vFogRay / d, SUNDIR), 0.), 8.)); // SUN is the colour on the side of the sun
gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, 1. - exp(-t));
```
Change `THREE.ShaderChunk` before the first render: each piece inside `#ifdef USE_FOG`, the fragment part in braces of its own, `varying vec3 vFogRay` in both
`fog_pars` chunks, the uniform `fogColor` kept, and `K`, `D`, `H0`, `SUN` and `SUNDIR` as `const`: with `#define D` the shader does not compile, as the light
code of three.js has a variable `D`. three.js converts `fogColor` but not `SUN`: write that in sRGB numbers without a chain, linear with it. **Trap** A strip at
the horizon: one fog colour differs with and without a chain. Glow sprites: `material.fog = false`. **Off and on** `scene.fog = null`. **Run**.

## Clouds
Flat and cheap: WebGL `Sky` (`three/addons/objects/Sky.js`) with the uniforms `cloudCoverage` 0.4, `cloudDensity` 0.4, `cloudElevation` 0.5; advance
`sky.material.uniforms.time.value` or they stand still. WebGPU: `SkyMesh.js`, with nodes on the object (`sky.cloudCoverage.value`); they move alone. One cloud
in a box: example `webgl_volume_cloud`, 100 steps, lower first. A whole sky, WebGL: `@takram/three-clouds` 0.7.6 with `postprocessing` (its readme is silent on
r188). `CloudsEffect` needs `AerialPerspectiveEffect` of `@takram/three-atmosphere` and five noise and weather textures; wiring as in `webgl_loader_3dtiles`.
**Trap** The box turns pale in a chain: remove its own `linearToSRGB`. **Off and on** `cloudCoverage` 0 and 0.4. **Run**, not box and package.

## The chain of effects
WebGL, way 1: `new THREE.WebGLRenderer({ antialias: true, outputBufferType: THREE.HalfFloatType })`, then `renderer.setEffects([bloom, grade])` and plain
`renderer.render()`. The scene gets 4x MSAA; tone curve and sRGB come after the last effect, so no `OutputPass`, and nothing can stand behind the curve: no
`LUTPass`, `FXAAPass`, dither or grain. An effect with `needsDepthTexture = true` gets the depth through its `setDepthTexture(texture)`. Way 2: `EffectComposer`
as below, for everything that must follow the curve, with `composer.render()` in the loop. WebGPU uses neither: `new THREE.RenderPipeline(renderer)`,
`outputNode`, `render()`; with `outputColorTransform = false` and `renderOutput()` an effect can follow the curve.
```js
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) // for AirPass
const composer = new EffectComposer(renderer, target)
composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight)
// RenderPass, AirPass, BokehPass, UnrealBloomPass, SMAAPass, OutputPass, LUTPass, FXAAPass, own last pass; one smoothing is enough
```
**Trap** `antialias: true` smooths only the canvas, hence `samples: 4` on the target. A target made at full pixel size is multiplied by the pixel ratio again,
hence 1x1. The `depthTexture` reaches only the pass right behind `RenderPass`; later passes get a target with empty depth. **Off and on** `pass.enabled`. Fog,
plain or sRGB backgrounds, `toneMapped = false` and all see-through and additive things look different with an empty chain and without one. **Run**.

## Bloom
WebGL: `new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.4, 1.0)` (size, strength, radius, threshold), before `OutputPass` or in
`setEffects`; it draws 13 quads, most at half size or less. The threshold reads brightness in linear light: at 1.0 only things with `emissiveIntensity` above 1
pass (start at 2 to 5), and pure blue needs about 12 to pass 0.85. Strength 0.2 to 0.4 when only small lamps pass, 0.05 to 0.1 when large areas do (own
calculation); the test bench uses 0.06, 0.6, 1.2 with a bulb of 14. Only chosen things: example `webgl_postprocessing_unreal_bloom_selective`. WebGPU:
`scenePassColor.add(bloom(scenePassColor, strength, radius, threshold))`, about three times weaker at the same strength. **Trap** A large bright area gains up
to 8.8 times strength of its own light, so the often copied 1.5 means 13 times. **Off and on** `bloom.enabled`. **Run**, not the selective one.

## Tone mapping
`renderer.toneMapping = THREE.AgXToneMapping`, `toneMappingExposure` 1; the default is none, and then exposure does nothing. White 1.0 ends at 255 without a
curve, 240 Neutral, 226 ACES, 202 AgX. AgX for coloured lamps and night, `NeutralToneMapping` to keep product colours, `ACESFilmicToneMapping` for a hard film
look. Only WebGL on the plain 8-bit canvas leaves fog, plain background and `toneMapped = false` out; WebGPU, `OutputPass` and `outputBufferType: HalfFloatType`
map the whole picture. No automatic exposure. **Trap** Applied twice: `gammaCorrection` of `n8ao` left on before `OutputPass`, or `renderer.toneMapping` plus a
tone effect of another package. **Off and on** `THREE.NoToneMapping` against the curve. **Run**; the numbers are measured.

## Colour grading
WebGL, `EffectComposer` only: `const lut = new LUTPass({ intensity: 0.8 }); new LUTCubeLoader().load('look.cube', (r) => { lut.lut = r.texture3D })`, added
*after* `OutputPass`. With `setEffects` use `HueSaturationShader`; `BrightnessContrastShader` turns dark blue black there at a `contrast` of 0.05. WebGPU:
`lut3D(renderOutput(scenePass), texture3D(r.texture3D), size, uniform(1))` with `outputColorTransform = false`. **Off and on** `lut.enabled`. **Run**.

## Depth of field
WebGL: `new BokehPass(scene, camera, { focus: 8, aperture: 0.002, maxblur: 0.008 })` before bloom; `pass.uniforms.focus.value` in metres along the view. Blur =
(depth - focus) x aperture, capped at `maxblur`, a share of the picture width; its default is 1, so always set 0.005 to 0.01, and `aperture` to `maxblur`
divided by the metres behind the focus where the blur is full. Softer: `DepthOfFieldEffect` of the package `postprocessing`. Tilt shift:
`HorizontalTiltShiftShader`, `VerticalTiltShiftShader`. WebGPU: `dof(color, scenePass.getViewZNode(), focusDistance, focalLength, bokehScale)`. **Costs**
`BokehPass` reads 41 samples and draws the scene *and all shadow maps* a second time; a shadowed point light means six shadow faces once more, so the dearest
part of the frame doubles. **Trap** That second drawing uses one material for all, so cut-out leaves, own vertex movement and sprites blur wrongly. Glowing rim
round the sharp figure: lower `maxblur`. **Off and on** `pass.enabled`. **Run**, not the package and tilt shift.

## Motion blur
WebGL has none. For speed an own `ShaderPass` that averages 8 to 12 samples along `(vUv - 0.5) * strength * distance to the centre`, strength 0.1 to 0.2 at top
speed and 0 at rest (own recipe; 0.05 hardly shows, 0.4 breaks into lines). `AfterimagePass` leaves ghost trails; its `damp` counts per frame: `pass.damp =
Math.pow(0.8, 60 * dt)`. WebGPU: `scenePass.setMRT(mrt({ output, velocity }))`, then `motionBlur(scenePass.getTextureNode(),
scenePass.getTextureNode('velocity').mul(amount))`; `radialBlur()` is for beams of light, it doubles the brightness. **Off and on** `pass.enabled`. **Run**.

## Lens flare
WebGL: `const flare = new Lensflare(); flare.addElement(new LensflareElement(tex, 700, 0, light.color)); light.add(flare)` from
`three/addons/objects/Lensflare.js` (texture, size in pixels, place on the line through the centre); 2 to 4 more of 60 to 120 px at 0.6 to 1. It fades behind
things by copying 16 x 16 pixels of the picture; from a target with samples that fails: a small wrong square and no flare. Use one without, or an own additive
sprite. The mesh of a lamp round the flare also hides it. WebGPU: `LensflareMesh`, or `lensflare()` on the bloom. **Off and on** `flare.visible`. **Run**.

## Vignette and grain
WebGL: one own `ShaderPass` after `OutputPass`, see below, in place of three ready ones with faults. `VignetteShader` mixes towards grey, and `darkness` 0.5
lifts a tone of 25 in the corner to 75 after `OutputPass`, to 136 before it: keep it at 1 and set the strength by `offset` 0.6 to 0.8; `RGBShiftShader` also
shifts the centre; `FilmPass` brightens by about 30 % at its default 0.5 and by 6 % at 0.1. WebGPU: `film()`, `rgbShift()`, `chromaticAberration(color, 1,
vec2(0.5), 1.1)`: without the centre it fails and the picture is black. **Run**.
```glsl
// Run in a browser at 0.188.0. vignette 0.2 to 0.3, fringe 0.01 to 0.02, grain 0.01 to 0.03; 1/255 is the dither; to write: h(), hash of a vec2, 0 to 1
vec2 d = vUv - .5, o = d * dot(d, d) * fringe;
vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
c *= 1. - vignette * 2. * dot(d, d); vec2 p = gl_FragCoord.xy + fract(time) * 61.;
c += (h(p) + h(p + 17.) - 1.) * (grain + 1. / 255.);
```

## Dithering
WebGL without a chain: `material.dithering = true`. In a chain *not*: there it lands in linear light and dark places crawl. Add it in the very last
`ShaderPass`, with `h()` and `p` as above: `c += (h(p) + h(p + 17.) - 1.) / 255.`. WebGPU, since r188: `renderer.dithering = true`. **Run**.

## Anti-aliasing
WebGL without a chain, or with `setEffects`: `antialias: true` when the renderer is made. With `EffectComposer`: `samples: 4` on its target (2 on a phone), or
`new SMAAPass()` *before* `OutputPass`, or `new FXAAPass()` *after* it, as it needs sRGB. `TAARenderPass` is gone; `SSAARenderPass` is for stills. WebGPU:
`traa(beauty, depth, velocity, camera)` with MSAA off. **Trap** Cut-out leaves flicker with MSAA: `material.alphaToCoverage = true`. Pale specks after that: it
writes an alpha below 1, and the web page shines through. Cure: `CustomBlending` with `blendSrc` One, `blendDst` Zero, `blendSrcAlpha` Zero and `blendDstAlpha`
One, as in `kit/fur.js`. **Off and on** `samples` 0 and 4 (a new target each) or `pass.enabled`. **Run**, not `SSAARenderPass`.

## Upscaling and sharpening
WebGL has none: `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`, 1 to 1.25 on phones, in steps of 0.25 (own judgement), and `composer.setPixelRatio()`
too. Sharpen after `OutputPass`: `c + (c - mean of 4 neighbours) * 0.2` to 0.4. WebGPU: `scenePass.setResolutionScale(0.67)`, then `taau(color, depth, velocity,
camera)` with `sharpen()` (0 strongest, 2 weakest), or `fsr1(scenePass)`. **Run**, not the pixel ratio.

## In this engine
- `AirPass` lies in linear light before bloom and the tone curve. It is written for `EffectComposer`, not for `setEffects`, and needs a plain `DirectionalLight`
  with `castShadow` on: `SunLight` with its two cascades and no target does not fit, and behind `n8ao` there is no depth for it (both inference).
- Not mixable: the `EffectComposer` of the package `postprocessing` and the one of three.js. The package allows three from 0.168 to below 0.189.

## Sources
[three.js r188](https://github.com/mrdoob/three.js/tree/r188) (MIT): most files and example pages named above, in `src/` besides them the files of
`renderers/webgl/` for shadow map, materials, output and background, and the chunks for shadow, `aoMap`, fog, tone mapping and dithering; the examples
`webgl_lightprobes`, `webgl_shadowmap_vsm`, `webgpu_shadowmap_csm`, `webgpu_postprocessing_godrays`, `webgl_postprocessing_effects`,
`webgpu_postprocessing_3dlut`, `webgpu_postprocessing_motion_blur`, `webgl_postprocessing_fxaa`.
[Migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide), [light map strength](https://github.com/mrdoob/three.js/issues/21912),
[setEffects](https://github.com/mrdoob/three.js/pull/34858), [examples still being moved to it](https://github.com/mrdoob/three.js/issues/33392). Packages:
[n8ao](https://github.com/N8python/n8ao) (CC0-1.0), [its file](https://cdn.jsdelivr.net/npm/n8ao@2.1.2/dist/N8AO.js),
[three-good-godrays](https://github.com/Ameobea/three-good-godrays) (zlib wording in its LICENSE file, silent in npm),
[postprocessing](https://github.com/pmndrs/postprocessing) (Zlib; 6.39.7, `src/effects/`: `GodRaysEffect.js`, `DepthOfFieldEffect.js`),
[@takram/three-clouds](https://github.com/takram-design-engineering/three-geospatial/tree/main/packages/clouds) (MIT).
