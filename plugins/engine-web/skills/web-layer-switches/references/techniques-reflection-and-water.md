# three.js: reflections, glass and water

Read at three.js r188 (0.188.0), in its sources, examples and migration guide. **Run** ends a card whose code and settings were run in a browser at 0.188.0, off
and on, in a small scene (WebGL 2 and real WebGPU); costs, and what follows "not", were only read. With `WebGLRenderer`, `THREE` comes from `three`; with
`WebGPURenderer` it comes from `three/webgpu`, and functions such as `reflector` or `pass` come from `three/tsl`. The "bench" is `kit/lab.html`.

## Environment map
Both renderers. From a file: load it with `HDRLoader` (`three/addons/loaders/HDRLoader.js`), then `hdr.mapping = THREE.EquirectangularReflectionMapping` and
`scene.environment = scene.background = hdr`; blurring is automatic. `environmentIntensity` (default 1) and `environmentRotation` act on the light only,
`backgroundRotation` and `backgroundBlurriness` on the picture only.

Without a file: `baked = new THREE.PMREMGenerator(renderer).fromScene(skyScene)`, then `scene.environment = baked.texture`. In `skyScene` stands a `Sky`
(`three/addons/objects/Sky.js`, WebGL) or a `SkyMesh` (`three/addons/objects/SkyMesh.js`, WebGPU, after `await renderer.init()`), with `showSunDisc` off while
baking. A neutral studio: `fromScene(new RoomEnvironment(), 0.04)`, from `three/addons/environments/RoomEnvironment.js`. When the sun moves, bake again and call
`dispose()` on the old `baked`. `kit/lab.js` bakes a painted sky with `fromScene`.

**Costs** Memory, computed for both renderers: about 50 MB for a 2k background, 200 MB for 4k. **Trap** `scene.environment` ignores a material's
`envMapIntensity`; use `scene.environmentIntensity`, which `kit/lab.js` sets to 0.3 for its closed room. Since r188 `AmbientLight` and `HemisphereLight` add
shine too, so a fill light now reflects on top of the map. **Off and on** `scene.environment = null` and the texture again; `scene.background` stays. **Run**
with a panorama made in code, not `HDRLoader` and `SkyMesh`.

## Reflection probe
Both renderers capture the room with a cube camera, once after loading:

```js
const rt = new THREE.WebGLCubeRenderTarget(256, { // with WebGPURenderer: THREE.CubeRenderTarget
  type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
const cam = new THREE.CubeCamera(0.1, far, rt)    // far: just beyond the room
shiny.visible = false                             // shiny: the mesh that will mirror; it must not see itself
cam.position.copy(centre)                         // centre: middle of the room
cam.update(renderer, scene)
shiny.visible = true
shiny.material.envMap = rt.texture                // its strength is now envMapIntensity
```

Box projection is ready-made in WebGPURenderer only: `mat.envNode = pmremTexture(rt.texture, getParallaxCorrectNormal(reflectVector, size, centre))`, all from
`three/tsl`, with the full size and the world centre of the room as `vec3`. In WebGL replace `envMapRotation * reflectVec` in the chunk
`envmap_physical_pars_fragment` by `envMapRotation * boxWay(reflectVec)`, in `onBeforeCompile`:
```glsl
// Run in a browser at 0.188.0. vRoom is the world position, from the vertex shader; roomSize and roomCentre are uniforms, as size and centre above.
vec3 boxWay(vec3 w) { vec3 t = (roomCentre + sign(w) * roomSize * .5 - vRoom) / w; return vRoom + w * min(t.x, min(t.y, t.z)) - roomCentre; }
```

**Trap** `envNode` also feeds the diffuse light from the mirrored direction, so a floor with metalness 0 changes brightness as the camera moves (the example
uses metalness 1). Way round: `mat.contextNode = builtinIndirectSpecularContext(vec4(lookup.rgb, 1))`, with `roughness` as third argument of `pmremTexture`; the
brightness then stays. And while `scene.environment` is set, its `environmentIntensity` and `environmentRotation` dim and turn this probe too. **Run**, both
renderers and both box projections.

## Planar reflection
WebGLRenderer: `createMirrorFloor` from `kit/mirror-floor.js` keeps the floor's texture, light, shadow and roughness.

```js
const floor = createMirrorFloor({ width: 12, depth: 12, material: marble, // a MeshStandardMaterial for this floor alone
  resolution: 1024, blur: 2, strength: 0.18, edge: 0.8,                   // share of the mirror: strength from above, edge at a flat view
  simplify: (mirrored) => fur.setLayers(mirrored ? 12 : 48) })            // fur: what addFur returned; leave simplify out without fur
scene.add(floor)
floor.look.mirrorStrength.value = floor.look.mirrorEdge.value = 0         // off: the scene is not drawn again
```

The bare `Reflector` (`three/addons/objects/Reflector.js`, `clipBias` 0.003) knows none of these and no fog; `color` 0xBCBCBC leaves its picture unchanged, the
default 0x7F7F7F darkens it by up to a third. WebGPURenderer: `m = reflector({ resolutionScale: 0.5, bounces: false, generateMipmaps: true })`,
`m.target.rotateX(-Math.PI / 2)`, `scene.add(m.target)`, and in the floor's material `mat.emissiveNode = m.mul(0.25)`. This adds the mirror on top of the
environment map, and the reflection counts twice; the kit's floor mixes instead of adding.

**Costs** `floor.resize(512)` makes the kit's mirrored picture smaller. **Trap** Things below the floor show: raise `clipBias` (fixed at 0.001 inside the kit
file); `reflector()` has none, so lift `m.target` a few millimetres (own judgement). WebGPU: whatever shares the mirror's material vanishes from it, so give the
mirror a material of its own. In `simplify` change a uniform or `instanceCount` only: a replaced instanced attribute made the fur vanish. **Off and on** the
last line of the code above; a bare mirror is hidden with `visible`. **Run**, all three mirrors.

## Screen-space reflection
WebGPURenderer only; r188 removed `SSRPass` and WebGL has no successor. `ssr`, `reprojectedBeauty` and `smaa` come from `SSRNode.js`, `ReprojectedBeautyNode.js`
and `SMAANode.js` in `three/addons/tsl/display/`, the rest from `three/tsl`.

```js
const prePass = pass(scene, camera), beautyPass = pass(scene, camera) // from the r188 mirror example, run in a browser at 0.188.0
prePass.transparent = false
prePass.setMRT(mrt({ output: packNormalToOctahedral(normalView), metalrough: vec2(metalness, roughness), velocity: vec3(velocity, velocityViewZ) }))
const normals = sample((uv) => unpackOctahedralToNormal(prePass.getTextureNode().sample(uv).rg))
const node = ssr(reprojectedBeauty(beautyPass, prePass), prePass.getTextureNode('depth'), normals,
  { camera, metalnessNode: prePass.getTextureNode('metalrough').r })
beautyPass.contextNode = builtinIndirectSpecularContext(node.getBlurredTextureNode(roughness).sample(screenUV))
renderPipeline.outputNode = smaa(beautyPass.getTextureNode('output')) // new THREE.RenderPipeline(renderer), then renderPipeline.render()
```

The example gives `prePass.getTexture('output')` `THREE.RGFormat` and `THREE.NearestFilter`; without them the picture was the same. Start with
`node.quality.value` 0.5 and `node.thickness.value` 0.1 (default). Set `node.maxDistance.value` above the height of the tallest thing to be mirrored: with 1,
the value of the example, a lamp 2 m up is missing.

**Costs** The scene is drawn twice, for `prePass` and `beautyPass`. **Trap** Nothing on a wet road: non-metals are skipped by default; set `reflectNonMetals:
true`, as an option of `ssr()` or later as a property of its node. The reflection of a lamp that leaves the picture ends with a hard cut: `screenEdgeFade` works
with `stochastic: true` only. **Off and on** `beautyPass.contextNode = null` and the node again, each time with `beautyPass.needsUpdate = true`; after a new
`outputNode` also `renderPipeline.needsUpdate = true`. **Run**, not `stochastic`.

## Traced reflections
Not for a running game. For stills or a photo mode there is the package `three-gpu-pathtracer` (MIT, needs three 0.188 or later); name it to the user as a
suggestion.

## Glass
Both renderers, thick or frosted: `new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.05, ior: 1.5, roughness: 0.05, metalness: 0 })`, with
`opacity` left at 1. `thickness` is the real wall (the default 0 bends nothing); roughness 0.3 to 0.6 makes it frosted. Panes without bending:
`new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })`. Opacity and roughness are own judgement.

**Costs** In WebGLRenderer one visible transmission object, however small, draws all opaque objects again with at least 4 samples; set
`renderer.transmissionResolutionScale` to 0.5 on laptops (own judgement). WebGPURenderer copies the picture instead. **Trap** Transmission reads a copy that
holds opaque things only, so smoke, water or another glass vanishes behind it (and a glass bottle vanishes under water that reads the screen). Plain panes keep
them. With transmission, `opacity` below 1 fades the highlights too. **Off and on** `transmission` 0 and 1. **Run** in WebGLRenderer: 52 draw calls became 78.

## Wet street
One mask drives colour, `roughnessMap` (green channel) and flat normals; `metalness` stays 0. The kit makes all three from one height field:

```js
const level = 0.4, field = noise(3) // noise, layers and bake come from kit/surface.js
const street = bake({
  height: (u, v) => Math.max(level, layers(field, u, v, 4, 6)), // water lies flat in the hollows, about a quarter of the area
  shade: (h) => (h < level + 0.001 ? [0.05, 0.05, 0.06, 0.05] : [0.14, 0.14, 0.15, 0.5]) }) // red, green, blue, roughness
const roughnessMap = picture(street.rough, street.size, false, [1, 1]) // copy picture() out of kit/lab.js; street.color takes true, street.normal false
```

WebGL: use these maps in the material of `createMirrorFloor`, whose mirror grows weaker and softer with roughness. WebGPU: `mat.contextNode =
builtinIndirectSpecularContext(vec4(textureBicubic(m, roughness).rgb.mul(mask), mask))` with `m` from `reflector()` and `mask` 1 in the puddles (own
combination), or SSR on uneven ground. **Trap** The asphalt looks polished: at roughness 0.5 the kit floor keeps two thirds of its mirror (read from the file),
so raise `blur` or the roughness. **Off and on** the mirror of the kit floor, or `mat.contextNode = null`. **Run**, both renderers.

## Water waves
Flat, WebGLRenderer: `new Water(geometry, { textureWidth: 512, textureHeight: 512, waterNormals, sunDirection, waterColor: 0x001e0f, distortionScale: 3.7 })`
(`three/addons/objects/Water.js`), and in every frame `water.material.uniforms.time.value += delta`, or it stands still. WebGPURenderer: `WaterMesh`
(`three/addons/objects/WaterMesh.js`) moves by itself and takes `resolutionScale` 0.5 in place of the texture size. Wave shapes, on a fine mesh: `positionNode`
and `normalNode` (through `transformNormalToView`), in WebGL `onBeforeCompile`. The formula stands in `references/formulas.md` of `render-pipeline:surface-detail`.

A normal map for `waterNormals` without a picture file:

```js
const field = noise(3) // noise, layers and bake come from kit/surface.js
const ripples = bake({ height: (u, v) => layers(field, u, v, 6, 4), shade: () => [0, 0, 0, 0] })
const waterNormals = picture(ripples.normal, ripples.size, false, [1, 1]) // copy picture() out of kit/lab.js: repeating, not sRGB
```

**Costs** `Water` and `WaterMesh` read four textures per pixel, and both hold a mirror that draws the scene twice. **Run** `Water` and `WaterMesh` with this
map, not the wave shapes.

## Water depth and foam
Cheapest, both renderers: store water height minus ground height as a vertex attribute or small texture and take colour and foam from it (own judgement).

WebGPU, from the screen (put together from three examples): `viewportLinearDepth.sub(linearDepth()).mul(cameraFar.sub(cameraNear)).max(0)` gives the metres of
water, and `1 - exp(-absorption * metres)` mixes shallow into deep colour. The bent view goes into `backdropNode`:
`viewportSharedTexture(viewportSafeUV(screenUV.add(normal.xz.mul(0.02))))`. Here `normal` is the normal of the waves, and the material needs `transparent =
true`. `viewportSafeUV` falls back to the unshifted place, so the boat leaves no ghost. Without `max(0)` red and white specks stand round everything that rises
out of the water. **Run**, not the foam.

WebGL: `Water2` and `Refractor` are gone since r188. Take transmission with `thickness` and `attenuationColor`, or first draw the scene without water into a
target with `depthTexture`. **Costs** In WebGL both ways draw all opaque things once more. Not run in WebGL.

## Caustics
WebGPURenderer: a light takes a node and keeps its shadow: `sun.colorNode` = colour times intensity times pattern(`positionWorld`); `color` and `intensity` are
then no longer read (own combination). Set it before the first frame with this light, later it has no effect; and give an own `uniform()` in it
`.setGroup(renderGroup)`, or a new value never arrives. `time` works as it is. The pattern is a texture, or `voronoi2d(positionWorld.xz.mul(2), time)` from
`three/addons/tsl/math/voronoiNoise.js`, squared. For a beam take `THREE.ProjectorLight`, as in the example `webgpu_lights_projector`.

WebGLRenderer: `spotLight.map` projects a texture. A `DirectionalLight` has no map, so patch the floor's material in `onBeforeCompile`: after `#include
<lights_fragment_end>` write `reflectedLight.directDiffuse *= 1. + on * 2. * (texture2D(net, vWorld.xz * .5).r - .3);`, which leaves shadows dark. `net`, `on`
and the world position `vWorld` are yours to hand in. **Trap** `spotLight.map` works without `castShadow`, but then nothing blocks the pattern. **Run**, all
four.

## In this engine
- **WebGLRenderer only:** `Reflector`, the kit's mirror floor, `Sky`, `Water`. **WebGPURenderer only:** `reflector()`, `SkyMesh`, `WaterMesh`, `SSRNode`,
  ready-made box projection. Both: environment map, `CubeCamera`, transmission. WebGPURenderer falls back to WebGL 2 by itself; `SSRNode` gave the same picture
  there (tried with `forceWebGL: true`).
- **Node materials in WebGLRenderer** work after `renderer.setNodesHandler(new WebGLNodesHandler())` (`three/addons/tsl/WebGLNodesHandler.js`), without MRT,
  transmission or the WebGPU effects, so SSR stays out; whether box projection works that way was not checked.
- **Transparent surfaces:** `builtinIndirectSpecularContext` skips every material with `transparent = true` and gives no warning, so see-through water gets
  neither SSR nor a mirror from it. Keep the mirroring ground opaque, or mix the reflection into `colorNode` or `emissiveNode`.
- **`SSRNode` with `stochastic: true`** also needs `TemporalReprojectNode.js` and `RecurrentDenoiseNode.js` from `three/addons/tsl/display/`, and its example
  ends with `TRAANode` in place of SMAA.
- **Transmission next to a mirror in WebGL** multiplies: the mirror draws the scene again, and the glass draws all opaque things again inside it (read, not
  measured). Use a plain transparent pane there.
- **Names that promise more:** `Water` and `WaterMesh` have no waves and no depth, only a mirror and wobbling light. `WaterMesh` is two classes: `WaterMesh.js`,
  and `Water2Mesh.js` with other options (`normalMap0`, `normalMap1`, `flowSpeed`, `reflectivity`), which refracts but has no depth colour and no foam.
- **Orthographic camera:** `Reflector` has a branch for it; `reflector()` and `Water` use the perspective formula for their clip plane, so expect wrong clipping
  (read, not run).

## Sources
**Kit:** `kit/mirror-floor.js`, `kit/surface.js`, `kit/lab.js` of this skill. **Stills:**
[three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) (MIT).

**three.js r188** (MIT; textures in its examples have terms of their own: check the origin of `waternormals.jpg` and `Caustic_Free.jpg` before use):
[migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide), [Water2 and Refractor removed](https://github.com/mrdoob/three.js/pull/36047), and
these files of the [r188 tree](https://github.com/mrdoob/three.js/tree/r188):

- `src/`: `scenes/Scene.js`, `extras/PMREMGenerator.js`, `cameras/CubeCamera.js`, `lights/SpotLight.js`, `materials/MeshPhysicalMaterial.js`,
  `renderers/WebGLRenderer.js`
- `src/nodes/`: `utils/CubeMapNode.js` (size of the background), `utils/ReflectorNode.js`, `utils/ViewportUtils.js` (`viewportSafeUV`),
  `display/ViewportDepthNode.js`, `core/ContextNode.js`, `lighting/EnvironmentNode.js`, `lighting/AnalyticLightNode.js` (light colour as a node)
- `examples/jsm/`: `loaders/HDRLoader.js`, `objects/Sky.js`, `objects/Reflector.js`, `objects/Water.js`, `objects/WaterMesh.js`, `objects/Water2Mesh.js`,
  `tsl/display/SSRNode.js`, `tsl/WebGLNodesHandler.js`, `tsl/math/voronoiNoise.js`
- `examples/`: `webgpu_materials_envmaps_bpcem.html` (box projection), `webgpu_reflection_roughness.html`, `webgpu_postprocessing_ssr_mirror.html`,
  `webgpu_postprocessing_ssr_stochastic.html`, `webgl_shaders_ocean.html`, `webgpu_tsl_raging_sea.html` (real wave shapes), `webgpu_backdrop_water.html`,
  `webgpu_lights_projector.html` (caustics)
