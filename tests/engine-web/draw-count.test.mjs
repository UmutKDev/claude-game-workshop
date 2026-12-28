// Counts on a stand-in for a WebGL2 context. This checks the counting, not a browser or three.js.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countDraws, wrapDraws } from '../../plugins/engine-web/skills/web-frame-capture/probe/draw-count.mjs'

// The draw functions of WebGL2 and of WEBGL_multi_draw, written out here so that a name missing from the module fails.
const DRAWS = ['drawArrays', 'drawElements', 'drawRangeElements', 'drawArraysInstanced', 'drawElementsInstanced']
const MULTI = ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']

// As in a browser, the functions sit on the prototype and need the right `this`.
function fakeContext({ multiDraw = true } = {}) {
  const drawn = []
  const make = (names) => {
    class Target {}
    for (const name of names) Target.prototype[name] = function (...args) { assert.ok(this instanceof Target, 'called on its own object'); drawn.push([name, ...args]); return name }
    return new Target()
  }
  const gl = make([...DRAWS, 'clear', 'drawBuffers'])
  const extension = multiDraw ? make(MULTI) : null
  gl.getExtension = (name) => (name === 'WEBGL_multi_draw' ? extension : null)
  return { gl, extension, drawn }
}

test('every draw function is counted once and still draws, and nothing else is counted', () => {
  const { gl, extension, drawn } = fakeContext()
  const draws = wrapDraws(gl)
  for (const name of DRAWS) assert.equal(gl[name](4, 0, 36), name, 'the return value passes through')
  for (const name of MULTI) extension[name](4)
  gl.clear(1)
  gl.drawBuffers([1])
  assert.equal(draws.take(), 9)
  assert.equal(draws.take(), 0, 'take starts a new count')
  assert.deepEqual(drawn[0], ['drawArrays', 4, 0, 36], 'the arguments pass through')
  assert.equal(drawn.length, 11)
  draws.restore()
  gl.drawArrays()
  extension.multiDrawArraysWEBGL()
  assert.equal(draws.take(), 0, 'nothing is counted after restore')
  assert.equal(drawn.length, 13)
})

test('countDraws gives one number per frame, so one-time draws of a first frame stand apart, and unwraps at the end', async () => {
  const { gl } = fakeContext({ multiDraw: false })
  const original = gl.drawElements
  const queue = []
  globalThis.requestAnimationFrame = (callback) => queue.push(callback)
  try {
    const result = countDraws(gl)
    // The game draws, then the browser runs the counter's callback. The first number is part of a frame.
    for (const calls of [2, 85, 79, 79]) {
      for (let i = 0; i < calls; i++) gl.drawElements(4, 36)
      queue.shift()()
    }
    assert.deepEqual(await result, [85, 79, 79])
    assert.equal(queue.length, 0, 'no further frame is asked for')
    assert.equal(gl.drawElements, original)
  } finally { delete globalThis.requestAnimationFrame }
})

test('a second count on the same context is refused until the first is over', () => {
  const { gl } = fakeContext()
  const original = gl.drawArrays
  const first = wrapDraws(gl)
  assert.throws(() => wrapDraws(gl), /already being counted/)
  first.restore()
  assert.equal(gl.drawArrays, original, 'the first count leaves no wrapper behind')
  const second = wrapDraws(gl)
  gl.drawArrays(4, 0, 3)
  assert.equal(second.take(), 1)
  second.restore()
})
