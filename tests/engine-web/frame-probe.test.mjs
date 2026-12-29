import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameDeltas, longFrames, start, stop, report } from '../../plugins/engine-web/skills/web-frame-capture/probe/frame-probe.mjs'
// The probe's output is made for the perf-budget plugin's recording tool, so the two are tested together.
import { summarize } from '../../plugins/perf-budget/scripts/perf-log.mjs'

test('timestamps become frame times, without the first gap', () => {
  assert.deepEqual(frameDeltas([0, 50, 66, 82, 100]), [16, 16, 18])
})

test('a gap over one second (a tab switch) and a repeated timestamp are dropped', () => {
  assert.deepEqual(frameDeltas([0, 16, 32, 5032, 5048, 5048, 5064]), [16, 16, 16])
  assert.deepEqual(frameDeltas([0, 10, 1010, 2011]), [1000], 'exactly one second is still a frame')
})

test('fewer than three timestamps give no frame times', () => {
  for (const stamps of [[], [5], [5, 21]]) assert.deepEqual(frameDeltas(stamps), [])
})

test('perf-log accepts the result as it is', () => {
  const s = summarize(frameDeltas([0, 16, 32, 48, 98, 114]), 60)
  assert.equal(s.frames, 4)
  assert.equal(s.maxMs, 50)
})

// A stand-in for the browser's frame loop and for the counters three.js keeps in renderer.info.
function fakeBrowser() {
  const queue = []
  globalThis.requestAnimationFrame = (cb) => queue.push(cb)
  globalThis.cancelAnimationFrame = () => { queue.length = 0 }
  const info = { autoReset: true, render: { calls: 0, triangles: 0 }, reset() { this.render.calls = 0; this.render.triangles = 0 } }
  return {
    renderer: { info },
    // The game renders its passes, then the browser runs the probe's frame callback.
    frame(now, passes = []) {
      for (const [calls, triangles] of passes) { info.render.calls += calls; info.render.triangles += triangles }
      queue.shift()(now)
    },
    done() { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame },
  }
}

test('a capture sums every render call of a frame, skips the start frame and restores autoReset', () => {
  const b = fakeBrowser()
  try {
    start(b.renderer)
    assert.equal(b.renderer.info.autoReset, false)
    b.frame(0, [[7, 70]])
    b.frame(16, [[100, 1000], [1, 2]])
    b.frame(32, [[100, 1000], [1, 2]])
    b.frame(48, [[102, 1200], [1, 2]])
    stop()
    assert.equal(b.renderer.info.autoReset, true)
    assert.deepEqual(report(), { frameMs: [16, 16], longFrames: [], drawCalls: 102, triangles: 1069 })
  } finally { b.done() }
})

test('without a renderer only frame times are reported, and a new capture starts empty', () => {
  const b = fakeBrowser()
  try {
    start()
    for (const now of [0, 20, 40, 60]) b.frame(now)
    stop()
    assert.equal(JSON.stringify(report()), '{"frameMs":[20,20],"longFrames":[]}')
    start()
    assert.deepEqual(report().frameMs, [])
    stop()
  } finally { b.done() }
})

test('longFrames keeps what frameDeltas leaves out: the first gap and gaps above one second, each with its moment', () => {
  assert.deepEqual(longFrames([0, 60, 76, 92, 108, 124, 174, 190, 5190, 5206]), [{ at: 0, ms: 60 }, { at: 124, ms: 50 }, { at: 190, ms: 5000 }])
  assert.deepEqual(longFrames([0, 7, 14, 21, 35, 42]), [{ at: 21, ms: 14 }], 'one missed frame on a 144 Hz display')
  assert.deepEqual(longFrames([]), [])
  assert.deepEqual(longFrames([5, 5]), [])
})
