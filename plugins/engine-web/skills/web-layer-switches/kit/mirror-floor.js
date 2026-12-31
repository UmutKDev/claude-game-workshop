// A floor that mirrors the scene and still has its own material, shadows and roughness. The camera of the addon
// Reflector draws the scene once more from below the floor; this file puts that picture into a normal
// MeshStandardMaterial. Written for three.js r188 and WebGLRenderer.
import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

/**
 * `strength` at a steep view, `edge` at a flat one: real floors mirror more the flatter one looks at them.
 * `glint` is how much of the lamps' own shine is left where the floor mirrors: they stand in the picture already.
 * `streak` draws the picture out downwards on rough ground, as wet asphalt does with lamps: 0 is a polished floor, 1 a street.
 * simplify(true) is called before the mirrored drawing and simplify(false) after it: leave out what costs much there.
 */
export function createMirrorFloor({
  width = 10, depth = 10, material, resolution = 1024, blur = 2, strength = 0.12, edge = 0.75, ripple = 0.03, streak = 0, glint = 0.3, simplify = () => {},
}) {
  const geometry = new THREE.PlaneGeometry(width, depth)
  const mirror = new Reflector(geometry, { textureWidth: resolution, textureHeight: resolution, clipBias: 0.001 })
  const picture = mirror.getRenderTarget().texture
  picture.generateMipmaps = true // the smaller copies are the blurred reflection of a rough floor
  picture.minFilter = THREE.LinearMipmapLinearFilter

  const uniforms = {
    mirrorPicture: { value: picture }, mirrorMatrix: mirror.material.uniforms.textureMatrix,
    mirrorBlur: { value: blur }, mirrorStrength: { value: strength }, mirrorEdge: { value: edge }, mirrorRipple: { value: ripple },
    mirrorStreak: { value: streak }, mirrorGlint: { value: glint },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 mirrorMatrix; varying vec4 vMirror;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMirror = mirrorMatrix * vec4(position, 1.0);')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D mirrorPicture; uniform float mirrorBlur, mirrorStrength, mirrorEdge, mirrorRipple, mirrorStreak, mirrorGlint;
        varying vec4 vMirror;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float mirrorFlat = 1.0 - saturate(dot(normalize(vViewPosition), nonPerturbedNormal));
        float mirrorShare = mix(mirrorStrength, mirrorEdge, pow(mirrorFlat, 4.0)) * (1.0 - roughnessFactor * 0.7);
        // A lamp stands in the mirrored picture already. Its full glint on top would be a second one, and flood the bloom.
        reflectedLight.directSpecular *= mix(1.0, mirrorGlint, min(mirrorShare * 4.0, 1.0));`)
      .replace('#include <opaque_fragment>', `
        vec2 mirrorAt = vMirror.xy / vMirror.w + (normal - nonPerturbedNormal).xy * mirrorRipple;
        float mirrorLod = mirrorBlur * roughnessFactor * 2.0;
        vec3 mirrored = textureLod(mirrorPicture, mirrorAt, mirrorLod).rgb;
        if (mirrorStreak > 0.0) {
          float reach = mirrorStreak * pow(roughnessFactor, 1.5), sum = 1.0;
          float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          for (int i = 0; i < 10; i++) {
            float k = (float(i) + start) / 5.0 - 1.0, w = exp(-k * k * 2.6);
            mirrored += textureLod(mirrorPicture, mirrorAt + vec2(0.0, k * reach), mirrorLod).rgb * w;
            sum += w;
          }
          mirrored /= sum;
        }
        outgoingLight = mix(outgoingLight, mirrored, mirrorShare);
        #include <opaque_fragment>`)
      // The mirrored picture went through the fog already: only the floor's own share gets it here.
      .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogFactor );', 'fogFactor * (1.0 - mirrorShare) );'))
  }

  const floor = new THREE.Mesh(geometry, material)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  floor.onBeforeRender = (renderer, scene, camera) => {
    if (uniforms.mirrorStrength.value === 0 && uniforms.mirrorEdge.value === 0) return // off costs nothing
    mirror.matrixWorld.copy(floor.matrixWorld)
    floor.visible = false // the floor must not stand in its own picture
    simplify(true)
    mirror.onBeforeRender(renderer, scene, camera)
    simplify(false)
    floor.visible = true
  }
  floor.look = uniforms
  floor.resize = (size) => mirror.getRenderTarget().setSize(size, size)
  return floor
}
