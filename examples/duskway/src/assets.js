// Loads the packed models of assets/ before the first frame. tools/pack-assets.mjs makes the files;
// game-records/asset-ledger.json says where their parts come from (three CC0 packs by Kay Lousberg).
// Stages 1 to 3 do not need them: with a file missing the game still runs up to stage 3.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

export const CHARACTERS = Object.freeze(['warden', 'husk', 'stalker', 'archer', 'keeper'])
const FILES = Object.freeze([...CHARACTERS, 'clips', 'world'])

// Resolves with { warden, husk, stalker, archer, keeper: Object3D, clips: { name: AnimationClip },
// props: { name: Object3D }, clone(object) }: clone copies a rigged model with a skeleton of its own.
// onProgress is called with 0 to 1 as files arrive.
export async function loadAssets(onProgress = () => {}) {
  const loader = new GLTFLoader()
  let done = 0
  const files = await Promise.all(FILES.map(async (name) => {
    const gltf = await loader.loadAsync(new URL(`../assets/${name}.glb`, import.meta.url).href)
    onProgress(++done / FILES.length)
    return [name, gltf]
  }))
  const { clips, world, ...characters } = Object.fromEntries(files)
  return {
    clone,
    ...Object.fromEntries(Object.entries(characters).map(([name, gltf]) => [name, gltf.scene])),
    clips: Object.fromEntries(clips.animations.map((clip) => [clip.name, clip])),
    props: Object.fromEntries([...world.scene.children].map((prop) => [prop.name, prop])),
  }
}
