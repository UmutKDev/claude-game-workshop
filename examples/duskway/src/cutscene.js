// A scene between the title and a run, played from its plan (cutscenes/opening.json): who is where, what
// is said and what is heard, from the seconds since it began. It shows and changes nothing. No step of
// the run has been made while it is on, so there is no state it could spoil. Watched or skipped, it ends
// in one call that starts the run; from its pause the player can also go back to the title.
// Pure: no three.js and no clock. Where the camera stands is worked out in shot.js.
import { createState, step } from './state.js'

const part = (entry, seconds) => Math.min(1, Math.max(0, (seconds - entry.start) / entry.seconds))
// The entry of a list that is on: each goes on until the next one begins, the last to the end.
export const lastOf = (list, seconds) => list.findLast((entry) => entry.start <= seconds) ?? list[0]

// The first argument is the parsed plan. leave: starts the run; called at most once each time the scene is on.
export function createCutscene({ seconds: length, shots, cues, lines }, { route, tuning, leave }) {
  // The first step of a run finds the enemies near the start on their way up already. The scene brings
  // them that far and no further, so the run goes on from the picture it ends with. With less motion the
  // last camera stands still, and the run begins with a cut.
  const first = createState(route, tuning)
  step(first, { steer: 0 })
  const upTo = new Map(first.enemies.map((enemy) => [enemy.id, enemy.wokeAt ? first.step - enemy.since : 0]))
  // Read here and not in the first tick: a file that is no plan fails while it loads, and a run starts without it.
  const sounds = cues.filter((cue) => cue.sound)
  if (!(length > 0 && shots.length && lines.length)) throw new Error('the plan has no length, no shot or no line')
  const of = (who) => cues.filter((cue) => cue.who === who && cue.clip)

  let seconds = null // since it began, or null while it is not on
  let left = false // the run has been asked for: it starts with the next tick

  const scene = {
    shots,
    get on() { return seconds !== null },
    get seconds() { return seconds },
    start() { seconds = 0; left = false },
    // Moves on by one tick and returns the names of the sounds that begin in it.
    tick(time) {
      if (left) return []
      const from = seconds
      seconds = Math.min(from + time, length)
      if (seconds === length) scene.leave()
      return sounds.filter((cue) => cue.start >= from && cue.start < seconds).map((cue) => cue.sound)
    },
    // The one way out. Asked again, or with no scene on, it does nothing.
    leave() {
      if (seconds === null || left) return
      left = true
      leave()
    },
    stop() { seconds = null }, // the run has started, or the player has gone back to the title

    // What it shows at a moment.
    // The warden: { clip, time }, the seconds since that clip began. One clip gives way to the next at
    // once, so a change belongs on a cut.
    warden(at) {
      const { clip, start } = lastOf(of('warden'), at)
      return { clip, time: at - start }
    },
    // The state a run begins with, as the scene shows it. A copy: `from` and `to` of a cue are the metres
    // the warden walks, and an enemy with a cue gets up as far as the run will find it.
    view(at, state) {
      const { from = state.runner.distance, to = from, ...cue } = lastOf(of('warden'), at)
      return {
        ...state,
        runner: { ...state.runner, distance: from + (to - from) * part(cue, at) },
        enemies: state.enemies.map((enemy) => {
          const [rise] = of(enemy.id)
          const up = rise ? upTo.get(enemy.id) * part(rise, at) : 0
          return up ? { ...enemy, mode: 'rise', since: state.step - up, wokeAt: state.step - up } : enemy
        }),
      }
    },
    line: (at) => lines.find((line) => at >= line.start && at < line.start + line.seconds)?.text ?? '',
  }
  return scene
}
