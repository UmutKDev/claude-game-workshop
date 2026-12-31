// The frame of a browser cutscene (engine-web, kit/scene.js): left at any frame, the game is as it is after watching.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createScene, lastOf, part } from '../../plugins/engine-web/skills/web-real-input-playtest/kit/scene.js'

const plan = { seconds: 3, shots: [{ start: 0, seconds: 1 }, { start: 1, seconds: 2 }], finish: { 'gate.open': true, 'scenes.gate': 'seen' } }

// leave(scene, i) is asked before every frame. Returns what the game is left with.
function play(leave, { frame = 1 / 60 } = {}) {
  const game = { controls: 'player', finished: 0, sounds: 0, drawn: [] }
  let time = 100
  const scene = createScene(plan, {
    clock: () => time,
    enter() { game.controls = 'scene' },
    show(t) { game.drawn.push(t) },
    sound() { game.sounds++; return () => { game.sounds-- } },
    finish(state) { game.controls = 'player'; game.finished++; Object.assign(game, state) },
  })
  scene.start()
  for (let i = 0; i < 1000 && scene.t !== null; i++) { leave(scene, i); time += frame; scene.frame() }
  assert.equal(scene.t, null, 'the scene ends')
  scene.finish()
  const { drawn, ...left } = game
  return { left, drawn }
}

test('left at any frame, by one press or five, the game is the same as after watching', () => {
  const watched = play(() => {}).left
  assert.deepEqual(watched, { controls: 'player', finished: 1, sounds: 0, ...plan.finish })
  for (let at = 0; at <= plan.seconds * 60; at++) for (const presses of [1, 5]) assert.deepEqual(play((scene, i) => { if (i === at) for (let n = 0; n < presses; n++) scene.finish() }).left, watched, `frame ${at}`)
})

test('a scene whose sound is missing or fails still gives the controls back', () => {
  const fail = () => { throw new Error('no such file') }
  for (const sound of [() => {}, fail, () => fail, async () => () => {}]) {
    let controls = 'player'
    const scene = createScene(plan, { clock: () => 0, enter() { controls = 'scene' }, show() {}, sound, finish() { controls = 'player' } })
    try { scene.start() } catch { assert.equal(controls, 'scene') }
    try { scene.finish() } catch { /* said, and the game goes on */ }
    assert.equal(controls, 'player')
  }
})

test('the last picture is the end of the plan, at any frame rate and after a hitch', () => {
  for (const frame of [1 / 144, 1 / 24, 0.7]) assert.equal(play(() => {}, { frame }).drawn.at(-1), plan.seconds)
})

test('a scene that is on cannot be started a second time, and one that is over can', () => {
  let entered = 0
  const scene = createScene(plan, { clock: () => 0, enter() { entered++ }, show() {}, sound: () => () => {}, finish() {} })
  scene.start(); scene.start()
  assert.equal(entered, 1)
  scene.finish(); scene.start(1.5)
  assert.deepEqual([entered, scene.t], [2, 1.5], 'and it can begin at a given time')
})

test('the shot that is on, and the part of it that has gone by', () => {
  assert.equal(lastOf(plan.shots, 0.99), plan.shots[0])
  assert.equal(lastOf(plan.shots, 1), plan.shots[1], 'a start belongs to the entry')
  assert.deepEqual([part(plan.shots[1], 0), part(plan.shots[1], 2), part(plan.shots[1], 9)], [0, 0.5, 1])
})
