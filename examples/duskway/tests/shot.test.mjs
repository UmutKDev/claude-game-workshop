// src/shot.js: where the camera stands and what it looks at, for every moment of the game. Plain
// numbers on the road, no three.js: this says nothing about how a shot looks.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STEP, tuning } from '../src/state.js'
import { ROUTE_LENGTH } from '../src/route.js'
import { FIELD_OF_VIEW, FOLLOW_DISTANCE, FOLLOW_HEIGHT, LOOK_AHEAD, followShot, shotFor } from '../src/shot.js'

const numbers = ({ eye, aim }) => [eye, aim].flatMap((point) => [point.distance, point.offset, point.height])
const far = (a, b) => Math.hypot(a.distance - b.distance, a.offset - b.offset, a.height - b.height)
const RUNNERS = [{ distance: 0, offset: 0 }, { distance: 243.2, offset: -2 }, { distance: ROUTE_LENGTH, offset: 2.9 }]
const PHASES = [{ phase: 'title' }, { phase: 'running' }, { phase: 'running', fromTitle: 0 }, { phase: 'failed' }, { phase: 'won' }]
const SETTLED = 30 // seconds: every move into a shot is over
// From the style sheet: the shape of the frame at which the words move from the left to above and
// below, and where the words on the left end, from -1 at the left edge of the frame to 1 at the right.
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const [across, down] = /@media \(max-aspect-ratio: (\d+)\/(\d+)\)/.exec(page).slice(1).map(Number)
const TURNS = across / down
const WORDS_END = 1 - (2 * Number(/\.menu \{[^}]*?padding: \S+ max\((\d+)%/.exec(page)[1])) / 100
const WIDE = [TURNS + 0.01, 1, 4 / 3, 1.6, 16 / 9, 2.2]
const NARROW = [0.46, 0.6, TURNS - 0.01]

// Where a point on the road is in the frame: x from -1 at the left edge to 1 at the right, y from -1
// at the bottom to 1 at the top. On a straight, where distance and offset are at right angles.
function inFrame({ eye, aim }, point, aspect) {
  const [ahead, right, up] = ['distance', 'offset', 'height'].map((key) => aim[key] - eye[key])
  const flat = Math.hypot(ahead, right)
  const whole = Math.hypot(flat, up)
  const [a, r, u] = ['distance', 'offset', 'height'].map((key) => point[key] - eye[key])
  const forward = (a * ahead + r * right) / flat
  const depth = (forward * flat + u * up) / whole
  const half = Math.tan((FIELD_OF_VIEW * Math.PI) / 360)
  assert.ok(depth > 0, 'the point is in front of the camera')
  return { x: (r * ahead - a * right) / flat / depth / half / aspect, y: (u * flat - forward * up) / whole / depth / half }
}

test('every shot is six finite numbers with the camera above the road, in every phase and at any time', () => {
  for (const runner of RUNNERS) {
    for (const moment of PHASES) {
      for (const seconds of [0, STEP, 0.4, 1.5, 3, 12, 600]) {
        const shot = shotFor({ runner, seconds, ...moment })
        assert.ok(numbers(shot).length === 6 && numbers(shot).every(Number.isFinite), JSON.stringify({ moment, seconds, shot }))
        assert.ok(shot.eye.height > 1, `${moment.phase} at ${seconds} s: the eye is ${shot.eye.height} m up`)
        assert.ok(far(shot.eye, shot.aim) > 1, 'the camera looks somewhere')
      }
    }
  }
})

test('a run in progress gets the follow shot: behind and above the runner, aimed at the road ahead', () => {
  for (const runner of RUNNERS) {
    for (const seconds of [0, 1, 80]) assert.deepEqual(shotFor({ runner, phase: 'running', seconds }), followShot(runner))
    assert.deepEqual(shotFor({ runner, phase: 'running', seconds: SETTLED, fromTitle: 0 }), followShot(runner), 'and one that came from the title gets it once the move is over')
    const { eye, aim } = followShot(runner)
    assert.deepEqual([eye.distance, eye.height, aim.distance, aim.height], [runner.distance - FOLLOW_DISTANCE, FOLLOW_HEIGHT, runner.distance + LOOK_AHEAD, 0])
    // It takes over only a part of the runner's offset, so the kerbs stay near their place in the frame.
    assert.equal(eye.offset, aim.offset)
    assert.ok(Math.abs(eye.offset) <= Math.abs(runner.offset) / 2 && eye.offset * runner.offset >= 0)
  }
})

test('the title and the won shot look back at the warden from ahead, and the lost shot looks down at it from nearer than the follow camera', () => {
  for (const runner of RUNNERS) {
    const follow = followShot(runner)
    for (const [phase, seconds] of [['title', 0], ['title', 5], ['won', 4]]) {
      const { eye, aim } = shotFor({ runner, phase, seconds })
      assert.ok(eye.distance > runner.distance + 1, `${phase}: the eye is ahead of the runner`)
      assert.ok(eye.height < FOLLOW_HEIGHT / 2 && far(aim, { ...runner, height: 1 }) < 2, `${phase}: near its height, aimed at the body`)
    }
    const lost = shotFor({ runner, phase: 'failed', seconds: SETTLED })
    const body = { ...runner, height: 1 }
    assert.ok(far(lost.eye, body) < far(follow.eye, body) - 1 && far(lost.aim, body) < far(follow.aim, body))
  }
})

test('no shot cuts to the next: each move starts where the last shot stood, goes on in small steps and passes the warden by', () => {
  const [, runner] = RUNNERS
  assert.deepEqual(numbers(shotFor({ runner, phase: 'running', seconds: 0, fromTitle: 0 })), numbers(shotFor({ runner, phase: 'title', seconds: 0 })))
  for (const phase of ['failed', 'won']) assert.deepEqual(numbers(shotFor({ runner, phase, seconds: 0 })), numbers(followShot(runner)), phase)
  for (const moment of PHASES) {
    let before = shotFor({ runner, seconds: 0, ...moment })
    for (let tick = 1; tick <= 6 / STEP; tick++) {
      const shot = shotFor({ runner, seconds: tick * STEP, ...moment })
      assert.ok(far(shot.eye, before.eye) < 0.5 && far(shot.aim, before.aim) < 0.5, `${moment.phase}: a jump at tick ${tick}`)
      // The body stands under a height of 1.9 m.
      const clear = far({ ...shot.eye, height: Math.max(0, shot.eye.height - 1.9) }, { ...runner, height: 0 })
      assert.ok(clear > 1.5, `${moment.phase}: at tick ${tick} the eye is ${clear.toFixed(2)} m from the warden`)
      before = shot
    }
  }
})

// The middle of the warden: standing, or lying on the back with the head towards the camera.
const middleOf = (runner, phase) => (phase === 'failed' ? { distance: runner.distance - 1, offset: runner.offset, height: 0.3 } : { ...runner, height: 1 })

test('on every screen with words the warden stands beside them: right of them in a wide frame, in the middle of a narrow one', () => {
  for (const runner of RUNNERS) {
    for (const [phase, times] of [['title', [0, 3.5, 7, 10.5]], ['won', [4, 9, 14, 20]], ['failed', [SETTLED]]]) {
      for (const seconds of times) {
        for (const aspect of WIDE) {
          const { x } = inFrame(shotFor({ runner, phase, seconds, aspect }), middleOf(runner, phase), aspect)
          assert.ok(x > WORDS_END + 0.05 && x < 0.6, `${phase} at ${seconds} s, ${aspect.toFixed(2)}: the warden is at ${x.toFixed(2)}`)
        }
        for (const aspect of NARROW) {
          const { x } = inFrame(shotFor({ runner, phase, seconds, aspect }), middleOf(runner, phase), aspect)
          assert.ok(Math.abs(x) < 0.12 + Math.abs(runner.offset) * 0.12, `${phase} at ${seconds} s, ${aspect.toFixed(2)}: the warden is at ${x.toFixed(2)}`)
        }
      }
    }
  }
})

test('a frame of exactly the shape at which the words move is narrow for the shot too', () => {
  const [, runner] = RUNNERS
  for (const phase of ['title', 'won']) assert.ok(Math.abs(inFrame(shotFor({ runner, phase, seconds: 4, aspect: TURNS }), middleOf(runner, phase), TURNS).x) < 0.12, phase)
})

test('the warden never leaves the frame when a run is won or lost, in the move or after it', () => {
  for (const runner of RUNNERS) {
    for (const phase of ['won', 'failed']) {
      for (const aspect of [...NARROW, ...WIDE]) {
        for (let seconds = 0; seconds <= 6; seconds += 0.05) {
          const { x, y } = inFrame(shotFor({ runner, phase, seconds, aspect }), middleOf(runner, seconds > 0.6 ? phase : 'running'), aspect)
          // In a narrow frame the turn takes the warden down to the lower edge for a moment.
          assert.ok(Math.abs(x) < 0.9 && y < 0.9 && y > (aspect < TURNS ? -1.05 : -0.9), `${phase} at ${seconds.toFixed(2)} s, ${aspect.toFixed(2)}, offset ${runner.offset}: ${x.toFixed(2)}, ${y.toFixed(2)}`)
        }
      }
    }
  }
})

test('the won shot stays in the opening of the gate: beside the road stand its pillars, and behind them its open doors', () => {
  const runner = { distance: ROUTE_LENGTH, offset: 0 } // a run is won on the gate line
  const outside = []
  for (let seconds = 0; seconds <= 60; seconds += 0.1) {
    const { eye } = shotFor({ runner, phase: 'won', seconds })
    if (Math.abs(eye.distance - ROUTE_LENGTH) < 4 && Math.abs(eye.offset) > tuning.roadWidth / 2) outside.push(`${seconds.toFixed(1)} s: ${(eye.distance - ROUTE_LENGTH).toFixed(1)} m beyond the line and ${eye.offset.toFixed(1)} m to the side`)
  }
  assert.deepEqual(outside.slice(0, 3), [])
})

test('a calm shot has no decorative move, and a tall frame keeps the runner near the middle', () => {
  const runner = { distance: 0, offset: 0 }
  const calm = (phase, seconds, fromTitle = null) => shotFor({ runner, phase, seconds, fromTitle, calm: true })
  assert.deepEqual(calm('title', 0), calm('title', 5))
  assert.deepEqual(calm('running', 0.2, 3), followShot(runner))
  assert.deepEqual(calm('won', 3), calm('won', 9))
  const side = (aspect) => 2 - shotFor({ runner: { distance: 50, offset: 2 }, phase: 'running', seconds: 9, aspect }).eye.offset
  assert.ok(side(0.46) < side(1.78) / 2)
})
