// The eight stages and their switches.
//
// THE STAGE AND LAYER CONTRACT (design/tdd.md, with the owner's answers 7 to 10, 25 and 28)
//
// A stage is a module under src/stages/ that exports `name` and `layers`. A stage is a list of
// layers and nothing else. Stages switch as 1 to N: `?stage=<n>` on load, `setStage(n)` or the keys
// 1 to 8 while the game runs. A layer is a plain object:
//
//   id                       a string, unique over all stages: the row number of the layer table in
//                            design/art-bible.md ("2" to "16"), "hit-stop", or a sound layer name of
//                            design/audio-direction.md ("sound", "body", "attack", "tail", "fall",
//                            "ambience", "music", "steps"), or a named layer of stages 4 and 5
//                            ("warden", "foes", "ground", "scenery"), or "lanterns" of stage 6. "1" is the blockout and has no switch.
//   enter(ctx)               adds what the layer owns and changes what it must.
//   exit(ctx)                removes what enter added and puts back every property enter changed,
//                            so the frame after exit is the frame from before enter.
//   update(ctx, tickSeconds) optional. Called once a tick, after the run has advanced.
//   on(event, ctx)           optional. Called for each event of the run, in order, before the next
//                            step runs. The event is frozen: read it, never change it. Two events come
//                            from main.js and not from the run: run-left, back to the title, and
//                            scene-sound, a sound the opening asks for by name.
//   resize(ctx)              optional. Called when ctx.size has changed.
//   pause(on, ctx)           optional. Called when the game is paused and when it goes on, also while the layer
//                            is off. No update runs between.
//   gesture(ctx)             optional. Called on every key press and pointer press, inside the
//                            browser's own handler: the one place a sound layer can resume its
//                            audio context.
//   alone                    optional, true for a layer nothing later builds on: switching it leaves
//                            the later layers as they are.
//   render(ctx)              optional, for the one layer that owns the final image (a composer).
//                            When an entered layer has it, scene.js calls it in place of
//                            renderer.render(scene, camera). The last entered one wins.
//
// Order. Layers are entered in list order and exited in reverse order, always. Switching one layer
// with `?off=<ids>` or `setLayer(id, on)` first exits the entered layers after it and enters them
// again afterwards. So enter may rely on every earlier layer that is switched on, and exit puts
// back exactly what its own enter found. A layer may be entered in the middle of a run: it builds
// its look from ctx.state, and whatever it would start at run-started it starts in enter when a
// run is in progress (ctx.state.step > 0). Full equality with a fresh load is owed only from the
// next run-started. On run-started a layer drops everything it spawned.
//
// A stage changes no rule. A layer reads ctx.state and the events and never writes the state, the
// route or the tuning. The same demo raises the same events at the same steps at every stage;
// `?selftest=1` shows a digest of them to compare.
//
// Time. A layer never reads the wall clock and never calls Math.random. It moves things by the
// tickSeconds it is handed or by ctx.clock, and draws random numbers from ctx.random. In record
// mode a tick is always 1/60 s, so a recorded frame is repeatable. A freeze stops the steps, not
// the ticks: update still runs, with the same tick length.
//
// ctx, the same object for every layer:
//   THREE, scene, camera, renderer   three.js 0.188.0 and the view's own objects. A stage file needs
//                                    no import of "three"; an addon is imported as "three/addons/...".
//   options                          the checked options of options.js (shake, sound, shadows,
//                                    instancing, capture, ...).
//   route, tuning                    frozen. Read only. route.blocks[{ id, distance, offset }] are the
//                                    stone blocks; the road is tuning.roadWidth wide, and a block is
//                                    tuning.blockWidth across it and tuning.blockDepth along it.
//   state                            the current state of the run, to read: step, phase,
//                                    runner { distance, offset }, swing,
//                                    enemies[{ id, kind, distance, offset, hp, wokeAt, thrownUntil, felledAt }]:
//                                    only the enemies ahead of where the run started are listed.
//   view                             the same state between two steps, for a display that draws more often than 60
//                                    times a second: positions, step and swing.age are carried on by the part
//                                    of a step that has passed. Draw from view; decide from state.
//   clock                            tick seconds since run-started (run.js counts it).
//   airTime                          the same, but it runs on from the title through the opening into the first run.
//   moment                           { runner, phase, seconds, fromTitle, scene }: phase is 'title' before the
//                                    first run, 'scene' while the opening is on (scene is its cutscene.js),
//                                    then the run's phase; seconds is the tick time spent in it.
//   assets                           the packed models (src/assets.js): warden, husk, stalker, keeper, clips
//                                    by name, props by name. Clone before use; never change the original.
//   size                             { width, height } of the frame in pixels.
//   worldPosition(distance, offset, target)  the world position of a point of the route, on the
//                                    road surface; fills and returns `target` (a new Vector3 when
//                                    left out). The first and last straights run on beyond the route.
//   place(object, distance, offset, height)  puts an Object3D there, `height` above the road, turned
//                                    so that its local -Z points along the road and its local +X
//                                    to the right.
//   roadHeight                       the road surface's y. The verge is y = 0.
//   random()                         the seeded effect generator, 0 to 1. run-started resets it.
//   seeded(seed)                     makes another generator, for a texture or a field of particles.
//   objects                          the scene objects by role, filled by stage 1:
//                                    runner, staff, road, kerbs, verge, gate, blocks[] (one box for
//                                    each of route.blocks, in that order), keeper,
//                                    husks { id: figure }, enemies { id: figure }.
//                                    A figure is { root, body, torso, head, marks[], bar, contactHeight }:
//                                    With stage 4 on, readStaff(into) and figure.parts (the meshes that
//                                    flash). With stage 5 on, flames[{ distance, offset, height, position,
//                                    small }], and road has a material of its own.
//                                    hit.point carries distance and offset, and contactHeight is
//                                    the world y the view adds for that body (its chest).
//   materials                        every material by role: verge, road, kerb, block, gate, runner,
//                                    staff, enemy, iron, mark, and flame from stage 5 on. Change a property in enter, put it back in exit.
//   lights                           every light by role: fill, key. Stage 1 has no shadow, and it
//                                    sets scene.background to one flat Color.
// For stage 7 only:
//   freeze(seconds)                  hit stop: no step runs for that much tick time. freeze(0) ends it.
//   slow(scale, seconds)             slow motion at a scale from 0 to 1. slow(1, 0) ends it.
//                                    Both belong to run.js, the one owner of time; a restart clears
//                                    them, and so must the exit of the layer that asked.
//   cameraOffset                     a Vector3 the shake layer may write. scene.js adds it after it
//                                    has placed the follow camera, and only while options.shake is
//                                    true; with shake off the layer leaves it at zero.
//
// No stage has to search the scene graph: what a later stage must change is in objects, materials
// and lights. If something is missing there, add the role in stage 1 where the thing is made.
import * as blockout from './stages/1-blockout.js'
import * as light from './stages/2-light.js'
import * as surface from './stages/3-surface.js'
import * as characters from './stages/4-characters.js'
import * as world from './stages/5-world.js'
import * as atmosphere from './stages/6-atmosphere.js'
import * as feel from './stages/7-feel.js'
import * as finishing from './stages/8-finishing.js'

export const STAGES = Object.freeze([blockout, light, surface, characters, world, atmosphere, feel, finishing].map((module, i) => Object.freeze({ number: i + 1, name: module.name, layers: module.layers })))

// off: the layer ids switched off from the start. stageList is handed in by the tests.
export function createStages(ctx, { stage = 1, off = [], stageList = STAGES } = {}) {
  const all = stageList.flatMap((s) => s.layers.map((layer) => ({ layer, stage: s.number, entered: false })))
  const byId = new Map(all.map((entry) => [entry.layer.id, entry]))
  if (byId.size !== all.length) throw new Error('two layers share one id')
  const switchable = (id) => byId.has(id) && byId.get(id).stage > 1
  const offIds = new Set(off.filter(switchable))
  let current = 0

  const enter = (entry) => { entry.entered = true; entry.layer.enter(ctx) }
  const exit = (entry) => { entry.entered = false; entry.layer.exit(ctx) }
  const wanted = (entry) => entry.stage <= current && !offIds.has(entry.layer.id)
  const each = (method, ...args) => { for (const entry of all) if (entry.entered) entry.layer[method]?.(...args) }

  const stages = {
    // Ids of ?off= that name no layer with a switch: main.js warns about them.
    unknown: off.filter((id) => !switchable(id)),
    get stage() { return current },
    get label() { return `${current} ${stageList[current - 1].name}` },
    layers: () => all.map((entry) => ({ id: entry.layer.id, stage: entry.stage, on: !offIds.has(entry.layer.id), entered: entry.entered })),
    isOn: (id) => switchable(id) && !offIds.has(id),

    setStage(n) {
      if (!(Number.isInteger(n) && n >= 1 && n <= stageList.length)) return false
      current = n
      for (const entry of [...all].reverse()) if (entry.entered && !wanted(entry)) exit(entry)
      for (const entry of all) if (!entry.entered && wanted(entry)) enter(entry)
      return true
    },
    setLayer(id, on) {
      if (!switchable(id)) return false
      if (on) offIds.delete(id)
      else offIds.add(id)
      const entry = byId.get(id)
      if (entry.entered === wanted(entry)) return true
      if (entry.layer.alone) { // no later layer builds on it, so none has to be made again
        if (entry.entered) exit(entry)
        else enter(entry)
        return true
      }
      const after = all.slice(all.indexOf(entry) + 1).filter((other) => other.entered)
      for (const other of [...after].reverse()) exit(other)
      if (entry.entered) exit(entry)
      else enter(entry)
      for (const other of after) enter(other)
      return true
    },

    emit: (event) => each('on', event, ctx),
    update: (tickSeconds) => each('update', ctx, tickSeconds),
    resize: () => each('resize', ctx),
    // Every layer hears it, switched on or not: one that is switched on later has to know.
    pause: (on) => { for (const { layer } of all) layer.pause?.(on, ctx) },
    // Back to the title: every layer drops what it spawned, as it does when a run starts.
    restart: () => each('on', Object.freeze({ name: 'run-left' }), ctx),
    gesture: () => each('gesture', ctx),
    // True when a layer drew the final image.
    render() {
      const owner = all.findLast((entry) => entry.entered && entry.layer.render)
      owner?.layer.render(ctx)
      return Boolean(owner)
    },
  }
  stages.setStage(stage)
  return stages
}
