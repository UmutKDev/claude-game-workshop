// Where the camera stands and what it looks at, as a pure function of the run: a slow title shot of
// the warden, the cameras of a scene, the follow camera, a push-in when the run is lost and a turn round
// the warden when it is won. Every point is { distance, offset, height } on the road, so the shot follows the bends.
// Pure: no three.js and no clock. scene.js turns the points into world positions.
import { lastOf } from './cutscene.js'

const WIDE = 1.6 // the aspect the title is composed for
const NARROW = 0.75 // up to it the menus stand above and below the warden, who is in the middle; above it they stand on the left (index.html)

// The follow camera. Change one value at a time and compare the same frame (capture point P2):
// render-pipeline:follow-camera-readability.
export const FOLLOW_DISTANCE = 7.8 // metres behind the runner, along the road
export const FOLLOW_HEIGHT = 6.3 // metres above the road surface
export const LOOK_AHEAD = 10 // the camera aims at the road this far ahead of the runner
export const FIELD_OF_VIEW = 50 // vertical, in degrees
const FOLLOW_SIDE = { wide: 0.35, tall: 0.8 } // how much of the runner's offset the camera takes over: little, so that the kerbs keep their place, and most of it where the frame is too narrow for the road

// The title looks back at the warden, who stands right of the middle: the left is for the words.
const TITLE = { ahead: 4.6, side: 1.4, height: 1.6, sway: 0.4, period: 14, aimSide: 1.5, aimHeight: 1.45 }
const INTO_RUN = { seconds: 1.5, round: 4.5, over: 1.2 } // from the title to the follow camera: round the warden's side, not through it
const WON = { wait: 0.5, ease: 2.2, ahead: 4.4, side: 1.1, height: 1.9, turn: 0.3, swing: 0.6, aimSide: 1.3, aimHeight: { wide: 1.25, tall: 2.5 }, round: 1.7 } // it goes round the warden, then swings to and fro, inside the opening of the gate
const LOST = { ease: 1.1, closer: 0.3, aim: 0.8, head: 1.1, side: 1.3 } // the warden falls on the back, head towards the camera, and comes to lie right of the words

const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * t]))

// A scene brings its own cameras, as [distance, offset, height] and an angle (cutscenes/opening.json). They
// are composed for WIDE. A frame narrower than half of that gets a wider angle, so the subject stays in it; what
// stands beside the subject, such as the gate behind the warden, can be outside a square or an upright frame.
// A shot with no angle of its own is taken with the camera of a run, in every frame.
const at = ([distance, offset, height]) => ({ distance, offset, height })
function sceneShot(shots, seconds, aspect, calm) {
  const { start, seconds: length, eye, aim, eyeEnd = eye, aimEnd = aim, fov } = lastOf(shots, seconds)
  const t = calm ? 0 : smooth((seconds - start) / length)
  const half = fov && Math.tan((fov * Math.PI) / 360) * Math.max(1, WIDE / 2 / aspect)
  return { eye: mix(at(eye), at(eyeEnd), t), aim: mix(at(aim), at(aimEnd), t), ...(fov && { fov: (Math.atan(half) * 360) / Math.PI }) }
}

const shape = (aspect) => (aspect < 1 ? 'tall' : 'wide')
export const followShot = ({ distance, offset }, aspect = WIDE) => ({
  eye: { distance: distance - FOLLOW_DISTANCE, offset: offset * FOLLOW_SIDE[shape(aspect)], height: FOLLOW_HEIGHT },
  aim: { distance: distance + LOOK_AHEAD, offset: offset * FOLLOW_SIDE[shape(aspect)], height: 0 },
})

// How far beside the warden the camera aims, so that the figure stands right of the words.
const beside = (side, aspect) => (aspect <= NARROW ? 0 : side * Math.min(1, aspect / WIDE))

function titleShot({ distance, offset }, seconds, aspect) {
  const sway = Math.sin((seconds / TITLE.period) * 2 * Math.PI) * TITLE.sway
  return {
    eye: { distance: distance + TITLE.ahead, offset: offset + TITLE.side + sway, height: TITLE.height },
    aim: { distance, offset: offset + beside(TITLE.aimSide, aspect), height: TITLE.aimHeight },
  }
}

function wonShot({ distance, offset }, seconds, aspect) {
  const angle = Math.sin(seconds * WON.turn) * WON.swing
  return {
    eye: { distance: distance + WON.ahead * Math.cos(angle), offset: offset + WON.side + WON.ahead * Math.sin(angle) * 0.6, height: WON.height },
    aim: { distance, offset: offset + beside(WON.aimSide, aspect), height: WON.aimHeight[aspect <= NARROW ? 'tall' : 'wide'] },
  }
}

// runner: { distance, offset }. phase: 'title' before the first run, 'scene' while `scene` (cutscene.js) is on,
// then the run's own phase.
// seconds: time in this phase. fromTitle: the seconds the title had been on when this run began, or
// null when it did not begin there. aspect: width over height of the frame.
// calm: no decorative move, for a player who has asked the system for less motion.
export function shotFor({ runner, phase, seconds, fromTitle = null, scene = null, aspect = WIDE, calm = false }) {
  if (phase === 'scene') return sceneShot(scene.shots, seconds, aspect, calm)
  const follow = followShot(runner, aspect)
  if (phase === 'title') return titleShot(runner, calm ? 0 : seconds, aspect)
  if (phase === 'won') {
    if (calm) return seconds < WON.wait ? follow : wonShot(runner, 0, aspect)
    const t = smooth((seconds - WON.wait) / WON.ease)
    const won = wonShot(runner, seconds, aspect)
    // The aim comes to the warden first, then the eye goes round: the warden never leaves the frame.
    const shot = { eye: mix(follow.eye, won.eye, t), aim: mix(follow.aim, won.aim, smooth((seconds - WON.wait) / (WON.ease * 0.45))) }
    shot.eye.offset += Math.sin(t * Math.PI) * WON.round
    return shot
  }
  if (phase === 'failed') {
    const t = calm ? Number(seconds > 0.45) : smooth(seconds / LOST.ease)
    const body = { distance: runner.distance - LOST.head, offset: runner.offset, height: 0.5 }
    return { eye: mix(follow.eye, body, t * LOST.closer), aim: mix(follow.aim, { ...body, offset: body.offset - beside(LOST.side, aspect) }, t * LOST.aim) }
  }
  if (fromTitle !== null && !calm && seconds < INTO_RUN.seconds) {
    const t = smooth(seconds / INTO_RUN.seconds)
    // The eye goes first and the aim stays on the warden until the camera is past: a narrow frame would lose the figure.
    const title = titleShot(runner, fromTitle, aspect)
    const shot = { eye: mix(title.eye, follow.eye, t), aim: mix(title.aim, follow.aim, smooth((seconds / INTO_RUN.seconds - 0.4) / 0.6)) }
    const round = Math.sin(t * Math.PI)
    shot.eye.offset += round * INTO_RUN.round
    shot.eye.height += round * INTO_RUN.over
    return shot
  }
  return follow
}
