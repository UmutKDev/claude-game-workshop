// The sound of stage 5: the Web Audio graph and the synthesised voices of design/audio-direction.md.
// No sound file: noise bursts from two buffers filled once from a fixed seed, sine and triangle
// oscillators with pitch drops, and gain envelopes. No random number is drawn when a sound plays;
// what varies between two hits is picked from the swing's id.
//
// createSound(context) builds the graph on whatever audio context it is handed and starts each
// sound at a given time, so a test can hand in a fake context and a page can render a run through
// an OfflineAudioContext. It is a reader of the six events and changes no rule:
//   run-started    silent as a cue: every voice stops and the wind starts once
//   swing-started  the staff cutting air, hit or miss
//   hit            the contact: body, attack and tail, and a fall when the hit felled its target.
//                  All layers start in the same call, at the context's current time, with no wait.
//   swing-missed   silent: the air sound has played, and the missing contact is the message
//   run-failed     one dull falling thud, and the wind drops under it
//   run-won        two rising tones with a long decay, and the wind drops under them
// Sound runs on the audio clock: a hit stop or a slow motion neither pauses nor stretches it.
//
// `layers` at the end are the stage 5 layers of the page, one switch each (contract: src/stages.js).
import { mulberry32 } from './route.js'
import { STEPS_PER_SECOND, isFinalBlow } from './state.js'

const NOISE_SEED = 9157
// Levels are set, not squeezed: no compressor and no limiter. The master keeps the loudest moment
// of a run (the keeper's fall over the air sound and the wind) below full scale. Measured on
// 2026-12-28 on renders through an OfflineAudioContext at 48 kHz, as sample peaks: that moment
// 0.70 at the most, one husk hit 0.49 at the most. Render again after changing a level here.
const MASTER = 0.5
const WIND = { loop: 8, level: 0.18, cutoff: 420, under: 0.3 } // seconds a loop, gain, hertz, the bus gain after the run has ended
const FADE = 0.02 // seconds: how fast every voice goes quiet on run-started, short and without a click
const SILENT = 0.0001 // an envelope ends here: an exponential ramp cannot reach 0
const LARGEST_SOUND = 6 // voices of the keeper's fall: body, attack, two for the ring, two for the fall
// A sound that would take the live voices past this is not started. Play never comes near it; a
// check that plays whole runs in one instant of audio time does.
const MAX_VOICES = 32

const allOn = () => ({ body: true, attack: true, tail: true, fall: true, ambience: true })

// switches: { body, attack, tail, fall, ambience }, read each time a sound starts.
export function createSound(context, switches = allOn()) {
  const random = mulberry32(NOISE_SEED)
  const buffer = (seconds, level) => {
    const made = context.createBuffer(1, Math.round(context.sampleRate * seconds), context.sampleRate)
    const data = made.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * level(i / data.length)
    return made
  }
  const noise = buffer(1, () => 1)
  // The wind: noise with one slow swell a loop, so its level has no seam where the loop closes.
  const gusts = buffer(WIND.loop, (t) => 0.65 + 0.35 * Math.sin(2 * Math.PI * t))

  const master = context.createGain()
  master.gain.value = MASTER
  master.connect(context.destination)
  // Two buses into the master. Each run gets a new pair, so the last run's voices fade out as one.
  let effects = null
  let ambience = null
  const buses = () => {
    ;[effects, ambience] = [context.createGain(), context.createGain()]
    effects.connect(master)
    ambience.connect(master)
  }
  buses()

  const live = new Set() // every source that was started and has not ended or been stopped
  let wind = null // { source, level } while the wind sounds
  const counts = { 'run-started': 0, 'swing-started': 0, 'swing-missed': 0, hit: 0, 'run-failed': 0, 'run-won': 0 } // sounds started, by event
  const started = { air: 0, body: 0, attack: 0, tail: 0, fall: 0, fail: 0, win: 0, wind: 0 } // and by layer

  const tone = (type, when, from, to, glide) => {
    const made = context.createOscillator()
    made.type = type
    made.frequency.setValueAtTime(from, when)
    if (to) made.frequency.exponentialRampToValueAtTime(to, when + glide)
    return made
  }
  const hiss = (from = noise) => {
    const made = context.createBufferSource()
    made.buffer = from
    made.loop = true
    return made
  }
  const filter = (type, frequency, Q = 0.7) => {
    const made = context.createBiquadFilter()
    made.type = type
    made.frequency.value = frequency
    made.Q.value = Q
    return made
  }
  // Where in the noise a burst starts, in seconds: another place for each swing and each layer.
  const pick = (swingId, layer) => (swingId * 0.173 + layer * 0.29) % 1

  // One voice: a source, through a filter when one is given, under its own gain envelope, into the
  // effects bus. The envelope rises to `peak` in `attack` seconds and dies away over `decay`. A
  // filter leaves little of white noise, so a noise voice carries a larger peak than a tone.
  function voice(source, when, { peak, attack = 0.003, decay, through = null, offset }) {
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0, when)
    envelope.gain.linearRampToValueAtTime(peak, when + attack)
    envelope.gain.exponentialRampToValueAtTime(SILENT, when + attack + decay)
    ;(through ? source.connect(through) : source).connect(envelope).connect(effects)
    if (offset === undefined) source.start(when)
    else source.start(when, offset)
    source.stop(when + attack + decay)
    live.add(source)
    source.onended = () => live.delete(source)
  }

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
  // tuned by hpLeft (2, 1, 0), the last the lowest and the longest. Every contact but the keeper's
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
      } else voice(hiss(), when, { peak: 1.2, attack: 0.04, decay: 0.4, through: filter('lowpass', 480), offset: pick(event.swingId, 3) })
      started.fall++
    }
  }

  const under = (when) => ambience.gain.setTargetAtTime(WIND.under, when, 0.12)
  // None of the contact layers, so it cannot be taken for a hit.
  function fail(event, when) {
    voice(tone('sine', when, 150, 36, 0.45), when, { peak: 0.7, attack: 0.005, decay: 0.55 })
    under(when)
    started.fail++
  }
  function win(event, when) {
    voice(tone('sine', when, 392), when, { peak: 0.3, attack: 0.01, decay: 1.2 })
    voice(tone('sine', when + 0.16, 587.33), when + 0.16, { peak: 0.3, attack: 0.01, decay: 1.4 })
    under(when)
    started.win++
  }
  const SOUNDS = { 'swing-started': air, hit: contact, 'run-failed': fail, 'run-won': win }

  // The one bed: looped noise through a low-pass. It belongs to the place, not to an event. True
  // when it started; false when it already sounds or its layer is switched off.
  function startWind(when = context.currentTime) {
    if (wind || !switches.ambience) return false
    wind = { source: hiss(gusts), level: context.createGain() }
    wind.level.gain.setValueAtTime(0, when)
    wind.level.gain.setTargetAtTime(WIND.level, when, 0.15)
    wind.source.connect(filter('lowpass', WIND.cutoff)).connect(wind.level).connect(ambience)
    wind.source.start(when)
    live.add(wind.source)
    started.wind++
    return true
  }
  function stopWind(when = context.currentTime) {
    if (!wind) return
    wind.level.gain.setTargetAtTime(0, when, FADE / 4)
    wind.source.stop(when + FADE)
    live.delete(wind.source)
    wind = null
  }
  // Every voice, the wind included: the run's two buses fade out and a new pair takes their place.
  function stopAll(when = context.currentTime) {
    for (const bus of [effects, ambience]) bus.gain.setTargetAtTime(0, when, FADE / 4)
    for (const source of live) source.stop(when + FADE)
    live.clear()
    wind = null
    buses()
  }

  return {
    context,
    counts,
    started,
    get voices() { return live.size },
    startWind,
    stopWind,
    stopAll,
    // The reader of the six events. `when` is audio time: the context's own now unless a render names another.
    on(event, when = context.currentTime) {
      const before = live.size
      if (event.name === 'run-started') {
        stopAll(when)
        startWind(when)
      } else if (SOUNDS[event.name] && before + LARGEST_SOUND <= MAX_VOICES) SOUNDS[event.name](event, when)
      if (live.size > (event.name === 'run-started' ? 0 : before)) counts[event.name]++
    },
  }
}

// ---- The page's sound: one createSound on the page's own audio context, behind six layer switches.
const switches = { sound: false, body: false, attack: false, tail: false, fall: false, ambience: false }
let page = null // made in the first key or pointer press: a browser gives no running context before one

const running = (ctx) => ctx.state?.phase === 'running' && ctx.state.step > 0

// Makes the page's audio context if there is none, wakes it, and starts what run-started would have
// started when a run is already in progress.
function wake(ctx) {
  const Context = globalThis.AudioContext
  if (!switches.sound || !Context) return
  page ??= createSound(new Context(), switches)
  if (page.context.state === 'suspended') page.context.resume()
  if (running(ctx)) page.startWind()
}

// What the page's sound has started and holds now, or null before the first key or pointer press.
export const soundStats = () => page && { state: page.context.state, counts: { ...page.counts }, started: { ...page.started }, voices: page.voices }

const contactLayer = (id) => ({ id, enter() { switches[id] = true }, exit() { switches[id] = false } })

export const layers = [
  { // the sound module as a whole: the graph, the air sound, the fail and win sounds. ?sound=0 and the M key switch it
    id: 'sound',
    enter(ctx) {
      switches.sound = true
      if (globalThis.navigator?.userActivation?.hasBeenActive) wake(ctx) // switched on by a key in mid-run
    },
    gesture: wake, // inside the browser's own key or pointer handler
    on(event) { page?.on(event) },
    exit() {
      switches.sound = false
      page?.stopAll()
    },
  },
  contactLayer('body'), // contact: the low thud
  contactLayer('attack'), // contact: the short bright crack of wood
  contactLayer('tail'), // contact: the crumble or the ring
  contactLayer('fall'), // only when the hit felled its target
  { // the wind
    id: 'ambience',
    enter(ctx) {
      switches.ambience = true
      if (switches.sound && running(ctx)) page?.startWind()
    },
    exit() {
      switches.ambience = false
      page?.stopWind()
    },
  },
]
