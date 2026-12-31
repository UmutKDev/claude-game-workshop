# Voxels in the browser

The three.js form of `game-genres:voxel-game`. Load that skill first if the `game-genres` plugin is installed; if it is not, name it to the user as a suggestion. It
decides which kind of voxel game it is and holds the rules and the tests. This page says what three.js and the browser do with them.

Read on 2026-12-31 for three.js up to r188. Run: a `.glb` of the plugin's `voxels.mjs` in r186. Confirm in the revision the project has (`web-version-facts`).

## The mesh

- One `BufferGeometry` for each chunk of 32, with typed arrays for `position`, `normal`, `uv` or colour and a 32-bit index. The manual's
  [voxel page](https://threejs.org/manual/#en/voxel-geometry) is still the shortest correct example. It has no merging and no threads.
- Set `boundingSphere` yourself from the chunk's size: computing it from the corners costs time and is not needed.
- **Free it.** Taking a mesh out of the scene keeps its buffers on the graphics card. Call `geometry.dispose()` at each rebuild and each unload. `renderer.info.memory.geometries` has to
  level off while one walks for five minutes. Phones end the page without an error when it does not.
- Two materials: one solid, one for water and glass with `transparent` and without `depthWrite`.
- A fast change of many chunks: refill buffers that have spare room (`setDrawRange`), and do not make new ones.

## Threads

A module worker takes the numbers of the chunk with one layer round it and gives typed arrays back as transferables. That needs no headers. `SharedArrayBuffer` needs the two isolation
headers on the server (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`); some local servers send them and the host does not. Keep a
version number for each chunk and drop answers that are too old.

Ask for the next chunk when an answer arrives and not once in each frame: on a slow computer the first way was ready in 3 s and the second in 17.

A small closed world needs no worker: a chunk of 32 takes one or two milliseconds. Do a few in each frame, nearest first.

## Many chunks, many cubes

- `BatchedMesh` draws many geometries with one material. On WebGL that is a large gain. WebGPU has no such call, so there it is one draw for each chunk that is seen: make chunks larger.
- `InstancedMesh` for loose cubes and chips, one for all, with a fixed number. Set `count` and shrink a chip before it goes.
- `WebGPURenderer` falls back to WebGL 2, has to be started with `await renderer.init()`, and is still called experimental in the manual. At the end of 2026 Firefox has WebGPU only on Windows and on
  Apple-silicon Macs, not on Linux or Android; in Chrome on Linux it depends on card and driver.

## Light and pictures

- Dark corners as a vertex attribute. Multiplied into everything (`vertexColors`) it also darkens the sunny side; that is acceptable for flat colours. Better into the indirect light only.
- `DataArrayTexture` for the block pictures: one layer for each kind, at most 256 are safe. Its default has no mipmaps: set `generateMipmaps`, `minFilter = NearestMipmapLinearFilter`,
  `magFilter = NearestFilter`, `anisotropy`, `wrapS` and `wrapT` to `RepeatWrapping`, and `colorSpace`.
- One `DirectionalLight` whose shadow box follows the player and is snapped to whole shadow pixels, or shadows crawl. From r186 on there is a `SunLight` with two cascades, an addon and not in the core.
- `Fog` in the colour of the sky, its end before the last chunk. It is mixed in after tone mapping, so a sky drawn by a shader of your own does not match it: mix the fog yourself with the
  same function that draws the sky, or keep the sky one plain colour near the ground.
- With `WebGLRenderer` a built-in material takes the picture layer, corner and light values through `onBeforeCompile`: add the attributes and a `varying` for each behind `#include <common>` in both shaders, one for
  `uv` too, because without a `map` there is none. Replace `#include <map_fragment>` with a read from the `sampler2DArray`, and multiply the corner value into `reflectedLight.indirectDiffuse` behind
  `#include <aomap_fragment>`. Read these names in the revision the project has. `WebGPURenderer` does not know `onBeforeCompile`, also not in its WebGL 2 fallback: there it is a node material in TSL.
- Leaves and plants with holes (`alphaTest`) throw full square shadows until the mesh gets a `customDepthMaterial` that reads the same layer.
- The simplest right way to light after a change: compute sky and lamps again for the 3 x 3 columns round it in the worker, and send only meshes whose values changed.

## Bodies

- The player: a box against the numbers. No physics library.
- Loose pieces: [Rapier](https://github.com/dimforge/rapier) (Apache-2.0), npm `@dimforge/rapier3d-compat`, has a collider made of voxels: `ColliderDesc.voxels(cells, size)`,
  `collider.setVoxel(x, y, z, filled)`. **In 0.20.0 and 0.21.0 a ball that crosses the border of such a collider ends the physics with `RuntimeError: unreachable`** (run in Node;
  [open report](https://github.com/dimforge/rapier/issues/1046)). Boxes, capsules and convex hulls ran through. So give a round piece `ColliderDesc.capsule(0, r)` in place of `ball(r)`. In 0.19.3 the balls ran through (its file for an import map is
  `rapier.mjs`; from 0.20.0 on it is `dist/rapier.mjs`), but every loose piece there needs `setCcdEnabled(true)`: without it 32 of 60 boxes thrown down at 20 m/s fell through a layer of 10 cm cubes. More in `engine-web:web-physics`. Neighbouring voxel colliders need `combineVoxelStates` once and `propagateVoxelChange` after each `setVoxel`, or
  bodies trip at the border. Splitting off pieces is your own work.
- Fixed steps, and a cap on the time of one frame: a tab that was in the background comes back with one very long frame. When a step itself is slow, do one and let the game run slower: catching up with
  three slow steps makes the next frame slower still.
- A crosshair or bar over the canvas needs `pointer-events: none`, or it swallows the clicks.

## Saving

IndexedDB with the place of the chunk as key and a version number in front. `localStorage` holds about 5 MB of text and stops the page while it writes. Save on a timer and on
`visibilitychange`; on a phone `beforeunload` does not come.

## Reading `.vox` in the page

three.js has `VOXLoader`. From r182 on it returns an object with `scene` (use it, and if it is null build the parts from `chunks`). It shows all frames of an animation at once and ignores hidden objects and
materials. A `.glb` made beforehand is smaller and keeps the names.

## Tests

- Data and mesher with `node --test`: they need no browser. Keep them free of imports from three.js.
- Then with real input, as the skill says: dig at a chunk border on each axis, dig at negative places, reload and look at the edits, run in one direction for a minute and read `renderer.info`.
- The slowest of the frames while digging, not the average.

## Sources

[Voxel geometry](https://threejs.org/manual/#en/voxel-geometry), [freeing objects](https://threejs.org/manual/pages/how-to-dispose-of-objects.html), [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html) and
[what WebGPU makes of it](https://github.com/mrdoob/three.js/pull/35259), [WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer.html),
[VOXLoader](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/loaders/VOXLoader.js); [SharedArrayBuffer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer);
[changes of rapier.js](https://github.com/dimforge/rapier/blob/master/bindings/typescript/CHANGELOG.md); a voxel survival game on three.js to look at: [Highvale](https://discourse.threejs.org/t/highvale-a-voxel-survival-game-on-three-js-webgpu-playable-in-the-browser/95701).
