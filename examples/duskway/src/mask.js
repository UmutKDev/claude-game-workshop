// The standing enemies of the drawn moment in flat white, the runner, sleepers and the fallen in grey and everything
// else in black, for scripts/frame-values.mjs of the render-pipeline plugin: white is measured, black is
// ground, grey is neither. A wall in front of a figure still hides it. What is see-through (glow, dust, contact
// patches) is left out, and a cape hangs without its swing. Written against three.js r188.
export function drawMask({ THREE, renderer, scene, camera }, { enemies, runner }, state) {
  const flat = (options) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, side: THREE.DoubleSide, ...options })
  const paint = { standing: flat({ color: 0xffffff }), apart: flat({ color: 0x808080 }), rest: flat({ color: 0x000000 }), none: flat({ visible: false }) }
  const role = new Map()
  for (const { id, hp, wokeAt } of state.enemies) enemies[id].root.traverse((part) => role.set(part, hp > 0 && wokeAt ? 'standing' : 'apart'))
  runner.traverse((part) => role.set(part, 'apart'))
  const kept = []
  scene.traverse((object) => {
    if (!object.material) return
    kept.push([object, object.material])
    const solid = object.isMesh && [object.material].flat().every((m) => m.visible && !m.transparent)
    object.material = paint[solid ? role.get(object) ?? 'rest' : 'none']
  })
  const { background } = scene
  const clear = [renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha()]
  scene.background = null
  renderer.setClearColor(0x000000, 1)
  renderer.setRenderTarget(null)
  renderer.render(scene, camera)
  renderer.setClearColor(...clear)
  scene.background = background
  for (const [object, material] of kept) object.material = material
  for (const material of Object.values(paint)) material.dispose()
}
