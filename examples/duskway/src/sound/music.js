// The music: one loop of eight bars in D minor, written out below as note numbers, and the player that
// puts it on the audio clock. The score is a pure function of the step, an eighth note: the same step
// with the same parts is always the same notes. Four parts:
//   pad and tune   always: a soft chord for each bar, and a plucked voice over it
//   second         a broken chord and a bass, from the first enemy that has woken in this run
//   pulse          a low driving beat, while the keeper is awake and has not fallen
// and two phrases that take the loop's place for a moment: LOST falls, WON resolves into D major.
//
// The player is asked every tick and schedules a little ahead, so a slow frame does not make a note
// late (the method: engine-web:web-audio).
export const TEMPO = 72 // beats a minute
export const EIGHTH = 60 / TEMPO / 2 // seconds
const BAR = 8 // eighths
const AHEAD = 0.25 // seconds of music that stand on the clock before they sound
const LEVEL = 1.55 // the gain of the whole music, set from the measurements of design/audio-direction.md
const MAX_VOICES = 40 // a note that would take the live voices past this is not played

// Note numbers as MIDI counts them: 69 is A above middle C, 440 Hz, and 12 is an octave.
const hertz = (note) => 440 * 2 ** ((note - 69) / 12)

// Bar by bar: the bass, the three notes of the pad, and the tune as [eighth in the bar, note].
const SCORE = [
  { bass: 38, chord: [50, 57, 65], tune: [[0, 69], [2, 74], [3, 76], [4, 77]] }, // D minor
  { bass: 43, chord: [50, 58, 67], tune: [[0, 79], [3, 77], [4, 74], [6, 70]] }, // G minor over D
  { bass: 46, chord: [46, 53, 62], tune: [[0, 77], [2, 74], [4, 70], [6, 72]] }, // B flat
  { bass: 45, chord: [45, 52, 61], tune: [[0, 76], [3, 73], [4, 69]] }, // A
  { bass: 38, chord: [50, 57, 65], tune: [[0, 69], [2, 74], [3, 76], [4, 77], [6, 81]] }, // D minor
  { bass: 41, chord: [48, 57, 65], tune: [[0, 81], [3, 79], [4, 77], [6, 72]] }, // F
  { bass: 43, chord: [43, 58, 62], tune: [[0, 82], [2, 79], [4, 77], [5, 76], [6, 74]] }, // G minor
  { bass: 45, chord: [45, 52, 64], tune: [[0, 74], [2, 73]] }, // A, the fourth falling to the third
]
export const LOOP = SCORE.length * BAR
const BROKEN = [0, 1, 2, 1, 0, 2, 1, 2] // which note of the chord the second part plays on each eighth

// The notes that start on one eighth, as { part, note, at }: `at` is a delay in eighths. Every second
// time round the tune lies an octave lower, so a run does not hear one loop three times.
export function notesAt(step, { second = false, pulse = false } = {}) {
  const eighth = step % BAR
  const bar = SCORE[Math.floor(step / BAR) % SCORE.length]
  const lower = Math.floor(step / LOOP) % 2 ? 12 : 0
  const notes = bar.tune.filter(([at]) => at === eighth).map(([, note]) => ({ part: 'tune', note: note - lower, at: 0 }))
  if (eighth === 0) notes.push(...bar.chord.map((note) => ({ part: 'pad', note, at: 0 })))
  if (second) {
    notes.push({ part: 'second', note: bar.chord[BROKEN[eighth]] + 12, at: 0 })
    if (eighth % 4 === 0) notes.push({ part: 'bass', note: bar.bass, at: 0 })
  }
  if (pulse) notes.push({ part: 'pulse', note: bar.bass, at: 0, accent: eighth % 2 === 0 }, { part: 'pulse', note: bar.bass, at: 0.5, accent: false })
  return notes
}

// The phrases: `notes` as above, and after how many eighths the loop begins again.
export const LOST = { length: 20, notes: [[0, 77], [1.5, 76], [3, 74], [4.5, 69], [6.5, 65], [8.5, 62]].map(([at, note]) => ({ part: 'tune', note, at })).concat([50, 53, 57].map((note) => ({ part: 'pad', note, at: 6.5 }))) }
export const WON = { length: 24, notes: [[0, 69], [1, 74], [2, 78], [3, 81], [5, 79], [6, 78], [8, 74], [8, 86]].map(([at, note]) => ({ part: 'tune', note, at })).concat([43, 59, 62].map((note) => ({ part: 'pad', note, at: 0 })), [38, 50, 57, 66].map((note) => ({ part: 'pad', note, at: 8 }))) }

export function createMusic({ context, filter, tone, group, voice }) {
  let playing = null // { group, step, at, phrase }: the next step of the loop, and when it sounds
  let started = 0 // notes put on the clock

  const PARTS = {
    pad(to, f, when) {
      for (const detune of [0.9975, 1.0025]) voice(to, tone('sawtooth', when, f * detune), when, { peak: 0.028, attack: 1, hold: BAR * EIGHTH - 0.9, decay: 1.6, through: filter('lowpass', 620, 0.4) })
    },
    tune(to, f, when, { note }) {
      const pan = note % 2 ? 0.22 : -0.22
      voice(to, tone('triangle', when, f), when, { peak: 0.15, attack: 0.004, decay: 1.9, pan })
      voice(to, tone('sine', when, f * 2), when, { peak: 0.05, attack: 0.002, decay: 0.7, pan })
      voice(to, tone('sine', when, f * 4.02), when, { peak: 0.016, attack: 0.001, decay: 0.18, pan })
    },
    second(to, f, when) { voice(to, tone('triangle', when, f), when, { peak: 0.06, attack: 0.004, decay: 0.55, pan: 0.35 }) },
    bass(to, f, when) { voice(to, tone('triangle', when, f), when, { peak: 0.13, attack: 0.012, decay: 1.5 }) },
    // Low, but not only low: the filter leaves enough above 150 Hz for a small loudspeaker.
    pulse(to, f, when, { accent }) {
      voice(to, tone('sawtooth', when, f), when, { peak: accent ? 0.2 : 0.11, attack: 0.005, decay: 0.19, through: filter('lowpass', accent ? 420 : 300) })
      if (accent) voice(to, tone('sine', when, 96, 44, 0.1), when, { peak: 0.26, attack: 0.003, decay: 0.2 })
    },
  }
  function play(to, note, when) {
    const at = when + note.at * EIGHTH
    if (to.count(at) >= MAX_VOICES) return
    PARTS[note.part](to, hertz(note.note), at, note)
    started++
  }
  const open = (at, phrase = false) => { playing = { group: group({ hall: 0.4, level: LEVEL, side: 'music' }), step: 0, at, phrase } }

  function stop(when = context.currentTime, fade = 0.3) {
    playing?.group.close(when, fade)
    playing = null
  }
  return {
    // Starts the loop at its first bar. One that is already playing plays on, so a run that begins on
    // the title or a retry in the middle of a run does not cut the music; a phrase gives way.
    start(when = context.currentTime) {
      if (playing && !playing.phrase) return
      stop(when)
      open(when + 0.1)
    },
    stop,
    // Takes the loop's place, and hands back to it when the phrase is over.
    phrase({ notes, length }, when = context.currentTime) {
      stop(when)
      open(when + 0.25 + length * EIGHTH, true)
      for (const note of notes) play(playing.group, note, when + 0.25)
    },
    // The music gives way to the last blow, and comes back under its tail.
    duck(when = context.currentTime) {
      playing?.group.bus.gain.setTargetAtTime(LEVEL / 4, when, 0.03)
      playing?.group.bus.gain.setTargetAtTime(LEVEL, when + 1.1, 0.5)
    },
    // Called every tick. After a hitch longer than AHEAD the music goes on from the step it had reached:
    // no chord is left out and no notes pile up.
    update(when, parts) {
      if (playing) playing.at = Math.max(playing.at, when)
      while (playing && playing.at < when + AHEAD) {
        for (const note of notesAt(playing.step, parts)) play(playing.group, note, playing.at)
        playing.phrase = false
        playing.step++
        playing.at += EIGHTH
      }
    },
    get playing() { return Boolean(playing) },
    get started() { return started },
    count: (when) => playing?.group.count(when) ?? 0,
  }
}
