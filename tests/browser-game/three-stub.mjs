// Stand-in for three.js so the template's main.js can boot in node. It checks our wiring, not the
// library: every class main.js uses must be listed here, and nothing is drawn.
const vector = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }) } })

class Object3D {
  position = vector()
  rotation = vector()
  visible = true
  children = []
  add(...objects) { this.children.push(...objects) }
}

export class Scene extends Object3D {}
export class Color { constructor(hex) { this.hex = hex } }
export class Mesh extends Object3D {
  isMesh = true
  constructor(geometry, material) { super(); Object.assign(this, { geometry, material }) }
}
export class BoxGeometry { constructor(...size) { this.size = size } }
export class PlaneGeometry extends BoxGeometry {}
export class SphereGeometry extends BoxGeometry {}
export class MeshStandardMaterial { constructor(options) { Object.assign(this, options) } }
export class HemisphereLight extends Object3D {}
export class DirectionalLight extends Object3D {
  target = new Object3D()
  shadow = { mapSize: vector(), camera: { updateProjectionMatrix() {} } }
}
export class PerspectiveCamera extends Object3D {
  lookedAt = null
  updateProjectionMatrix() {}
  lookAt(x, y, z) { this.lookedAt = { x, y, z } }
}
export class WebGLRenderer {
  static last = null
  shadowMap = { enabled: false }
  info = { render: { calls: 0 } }
  constructor(options) {
    if (!options?.canvas) throw new Error('main.js must hand the renderer its canvas')
    this.options = options
    WebGLRenderer.last = this
  }
  setPixelRatio(ratio) { this.pixelRatio = ratio }
  setSize(width, height) { this.size = { width, height } }
  setAnimationLoop(callback) { this.loop = callback }
  render(scene, camera) {
    this.info.render.calls = scene.children.filter((c) => c.isMesh && c.visible).length
    this.camera = camera
  }
}
