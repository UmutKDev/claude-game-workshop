# three.js: fur, hair, feathers, grass and wind

Read at three.js r188 (0.188.0). `THREE` comes from `three` for `WebGLRenderer`; for `WebGPURenderer` it comes from `three/webgpu`, with functions from
`three/tsl`. **Run** ends a card whose code and settings were run in a browser at 0.188.0, off and on, in a small scene (WebGL 2 and real WebGPU); costs, and
what follows "not", were only read. The formulas for shells, lag and fins stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin
is installed.

## Fur shells

WebGL: `kit/fur.js` of this skill; copy it into the project. It needs no UVs, and colours by `root` and `tip` or by `paint(position, normal)`, not by the texture
of the skin. `short` gives how long the hair is at each vertex, from 0 to 1, `comb` the way it lies. All options and their traps: `kit.md`.

```js
import { addFur } from './fur.js'
// The lab's animal is 2 m tall. A fox of 0.7 m looked right with length 0.058 and spacing 0.003.
const fur = addFur(body, { length: 0.13, layers: 48, spacing: 0.009, root: 0x1e0f06, tip: 0xd08a45,
  short: (p, n) => 1 - 0.85 * THREE.MathUtils.smoothstep(p.z, 0.3, 0.6) })  // short in the face
fur.look.furPull.value.set(0.2, -0.5, 0)         // wind and weight, in the directions of the mesh
fur.setLayers(12)                                // fewer when far away
```

WebGPU by hand: a second `Mesh` on the same geometry with `count = layers` (on a plain `Mesh` this works only there), `frustumCulled = false` and a
`MeshStandardNodeMaterial`. The height is `h = uShells.sub(float(instanceIndex)).div(uShells)`, with `uShells` a `uniform()` that holds the number of layers.
`positionNode` moves the vertex out by it, `maskNode` holds the test for a hair, `colorNode` the shade from root to tip. TSL `hash()` takes one whole number:
`hash(cell.x.add(cell.y.mul(4096)).add(cell.z.mul(64)))`, with `cell = floor(positionGeometry.div(spacing)).add(500)`, so that no cell is negative.

**Trap** *Wrong size on a scaled model*: `fur.js` counts `length` and `spacing` in units of the mesh, so 3 cm at import scale 0.01 is `length: 3, spacing: 0.2`.
*Skin painted where `short` is low*: the copies lie on it. Below 0.02 `fur.js` draws none, so give 0 for bare skin and 0.15 or more where hair stands (read from
the code). **Off and on** `fur.visible`, then `fur.setLayers(4)` against `fur.setLayers(16)`. **Run**, both renderers, also at scale 0.01.

## Fur on a moving character

WebGL: `addFur` also takes a `SkinnedMesh` and shares its skeleton. It takes over blend shapes too, with their influences and `morphTargetsRelative` (read from
the code).

```js
const turn = new THREE.Quaternion()
// each frame; body is the mesh given to addFur, bend a Vector3 in world directions, in hair lengths, at most 0.9 long
body.getWorldQuaternion(turn).invert()
fur.look.furPull.value.copy(bend).applyQuaternion(turn)
```

For `bend` take the lag formula in `references/formulas.md` of `render-pipeline:surface-detail`, but with `down * 0.5`, the file's own weight, or the coat rises (own
judgement). Do not multiply it by `length * h * h`: the shader of `fur.js` does that.

WebGPU: a second `SkinnedMesh` with `bind(body.skeleton, body.bindMatrix)`, `count = layers` and `frustumCulled = false`, because its culling sphere is computed
once. Inside `positionNode`, `positionLocal` and `normalLocal` are already posed. **Run**, both renderers on a bending skeleton, not blend shapes and the lag
formula.

The MIT library threejs-procedural-animals (WebGL: shells, fins, feathers) needs 0.187 or older: its coat shader calls `shGetIrradianceAt()`, which r188
removed (read, not run). The other way is to add that function again, about 20 lines.

## Fur fins

By hand, in principle with both renderers; the kit has none. Take an `InstancedBufferGeometry` with a card of six vertices and `instanceCount` = vertices of the
skin. The position, normal, `skinIndex` and `skinWeight` of the skin go in as `InstancedBufferAttribute`, so the shader must do the skinning itself: make the
fins a `SkinnedMesh` bound to the same skeleton, then `#include <skinning_pars_vertex>` and `<skinbase_vertex>` give it the bones. Material: `transparent:
true`, `depthWrite: false`, `side: THREE.DoubleSide`; `renderOrder` shells 10, fins 11. The library threejs-procedural-animals holds a full version, for 0.187
or older. **Run** by this recipe with an own `ShaderMaterial` in WebGLRenderer, straight and bent; not the library.

## Hair cards

Both renderers: `MeshPhysicalMaterial` with `map`, `alphaMap`, `side: THREE.DoubleSide`, `alphaTest: 0.5`, `alphaToCoverage` (see "Pale specks" at the end),
`roughness` 0.45 to 0.6, `anisotropy` 0.6 to 0.8, `anisotropyRotation` 0 when the hair runs along V, which lays the band of light across it, `Math.PI / 2` when
it runs along U. Softer edge: draw the mesh a second time with `transparent`, `depthWrite: false` and a higher `renderOrder`. Shadows take over `map`,
`alphaMap` and `alphaTest`. **Run** in WebGLRenderer.

## Strand hair

Not available, and no maintained package was found. Use cards or shells.

## Short fluff without geometry

Both renderers: `MeshPhysicalMaterial` (with nodes `MeshPhysicalNodeMaterial`) and `sheen: 1`, `sheenColor` half-way from the base colour to white,
`sheenRoughness: 0.5`, `roughness: 1`, `normalScale` 0.5 (own judgement). `KHR_materials_sheen` brings it from Blender. In r188 `AmbientLight` and
`HemisphereLight` also reflect, so rough things are brighter at flat angles already: set sheen lower than in older examples (own judgement).

**Trap** *Nothing happens*: `sheenColor` is black by default. **Off and on** `sheen` 0 against 1. **Run**, both renderers.

## Feathers

No class for it. Strips with `MeshPhysicalMaterial`: `sheen` for softness, `iridescence` for crows and ducks, `side: THREE.DoubleSide`, `alphaTest` only for a
painted outline. Down in WebGL: `addFur` from `kit/fur.js` with `length: 0.005, spacing: 0.001, layers: 8` (own judgement; the default `spacing` of 0.016 is too
coarse), on a mesh of the neck alone. The library threejs-procedural-animals builds chicken, crow and eagle this way (`featherCards.js`), on 0.187 or older.
**Run** the down only.

## Moss and carpet

WebGL: `addFur` from `kit/fur.js` with `length: 0.012, spacing: 0.002, layers: 8` (own judgement), green `root` and `tip`, and the mask in
`short(position, normal)`. Both are in the space of the mesh: on a turned stone turn the normal first. The mask is read once for each vertex, so the mesh must
be fine enough. Where it gives 0 the stone stays bare, but every layer still sends all vertices: put the moss on a mesh that holds only the covered faces
(read from the code).

For carpet change `0.45 + 0.55 * own.w` in the shader of your copy to `0.9 + 0.1 * own.w`, which makes the pile even. **Run**, moss and carpet.

WebGPU: WeedsJS (MIT, r185 to r188), `createSurfaceCover({ surface, species, coverage })`. Not run.

## Grass

Both renderers: one `InstancedMesh` for each tile, `side: THREE.DoubleSide`, no transparency; call `computeBoundingSphere()` after filling it and enlarge the
sphere by the sway. Blended cards need `forceSinglePass = true`, or they are drawn twice. Lawn blade 0.02 m wide, 0.05 to 0.15 m high (own judgement).
three-grass-demo: 100,000 blades on a disc 30 m across, about 141 for each square metre. **Run** with 60 blades, not a whole lawn.

WeedsJS: `createTurf` from `weedsjs/turf` for WebGL (rings up to 95 m; blades cast no shadow, and depth passes do not see them bend), `createGrass` for WebGPU.
Not run.

## Wind

WebGL: `onBeforeCompile`, after `#include <begin_vertex>`. For an `InstancedMesh` take the gust at `(modelMatrix * instanceMatrix * vec4(0, 0, 0, 1)).xz` and
write `transformed += inverse(mat3(modelMatrix * instanceMatrix)) * windWorld;`, where `windWorld` is the offset in metres, or each plant bends another way.
Do not patch `project_vertex` alone: `worldpos_vertex` takes the received shadow from `transformed` too. Fur from the kit takes the wind through
`fur.look.furPull`.

WebGPU: `positionNode` with `time` and `triNoise3D`; shadows follow. Take the weight from `positionGeometry.y` or `uv().y`: `positionLocal` already holds the
instance matrix, and blades on a hill would bend at the root.

**Trap** *The shadow stands still* (WebGL): no `customDepthMaterial` on the mesh. Give it one with the same patch, a plain `new THREE.MeshDepthMaterial()` is
enough; for point lights a `customDistanceMaterial`. **Off and on** the strength as a uniform, 0 and 1. **Run**, both renderers, not the point light.

## In this engine

- **MSAA behind effects.** `antialias: true` does not reach a scene that goes through `EffectComposer`: give the composer
  `new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })` as its second argument.
- **Pale specks in the fur.** `alphaToCoverage` writes an alpha below 1 into the canvas, and the web page shines through. Cure, as in `kit/fur.js`:
  `blending: THREE.CustomBlending` with `blendSrc: THREE.OneFactor`, `blendDst: THREE.ZeroFactor`, `blendSrcAlpha: THREE.ZeroFactor`,
  `blendDstAlpha: THREE.OneFactor`. Hair and grass cards need the same.
- **Changing the number of layers.** Use `fur.setLayers()`, which sets a uniform and `instanceCount`. Replacing an instanced attribute in the middle of a
  frame made the fur vanish in our test room.
- **Fewer layers in a mirror.** `createMirrorFloor({ width: 12, depth: 12, material, simplify: (yes) => fur.setLayers(yes ? 12 : 48) })` from
  `kit/mirror-floor.js`; `material` is a `MeshStandardMaterial` for this floor alone.
- **Bounce light.** Set `fur.visible = false` while `LightProbeGridWebGL` bakes.
- **Ambient occlusion.** r188 has no such pass for WebGL any more (`GTAOPass`, `SAOPass`, `SSAOPass` and `TAARenderPass` were removed), only `GTAONode` and
  `SSAONode` for WebGPU.
- **Temporal anti-aliasing and motion blur.** With WebGPU an offset in `positionNode` counts as movement, so even still shells can smear (read from the
  source).

## Sources

Read on 2026-12-31.

**three.js**: [Migration Guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide),
[Mesh](https://github.com/mrdoob/three.js/blob/r188/src/objects/Mesh.js),
[SkinnedMesh](https://github.com/mrdoob/three.js/blob/r188/src/objects/SkinnedMesh.js),
[InstancedMesh](https://github.com/mrdoob/three.js/blob/r188/src/objects/InstancedMesh.js),
[Material](https://github.com/mrdoob/three.js/blob/r188/src/materials/Material.js),
[MeshPhysicalMaterial](https://github.com/mrdoob/three.js/blob/r188/src/materials/MeshPhysicalMaterial.js),
[NodeMaterial](https://github.com/mrdoob/three.js/blob/r188/src/materials/nodes/NodeMaterial.js),
[Hash](https://github.com/mrdoob/three.js/blob/r188/src/nodes/math/Hash.js),
[VelocityNode](https://github.com/mrdoob/three.js/blob/r188/src/nodes/accessors/VelocityNode.js),
[project_vertex](https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/project_vertex.glsl.js),
[worldpos_vertex](https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/worldpos_vertex.glsl.js),
[WebGLShadowMap](https://github.com/mrdoob/three.js/blob/r188/src/renderers/webgl/WebGLShadowMap.js),
[EffectComposer](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/postprocessing/EffectComposer.js),
[KHR_materials_sheen](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_sheen/README.md),
[threejs-procedural-animals](https://github.com/majidmanzarpour/threejs-procedural-animals) (MIT, 0.187 or older),
[WeedsJS](https://github.com/maxliebscher/WeedsJS) (MIT) and [its API](https://github.com/maxliebscher/WeedsJS/blob/HEAD/docs/API.md),
[three-grass-demo](https://github.com/James-Smyth/three-grass-demo) (MIT, old calls), [fur-threejs](https://github.com/piellardj/fur-threejs) (no licence
stated: look at the demo, copy nothing).
