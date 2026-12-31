# Voxels in Unity

The Unity form of `game-genres:voxel-game`. Load that skill first if the `game-genres` plugin is installed; if it is not, name it to the user as a suggestion. It
decides which kind of voxel game it is and holds the rules and the tests. This page says what Unity does with them.

Read on 2026-12-31 in the documentation of Unity 6.0 to 6.7. Nothing here was run: no Unity was at hand. Names change between these versions, so
confirm each in the project's own.

## Own mesher or package

An own mesher with jobs is the usual way. There are packages for sale (Voxel Play, Voxelica and others); none was tried or compared here, so name them only with that
sentence. A game that only looks voxel needs neither: import the models. For a `.glb` Unity needs its package glTFast (`com.unity.cloud.gltfast`): name it to the user, or export FBX.

## The mesh

1. Voxels in a `NativeArray<byte>` or `<ushort>`, meshing in a Burst job.
2. `Mesh.AllocateWritableMeshData(n)` once for many chunks. In the job `MeshData.SetVertexBufferParams`, `GetVertexData`, `SetIndexBufferParams`, `GetIndexData`, then `subMeshCount = 1` and
   `SetSubMesh(0, new SubMeshDescriptor(0, indexCount))`, without which nothing is drawn; on the main thread `Mesh.ApplyAndDisposeWritableMeshData`. `IndexFormat.UInt32` when a chunk can pass 65,535 corners.
3. `MeshUpdateFlags.DontRecalculateBounds` and `DontValidateIndices` save time when your own numbers are right. Set the bounds yourself.
4. One pooled `GameObject` for each chunk with one drawn mesh and one collider mesh that are used again. A mesh made by code is not freed with its object: `Destroy` it.
   One project lost 1,305 meshes in three rebuilds that way.

Measured by others: 1.07 ms for the data, 0.58 for the mesh, 0.57 for a merged collider mesh of 16 x 100 x 16 in plain C# in the editor on a Ryzen 9 7900X.
On a Galaxy S23 Plus, 1,024 pieces of 16 cubed in 80 to 130 ms with Burst.

## Colliders

- `Physics.BakeMesh` in a job, then `sharedMesh`. The collider takes the baked result only when the `cookingOptions` are the same, the scale is not skewed and the mesh was not touched
  since. Otherwise it bakes again on the main thread, and the stop is back.
- The parameter changed: an `int` in 6.0, `EntityId` beside it in 6.3, only `EntityId` from 6.5 on (`mesh.GetEntityId()`, `NativeArray<EntityId>`). It has 8 bytes since: do not put it
  into an `int`.
- Clean generated meshes may leave out `EnableMeshCleaning`, `WeldColocatedVertices` and `CookForFasterSimulation`.
- The mesh must be readable in a build. Works in the editor and not in the build: look there first.
- A mesh collider that is not convex cannot sit on a moving `Rigidbody`. Loose pieces get a few boxes.
- The player needs no collider of the world: test a box against the numbers. Then free bodies do not feel the world, so keep colliders near them.

## Drawing

- `Texture2DArray` for the block pictures, all of one size and format, made by code or by the importer.
- Every chunk has its own mesh, so the GPU Resident Drawer helps props and hardly chunks. It leaves out renderers with a `MaterialPropertyBlock`.
- Instanced drawing without objects: `Graphics.RenderMeshIndirect`. `DrawMeshInstancedIndirect` is marked obsolete.
- The Built-in Render Pipeline is on its way out since 6.5. New work goes into URP or HDRP.
- For ground made at run time: corners and flood-filled light in the vertices, ambient light from the sky, one sun with cascades. Adaptive Probe Volumes are
  baked in the editor and fit fixed levels only.

## Tests

- Data and mesher as Edit Mode tests; they need no scene. With the editor open, `unity-editor-loop` runs them. Without it: `Unity -batchmode -runTests -projectPath <project> -testPlatform EditMode -testResults <file.xml>`, while no
  other editor has the project open.
- In the Profiler, the frame in which `sharedMesh` is set: no mesh bake on the main thread.
- Build the world three times and compare the number of loaded meshes in the Memory Profiler.
- One build for a player, and a ray against each kind of chunk.

## Sources

Unity 6.7: [MeshData](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/mesh/meshdata), [BakeMesh](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/physics/bakemesh),
[RenderMeshIndirect](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/rendermeshindirect), [what is new](https://docs.unity.com/en-us/engine/6000.7/manual/whats-new/unity67),
[upgrade to 6.5](https://docs.unity.com/en-us/engine/6000.5/manual/upgrade-guides/upgrade-guide-unity65); [collider types and their cost](https://docs.unity3d.com/Manual/physics-optimization-cpu-collider-types.html);
[a measured open project](https://github.com/gokulgit59/voxel-terrain-unity); [the phone](https://habr.com/ru/articles/1064472/).
