// The sound of stage 7: the Web Audio graph and the synthesised voices of design/audio-direction.md.
// No sound file: noise from a fixed seed, oscillators, filters and gain envelopes (src/sound/voices.js).
// No random number is drawn when a sound plays; what varies between two hits is picked from the
// swing's id, and between two steps from the step's number.
//
// createSound(context) builds the graph on whatever audio context it is handed and starts each
// sound at a given time, so a test can hand in a fake context and a page can render a run through
// an OfflineAudioContext. It is a reader of the run and changes no rule. By event:
//   run-started    silent as a cue: every voice of the last run stops, the wind and the music play on
//   enemy-woke     a dry rattle of bones on the enemy's side of the road, quieter the farther it is
//   checkpoint     a small bell
//   swing-started  the staff cutting air, hit or miss
//   hit            the contact: body, attack and tail, and a fall when the hit felled its target.
//                  All layers start in the same call, at the context's current time, with no wait.
//   swing-missed   silent: the air sound has played, and the missing contact is the message
//   bolt-loosed    a string let go, and the bolt on its way
//   bolt-struck    a dry crack of wood
//   blocked        the ring of a shield
//   enemy-dodged   a short rush of air
//   hurt           a blow against the body, lower and duller than any contact of the staff
//   run-failed     one dull falling thud, the wind drops, and the music falls
//   run-won        two rising tones, the wind drops, and the music resolves
// and by tick, in update(): the footsteps, the colour of the wind, and the next notes of the music.
// Sound runs on the audio clock: a hit stop or a slow motion neither pauses nor stretches it. Only
// the footsteps follow the road, so a runner held by a hit stop is silent.
//
// `layers` at the end are the sound layers of stage 7, one switch each (contract: src/stages.js).
import { regionAt } from './route.js'
import { STEPS_PER_SECOND, isFinalBlow } from './state.js'
import { FOOT_DOWN, STRIDE } from './cast/poses.js'
import { createVoices, FADE } from './sound/voices.js'
import { createAmbience } from './sound/ambience.js'
import { createMusic, LOST, WON } from './sound/music.js'

// Levels are set, not squeezed: no compressor and no limiter. The master keeps the loudest moment
// of a run (the keeper's fall over the music, the pulse and the wind) below full scale: a true peak of
// -3.3 dBTP on 2026-12-29, in a render of the demo run through an OfflineAudioContext at 48 kHz.
// Render and measure again after changing a level here or in src/sound/.
const MASTER = 0.5
const LARGEST_SOUND = 8 // voices of the largest one, with room: the keeper waking has seven
// A sound that would take the live voices past this is not started. Play never comes near it; a
// check that plays whole runs in one instant of audio time does.
const MAX_VOICES = 32
// What the warden runs on: a thump of the heel, and the floor's own noise through a filter.
const FLOORS = {
  forest: { thump: 92, peak: 0.19, type: 'bandpass', cutoff: 2300, Q: 0.6, noise: 0.29, decay: 0.1 }, // leaves
  graveyard: { thump: 80, peak: 0.26, type: 'lowpass', cutoff: 620, Q: 0.7, noise: 0.5, decay: 0.08 }, // earth
  court: { thump: 128, peak: 0.19, type: 'highpass', cutoff: 1900, Q: 0.7, noise: 0.13, decay: 0.035 }, // stone
}
const BONES = [0, 0.052, 0.088, 0.151, 0.187, 0.262] // seconds: when each click of the rattle comes

const allOn = () => ({ body: true, attack: true, tail: true, fall: true, ambience: true, music: true, steps: true })

// switches: one boolean for each layer but 'sound', read each time a sound starts.
export function createSound(context, switches = allOn()) {
  const tools = createVoices(context, MASTER)
  const { master, filter, tone, hiss, group, voice: play, bell } = tools
  const ambience = createAmbience(tools)
  const music = createMusic(tools)
  // What a run leaves behind when it is over: its effects and its bells. Each run gets a new pair.
  let effects = group()
  let bells = group({ hall: 0.5 })
  const clear = (when) => {
    effects.close(when)
    bells.close(when)
    effects = group()
    bells = group({ hall: 0.5 })
  }
  const voice = (...args) => play(effects, ...args)

  const counts = { 'enemy-woke': 0, checkpoint: 0, 'swing-started': 0, hit: 0, 'bolt-loosed': 0, 'bolt-struck': 0, blocked: 0, 'enemy-dodged': 0, hurt: 0, 'run-failed': 0, 'run-won': 0 } // sounds started, by event
  const started = { air: 0, body: 0, attack: 0, tail: 0, fall: 0, string: 0, crack: 0, ring: 0, rush: 0, blow: 0, fail: 0, win: 0, rattle: 0, bell: 0, step: 0, wind: 0 } // and by layer
  let foot = null // the number of the last footfall, counted from the start of the road

  // Where in the noise a burst starts, in seconds: another place for each swing or step and each layer.
  const pick = (id, layer) => (id * 0.173 + layer * 0.29) % 1

  // The staff cutting air: one noise sweep as long as the windup and the active window together.
  function air(event, when) {
    const seconds = (event.windupSteps + event.activeSteps) / STEPS_PER_SECOND
    const band = filter('bandpass', 500, 1.5)
    band.frequency.setValueAtTime(500, when)
    band.frequency.exponentialRampToValueAtTime(2400, when + seconds)
    voice(hiss(), when, { peak: 0.8, attack: seconds * 0.6, decay: seconds * 0.4, through: band, offset: pick(event.swingId, 0) })
    started.air++
  }

  // The contact. A husk is dry, hollow and light; the keeper is lower and heavier, with a dull ring
  // tuned by hpLeft (3, 2, 1, 0), the last the lowest and the longest. Every contact but the keeper's
  // fall is over within 0.5 s; two hits can come no closer than 34 steps (0.567 s), on two husks MIN_GAP apart.
  function contact(event, when) {
    const keeper = event.targetKind === 'keeper'
    const vary = 1 + ((event.swingId % 3) - 1) * 0.04
    if (switches.body) {
      voice(tone('sine', when, (keeper ? 115 : 165) * vary, keeper ? 42 : 68, 0.09), when, { peak: keeper ? 0.9 : 0.7, decay: keeper ? 0.24 : 0.14 })
      started.body++
    }
    if (switches.attack) {
      voice(hiss(), when, { peak: 0.45, attack: 0.001, decay: 0.035, through: filter('highpass', keeper ? 1800 : 2400), offset: pick(event.swingId, 1) })
      started.attack++
    }
    if (switches.tail) {
      if (keeper) {
        const low = 165 * (1 + 0.2 * event.hpLeft)
        const decay = 0.55 - 0.1 * event.hpLeft
        voice(tone('triangle', when, low), when, { peak: 0.22, decay })
        voice(tone('sine', when, low * 2.76), when, { peak: 0.07, decay: decay * 0.6 })
      } else voice(hiss(), when, { peak: 1.2, attack: 0.005, decay: 0.24, through: filter('bandpass', 750, 3), offset: pick(event.swingId, 2) })
      started.tail++
    }
    if (switches.fall && event.felled) {
      if (isFinalBlow(event)) { // the finisher of the run: the same predicate as the slow motion
        voice(tone('sine', when, 72, 30, 0.6), when, { peak: 0.9, attack: 0.02, decay: 1.4 })
        voice(hiss(), when, { peak: 1.2, attack: 0.06, decay: 1.1, through: filter('lowpass', 300), offset: pick(event.swingId, 3) })
        music.duck(when)
      } else voice(hiss(), when, { peak: 1.2, attack: 0.04, decay: 0.4, through: filter('lowpass', 480), offset: pick(event.swingId, 3) })
      started.fall++
    }
  }

  // Where an enemy is heard: { pan, near }, from -1 left to 1 right, and quieter the farther it is.
  const placeOf = (enemy, state) => (enemy ? { pan: (enemy.offset - state.runner.offset) / 4, near: 1 / (1 + Math.max(0, enemy.distance - state.runner.distance) / 30) } : { pan: 0, near: 1 })

  function loosed(event, when, state) {
    const { pan, near } = placeOf(state?.enemies.find((one) => one.id === event.enemyId), state)
    voice(tone('triangle', when, 330, 120, 0.07), when, { peak: 0.6 * near, attack: 0.002, decay: 0.16, pan })
    const band = filter('bandpass', 1300, 4)
    band.frequency.setValueAtTime(1300, when)
    band.frequency.exponentialRampToValueAtTime(2500, when + 0.7)
    voice(hiss(), when, { peak: 0.9 * near, attack: 0.5, decay: 0.35, through: band, offset: pick(event.step, 6), pan })
    started.string++
  }
  function struck(event, when) {
    voice(tone('sine', when, 460, 170, 0.05), when, { peak: 0.45, attack: 0.001, decay: 0.09 })
    voice(hiss(), when, { peak: 0.5, attack: 0.001, decay: 0.04, through: filter('highpass', 2600), offset: pick(event.swingId, 7) })
    started.crack++
  }
  function rung(event, when) {
    for (const [times, peak, decay] of [[1, 0.26, 0.5], [2.76, 0.13, 0.3], [5.4, 0.05, 0.14]]) voice(tone('triangle', when, 392 * times), when, { peak, attack: 0.001, decay })
    voice(hiss(), when, { peak: 0.4, attack: 0.001, decay: 0.04, through: filter('highpass', 2200), offset: pick(event.swingId, 8) })
    started.ring++
  }
  function rushed(event, when, state) {
    const { pan, near } = placeOf(state?.enemies.find((one) => one.id === event.enemyId), state)
    const band = filter('bandpass', 900, 1.2)
    band.frequency.setValueAtTime(900, when)
    band.frequency.exponentialRampToValueAtTime(380, when + 0.22)
    voice(hiss(), when, { peak: 0.8 * near, attack: 0.05, decay: 0.18, through: band, offset: pick(event.step, 9), pan })
    started.rush++
  }
  function hurt(event, when) {
    voice(tone('sine', when, 190, 52, 0.14), when, { peak: 0.75, attack: 0.002, decay: 0.26 })
    voice(hiss(), when, { peak: 0.9, attack: 0.002, decay: 0.12, through: filter('lowpass', 850), offset: pick(event.step, 10) })
    started.blow++
  }

  // Bones that knock together as an enemy gets up. The keeper's are larger, over a low swell.
  function rattle(event, when, state) {
    const enemy = state?.enemies.find((one) => one.id === event.enemyId)
    if (state?.from > 0 && enemy?.wokeAt < 0) return // at a checkpoint: it got up long before, and was heard then
    const { pan, near } = placeOf(enemy, state)
    const keeper = event.enemyKind === 'keeper'
    const size = keeper ? 0.5 : event.enemyKind === 'stalker' ? 1.25 : 1
    BONES.forEach((late, i) => {
      const through = filter('bandpass', (1500 + 370 * ((i * 3) % 4)) * size, 7)
      voice(hiss(), when + late * (keeper ? 1.6 : 1), { peak: near * (keeper ? 2.4 : 1.7) * (i % 2 ? 0.6 : 1), attack: 0.001, decay: 0.045, through, offset: pick(i, 4), pan })
    })
    if (keeper) voice(tone('sine', when, 41, 62, 1.1), when, { peak: 0.3, attack: 0.9, decay: 0.8 })
    started.rattle++
  }

  function checkpoint(event, when) {
    bell(bells, when, 587.33, { peak: 0.17, decay: 2.4 })
    started.bell++
  }

  // None of the contact layers, so it cannot be taken for a hit.
  function fail(event, when) {
    voice(tone('sine', when, 150, 36, 0.45), when, { peak: 0.7, attack: 0.005, decay: 0.55 })
    started.fail++
  }
  function win(event, when) {
    voice(tone('sine', when, 440), when, { peak: 0.26, attack: 0.01, decay: 1.2 })
    voice(tone('sine', when + 0.16, 587.33), when + 0.16, { peak: 0.26, attack: 0.01, decay: 1.4 })
    started.win++
  }
  const SOUNDS = { 'enemy-woke': rattle, checkpoint, 'swing-started': air, hit: contact, 'bolt-loosed': loosed, 'bolt-struck': struck, blocked: rung, 'enemy-dodged': rushed, hurt, 'run-failed': fail, 'run-won': win }

  // One footfall. Softer than any contact, and no two alike in a row: left and right, and a pitch
  // and a place in the noise that come from its number.
  function step(number, region, when) {
    const floor = FLOORS[region]
    const vary = 1 + (((number * 5) % 7) - 3) * 0.025
    const pan = number % 2 ? 0.14 : -0.14
    voice(tone('sine', when, floor.thump * vary, floor.thump * 0.55, 0.06), when, { peak: floor.peak * vary, attack: 0.004, decay: 0.075, pan })
    voice(hiss(), when, { peak: floor.noise * (2 - vary), attack: 0.006, decay: floor.decay, through: filter(floor.type, floor.cutoff * vary, floor.Q), offset: pick(number, 5), pan })
    started.step++
  }

  // Iron falls shut: a low thud, and bars that ring on in the hall.
  function gate(when) {
    play(bells, tone('sine', when, 92, 40, 0.16), when, { peak: 0.5, attack: 0.003, decay: 0.4 })
    play(bells, hiss(), when, { peak: 0.4, attack: 0.002, decay: 0.09, through: filter('lowpass', 900), offset: pick(1, 11) })
    bell(bells, when, 174.61, { peak: 0.13, decay: 1.6, partials: [[1, 1], [2.32, 0.5], [3.87, 0.2]] })
  }
  // What a scene asks for by name (cutscenes/opening.json): heard from near by, in the middle.
  const SCENE = {
    gate,
    step: (when) => { if (switches.steps) step(started.step, 'forest', when) },
    rattle: (when) => rattle({ enemyKind: 'husk' }, when),
    staff: (when) => air({ swingId: 1, windupSteps: 12, activeSteps: 12 }, when),
  }

  const sounding = (when) => effects.count(when) + bells.count(when)
  const room = (when) => sounding(when) + LARGEST_SOUND <= MAX_VOICES
  function startWind(when = context.currentTime) {
    if (switches.ambience && ambience.start(when)) started.wind++
  }

  return {
    context,
    counts,
    started,
    get notes() { return music.started },
    get voices() { return effects.count() + bells.count() + ambience.count() + music.count() },
    startWind,
    stopWind: ambience.stop,
    setLevels: tools.setLevels,
    startMusic(when = context.currentTime) { if (switches.music && !music.playing) music.start(when) },
    stopMusic: music.stop,
    // What sounds outside a run as well: the wind and the music. Neither is doubled by a second call.
    begin(when = context.currentTime) {
      master.gain.setTargetAtTime(MASTER, when, FADE)
      startWind(when)
      this.startMusic(when)
    },
    // Everything, at once. The master closes too, because the hall would ring on.
    stopAll(when = context.currentTime) {
      clear(when)
      ambience.stop(when)
      music.stop(when, FADE)
      master.gain.setTargetAtTime(0, when, FADE / 4)
    },
    // The reader of the events. `when` is audio time: the context's own now unless a render names
    // another. state: the run's state, for the place of an enemy.
    on(event, when = context.currentTime, state = null) {
      if (event.name === 'run-started') {
        clear(when)
        foot = null
        startWind(when)
        ambience.under(false, when)
        if (switches.music) music.start(when)
      } else if (event.name === 'run-left') {
        clear(when)
        ambience.under(false, when)
      } else if (event.name === 'scene-sound') {
        if (room(when)) SCENE[event.sound](when)
      } else if (SOUNDS[event.name] && room(when)) {
        const before = sounding(when)
        SOUNDS[event.name](event, when, state)
        if (sounding(when) > before) counts[event.name]++
      }
      if (event.name === 'run-failed' || event.name === 'run-won') {
        ambience.under(true, when)
        if (music.playing) music.phrase(event.name === 'run-won' ? WON : LOST, when)
      }
    },
    // Once a tick. phase: 'title', 'scene', 'running', 'failed' or 'won'. state: the run's state.
    update(phase, state, when = context.currentTime) {
      const { distance } = state.runner
      const region = regionAt(distance).id
      ambience.update(region, bells, when)
      const landed = Math.floor((distance / STRIDE - FOOT_DOWN) * 2)
      if (foot !== null && landed > foot && phase === 'running' && switches.steps && room(when)) step(landed, region, when)
      foot = landed
      // The parts of the music are read from the run and not remembered, so they are right at once
      // when the sound is switched on in the middle of one.
      const awake = phase === 'running' ? state.enemies.filter((one) => one.wokeAt) : []
      music.update(when, { second: awake.length > 0, pulse: awake.some((one) => one.kind === 'keeper' && one.hp > 0) })
    },
  }
}

// ---- The page's sound: one createSound on the page's own audio context, behind the layer switches.
const switches = { sound: false, body: false, attack: false, tail: false, fall: false, ambience: false, music: false, steps: false }
let page = null // made in the first key or pointer press: a browser gives no running context before one

// Makes the page's audio context if there is none, wakes it, and starts the wind and the music.
function wake() {
  const Context = globalThis.AudioContext
  if (!switches.sound || !Context) return
  if (!page) {
    // A browser may refuse a context. The keys call this first, so a throw here would end the game.
    try { page = createSound(new Context(), switches) } catch (error) {
      console.warn('No sound: the browser gave no audio context.', error)
      switches.sound = false
      return
    }
    // No tick runs in a hidden tab, so nothing would feed the music there: the sound waits with the game.
    globalThis.document?.addEventListener('visibilitychange', () => (document.hidden || waiting ? page.context.suspend() : page.context.resume()))
    page.setLevels(levels)
  }
  if (waiting) page.context.suspend() // switched on in the menu of a pause: it is heard when the game goes on
  else if (page.context.state === 'suspended') page.context.resume()
  page.begin()
}

// The levels a player has set, from 0 to 1. Kept here until there is a sound to give them to.
let levels = { music: 1, effects: 1 }
let waiting = false // the game is paused
export function setLevels(next) {
  levels = { ...levels, ...next }
  page?.setLevels(levels)
}

// What the page's sound has started and holds now, or null before the first key or pointer press.
export const soundStats = () => page && { state: page.context.state, counts: { ...page.counts }, started: { ...page.started }, notes: page.notes, voices: page.voices }

const switchLayer = (id, start, stop) => ({
  id,
  enter() { switches[id] = true; if (switches.sound) start?.() },
  exit() { switches[id] = false; stop?.() },
})

export const layers = [
  { // the sound module as a whole: the graph, and every sound with no switch of its own. ?sound=0 and the M key switch it
    id: 'sound',
    alone: true,
    enter() {
      switches.sound = true
      if (globalThis.navigator?.userActivation?.hasBeenActive) wake() // switched on by a key
    },
    gesture: wake, // inside the browser's own key or pointer handler
    on(event, ctx) { page?.on(event, undefined, ctx.state) },
    update(ctx) { page?.update(ctx.moment.phase, ctx.state) },
    pause(on) {
      waiting = on
      if (on) page?.context.suspend()
      else if (switches.sound) wake()
    },
    exit() {
      switches.sound = false
      page?.stopAll()
    },
  },
  switchLayer('body'), // contact: the low thud
  switchLayer('attack'), // contact: the short bright crack of wood
  switchLayer('tail'), // contact: the crumble or the ring
  switchLayer('fall'), // only when the hit felled its target
  switchLayer('ambience', () => page?.startWind(), () => page?.stopWind()), // the wind and its colour by region
  switchLayer('music', () => page?.startMusic(), () => page?.stopMusic()), // the loop, its parts and its two phrases
  switchLayer('steps'), // the warden's feet
]
