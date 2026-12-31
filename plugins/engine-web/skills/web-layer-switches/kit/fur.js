// Fur shells for WebGLRenderer. The skin is drawn again many times, each copy a little farther out, and each
// copy keeps only the dots in which a hair still stands. It works on any mesh, needs no texture coordinates and
// follows a skeleton. Written for three.js r188; it patches MeshStandardMaterial, so light, shadow and fog fit.
import * as THREE from 'three'

/**
 * Adds fur to a mesh and returns it. `length` and `spacing` are in the units of the mesh.
 * Three functions of (position, normal) say what the coat is like at each place, all in the space of the mesh:
 * short gives 0 to 1, how long the hair is there; paint gives a THREE.Color, for markings; comb gives a Vector3
 * along the skin, 0 to 1 long, the way in which the hair lies down.
 * `tuft` is the size of a lock of hair. `through` is how much sun from behind shines through the outline.
 */
export function addFur(skin, {
  layers = 32, length = 0.12, spacing = 0.016, thickness = 0.85, droop = 0.5,
  curl = 0.35, tuft = length * 1.2, through = 0.6, root = 0x3a2415, tip = 0xd9a066, short = null, paint = null, comb = null,
} = {}) {
  const geometry = new THREE.InstancedBufferGeometry()
  for (const [name, attribute] of Object.entries(skin.geometry.attributes)) geometry.setAttribute(name, attribute)
  geometry.setIndex(skin.geometry.index)
  geometry.morphAttributes = skin.geometry.morphAttributes
  geometry.morphTargetsRelative = skin.geometry.morphTargetsRelative // true for faces from glTF files

  const points = geometry.attributes.position, normals = geometry.attributes.normal
  const scale = new Float32Array(points.count).fill(1)
  const paints = new Float32Array(points.count * 3), lies = new Float32Array(points.count * 3)
  const p = new THREE.Vector3(), n = new THREE.Vector3(), plain = new THREE.Color(tip)
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i)
    n.fromBufferAttribute(normals, i)
    if (short) scale[i] = short(p, n)
    ;(paint ? paint(p, n) : plain).toArray(paints, i * 3)
    if (comb) comb(p, n).projectOnPlane(n).toArray(lies, i * 3)
  }
  geometry.setAttribute('furScale', new THREE.BufferAttribute(scale, 1))
  geometry.setAttribute('furPaint', new THREE.BufferAttribute(paints, 3))
  geometry.setAttribute('furComb', new THREE.BufferAttribute(lies, 3))

  const uniforms = {
    furLayers: { value: layers },
    furLength: { value: length }, furSpacing: { value: spacing }, furThickness: { value: thickness },
    furPull: { value: new THREE.Vector3(0, -droop, 0) }, // where the tips lean, in the space of the mesh: weight, wind, movement
    furCurl: { value: curl }, furSwirl: { value: Math.PI / Math.max(tuft, 1e-6) }, furThrough: { value: through },
    // With paint the root is the same colour, darker; without it both are chosen.
    furRoot: { value: paint ? new THREE.Color(0, 0, 0) : new THREE.Color(root) }, furShade: { value: paint ? 0.16 : 0 },
  }
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  material.alphaToCoverage = true // soft hair edges without sorting; needs a target with samples (MSAA)
  // The edges have an alpha below 1. It must not reach the canvas, or the page behind the game shines through as pale specks.
  Object.assign(material, {
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float furScale; attribute vec3 furPaint, furComb;
        uniform float furLayers, furLength, furCurl, furSwirl; uniform vec3 furPull;
        varying float vShell, vLong; varying vec3 vRoot, vRootNormal, vPaint;`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        float shell = 1.0 - float(gl_InstanceID) / furLayers; // the outermost copy first
        vShell = shell; vLong = furScale; vRoot = position; vRootNormal = normal; vPaint = furPaint;
        // The pull grows with the square of the height, so a hair bends and does not tilt as a stick.
        // Neighbours lean the same way: slow waves over the skin make tufts instead of a brush.
        vec3 furTuft = sin(position.yzx * furSwirl + 2.0 * sin(position.zxy * furSwirl * 0.6));
        vec3 furUp = normalize(objectNormal);
        vec3 furWay = normalize(furUp + (furPull + furTuft * furCurl) * shell * shell);
        // Combed hair leaves the skin steeply and then lies down along it.
        vec3 furLies = furComb;
        #ifdef USE_SKINNING
          furLies = (skinMatrix * vec4(furComb, 0.0)).xyz;
        #endif
        furWay = furWay * shell * (1.0 - 0.55 * length(furComb)) + furLies * 0.85 * (0.6 * shell * shell + 0.4 * shell);
        furWay -= furUp * min(dot(furWay, furUp) - 0.15 * shell, 0.0); // never into the skin
        transformed += furWay * furLength * furScale;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float furSpacing, furThickness, furShade, furThrough; uniform vec3 furRoot;
        varying float vShell, vLong; varying vec3 vRoot, vRootNormal, vPaint;
        vec4 furHash(vec3 p) {
          vec4 q = fract(vec4(p.xyzx) * vec4(.1031, .1030, .0973, .1099));
          q += dot(q, q.wzxy + 33.33);
          return fract((q.xxyz + q.yzzw) * q.zywx);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          // One hair for each cell of a grid in space. Only the distance across the skin counts.
          // The grid stands askew to the axes, or short hair on a forehead shows it as a weave.
          const mat3 askew = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
          vec3 place = askew * vRoot / furSpacing;
          vec4 own = furHash(floor(place));
          vec3 away = fract(place) - 0.5 - (own.xyz - 0.5) * 0.4;
          vec3 up = askew * normalize(vRootNormal);
          away -= up * dot(away, up);
          float tall = 0.45 + 0.55 * own.w;                         // hairs differ in length
          float left = 1.0 - vShell / tall;                         // what is left of this hair at this height
          float radius = furThickness * 0.5 * sqrt(max(left, 0.0)); // it gets thinner towards the tip
          float d = length(away);
          float soft = max(fwidth(d), 0.02);
          diffuseColor.a = left <= 0.0 ? 0.0 : 1.0 - smoothstep(radius - soft, radius + soft, d);
          if (diffuseColor.a < 0.05 || vLong < 0.02) discard;      // no hair at all where short() gives 0
          // Little light reaches the root: without this the fur looks like a grey cloud.
          diffuseColor.rgb = mix(furRoot + vPaint * furShade, vPaint, pow(vShell, 0.8)) * (0.8 + 0.4 * own.y);
        }`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        { // Thin hair at the outline lets the sun behind it through. directLight still holds the last light, shadow included.
          float furEdge = pow(1.0 - saturate(dot(normal, geometryViewDir)), 1.8);
          float furBack = pow(saturate(-dot(directionalLights[0].direction, geometryViewDir)), 1.5);
          #if NUM_DIR_LIGHTS == 1
            vec3 furSun = mix(directLight.color, directionalLights[0].color, 0.3); // hair stands out of the shadow of the body
          #else
            vec3 furSun = directionalLights[0].color * 0.5; // with several, the shadow of the first is no longer at hand
          #endif
          reflectedLight.directDiffuse += furSun * vPaint * furEdge * furBack * vShell * vShell * furThrough;
        }
        #endif`)
  }

  const fur = skin.isSkinnedMesh ? new THREE.SkinnedMesh(geometry, material) : new THREE.Mesh(geometry, material)
  if (skin.isSkinnedMesh) fur.bind(skin.skeleton, skin.bindMatrix)
  if (skin.morphTargetInfluences) fur.morphTargetInfluences = skin.morphTargetInfluences
  fur.name = 'fur'
  fur.receiveShadow = true
  fur.frustumCulled = false // the hair reaches beyond the box of the skin
  skin.add(fur)

  /** Fewer layers far away, more near. The cost grows with layers times covered pixels. */
  fur.setLayers = (count) => { geometry.instanceCount = uniforms.furLayers.value = count }
  fur.setLayers(layers)
  fur.look = uniforms
  return fur
}
