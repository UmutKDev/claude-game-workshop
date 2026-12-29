// The one composer of stage 8: render pass, bloom, one small shader pass for the grade and the
// vignette, output pass (design/tdd.md). The three layers of the stage share it: it is made when
// the first of them enters and disposed of when the last one exits, so without stage 8 scene.js
// draws straight to the canvas.
// Written against three.js r188. Each class was confirmed in the file the import map loads
// (three@0.188.0/examples/jsm/postprocessing/): EffectComposer(renderer, renderTarget),
// RenderPass(scene, camera), UnrealBloomPass(resolution, strength, radius, threshold),
// ShaderPass(shader) and OutputPass().

// node loads the stage files without three.js (tests/view.test.mjs), so the addons load only in a page.
const ADDONS = ['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'ShaderPass', 'OutputPass']
const addons = typeof document === 'undefined' ? {} : Object.assign({}, ...await Promise.all(ADDONS.map((name) => import(`three/addons/postprocessing/${name}.js`))))

// Bloom. The threshold is a luminance in linear light. On capture point P2 the lightest lit
// surface, the staff, is at about 0.55, so no stone, kerb or cloak blooms. The hit accent of stage
// 7 (#fff3d0, drawn unlit) is at 0.90 and does; the marks and the horizon are raised above the
// threshold by row 14 itself (src/stages/8-finishing.js).
export const BLOOM = Object.freeze({ strength: 0.42, radius: 0.5, threshold: 0.85 })
const SAMPLES = 4 // the composer draws into its own target, which needs its own edge smoothing

// The finishing pass works on linear light, before the output pass. A pixel brighter than white is
// brought back along its own hue, so an ember stays an ember and does not clip to yellow. Then the
// grade, the same on every frame: shadows towards indigo, lights towards amber, a little more
// colour. Then the vignette, by distance from the middle of the frame.
const FINISH = {
  uniforms: { tDiffuse: { value: null }, grade: { value: 0 }, vignette: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float grade; uniform float vignette; varying vec2 vUv;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c /= max(1.0, max(c.r, max(c.g, c.b)));
      vec3 toned = c * mix(vec3(0.90, 0.92, 1.10), vec3(1.07, 1.0, 0.92), smoothstep(0.0, 0.45, dot(c, LUMA)));
      toned = max(mix(vec3(dot(toned, LUMA)), toned, 1.12), 0.0);
      c = mix(c, toned, grade);
      c *= 1.0 - vignette * 0.3 * smoothstep(0.42, 0.9, length(vUv - 0.5) * 1.42);
      gl_FragColor = vec4(c, 1.0);
    }`,
}

let shared = null

// Takes the composer, making it for the first taker. Returns { bloom, finish }: a layer switches
// bloom.enabled or a uniform of the finishing pass, and hands the composer back in its exit.
export function take(ctx) {
  if (!shared) {
    const { THREE, renderer, scene, camera, size } = ctx
    const { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass } = addons
    const target = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: SAMPLES })
    const composer = new EffectComposer(renderer, target)
    // The scene is drawn into the second of the composer's two targets. The first only takes full-screen passes, so it needs no edge smoothing and no depth: that is most of its memory.
    Object.assign(composer.renderTarget1, { samples: 0, depthBuffer: false })
    const bloom = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), BLOOM.strength, BLOOM.radius, BLOOM.threshold)
    bloom.enabled = false
    const finish = new ShaderPass(FINISH)
    const passes = [new RenderPass(scene, camera), bloom, finish, new OutputPass()]
    for (const pass of passes) composer.addPass(pass)
    shared = { composer, passes, bloom, finish: finish.uniforms, takers: 0 }
    resize(ctx)
  }
  shared.takers++
  return shared
}

export function give() {
  if (--shared.takers) return
  for (const pass of shared.passes) pass.dispose?.()
  shared.composer.dispose()
  shared = null
}

export function resize(ctx) {
  shared.composer.setPixelRatio(ctx.renderer.getPixelRatio())
  shared.composer.setSize(ctx.size.width, ctx.size.height)
}

// Draws the frame. The composer is handed a fixed time step: no pass here uses one, and the wall
// clock its own timer reads never reaches the picture.
export const render = () => shared.composer.render(0)
