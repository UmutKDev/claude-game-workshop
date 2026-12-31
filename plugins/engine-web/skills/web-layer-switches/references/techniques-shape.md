# three.js: shape and relief

Read in the source of three.js r188 (0.188.0), then run in a browser at 0.188.0 on small test scenes (one Mac, Metal). **Run** on a card names what was run: GL
is `WebGLRenderer`, GPU is `WebGPURenderer` with WebGPU, "both" is the two. What is not named there was only read. `THREE` comes from `three` for
`WebGLRenderer`, and from `three/webgpu` for `WebGPURenderer`, whose functions such as `uv`, `texture`, `Fn`, `normalMap` and `lodDither` come from `three/tsl`.
The two Blender scripts, for bevel and baking, stand in `references/formulas.md` of `render-pipeline:surface-detail`, if that plugin is installed.

## High poly mesh
WebGL and WebGPU. More segments in the built-in geometry, or a denser GLB. Own geometry: the lines below; `mergeVertices` compares every attribute, so vertices
with different uv stay split. No subdivision: the r188 example takes it from the package three-subdivide (four times the triangles per step); name it to the
user. Start: 32 to 48 sides for a wheel seen close, 12 to 16 for a small prop (own judgement). A mesh that gets the fur of `kit/fur.js` needs few triangles.
**Run** both: the lines below made 922 vertices of 5520 and the flat faces smooth. **Off and on** `kit/lab.html?off=poly` (run in a browser: a vase with 96
sides against 9). `material.flatShading = true` with `material.needsUpdate = true` shows the same triangles without smooth normals; the outline stays as it is.

```js
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
geometry.deleteAttribute('normal')   // or the old normals keep the vertices apart
geometry = mergeVertices(geometry)
geometry.computeVertexNormals()
```

## Bevel
WebGL and WebGPU. `new RoundedBoxGeometry(width, height, depth, segments, radius)` from `three/addons/geometries/RoundedBoxGeometry.js`: 108 triangles with 1
segment, 300 with 2. Pass the real size; scaling the mesh distorts the edge. Imported mesh: `toCreasedNormals(geometry, angle)` from
`three/addons/utils/BufferGeometryUtils.js`, angle in radians, result not indexed. On a welded bevelled mesh `computeVertexNormals()` already weights by area.
Start: radius 0.01 to 0.02 m on a 1 m crate, angle 0.5 to 0.7 (own judgement). **Run** GL.

## Baking high to low
WebGL and WebGPU. Bake in Blender (the script stands in `formulas.md`), load the GLB with `GLTFLoader`. Tangents: see the normal map below. Not run.

## Level of detail
WebGL and WebGPU: the lines below. The third value of `addLevel` is hysteresis, a share of the distance; with `lod.transition = true` (WebGPURenderer only) it
is the width of the fade, and 0 gives none. An `InstancedMesh` has one level for all copies; a `BatchedMesh` takes one `addGeometry` call per level and chooses
per copy with `setGeometryIdAt(instanceId, levelId)`. Levels: glTF-Transform `simplify`, or `await new SimplifyModifier().modify(geometry, count)` from
`three/addons/modifiers/SimplifyModifier.js`, async since r186. **Trap** `SimplifyModifier` returns nearly nothing: `count` is how many vertices to remove.
**Off and on** the number of triangles is `renderer.info.render.triangles`. **Run** GL: the lines below, `SimplifyModifier`, `setGeometryIdAt`; GPU: the lines
and the soft change. Without the `maskNode` both levels show through each other during the change. glTF-Transform was not run.

```js
const lod = new THREE.LOD(); scene.add(lod)   // 100, 40 and 10 % of the triangles; changes at 25 and 8 % of the screen height (own judgement)
lod.addLevel(near, 0); lod.addLevel(mid, 25, 0.1); lod.addLevel(far, 70, 0.1)   // three meshes, distances in metres
// soft change, WebGPURenderer: lod.transition = true, 0.4 in place of 0.1 (as in the examples), and on every material maskNode = lodDither()
```

## Nanite and meshlets
WebGPURenderer with the WebGPU backend, experimental: the lines below. By default a whole object takes one detail level and clusters are only culled; for a
large terrain add the option `dag: true` before its geometry is processed. Silently drawn the old way: `vertexColors`, `flatShading`, `wireframe`,
`displacementMap`, `polygonOffset`, `alphaHash`, `alphaToCoverage`, transparency, transmission, textures on uv1 (AO, light map), `BackSide`, skinned and morphed
meshes, `BatchedMesh`, negative scale, no normals, own `onBeforeRender`, local clipping, logarithmic depth. **Off and on** the same view with and without the
pipeline; `pipeline.debug = true` colours the clusters, `pipeline.info.triangles` counts, `renderer.info` no longer does. **Run** GPU: of 1,152,000 triangles
72,576 were drawn, the picture looked the same. On the WebGL 2 fallback everything is drawn the old way without a message.

```js
import { MeshletDrawingPipeline } from 'three/addons/pipelines/MeshletDrawingPipeline.js'
const pipeline = new MeshletDrawingPipeline({ lodThreshold: 1, occlusionCulling: true })   // the defaults
renderer.drawingPipeline = pipeline
```

## Impostors
WebGPURenderer, new in r188, experimental: the lines below. **Run** GPU and WebGL 2 fallback, `setImpostor` GPU. Set on the atlas before first use: `azimuths`
8, `elevations` 3, `maxElevation` 0.8, `tileWidth` 128 (defaults; for main trees 16 `azimuths`, 4 `elevations` and `tileWidth` 256). In a LOD only the distance
counts; instances and `screenRadius` (24 pixels) work only through `MeshletDrawingPipeline.setImpostor(tree, atlas)`. WebGLRenderer: own quads with a baked
picture, or suggest octahedral-impostor (see Sources). **Trap** Far trees are invisible: the bake skips a hidden object, and the LOD hides its levels before the
bake, so the LOD gets a clone and the atlas keeps the original. The atlas fills the colour past the edge by itself, but it keeps only colour and normal, at
roughness 1 and metalness 0: set these on `atlas.material`. Wrong from a hill: nothing above `maxElevation` (0.8 radians, 46 degrees) was baked; raise it and
`elevations`.

```js
import { ImpostorAtlas } from 'three/addons/utils/ImpostorAtlas.js'
import { Impostor } from 'three/addons/objects/Impostor.js'
const atlas = new ImpostorAtlas(tree), lod = new THREE.LOD()   // atlas.needsUpdate = true after a change
lod.transition = true; lod.addLevel(tree.clone(), 0); lod.addLevel(new Impostor(atlas), 60, 0.4); scene.add(lod)
treeMaterial.maskNode = lodDither(); atlas.material.maskNode = lodDither()   // treeMaterial: the material of the tree itself
```

## Normal map
WebGL and WebGPU. `material.normalMap`, `normalScale` 0.5 to 1.0 (own judgement). The texture keeps `NoColorSpace` (default), needs `RepeatWrapping`, and
`anisotropy = renderer.capabilities.getMaxAnisotropy()` (WebGPURenderer: `renderer.getMaxAnisotropy()`; the default 1 blurs floors). TSL: `material.normalNode =
normalMap(texture(tex), vec2(1, 1))`. For baked maps add tangents: `computeMikkTSpaceTangents(geometry, MikkTSpace, false)` from
`three/addons/utils/BufferGeometryUtils.js`, with `import * as MikkTSpace from 'three/addons/libs/mikktspace.module.js'` and `await MikkTSpace.ready` before it.
**Trap** Relief upside down: the third value is `true` by default, which fits the UVs of glTF (v runs down); geometry made in three.js needs `false`.
`GLTFLoader` turns the sign of `normalScale.y` on models without tangents; `normalScale.set(1, 1)` undoes that, so use `normalScale.multiplyScalar(k)`; once
tangents are added to such a model, its `normalScale.y` must be positive again (tried on a plane with turned UVs, not on a GLB). **Run** both. **Off and on**
`kit/lab.html?off=normal`, or `material.normalMap = null` with `material.needsUpdate = true`.

`kit/surface.js` (`bake`, `noise`, `layers`, `stoneBlocks`) makes colour, normal (Y+) and roughness from one height field. **Run** both:

```js
import { stoneBlocks, bake } from './surface.js'   // copied from kit/
const { normal, size } = stoneBlocks({ seed: 4, size: 512, rows: 8 })   // or bake({ size, height, shade, relief })
const map = new THREE.DataTexture(normal, size, size)
map.wrapS = map.wrapT = THREE.RepeatWrapping
map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter   // a DataTexture starts with neither
map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true
material.normalMap = map; material.needsUpdate = true
```

## Detail map
Not in `MeshStandardMaterial`. WebGPURenderer, also on its WebGL 2 fallback: the TSL below on a `MeshStandardNodeMaterial` from `three/webgpu`. WebGLRenderer:
the same sum in `onBeforeCompile` in place of `#include <normal_fragment_maps>`, ending in `normal = normalize(tbn * n);`, and the colour after `#include
<map_fragment>`. **Run** both.

```js
// four textures: baseMap and baseN are colour and normal of the wall, detailMap and detailN those of the grain
const d = uv().mul(12), a = texture(baseN).xyz.mul(2).sub(1), b = texture(detailN, d).xyz.mul(2).sub(1)
const n = vec3(a.xy.add(b.xy.mul(0.4)), a.z).normalize()   // strength 0.3 to 0.6, fade it out between 5 and 10 m
material.normalNode = normalMap(n.mul(0.5).add(0.5))
material.colorNode = texture(baseMap).mul(texture(detailMap, d).r.mul(2))   // detailMap keeps NoColorSpace, or it darkens
```

## Displacement
WebGL and WebGPU. `displacementMap` (red), `displacementScale` 0.05 to 0.2 (own judgement; the default 1 is a whole metre), `displacementBias` = -scale / 2. No
tessellation in either: make the vertices first, `new THREE.PlaneGeometry(10, 10, 256, 256)` or `TessellateModifier`. Shadows follow, the light does not:
without a `normalMap` from the same height the hills are lit like the flat plane. `bake` makes both when its `relief` is `displacementScale` / width of the
plane. Ground that must collide: move the vertices once on the CPU, then `computeVertexNormals()`. `bake` in `kit/surface.js` returns the matching `heights`.
**Trap** It vanishes at the screen edge: call `geometry.computeBoundingSphere()`, then add the greatest height to `geometry.boundingSphere.radius`. **Run**
both, the trap and the CPU way GL; `TessellateModifier` was not run.

## Parallax mapping
WebGPURenderer, also on its WebGL 2 fallback: `parallaxUV(uv, scale)` from `three/tsl` is one step only; the search below is your own code. Nothing for
WebGLRenderer. Depth 0.03 to 0.06 of the texture width, 24 steps (0.05 with 16 steps showed terraces at a flat angle), faded out by 15 m (own judgement).
**Trap** Torn sides and the warning "Recursion detected": `parallaxDirection` holds the normal map that this function feeds; `subBuild` gives it the normal of
the mesh. **Run** GPU and WebGL 2 fallback; `Break`, reported faulty around r184, worked in both.

```js
import { Fn, Loop, If, Break, float, texture, uv, dFdx, dFdy, parallaxDirection, subBuild } from 'three/tsl'
const pom = Fn(([uv0, depth]) => {
  const N = 24, v = subBuild(parallaxDirection, 'NORMAL', 'vec3').normalize(), d = v.xy.div(v.z.max(0.25)).mul(depth).div(N).toVar()
  const gx = dFdx(uv0).toVar(), gy = dFdy(uv0).toVar(), p = uv0.toVar(), ray = float(0).toVar()
  const deep = () => float(1).sub(texture(heightMap, p).grad(gx, gy).r)   // a plain sample is not allowed in this loop in WebGPU
  const h = deep().toVar()
  Loop(N, () => { If(ray.greaterThanEqual(h), () => { Break() }); p.subAssign(d); ray.addAssign(1 / N); h.assign(deep()) })
  return p
})   // const p = pom(uv(), 0.03), used in colorNode, normalNode and roughnessNode
```

## Decals
WebGL and WebGPU. The lines below; the last vector is the size, its z the depth. A raycaster's `face.normal` is local:
`clone().transformDirection(mesh.matrixWorld)` first. The mark's vertices are in world space: add it to the scene, for a moving target then
`target.attach(mark)`, and the target needs the same scale on all axes, or the mark vanishes. Fixed marks: `mergeGeometries` from `BufferGeometryUtils.js`.
**Costs** a draw call for each mark, and the triangles are clipped on the CPU: do it at the hit, never every frame. **Trap** `DecalGeometry` reads the rest
pose: on a skinned mesh hang a small quad on a bone (own judgement). **Run** both; `attach` GL; skinned meshes were not run.

```js
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js'
mesh.updateMatrixWorld(true)
helper.position.copy(point); helper.lookAt(point.clone().add(normal))   // an Object3D without parent; point and normal in world space
const material = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })
scene.add(new THREE.Mesh(new DecalGeometry(mesh, point, helper.rotation, new THREE.Vector3(0.3, 0.3, 0.3)), material))
```

## Trim sheet
WebGL and WebGPU. One material with `map`, `normalMap`, `roughnessMap`; the UVs place each face on a strip. `wrapS = THREE.RepeatWrapping`, `wrapT =
THREE.ClampToEdgeWrapping`, `anisotropy` up. `mergeGeometries` or `BatchedMesh` draws the kit in one call. **Run** GL, with `mergeGeometries`.

## Triplanar mapping
WebGPURenderer: `material.colorNode = triplanarTexture(texture(map), null, null, float(0.5), positionWorld, normalWorld)`; without the last two it takes local
space and scaled copies stretch. Colour only: a normal map fed through it gives wrong light. It works with an `InstancedMesh`. **Trap** Bricks stand upright on
the x sides, where it reads `.yz`: write the sum of the code below in TSL, with `positionWorld.zy` and `normalWorldGeometry`. WebGLRenderer: the code below, put
in with `material.onBeforeCompile`; `BatchedMesh` needs the same with `USE_BATCHING` and `batchingMatrix`. Scales and sharpness are own judgement. **Run** both,
with instances; `BatchedMesh` GL.

```glsl
// both shaders, after <common>: varying vec3 vTriP, vTriN;   vertex shader, after <begin_vertex>:
vec4 triP = vec4(position, 1.0); vec3 triN = normal;
#ifdef USE_INSTANCING
  triP = instanceMatrix * triP; triN = mat3(instanceMatrix) * triN;   // without it all copies share one pattern
#endif
vTriP = (modelMatrix * triP).xyz; vTriN = mat3(modelMatrix) * triN;
// fragment shader, in place of <map_fragment>; s: your own uniform float, repeats per metre (0.5). material.map must be set and uv must exist
vec3 w = pow(abs(normalize(vTriN)), vec3(4.0)); w /= w.x + w.y + w.z;
diffuseColor *= texture2D(map, vTriP.zy * s) * w.x + texture2D(map, vTriP.xz * s) * w.y + texture2D(map, vTriP.xy * s) * w.z;
```

## Vertex colours
WebGL and WebGPU. Colours: `geometry.setAttribute('color', new THREE.Float32BufferAttribute(data, 3))`, `material.vertexColors = true`; `GLTFLoader` sets it
when the file has `COLOR_0`. They darken sunlight too. Real occlusion: `aoMap` (red), `texture.channel = 1` for uv1; it touches ambient and environment light
only. TSL: `material.aoNode = vertexColor().r`. With `WebGLRenderer` this is worth more since r188, which removed `SSAOPass`, `SAOPass` and `GTAOPass`. **Trap**
In r188 AO got weaker on bright and metallic surfaces: darken the map, keep `aoMapIntensity` at 1. **Run** both; `aoNode` GPU.

## In this engine
- **Excludes:** the meshlet pipeline and vertex colours, AO on uv1 or a displacement map; such meshes are drawn the old way (full list on its card).
- **Cancels:** light baked with `LightMapper` (`three/addons/lighting/LightMapper.js`, WebGPU only) must not get the AO again.
- **After an update to r188:** hemisphere and ambient light now add reflections to standard materials, and AO is weaker. Look again at normal strength and AO
  that were tuned before.

## Sources
Read on 2026-12-31. Values marked "own judgement" have no source. **three.js r188 (MIT)**: [migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) and these files of the
[repository at r188](https://github.com/mrdoob/three.js/tree/r188): examples/jsm/utils/ (BufferGeometryUtils.js, ImpostorAtlas.js); src/core/ (BufferGeometry.js); examples/ (webgl_modifier_subdivision.html, webgpu_impostors.html,
webgpu_meshlets_impostors.html, webgpu_parallax_uv.html, webgl_decals.html); examples/jsm/geometries/ (RoundedBoxGeometry.js, DecalGeometry.js); src/objects/ (LOD.js, BatchedMesh.js); src/nodes/accessors/ (LODTransition.js, TextureNode.js,
AccessorsUtils.js, VertexColorNode.js); examples/jsm/modifiers/ (SimplifyModifier.js); examples/jsm/pipelines/ (MeshletDrawingPipeline.js); examples/jsm/objects/ (Impostor.js); src/materials/ (MeshStandardMaterial.js); src/nodes/display/
(NormalMapNode.js); examples/jsm/loaders/ (GLTFLoader.js); src/renderers/shaders/ShaderChunk/ (displacementmap_vertex.glsl.js, worldpos_vertex.glsl.js, aomap_fragment.glsl.js); src/renderers/webgl/ (WebGLShadowMap.js); src/renderers/common/
(Renderer.js); src/textures/ (Texture.js); src/nodes/utils/ (TriplanarTextures.js); examples/jsm/lighting/ (LightMapper.js). **Others**: [three-subdivide](https://github.com/stevinz/three-subdivide) (MIT, last release 2023),
[batched-mesh-extensions](https://www.npmjs.com/package/@three.ez/batched-mesh-extensions) (MIT, levels per copy for `BatchedMesh`), [octahedral-impostor for three.js](https://github.com/agargaro/octahedral-impostor) (MIT, calls itself work
in progress), [a port of occlusion mapping to three.js](https://app.cinevva.com/blog/2026-05-05-open-world-browser-part-20-parallax-occlusion)
