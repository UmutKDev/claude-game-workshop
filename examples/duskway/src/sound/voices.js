// The tools every sound of the game is built from, on whatever audio context they are handed: noise
// from a fixed seed, oscillators, filters, one kind of envelope, a small hall, and groups of voices
// that are stopped together. src/audio.js, music.js and ambience.js say which sounds they make.
import { mulberry32 } from '../route.js'

const NOISE_SEED = 9157
const SILENT = 0.0001 // an envelope ends here: an exponential ramp cannot reach 0
export const FADE = 0.02 // seconds: how fast a group goes quiet when it is closed, short and without a click

export function createVoices(context, level) {
  const random = mulberry32(NOISE_SEED)
  const buffer = (seconds, shape, channels = 1) => {
    const made = context.createBuffer(channels, Math.round(context.sampleRate * seconds), context.sampleRate)
    for (let c = 0; c < channels; c++) {
      const data = made.getChannelData(c)
      for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * shape(i / data.length)
    }
    return made
  }
  const noise = buffer(1, () => 1)

  const master = context.createGain()
  master.gain.value = level
  master.connect(context.destination)

  const filter = (type, frequency, Q = 0.7) => {
    const made = context.createBiquadFilter()
    made.type = type
    made.frequency.value = frequency
    made.Q.value = Q
    return made
  }
  const gain = (value) => {
    const made = context.createGain()
    made.gain.value = value
    return made
  }

  // The hall the music and the bells ring in: noise that dies away, darkened. The contact sounds
  // stay out of it, so a hit is dry.
  const hall = context.createConvolver()
  hall.buffer = buffer(2.4, (t) => (1 - t) ** 3, 2)
  hall.connect(filter('lowpass', 2600)).connect(master)

  // Two sides, each with a level a player sets: the way straight to the master, and the way through the hall.
  const sides = Object.fromEntries(['music', 'effects'].map((name) => {
    const side = { dry: gain(1), wet: gain(1) }
    side.dry.connect(master)
    side.wet.connect(hall)
    return [name, side]
  }))
  // From 0 to 1, as a slider gives it. Squared: half way sounds about half as loud.
  function setLevels(levels, when = context.currentTime) {
    for (const [name, side] of Object.entries(sides)) for (const way of [side.dry, side.wet]) way.gain.setTargetAtTime((levels[name] ?? 1) ** 2, when, FADE)
  }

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

  // Voices that end together share a group: one gain, and what sounds on it with the time each voice
  // ends. A count by time and not by an "ended" event, so an offline render counts as the page does.
  function group({ hall: send = 0, level: start = 1, side = 'effects' } = {}) {
    const bus = gain(start)
    bus.connect(sides[side].dry)
    if (send) bus.connect(gain(send)).connect(sides[side].wet)
    const live = new Map()
    return {
      bus,
      add(source, ends) {
        for (const [old, over] of live) if (over <= context.currentTime) live.delete(old)
        live.set(source, ends)
      },
      count: (when = context.currentTime) => [...live.values()].filter((ends) => ends > when).length,
      // Fades the bus and stops every source on it, those that have yet to start too. A closed group is not used again.
      close(when = context.currentTime, fade = FADE) {
        bus.gain.setTargetAtTime(0, when, fade / 6)
        for (const source of live.keys()) source.stop(when + fade)
        live.clear()
      },
    }
  }

  // One voice: a source, through a filter when one is given, under its own gain envelope, into the
  // bus of its group. The envelope rises to `peak` in `attack` seconds, stays there for `hold` and
  // dies away over `decay`. A filter leaves little of white noise, so a noise voice carries a larger
  // peak than a tone. pan: -1 left to 1 right; without it the voice is in both ears alike.
  function voice(to, source, when, { peak, attack = 0.003, hold = 0, decay, through = null, offset, pan }) {
    const ends = when + attack + hold + decay
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0, when)
    envelope.gain.linearRampToValueAtTime(peak, when + attack)
    if (hold) envelope.gain.setValueAtTime(peak, when + attack + hold)
    envelope.gain.exponentialRampToValueAtTime(SILENT, ends)
    ;(through ? source.connect(through) : source).connect(envelope)
    if (pan === undefined) envelope.connect(to.bus)
    else {
      const side = context.createStereoPanner()
      side.pan.value = Math.max(-1, Math.min(1, pan))
      envelope.connect(side).connect(to.bus)
    }
    if (offset === undefined) source.start(when)
    else source.start(when, offset)
    source.stop(ends)
    to.add(source, ends)
  }

  // A struck bell: partials as [times the pitch, share of the peak]. The higher one dies sooner.
  function bell(to, when, hertz, { peak, decay, partials = [[1, 1], [2, 0.45], [2.76, 0.2], [5.4, 0.06]], pan }) {
    for (const [times, share] of partials) voice(to, tone('sine', when, hertz * times), when, { peak: peak * share, attack: 0.004, decay: decay / Math.max(1, times) ** 0.7, pan })
  }

  return { context, master, setLevels, buffer, filter, gain, tone, hiss, group, voice, bell }
}
