// Stage 4: characters. The cone and the slabs of the blockout give way to five rigged, textured and
// animated characters: the warden, the husk, the stalker, the archer and the keeper (KayKit, CC0: see
// game-records/asset-ledger.json). The rules do not know: each model hangs on the figure stage 1
// made, and the pose comes from src/cast/poses.js.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188.
import { changes, drawn } from '../visual/kit.js'
import { foePose, wardenPose } from '../cast/poses.js'

export const name = 'characters and animation'

// Model units to metres: each stands about as tall as the volume it replaces.
const SCALE = { warden: 0.8, husk: 0.84, stalker: 0.84, archer: 0.86, keeper: 1.4 }
const TINT = { warden: 0xffffff, husk: 0xcfc8d6, stalker: 0xb8aec6, archer: 0xc4d2b4, keeper: 0xe2d6d2 }
// A thin warm edge on the side away from the eye, so a dark body stands off a dark road.
const RIM = { warden: [0xffc890, 0.55], husk: [0xff9a5c, 0.5], stalker: [0xff8a6c, 0.6], archer: [0xffb46c, 0.6], keeper: [0xff9a5c, 0.6] }
const SEEN = { ahead: 95, behind: 12 } // metres: outside them an enemy is not posed and not drawn
// The tracks a swing takes over: the upper body, and the turn of the hips and of the whole figure, which carries half of the blow.
const UPPER = /^(spine|chest|head|upperarm|lowerarm|wrist|hand)|^(hips|root)\.quaternion/
// How a cape hangs: [how far it streams back, by what the wearer does]. The hem swings by itself on top.
const CAPE = { title: 0.12, scene: 0.2, running: 0.62, failed: 0, won: 0.15, foes: 0.55 }
const TURN = { yaw: 0.38, bank: 0.17 } // radians the warden turns and leans into a full steer
const BOLT_SCALE = 3.2
const STAFF = { hand: 'handslotr', tip: 1.3 } // the staff lies along the hand joint's own +Y

let warden = null
let foes = null

// The model's own material with a rim added to its light, a glow after a blow, and a cape that moves:
// the packed models carry how freely each vertex hangs (tools/pack-assets.mjs). One for each kind.
function skin(ctx, source, kind) {
  const [colour, strength] = RIM[kind]
  const material = source.clone()
  material.color = new ctx.THREE.Color(TINT[kind])
  material.roughness = 0.82
  material.metalness = 0
  const look = { rim: { value: new ctx.THREE.Color(colour).multiplyScalar(strength) }, hurt: { value: 0 }, wind: { value: new ctx.THREE.Vector3() } } // wind: to its left, back, and the time
  material.userData.look = look
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, look)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute float _sway;\nuniform vec3 wind;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed += _sway * vec3(
    wind.x * 0.5 + 0.08 * sin(wind.z * 5.3 + position.y * 4.0),
    wind.y * 0.3,
    -wind.y * 0.62 - (0.05 + 0.13 * wind.y) * sin(wind.z * 9.0 + position.y * 5.0));`)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 rim;\nuniform float hurt;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += rim * diffuseColor.rgb * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0) + hurt * vec3(0.5, 0.09, 0.05);')
  }
  material.customProgramCacheKey = () => 'duskway-rim'
  return material
}

// One character: a clone of the model on a holder, a mixer, and the actions it has used so far.
function actor(ctx, kind, material) {
  const { THREE, assets } = ctx
  const holder = new THREE.Group()
  const model = assets.clone(assets[kind])
  model.scale.setScalar(SCALE[kind])
  holder.add(model)
  const parts = {}
  model.traverse((object) => {
    if (!object.isMesh) return
    parts[object.name] = object
    object.castShadow = object.receiveShadow = object.name === 'Body'
    object.frustumCulled = false // a clip moves the body far from the bounds of its rest pose
    if (object.name === 'Body') object.material = material
  })
  const mixer = new THREE.AnimationMixer(model)
  const actions = new Map()
  // Which joints a play moves: the whole body, the arms or the rest of it.
  const clipFor = (clip, joints) => {
    if (joints === 'all') return clip
    const upper = joints === 'arms'
    return new THREE.AnimationClip(`${clip.name} ${joints}`, clip.duration, clip.tracks.filter((track) => UPPER.test(track.name) === upper))
  }
  return {
    holder, model, parts,
    bone: (id) => model.getObjectByName(id),
    // plays: [[joints, list of plays]]. The mixer is set, never advanced: time comes from the pose.
    pose(plays) {
      for (const action of actions.values()) action.enabled = false
      for (const [joints, list] of plays) {
        for (const { clip: id, time, loop, weight } of list) {
          const clip = assets.clips[id]
          const key = `${id} ${joints}`
          if (!actions.has(key)) actions.set(key, mixer.clipAction(clipFor(clip, joints)).play())
          const action = actions.get(key)
          action.enabled = true
          action.time = clip.duration ? (loop ? time % clip.duration : Math.min(time, clip.duration - 1e-3)) : 0
          action.setEffectiveWeight(weight)
        }
      }
      mixer.update(0)
    },
    dispose() {
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
      holder.removeFromParent()
      for (const part of Object.values(parts)) part.skeleton?.dispose()
    },
  }
}

// The legs keep the list of the whole body; the upper body goes over to the other list by its weight.
function split(all, arms) {
  if (!arms?.length) return [['all', all]]
  const [over] = arms
  return [['legs', all], ['arms', [...all.map((p) => ({ ...p, weight: p.weight * (1 - over.weight) })), over]]]
}

function showWarden(ctx) {
  const { all, arms, lean, hurt } = wardenPose(ctx.moment, ctx.view, ctx.tuning)
  warden.actor.pose(split(all, arms))
  warden.actor.holder.rotation.set(0, Math.PI - lean * TURN.yaw, lean * TURN.bank) // the model looks along +Z, the runner along -Z
  const { look } = warden.material.userData
  look.hurt.value = hurt
  look.wind.value.set(lean * 0.6, CAPE[ctx.moment.phase], ctx.airTime)
}

function showFoes(ctx) {
  const { view: state, moment } = ctx
  for (const material of Object.values(foes.skins)) material.userData.look.wind.value.set(0, CAPE.foes, ctx.airTime)
  for (const enemy of state.enemies) {
    const foe = foes.actors.get(enemy.id)
    const gap = enemy.distance - state.runner.distance
    foe.holder.visible = gap < SEEN.ahead && gap > -SEEN.behind
    if (!foe.holder.visible) continue
    const ended = moment.phase === 'failed' ? { seconds: moment.seconds, struck: foes.endedBy === enemy.id } : null
    const pose = foePose(enemy, state, ctx.tuning, { clock: ctx.clock, ended })
    foe.pose(split(pose.plays, pose.arms))
    foe.parts.Eyes.visible = pose.eyes
    foe.holder.rotation.y = pose.turn
    foe.holder.position.set(pose.aside, pose.hop, -pose.back) // the figure's own +Z looks at the runner, its +X to the right of the road
  }
}

export const layers = [
  drawn('warden', { // the rigged warden in place of the cone and the staff
    enter(ctx) {
      const { THREE, objects: o } = ctx
      const undo = changes()
      const material = skin(ctx, ctx.assets.warden.getObjectByName('Body').material, 'warden')
      warden = { undo, material, actor: actor(ctx, 'warden', material) }
      o.runner.traverse((object) => { if (object.isMesh) undo.set(object, 'visible', false) })
      o.runner.add(warden.actor.holder)
      showWarden(ctx)
      // Where the real staff is, for the trail of stage 7: the hand and the direction of the staff in
      // the runner's space.
      const hand = warden.actor.bone(STAFF.hand)
      const [inverse, at, tip] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3()]
      undo.set(o, 'readStaff', (into) => {
        o.runner.updateWorldMatrix(true, false)
        warden.actor.holder.updateWorldMatrix(false, true)
        inverse.copy(o.runner.matrixWorld).invert()
        at.set(0, 0, 0).applyMatrix4(hand.matrixWorld).applyMatrix4(inverse)
        tip.set(0, STAFF.tip, 0).applyMatrix4(hand.matrixWorld).applyMatrix4(inverse).sub(at)
        into.hand = at.toArray()
        into.dir = tip.normalize().toArray()
      })
    },
    update: showWarden,
    exit() {
      warden.actor.dispose()
      warden.undo.undo()
      warden.material.dispose()
      warden = null
    },
  }),
  drawn('foes', { // husks, stalkers, archers and the keeper in place of the slabs, and the archers' bolts
    enter(ctx) {
      const { objects: o, route, materials } = ctx
      const undo = changes()
      const skins = Object.fromEntries(['husk', 'stalker', 'archer', 'keeper'].map((kind) => [kind, skin(ctx, ctx.assets[kind].getObjectByName('Body').material, kind)]))
      foes = { undo, skins, endedBy: null, actors: new Map(), bolts: [] }
      for (const bolt of o.bolts) { // the arrow flies head first, and the streak of the blockout trails behind it
        const arrow = ctx.assets.props.Skeleton_Arrow.clone()
        arrow.scale.setScalar(BOLT_SCALE)
        arrow.rotation.x = Math.PI / 2
        arrow.traverse((object) => { object.castShadow = object.isMesh })
        undo.copy(bolt.streak.scale, new ctx.THREE.Vector3(1, 1, 2.4))
        undo.copy(bolt.streak.position, new ctx.THREE.Vector3(0, 0, -2.4))
        bolt.add(arrow)
        foes.bolts.push(arrow)
      }
      for (const { id, kind } of route.enemies) {
        const figure = o.enemies[id]
        const made = actor(ctx, kind, skins[kind])
        made.parts.Eyes.material = materials.mark // the ember of the marks: the glow of stage 8 reaches it
        undo.set(figure.body, 'visible', false)
        undo.set(figure, 'parts', [made.parts.Body]) // what the flash of stage 7 lights up
        figure.root.add(made.holder)
        foes.actors.set(id, made)
      }
      showFoes(ctx)
    },
    on(event) {
      if (event.name === 'run-started' || event.name === 'run-left') foes.endedBy = null
      if (event.name === 'run-failed') foes.endedBy = event.byId
    },
    update: showFoes,
    exit() {
      for (const foe of foes.actors.values()) foe.dispose()
      for (const arrow of foes.bolts) arrow.removeFromParent()
      foes.undo.undo()
      for (const material of Object.values(foes.skins)) material.dispose()
      foes = null
    },
  }),
]
