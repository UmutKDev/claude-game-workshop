// The sky of stage 6 as one dome round the camera: a gradient by elevation, two layers of streaked
// cloud lit from the horizon, a few stars and a low moon over the end of the road. The colours are
// uniforms that the mood of the region writes. Written against three.js r188.

const VERTEX = `
varying vec3 vWay;
void main() {
  vWay = position;
  vec4 at = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
  gl_Position = at.xyww; // always the farthest thing in the frame
}`
const FRAGMENT = `
uniform vec3 skyLow; uniform vec3 skyMiddle; uniform vec3 skyTop; uniform vec3 cloud; uniform vec3 moon;
uniform vec3 moonWay; uniform float seconds; uniform float glow;
varying vec3 vWay;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float streaks(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.7) * 0.28 + noise(p * 4.3 + 9.1) * 0.17; }
void main() {
  vec3 way = normalize(vWay);
  float up = way.y; // the sine of the elevation: 0.1 is about 6 degrees
  vec3 c = mix(skyLow, skyMiddle, smoothstep(0.0, 0.17, up));
  c = mix(c, skyTop, smoothstep(0.12, 0.6, up));
  float toMoon = max(0.0, dot(way, moonWay));
  c += moon * glow * (0.14 * pow(toMoon, 60.0) + 0.08 * pow(toMoon, 8.0));
  // Clouds: long in the direction of the horizon, thin overhead. Two pictures, one by east and west
  // and one by north and south, so that there is no bearing at which the sky has a seam.
  vec2 flatWay = normalize(way.xz);
  float drift = seconds * 0.004;
  float cover = 0.5 * streaks(vec2(flatWay.x * 3.4 + drift, up * 15.0)) + 0.5 * streaks(vec2(flatWay.y * 3.4 - drift + 7.0, up * 13.0 + 4.0));
  float bank = smoothstep(0.49, 0.68, cover) * smoothstep(0.0, 0.05, up) * (1.0 - smoothstep(0.32, 0.62, up));
  float lit = 0.55 + 0.45 * (1.0 - smoothstep(0.0, 0.35, up)) + 0.5 * pow(toMoon, 12.0);
  c = mix(c, cloud * lit, bank * 0.62);
  vec2 field = vec2(atan(way.x, -way.z) * 90.0, up * 110.0);
  float star = step(0.992, hash(floor(field))) * (1.0 - smoothstep(0.0, 0.22, length(fract(field) - 0.5))) * smoothstep(0.2, 0.45, up) * (1.0 - bank);
  c += star * 0.9;
  float disc = smoothstep(0.99895, 0.99915, toMoon);
  float face = 0.86 + 0.14 * noise(way.xy * 60.0);
  c = mix(c, moon * face, disc * (1.0 - bank * 0.45));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`

// Returns { mesh, set(mood, seconds), dispose() }. moonWay: the direction to the moon, a unit vector.
export function createSky(THREE, moonWay) {
  const colours = ['skyLow', 'skyMiddle', 'skyTop', 'cloud', 'moon']
  const uniforms = { ...Object.fromEntries(colours.map((id) => [id, { value: new THREE.Color() }])), moonWay: { value: moonWay }, seconds: { value: 0 }, glow: { value: 1 } }
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return {
    mesh,
    set(mood, seconds) {
      for (const id of colours) uniforms[id].value.setRGB(...mood[id], THREE.SRGBColorSpace)
      uniforms.seconds.value = seconds
    },
    dispose() { mesh.geometry.dispose(); material.dispose() },
  }
}
