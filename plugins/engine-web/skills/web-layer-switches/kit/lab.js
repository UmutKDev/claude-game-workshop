// The test bench of the technique cards: one scene, twelve techniques, a switch for each.
// lab.html?off=fur,bloom starts without them, ?bare=1 without all, ?panel=0 hides the switches for a picture.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js'
import { stoneBlocks, marble } from './surface.js'
import { addFur } from './fur.js'
import { createMirrorFloor } from './mirror-floor.js'
import { AirPass } from './air.js'
import { createDust } from './dust.js'

const NAMES = {
  poly: 'High poly mesh', texture: 'Procedural texture', normal: 'Normal map', gi: 'Global illumination', shadow: 'Soft shadows',
  env: 'Environment map', mirror: 'Planar reflection', fur: 'Fur shells', shafts: 'Volumetric light', fog: 'Atmospheric fog',
  bloom: 'Bloom', tone: 'Tone mapping',
}
const query = new URLSearchParams(location.search)
const off = new Set(query.has('bare') ? Object.keys(NAMES) : (query.get('off') ?? '').split(',').filter(Boolean))
const on = (name) => !off.has(name)

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
document.body.append(renderer.domElement)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 80)
camera.position.set(0.9, 1.5, 5.9)
camera.lookAt(0.1, 1.2, 0)

// --- Textures from code ---
const picture = (data, size, srgb, repeat) => {
  const map = new THREE.DataTexture(data, size, size)
  if (srgb) map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(...repeat)
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter // without the smaller copies distant stone glitters
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
const surfaced = []
function stone(baked, repeat, plain, extra = {}) {
  const maps = {
    map: picture(baked.color, baked.size, true, repeat),
    roughnessMap: picture(baked.rough, baked.size, false, repeat),
    normalMap: picture(baked.normal, baked.size, false, repeat),
  }
  const material = new THREE.MeshStandardMaterial({ roughness: 1, ...extra })
  surfaced.push(() => {
    material.map = on('texture') ? maps.map : null
    material.roughnessMap = on('texture') ? maps.roughnessMap : null
    material.roughness = on('texture') ? 1 : 0.8
    material.color.set(on('texture') ? 0xffffff : plain)
    material.normalMap = on('normal') ? maps.normalMap : null
    material.needsUpdate = true
  })
  return material
}
const wall = stone(stoneBlocks({ seed: 4, rows: 8 }), [1, 1], 0x8d8577)
const slabs = stone(marble({ slabs: 4, tone: 0.36, vein: -0.2 }), [3, 3], 0x3c3e42)

// --- The place ---
const cast = (mesh) => { mesh.castShadow = mesh.receiveShadow = true; return mesh }
const box = (w, h, d, x, y, z, material) => {
  const geometry = new THREE.BoxGeometry(w, h, d)
  // One texture for every two metres, whatever the size of the wall.
  const uv = geometry.attributes.uv, n = geometry.attributes.normal, p = geometry.attributes.position
  for (let i = 0; i < uv.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.5, top = Math.abs(n.getY(i)) > 0.5
    uv.setXY(i, (side ? p.getZ(i) + z : p.getX(i) + x) / 2, (top ? p.getZ(i) + z : p.getY(i) + y) / 2)
  }
  const mesh = cast(new THREE.Mesh(geometry, material))
  mesh.position.set(x, y, z)
  scene.add(mesh)
  return mesh
}
const floor = createMirrorFloor({ width: 12, depth: 12, material: slabs, resolution: 1024, simplify: (yes) => furry.forEach((fur) => fur.setLayers(yes ? 12 : 48)) })
scene.add(floor)
// Back: three tall windows, so the sun comes towards the camera and the shafts stand side by side.
box(12, 1.3, 0.4, 0, 0.65, -3.6, wall)
box(12, 0.7, 0.4, 0, 4.65, -3.6, wall)
for (const [x, w] of [[-4.6, 4], [-1.1, 1.6], [1.4, 1.9], [5.1, 4]]) box(w, 3, 0.4, x, 2.8, -3.6, wall)
box(0.4, 5, 9, -3.7, 2.5, 0.6, wall)                                 // left
const cloth = new THREE.MeshStandardMaterial({ color: 0xb3171b, roughness: 0.95 })
box(0.3, 5, 9, 3.7, 2.5, 0, cloth)                                   // right: a red wall that lends its colour to the room
box(8, 0.3, 9, 0.2, 5.2, 0, wall)                                    // ceiling

// --- Things with many or few triangles ---
const shapes = []
const profile = [[0, 0], [0.34, 0], [0.36, 0.05], [0.26, 0.12], [0.2, 0.2], [0.33, 0.42], [0.43, 0.66], [0.42, 0.86], [0.3, 1.06], [0.17, 1.18], [0.16, 1.27], [0.24, 1.33], [0.23, 1.36], [0.13, 1.3]]
function vase(x, z, color, scale) {
  const mesh = cast(new THREE.Mesh(undefined, new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 })))
  mesh.position.set(x, 0, z)
  mesh.scale.setScalar(scale)
  scene.add(mesh)
  shapes.push(() => {
    const curve = new THREE.SplineCurve(profile.map(([a, b]) => new THREE.Vector2(a, b)))
    mesh.geometry.dispose()
    mesh.geometry = new THREE.LatheGeometry(on('poly') ? curve.getPoints(90) : profile.map(([a, b]) => new THREE.Vector2(a, b)), on('poly') ? 96 : 9)
    if (!on('poly')) { mesh.geometry = mesh.geometry.toNonIndexed(); mesh.geometry.computeVertexNormals() }
  })
}
vase(1.95, -1.7, 0x1e4c5e, 1.25)
vase(-2.35, -2.3, 0xc9b28a, 0.95)

const bulb = new THREE.Mesh(undefined, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, emissiveIntensity: 14 }))
bulb.position.set(1.95, 1.98, -1.7)
scene.add(bulb)
shapes.push(() => { bulb.geometry.dispose(); bulb.geometry = new THREE.SphereGeometry(0.16, on('poly') ? 48 : 7, on('poly') ? 32 : 5) })
const lamp = new THREE.PointLight(0xffa040, 7, 7, 2)
lamp.position.copy(bulb.position)
scene.add(lamp)

// --- The animal ---
const animal = new THREE.Group()
animal.position.set(-0.25, 0, 0.3)
animal.rotation.y = 0.28
scene.add(animal)
const skin = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
const dark = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.12 })
const part = (radius, [x, y, z], [sx, sy, sz], material = skin) => {
  const mesh = cast(new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), material))
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  animal.add(mesh)
  return mesh
}
const body = part(0.62, [0, 0.66, 0], [1, 1.05, 0.95])
const head = part(0.46, [0, 1.5, 0.16], [1.1, 0.95, 0.98])
const furry = [
  [body, {}],
  // Short hair round the eyes and nose, or the face disappears.
  [head, { short: (p) => THREE.MathUtils.smoothstep(Math.hypot(p.x * 0.9, p.y + 0.05, p.z - 0.46), 0.1, 0.42) * 0.85 + 0.15 }],
  [part(0.17, [-0.36, 1.88, 0.06], [1, 1.15, 0.6]), { length: 0.07 }],
  [part(0.17, [0.36, 1.88, 0.06], [1, 1.15, 0.6]), { length: 0.07 }],
  [part(0.2, [-0.3, 0.14, 0.42], [1, 0.7, 1.35]), { length: 0.05 }],
  [part(0.2, [0.3, 0.14, 0.42], [1, 0.7, 1.35]), { length: 0.05 }],
  [part(0.17, [-0.6, 0.8, 0.26], [0.85, 1.5, 0.9]), { length: 0.08 }],
  [part(0.17, [0.6, 0.8, 0.26], [0.85, 1.5, 0.9]), { length: 0.08 }],
].map(([mesh, options]) => addFur(mesh, { length: 0.13, layers: 48, spacing: 0.009, root: 0x1e0f06, tip: 0xd08a45, ...options }))
for (const x of [-0.17, 0.17]) part(0.062, [x, 1.57, 0.6], [1, 1.15, 0.7], dark)
part(0.075, [0, 1.42, 0.645], [1.25, 0.8, 0.8], dark)

// --- Light ---
const sun = new THREE.DirectionalLight(0xffd9a0, 16)
sun.position.set(-3.6, 7.6, -9)
sun.target.position.set(0.3, 0, 0.6)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 20 })
sun.shadow.normalBias = 0.02
scene.add(sun, sun.target)
const dust = createDust(sun, { center: new THREE.Vector3(0, 2.4, 0), size: new THREE.Vector3(7, 4.6, 7) })
scene.add(dust)
const fill = new THREE.HemisphereLight(0x9db7d6, 0x4a4038, 0.55)
scene.add(fill)

// The sky as a picture: it lights the scene and stands in every polished thing.
const skyScene = new THREE.Scene()
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 way; void main() {
    vec3 w = normalize(way);
    vec3 sky = mix(vec3(1.0, .72, .45), vec3(.18, .34, .62), smoothstep(0.0, .55, w.y));
    vec3 color = mix(vec3(.10, .085, .07), sky, smoothstep(-.04, .04, w.y));
    color += vec3(1.0, .75, .45) * 18.0 * smoothstep(.985, .998, dot(w, normalize(vec3(-3.9, 7.6, -9.6))));
    gl_FragColor = vec4(color, 1.0); }`,
})))
const pmrem = new THREE.PMREMGenerator(renderer)
const sky = pmrem.fromScene(skyScene).texture
scene.background = sky

// Light that bounces: a grid of points at which the light from all sides was measured once.
const probes = new LightProbeGridWebGL(7.4, 5, 7.6, 8, 5, 8)
probes.position.set(0, 2.55, 0.1)
probes.intensity = 1
scene.add(probes)

// --- The frame: scene, air, bloom, then tone mapping last ---
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)
const composer = new EffectComposer(renderer, target)
composer.setPixelRatio(renderer.getPixelRatio())
composer.setSize(innerWidth, innerHeight)
composer.addPass(new RenderPass(scene, camera))
const air = new AirPass(camera, sun, { density: 0.07, height: 5, forward: 0.45, fogColor: 0x20262e, steps: 40, far: 13 })
composer.addPass(air)
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.06, 0.6, 1.2)
composer.addPass(bloom)
composer.addPass(new OutputPass())

function apply() {
  surfaced.forEach((f) => f())
  shapes.forEach((f) => f())
  for (const fur of furry) fur.visible = on('fur')
  // The picture of the sky is light that comes from everywhere, also through walls. In a room it stays weak.
  scene.environment = on('env') ? sky : null
  scene.environmentIntensity = 0.3
  sun.shadow.radius = on('shadow') ? 5 : 0
  floor.look.mirrorStrength.value = on('mirror') ? 0.18 : 0
  floor.look.mirrorEdge.value = on('mirror') ? 0.8 : 0
  air.enabled = on('fog') || on('shafts')
  air.material.uniforms.shafts.value = on('shafts') ? 1 : 0
  dust.visible = on('shafts')
  air.material.uniforms.fogColor.value.set(on('fog') ? 0x20262e : 0x000000)
  bloom.enabled = on('bloom')
  renderer.toneMapping = on('tone') ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
  renderer.toneMappingExposure = on('tone') ? 1.25 : 1
  if (on('gi') && !probes.userData.measured) { // once: nothing here moves the light or a wall
    probes.userData.measured = true
    for (const fur of furry) fur.visible = false // measuring needs the big surfaces, not the hair
    probes.bake(renderer, scene, { cubemapSize: 16, near: 0.05, far: 30, bounces: 2 })
    for (const fur of furry) fur.visible = on('fur')
  }
  probes.visible = on('gi')
  fill.intensity = on('gi') ? 0.05 : 0.5
}
apply()

const set = (key, wanted) => { wanted ? off.delete(key) : off.add(key); apply() }
const panel = document.getElementById('panel')
if (query.get('panel') === '0') panel.remove()
for (const [key, name] of Object.entries(NAMES)) {
  const label = document.createElement('label'), input = document.createElement('input')
  input.type = 'checkbox'
  input.checked = on(key)
  input.onchange = () => set(key, input.checked)
  label.append(input, ` ${name}`)
  panel.append(label)
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  composer.setSize(innerWidth, innerHeight)
})

let frames = 0
renderer.setAnimationLoop(() => {
  composer.render()
  window.__lab = { frames: ++frames, composer, set, off: [...off], calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
})
