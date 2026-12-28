// The small tools the layers of stages 2, 3, 4 and 6 share. They import nothing: three.js comes
// in through ctx, so node can load the stage files without it.

// A layer that draws. It needs three.js: the node tests enter the real layer list with an empty
// ctx (tests/view.test.mjs), and there such a layer builds nothing and does nothing. `render`, for
// a layer that draws the final image, is on the layer only while it is entered, so with nothing
// built no layer claims the frame.
export function drawn(id, { enter, exit, render, ...others }) {
  let built = false
  const layer = {
    id,
    enter(ctx) {
      if (!ctx.THREE) return
      enter(ctx)
      built = true
      if (render) layer.render = render
    },
    exit(ctx) {
      if (!built) return
      built = false
      delete layer.render
      exit(ctx)
    },
  }
  for (const [method, run] of Object.entries(others)) layer[method] = (...args) => { if (built) run(...args) }
  return layer
}

// Remembers every property a layer's enter changes, so that its exit puts each one back, last
// change first. A material is marked for a new program on both ways: adding or removing a map
// changes its shader.
export function changes() {
  const list = []
  const mark = (target) => { if (target.isMaterial) target.needsUpdate = true }
  return {
    set(target, key, value) {
      list.push([target, key, target[key]])
      target[key] = value
      mark(target)
    },
    // For a Vector3 or a Color that three.js does not let a caller replace, such as object.position.
    copy(target, value) {
      list.push([target, null, target.clone()])
      target.copy(value)
    },
    undo() {
      for (const [target, key, before] of list.reverse()) {
        if (key === null) target.copy(before)
        else target[key] = before
        mark(target)
      }
      list.length = 0
    },
  }
}

// One geometry and one material drawn `count` times: one InstancedMesh, or with ?instancing=0 the
// same pieces as separate meshes under one group, so the draw calls of the two can be compared
// (perf-budget:draw-calls-and-instancing). Either way: object goes into the scene, put(i, matrix)
// places piece i, and each(f) reaches every mesh, for a flag such as castShadow.
export function repeated(ctx, geometry, material, count) {
  const { THREE } = ctx
  if (ctx.options.instancing) {
    const mesh = new THREE.InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false // pieces move, and the bounds of a batch are not kept up with them
    return { object: mesh, put(i, matrix) { mesh.setMatrixAt(i, matrix); mesh.instanceMatrix.needsUpdate = true }, each: (f) => f(mesh) }
  }
  const group = new THREE.Group()
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.matrixAutoUpdate = false
    mesh.frustumCulled = false // the same pieces reach the renderer in both forms, so only the batching differs
    group.add(mesh)
  }
  return { object: group, put(i, matrix) { group.children[i].matrix.copy(matrix); group.children[i].matrixWorldNeedsUpdate = true }, each: (f) => group.children.forEach(f) }
}

// The size of a mesh's geometry in its own axes: { width, height, depth }.
export function sizeOf(ctx, mesh) {
  mesh.geometry.computeBoundingBox()
  const size = mesh.geometry.boundingBox.getSize(new ctx.THREE.Vector3())
  return { width: size.x, height: size.y, depth: size.z }
}
