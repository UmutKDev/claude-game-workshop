// Dust that drifts through a room and lights up only where the sun reaches it: what people mean by "light in a dusty room".
// The motes ask the sun's shadow map, as air.js does. three.js r188, WebGLRenderer, PCFShadowMap.
import * as THREE from 'three'

/** `center` and `size` are the box that holds the dust. `strength` is how bright a mote in the sun is. */
export function createDust(sun, { center = new THREE.Vector3(0, 2, 0), size = new THREE.Vector3(7, 4, 7), count = 4000, strength = 0.4 } = {}) {
  const places = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    places.set([center.x + (Math.random() - 0.5) * size.x, center.y + (Math.random() - 0.5) * size.y, center.z + (Math.random() - 0.5) * size.z], i * 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3))
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, tall: { value: 1 }, tShadow: { value: null }, shadowMatrix: { value: null }, color: { value: new THREE.Color() } },
    vertexShader: `
      uniform float time, tall; uniform mat4 shadowMatrix; uniform highp sampler2DShadow tShadow;
      varying float vLight;
      void main() {
        vec3 own = fract(position * 7.31);
        vec3 p = position + 0.25 * sin(time * (0.1 + 0.12 * own) + own.yzx * 6.283);
        vec4 view = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * view;
        // 5 to 14 mm wide, most of them small. Below two pixels a mote gets fainter and not smaller, or it flickers.
        float wide = mix(0.005, 0.014, pow(own.x, 4.0)) * projectionMatrix[1][1] * tall * 0.5 / -view.z;
        gl_PointSize = clamp(wide, 2.0, 8.0);
        vLight = texture(tShadow, (shadowMatrix * vec4(p, 1.0)).xyz) * min(wide / 2.0, 1.0)
          * smoothstep(0.3, 1.2, -view.z) * (0.55 + 0.45 * sin(time * (0.6 + own.y) + own.z * 6.283));
      }`,
    fragmentShader: `
      uniform vec3 color; varying float vLight;
      void main() { gl_FragColor = vec4(color * vLight * pow(max(1.0 - 2.0 * length(gl_PointCoord - 0.5), 0.0), 1.5), 1.0); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  })
  const dust = new THREE.Points(geometry, material)
  dust.frustumCulled = false
  const view = new THREE.Vector4()
  dust.onBeforeRender = (renderer) => {
    const u = material.uniforms
    u.time.value = performance.now() / 1000
    u.tShadow.value = sun.shadow.map.depthTexture
    u.shadowMatrix.value = sun.shadow.matrix
    u.color.value.copy(sun.color).multiplyScalar(sun.intensity * strength)
    u.tall.value = renderer.getCurrentViewport(view).w
    material.uniformsNeedUpdate = true
  }
  return dust
}
