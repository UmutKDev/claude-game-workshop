# three.js: materials, made textures and the drawn look

Read at r188 (0.188.0), then run in a browser at 0.188.0 on small test scenes (one Mac, Metal). **Run** on a card names what was run: GL is `WebGLRenderer`, GPU
is `WebGPURenderer` with WebGPU, "both" is the two; the rest was only read. `THREE` comes from `three` for `WebGLRenderer`, and from `three/webgpu` with `mix`,
`uv` and other functions from `three/tsl` for `WebGPURenderer`; a card that names neither holds for both. The test bench is `kit/lab.html`.

## Layered noise
CPU: `kit/surface.js`, or `new SimplexNoise({ random })` from `three/addons/math/SimplexNoise.js` (`ImprovedNoise` takes no seed). `WebGPURenderer`, on a
`MeshStandardNodeMaterial`: `colorNode = mix(a, b, mx_fractal_noise_float(positionWorld.mul(0.5), 4, 2, 0.5, 1).mul(0.5).add(0.5).saturate())` (octaves,
lacunarity, diminish, amplitude). `WebGLRenderer` runs nodes only after `renderer.setNodesHandler(new WebGLNodesHandler())`
(`three/addons/tsl/WebGLNodesHandler.js`), without transmission, VSM shadows or storage textures; or write GLSL (see Masks). **Run** both.
```js
import { noise, layers } from './surface.js'            // ran as the stone of the test bench
const field = noise(4)                                  // the seed
const value = layers(field, u, v, 4, 5)                 // u, v 0 to 1; 4 patches across (whole number); 5 octaves
const mask = Math.min(1, Math.max(0, (value - 0.2) / 0.6)) // this field ran from 0.14 to 0.84, hence the clamp
```
**Trap** The library's noise runs from -1 to 1, hence `.mul(0.5).add(0.5)`; the kit gives 0 to 1 already. 4 octaves can add up to 1.875: clamp before `mix`.

## Cellular noise and warping
`WebGPURenderer`: `mx_worley_noise_float_2d(coord, jitter, style)` for flat coordinates (from r186, 9 cells), `mx_worley_noise_float` for space (27 cells);
style 1 gives a value for each cell. `voronoi2d(p, time)` in `three/addons/tsl/math/voronoiNoise.js` returns the squared distance and moves: pass `float(0)`.
Warp: `mx_fractal_noise_float(p.add(mx_fractal_noise_vec3(p, 3).mul(0.5)), 4)`. `WebGLRenderer` has no cell function: write GLSL or bake on the CPU. Warping
with the kit, as the body of `height: (u, v) => { ... }` in `bake()`; it still repeats without a joint. **Run** GPU, the kit GL:
```js
const q = layers(field, u, v, 4, 3) - 0.5, r = layers(field, u + 0.52, v + 0.13, 4, 3) - 0.5
return layers(field, u + q * 0.2, v + r * 0.2, 4, 4)
```

## Masks by height and slope
`WebGPURenderer`: `normalWorldGeometry.y` and `positionWorld.y` in `colorNode` and `roughnessNode`; `normalWorld` already holds the normal map, which tears the
mask. **Run** both. `WebGLRenderer`: one function for mask, wetness, snow, rim light and dissolve. Yours to write: `look`, the uniforms, as `{ uWet: { value: 0
} }`, and three strings of GLSL: `declarations` (`uniform float uWet;`), `surface` and `glow`. `glow` stands after the emissive map, which would erase it.
```js
material.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, look)
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\n' + declarations)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + surface)  // colour, roughness, metalness, normal
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow)     // totalEmissiveRadiance
}
material.customProgramCacheKey = () => 'mask-1' // another key for each variant
```
In `surface`: `float up = transformNormalByInverseViewMatrix(nonPerturbedNormal, viewMatrix).y; float m = smoothstep(0.6, 0.8, up + (n - 0.5) * 0.2);` with `n`
from a noise texture at `vWPos.xz` (values are own judgement). For an `InstancedMesh` the position is `modelMatrix * instanceMatrix * vec4(transformed, 1.0)`.
**Trap** Speckles, or holes in puddles: `normal` already holds the normal map, `nonPerturbedNormal` does not.

## Baking a texture
`new THREE.DataTexture(rgba, n, n)`, then `wrapS = wrapT = RepeatWrapping`, `magFilter = LinearFilter`, `minFilter = LinearMipmapLinearFilter`, `generateMipmaps
= true`, `anisotropy = 8`, `needsUpdate = true`; `colorSpace = SRGBColorSpace` for colour only. `CanvasTexture` has filter and mipmaps already.
`WebGPURenderer`: `convertToTexture(node, 512, 512, { autoUpdate: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, wrapS: RepeatWrapping,
wrapT: RepeatWrapping })`; the node must depend on `uv()`, not on `positionWorld`, and is read with `.sample(uv().mul(8))`; the noise of the library does not
repeat, so joints show. **Run** both. `bake()` of the kit makes colour, normal and roughness from one height, also in a worker:
```js
import { bake, noise, layers } from './surface.js'
const f = noise(4)
const rock = bake({ size: 512, relief: 0.02, height: (u, v) => layers(f, u, v, 8, 5),
  shade: (h, u, v) => [h * 0.6, h * 0.55, h * 0.5, 0.9 - h * 0.3] }) // red, green, blue as on the screen, roughness
const map = new THREE.DataTexture(rock.color, rock.size, rock.size)  // then the settings above; the same for rock.normal and rock.rough
```
**Trap** Hard squares close up, sparkle far away: `DataTexture` starts with `NearestFilter` and no mipmaps, `convertToTexture` without mipmaps too.

## Seams and tile breaking
Joint: `layers()` of the kit repeats by itself (joint 0). With `SimplexNoise`, read `noise4d(R*cos(a), R*sin(a), R*cos(b), R*sin(b))` with a = 2πu, b = 2πv, R =
1; a larger R gives more detail. Repetition: nothing built in; add Quilez's method to the shader: a random offset for each tile, four reads blended. **Run** GL.
**Trap** Dotted lines along the tile borders: take `dFdx` and `dFdy` before the coordinate jumps and sample with `textureGrad`.

## Texture filtering
Textures: `LinearMipmapLinearFilter` and `texture.anisotropy = 8` (default 1). The limit is `renderer.capabilities.getMaxAnisotropy()` on `WebGLRenderer`,
`renderer.getMaxAnisotropy()` on `WebGPURenderer`. Edges in a shader: `smoothstep(t - w, t + w, v)` with `w = fwidth(v)` in place of `step`; `mx_aastep` in TSL.
Octaves: `float w = max(length(dFdx(p)), length(dFdy(p)));` and each octave times `1.0 - smoothstep(0.25, 0.5, w * frequency)`. **Run** GL, `mx_aastep` GPU.

## PBR material channels
`MeshStandardMaterial`. The channels are fixed: occlusion red, roughness green, metalness blue, so one texture serves `aoMap`, `roughnessMap` and
`metalnessMap`. Colour textures get `SRGBColorSpace`, the others keep `NoColorSpace`. `metalness` 0 or 1, `roughness` 0.3 to 0.9. `MeshPhysicalMaterial` adds
`ior`, `specularIntensity` and `diffuseRoughness` (chalk, clay). Coat, sheen, transmission, iridescence and anisotropy are read from glTF. **Trap** Old scenes
look too bright in r188: `AmbientLight` and `HemisphereLight` now give reflections too, so lower them beside an environment map. r188 also weakens AO on bright
and metallic surfaces. A closed room shines: the test bench set `scene.environmentIntensity` to 0.3. **Run** both.

## Clearcoat
`MeshPhysicalMaterial` with `clearcoat: 1`, `clearcoatRoughness: 0.03`, `metalness: 1`, `roughness: 0.5` (the r188 car example). The vases of `kit/lab.js` ran
with `roughness` 0.32, `clearcoat` 1, `clearcoatRoughness` 0.08; a rougher base sets the two highlights further apart. Flakes: `normalMap = new
CanvasTexture(new FlakesTexture())` from `three/addons/textures/FlakesTexture.js`, repeated 10 x 6, `normalScale` 0.15. `clearcoatNormalMap` bends only the
coat. **Trap** `FlakesTexture` uses `Math.random`, so its pattern differs on each load. **Run** both, flakes GL.

## Sheen
`MeshPhysicalMaterial` with `sheen: 1`, `sheenRoughness: 0.5`, `sheenColor` a lighter tone of the cloth (own judgement). `sheenRoughnessMap` reads alpha.
**Trap** `sheen` is 1 and nothing happens: `sheenColor` is black by default and multiplies the effect. **Run** both.

## Anisotropy
`MeshPhysicalMaterial` with `anisotropy: 0.8`, `metalness: 1`, `roughness: 0.35` (own judgement), `anisotropyRotation` in radians, `anisotropyMap` (direction in
red and green, strength in blue). Without tangents the direction comes from the UVs, so a mesh without UVs cannot work. **Trap** `texture.anisotropy` is
something else: sharp textures at a flat angle (Texture filtering). **Run** both, without the map.

## Iridescence
`MeshPhysicalMaterial` with `iridescence: 1`, `iridescenceIOR: 1.3`, `iridescenceThicknessMinimum` 100 and `iridescenceThicknessMaximum` 400 in nanometres
(defaults). Without `iridescenceThicknessMap` (green) the maximum holds everywhere. `metalness` 1 or `transmission` 1 shows it best (own judgement).
`iridescenceThicknessRange` is deprecated since r187. **Run** both.

## Transmission
`MeshPhysicalMaterial` with `transmission: 1`, `roughness: 0`, `ior: 1.5`, `thickness` in the mesh's units (ball: diameter), `attenuationColor`,
`attenuationDistance`, `dispersion`; `opacity` stays 1. `WebGLRenderer.transmissionResolutionScale` 0.5 on laptops (own judgement). Not through
`WebGLNodesHandler`. `WebGPURenderer` has a cheaper look: `backdropNode = viewportSharedTexture(screenUV.add(normalView.xy.mul(0.1))).rgb`. **Costs**
`WebGLRenderer` draws all opaque things a second time as soon as one such object is visible (one small ball: 21 draw calls, not 10); `WebGPURenderer` copies the
picture instead. **Trap** Both read opaque things only: no other glass, transparent outline or particles. If two overlap, only the rear one may be transmissive.
**Run** both.

## Subsurface scattering
`WebGPURenderer`: `MeshSSSNodeMaterial` from `three/webgpu` (experimental), dead until `thicknessColorNode` is set (times the mask of what is thin); the example
uses distortion 0.1, ambient 0.4, attenuation 0.8, power 2, scale 16. Under a `DirectionalLight` of 3 that burned out white: start with a scale of 2.
`WebGLRenderer`: `SubsurfaceScatteringShader` is gone since r188; use these lines in `glow`. `uL` is the direction to the light in view space, set each frame;
`thin` is 1 where the thing is thin, from a mask. They know no shadow, so keep them weak. **Run** both.
```glsl
vec3 h = normalize(uL + normal * 0.1); totalEmissiveRadiance += uSss * uLightColor * pow(saturate(dot(normalize(vViewPosition), -h)), 2.0) * thin;
```

## Emissive
`emissive` (black by default), `emissiveMap`, `emissiveIntensity` 2 to 5 (own judgement), and a small `PointLight` of the same colour beside it. Values above 1
reach the bloom only in a half-float target, which `EffectComposer` makes. **Run** GL.

## Wetness
`WebGLRenderer`: these lines in `surface`, `uWet` 0 to 1 over about a minute (Lagarde's formula). `puddle` is noise at `vWPos.xz`. `WebGPURenderer`: the same
with one shared `uniform()`, from `materialColor` in `colorNode`, `materialRoughness` in `roughnessNode`, and in `normalNode` a `mix` of
`normalMap(texture(tex))` and `normalViewGeometry`. **Run** both.
```glsl
float f = mix(1.0, 0.2, (1.0 - metalnessFactor) * saturate((roughnessFactor - 0.5) / 0.4)); // 0.4 to 0.6 for 0.2: lighter asphalt
diffuseColor.rgb *= mix(1.0, f, uWet); roughnessFactor *= mix(1.0, f, 0.5 * uWet);
float level = transformNormalByInverseViewMatrix(nonPerturbedNormal, viewMatrix).y;
float p = uWet * smoothstep(0.55, 0.65, puddle) * step(0.9, level);
roughnessFactor = mix(roughnessFactor, 0.05, p); normal = normalize(mix(normal, nonPerturbedNormal, p));
```

## Snow or moss cover
`WebGLRenderer`: these lines in `surface`, with `n` and `up` as in Masks by height and slope; `uEdge` 1.2 is none, 0.3 is thick; `uSnow` is `new
THREE.Color(0xe0e6f0)` (own judgement). `WebGPURenderer`: `mix` in `colorNode` and `roughnessNode` by `normalWorldGeometry.y`. **Run** both, with things upside
down GL. Beside the slope mask, rename one `m`.
```glsl
float m = smoothstep(uEdge, uEdge + 0.1, up + (n - 0.5) * 0.4);
diffuseColor.rgb = mix(diffuseColor.rgb, uSnow, m); roughnessFactor = mix(roughnessFactor, 0.8, m); metalnessFactor *= 1.0 - m;
```

## Toon shading
`ramp = new DataTexture(new Uint8Array([90, 170, 255]), 3, 1, RedFormat)`, `ramp.needsUpdate = true`, `new MeshToonMaterial({ color, gradientMap: ramp })`. It
is read at 0.5 + 0.5 * N.L, red only, so coloured shade needs a tinted `HemisphereLight`. It has no roughness, metalness, coat or environment map. **Trap** A
ramp from a canvas is smoothed: set `NearestFilter`, which `DataTexture` has. Far side all black: turn off its `receiveShadow` (not run). **Run** both.

## Outline
Hull, `WebGLRenderer`: `effect = new OutlineEffect(renderer, { defaultThickness: 0.003 })` from `three/addons/effects/OutlineEffect.js` (1.6 pixels at 1080
lines), `effect.autoClear = true`, then `effect.render(scene, camera)`; for one material `userData.outlineParameters = { thickness, color: [0, 0, 0], alpha,
visible }`. Hull, `WebGPURenderer`: `toonOutlinePass(scene, camera, color, thickness)` as `outputNode` of a `RenderPipeline`, for toon materials only. Screen,
one thing: `OutlinePass(size, scene, camera, [mesh])` between `RenderPass` and `OutputPass`, `edgeStrength` 3, `edgeThickness` 1; on WebGPU `outline()` from
`three/addons/tsl/display/OutlineNode.js`. Everything: `RenderPixelatedPass(1, scene, camera)` in place of `RenderPass`: `depthEdgeStrength` 0.4 draws dark
lines, `normalEdgeStrength` 0.3 bright ones, so for ink on folds write a pass after its pattern; on WebGPU `sobel()` gives white lines on black:
`p.rgb.mul(sobel(p.getTextureNode()).r.saturate().oneMinus())` with `p = pass(scene, camera)`. **Trap** Moving things leave a trail behind `OutlineEffect` in an
`EffectComposer`: in r180 to r188 its `autoClear` is never set. Set it, or use a colour as `scene.background`; on the canvas itself the browser clears. It
copies skinning, morphs and `displacementMap`, but no vertex change from `onBeforeCompile`, and instances get their line on one side only, so take screen lines
for `InstancedMesh`. With `EffectComposer` it needs its own small pass that calls `effect.render`. `RenderPixelatedPass` compares raw depth and loses distant
edges; a strength of 0 in its options becomes the default, so set the property afterwards. `OutlinePass` pulses by the clock: keep `pulsePeriod` at 0 for equal
frames. **Off and on** `effect.enabled` or `pass.enabled`. Far away `OutlineEffect` keeps its width. **Run**, without `pulsePeriod`, skinning, morphs.

## Rim light
`WebGLRenderer`, in `glow`: `totalEmissiveRadiance += uRim * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);`. `WebGPURenderer`: `emissiveNode
= materialEmissive.add(color(0x88aaff).mul(normalView.dot(positionViewDirection).saturate().oneMinus().pow(3)))`. Strength 0.5 to 1 (own judgement). **Trap** An
`emissiveNode` without `materialEmissive` throws the material's own glow away. **Run** both.

## Matcap
`new MeshMatcapMaterial({ matcap: tex })`, `tex.colorSpace = SRGBColorSpace`, 256 x 256 (own judgement); a canvas with gradients will do. It ignores lights and
receives no shadow, but casts one. `matcapUV` in TSL for a mix with a lit colour. **Run** both.

## Dissolve
`WebGLRenderer`: `alphaMap` = noise (green is read), raise `alphaTest` from 0.001 to 1.01; the shadow follows. Edge, in `glow` inside `#ifdef USE_ALPHATEST`:
`totalEmissiveRadiance += uEdge * (1.0 - smoothstep(0.0, 0.06, diffuseColor.a - alphaTest));`. `WebGPURenderer`: `maskNode = noise.greaterThan(progress)` cuts
the shadow too; `maskShadowNode` only for a different shadow. **Trap** `layers()` of the kit stays between about 0.2 and 0.8: use `0.07 + 0.93 * (value - 0.2) /
0.6`, clamped to 0.07 and 1. `alphaToCoverage` cuts the shadow at a fixed 0.5 and lets the web page shine through as pale specks; `kit/fur.js` cures them with a
`CustomBlending`. A hitch at the start: crossing `alphaTest` 0 builds a new shader, so do it once before play. **Run** both, without `maskShadowNode`.

## Gradient map
Ramp: `CanvasTexture`, 256 x 1, `generateMipmaps = false`, `SRGBColorSpace` on a material. `WebGLRenderer`, after `#include <map_fragment>`: `float l =
dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = texture2D(uRamp, vec2(l, 0.5)).rgb;`. `WebGPURenderer`: `colorNode = texture(ramp,
vec2(luminance(texture(map).rgb), 0.5))`. Whole picture: a `ShaderPass` after `OutputPass` (`EffectComposer` only) with the ramp at `NoColorSpace`, or
`LUTPass`. **Trap** Too dark there: the picture is already encoded for the screen, and a ramp marked `SRGBColorSpace` is decoded once more. **Run** both.

## In this engine
- A second `onBeforeCompile` on the same material overwrites the first, so masks, wetness, snow, rim light and dissolve share the one above.
  `createMirrorFloor()` of the kit assigns it too: for a wet mirror floor keep its function, call it inside your own, and set a `customProgramCacheKey`. It
  reads `roughnessFactor`, so puddles mirror more. **Run** GL.

## Sources
[three.js at r188](https://github.com/mrdoob/three.js/tree/r188) and its [migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide). Materials,
textures, passes and effects lie in files of their own name under `src/materials/`, `src/textures/`, `src/nodes/` and `examples/jsm/`. Read beside them:
- `src/materials/nodes/NodeMaterial.js`; `src/nodes/`: `materialx/MaterialXNodes.js` and `MaterialXNoise.js` (noise), `utils/RTTNode.js` (baking),
  `utils/MatcapUV.js`, `accessors/Normal.js`, `functions/PhysicalLightingModel.js`, `display/ToonOutlinePassNode.js`, `display/ColorAdjustment.js`
- `src/renderers/`: `WebGLRenderer.js`, `webgl/WebGLBackground.js`, `webgl/WebGLShadowMap.js`, `common/Renderer.js`, `shaders/ShaderLib/meshphysical.glsl.js`,
  `shaders/ShaderChunk/`: `normal_fragment_begin`, `emissivemap_fragment`, `gradientmap_pars_fragment`, `alphatest_fragment`, `map_fragment`
- `examples/webgl_*.html`: `materials_modified`, `materials_car`, `materials_physical_clearcoat`, `materials_physical_transmission`, `materials_toon`,
  `postprocessing_outline`; `examples/webgpu_*.html`: `tsl_procedural_terrain`, `procedural_texture`, `materials_sss`, `materials_toon`
- [webgl-noise](https://github.com/stegu/webgl-noise) (MIT-style, its notice must stay in the shader): simplex, Perlin and cellular noise in GLSL
- [THREE-CustomShaderMaterial](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial) (MIT): shader code without patching; older than r188, not tried
