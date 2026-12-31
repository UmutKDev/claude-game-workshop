// Air one can see: fog that lies low, and light that shows its way through it. A pass for EffectComposer that
// walks along each line of sight and asks the shadow map at every step whether the sun reaches this point, so
// the shafts come from the real windows and trees of the scene. three.js r188, WebGLRenderer, PCFShadowMap.
import * as THREE from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const IDENTITY = 'void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'

export class AirPass extends Pass {
  /** The composer's target needs a depthTexture. `light` is a DirectionalLight that casts shadows. */
  constructor(camera, light, { density = 0.05, height = 3, ground = 0, steps = 24, near = 0, far = 40, forward = 0.6, fogColor = 0x8fa3b8, shafts = 1 } = {}) {
    super()
    this.camera = camera
    this.light = light
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null }, tDepth: { value: null }, tShadow: { value: null },
        shadowMatrix: { value: new THREE.Matrix4() }, toWorld: { value: new THREE.Matrix4() },
        eye: { value: new THREE.Vector3() }, sunWay: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color() },
        fogColor: { value: new THREE.Color(fogColor) }, density: { value: density }, fogHeight: { value: height },
        ground: { value: ground }, near: { value: near }, far: { value: far }, forward: { value: forward }, shafts: { value: shafts },
      },
      defines: { STEPS: steps },
      vertexShader: `varying vec2 vUv; ${IDENTITY}`,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tDiffuse, tDepth; uniform highp sampler2DShadow tShadow;
        uniform mat4 shadowMatrix, toWorld;
        uniform vec3 eye, sunWay, sunColor, fogColor;
        uniform float density, fogHeight, ground, near, far, forward, shafts;
        float sunAt(vec3 p) {
          vec3 s = (shadowMatrix * vec4(p, 1.0)).xyz;
          if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
          return texture(tShadow, s);
        }
        void main() {
          vec4 point = toWorld * vec4(vec3(vUv, texture2D(tDepth, vUv).r) * 2.0 - 1.0, 1.0);
          vec3 way = point.xyz / point.w - eye;
          float whole = min(length(way), far);
          way = normalize(way);
          // Another start for each pixel turns visible slices into fine grain.
          float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          float g = forward, c = dot(way, sunWay);
          float toEye = (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); // brighter when one looks towards the sun
          float begin = min(near, whole), pass_ = 1.0, stride = (whole - begin) / float(STEPS);
          vec3 air = vec3(0.0);
          for (int i = 0; i < STEPS; i++) {
            vec3 p = eye + way * (begin + (float(i) + start) * stride);
            float thick = density * exp(-max(p.y - ground, 0.0) / fogHeight) * stride;
            vec3 lit = fogColor + sunColor * sunAt(p) * toEye * shafts;
            air += pass_ * lit * (1.0 - exp(-thick));
            pass_ *= exp(-thick);
          }
          vec4 scene = texture2D(tDiffuse, vUv);
          gl_FragColor = vec4(scene.rgb * pass_ + air, scene.a);
        }`,
      depthTest: false, depthWrite: false,
    })
    this.quad = new FullScreenQuad(this.material)
  }

  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms, { camera, light } = this
    u.tDiffuse.value = readBuffer.texture
    u.tDepth.value = readBuffer.depthTexture
    u.tShadow.value = light.shadow.map.depthTexture
    u.shadowMatrix.value.copy(light.shadow.matrix)
    u.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    u.eye.value.setFromMatrixPosition(camera.matrixWorld)
    u.sunWay.value.subVectors(light.getWorldPosition(new THREE.Vector3()), light.target.getWorldPosition(new THREE.Vector3())).normalize()
    u.sunColor.value.copy(light.color).multiplyScalar(light.intensity)
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer)
    this.quad.render(renderer)
  }

  dispose() {
    this.material.dispose()
    this.quad.dispose()
  }
}
