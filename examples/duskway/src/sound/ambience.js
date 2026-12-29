// The place: one wind over the whole road that breathes, and a colour over it for each region. The
// Ember Wood adds dry leaves, The Quiet Rows a hollow whistle and a far bell now and then, The Broken
// Court a deep drone. Every colour runs from the start and only its gain moves, so crossing from one
// region to the next starts and stops nothing.
const LOOP = 8 // seconds of wind before the noise repeats
const WIND = { level: 0.15, cutoff: 420 }
const CROSS = 1.4 // seconds: the time constant of the change between two regions
const UNDER = 0.3 // the bus gain once the run has ended
// The far bell tolls this many seconds after the runner enters the region, and then after these waits.
const TOLL = { first: 3, waits: [11, 14], hertz: 146.83, partials: [[0.5, 0.5], [1, 1], [1.19, 0.6], [1.5, 0.35], [2, 0.4], [2.67, 0.2]] }

export function createAmbience(tools) {
  const { context, buffer, filter, gain, tone, hiss, group, bell } = tools
  // Noise with one slow swell a loop, so its level has no seam where the loop closes.
  const gusts = buffer(LOOP, (t) => 0.65 + 0.35 * Math.sin(2 * Math.PI * t))
  let on = null // { wind, colours, region, toll } while the wind sounds

  function start(when = context.currentTime) {
    if (on) return false
    const wind = group({ level: 0 })
    wind.bus.gain.setTargetAtTime(1, when, 0.4)
    const run = (source, offset = 0) => { source.start(when, offset); wind.add(source, Infinity); return source }
    const hum = (type, hertz) => { const made = tone(type, when, hertz); made.start(when); wind.add(made, Infinity); return made }
    // Two breaths of unlike length, so no gust comes back in the same place. Each moves what it is connected to by up to `depth`.
    const [slow, slower] = [hum('sine', 0.11), hum('sine', 0.067)]
    const breathe = (breath, depth, param) => breath.connect(gain(depth)).connect(param)

    const low = filter('lowpass', WIND.cutoff)
    const level = gain(WIND.level)
    breathe(slow, 130, low.frequency)
    breathe(slower, WIND.level * 0.4, level.gain)
    run(hiss(gusts)).connect(low).connect(level).connect(wind.bus)

    const colours = { forest: gain(0), graveyard: gain(0), court: gain(0) }
    for (const colour of Object.values(colours)) colour.connect(wind.bus)
    const leaves = gain(0.03)
    breathe(slow, 0.018, leaves.gain)
    run(hiss(gusts), 3).connect(filter('bandpass', 3600, 0.6)).connect(leaves).connect(colours.forest)
    const hollow = filter('bandpass', 310, 11)
    breathe(slower, 70, hollow.frequency)
    run(hiss(gusts), 5).connect(hollow).connect(gain(0.55)).connect(colours.graveyard)
    const deep = filter('lowpass', 190)
    for (const hertz of [73.42, 73.9, 110]) hum('sawtooth', hertz).connect(deep)
    deep.connect(gain(0.055)).connect(colours.court)

    on = { wind, colours, region: null, toll: null }
    return true
  }

  return {
    start,
    get on() { return Boolean(on) },
    count: (when) => on?.wind.count(when) ?? 0,
    stop(when = context.currentTime) {
      on?.wind.close(when)
      on = null
    },
    // The wind drops under the end of a run and comes back with the next one.
    under(ended, when) { on?.wind.bus.gain.setTargetAtTime(ended ? UNDER : 1, when, ended ? 0.12 : 0.4) },
    // Called every tick with the region the runner is in. bells: the group the far bell rings in.
    update(region, bells, when) {
      if (!on) return
      if (region !== on.region) {
        for (const [id, colour] of Object.entries(on.colours)) colour.gain.setTargetAtTime(id === region ? 1 : 0, when, CROSS)
        on.region = region
        on.toll = region === 'graveyard' ? { at: when + TOLL.first, n: 0 } : null
      }
      if (on.toll && when >= on.toll.at) {
        bell(bells, when, TOLL.hertz, { peak: 0.05, decay: 4.5, partials: TOLL.partials, pan: -0.5 })
        on.toll.at = when + TOLL.waits[on.toll.n++ % TOLL.waits.length]
      }
    },
  }
}
