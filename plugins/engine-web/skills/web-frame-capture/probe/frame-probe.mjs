// Frame-time probe for a browser game. No dependencies: copy this file into the game's dev build.
// It times the gap between animation frames, which is what the player sees. The browser paces
// those frames to the display, so a gap never falls below the refresh interval: the probe shows
// missed frames, not spare headroom.

// Timestamps in ms, as requestAnimationFrame passes them, become frame times in ms.
// The first gap is dropped: the frame that starts a capture also pays for starting it.
// A gap over one second is a tab switch or a paused debugger, not a slow frame.
// A repeated timestamp is skipped because perf-log.mjs of the perf-budget plugin rejects a frame time of zero.
export function frameDeltas(timestamps) {
  const deltas = []
  for (let i = 2; i < timestamps.length; i++) {
    const d = timestamps[i] - timestamps[i - 1]
    if (d > 0 && d <= 1000) deltas.push(d)
  }
  return deltas
}

// The frames a player sees as a hitch, and the gaps frameDeltas leaves out: [{ at, ms }], `at` in ms from the first frame.
// limit: 1.5 refresh intervals, taken from the median gap, is one missed frame.
export function longFrames(timestamps) {
  const gaps = timestamps.slice(1).map((t, i) => ({ at: timestamps[i] - timestamps[0], ms: t - timestamps[i] })).filter((g) => g.ms > 0)
  const median = gaps.map((g) => g.ms).sort((a, b) => a - b)[Math.floor(gaps.length / 2)]
  return gaps.filter((g) => g.ms > median * 1.5)
}

// shortcut: draw calls and triangles are reported as the mean per frame over the whole capture; keep the per-frame arrays once a route needs its worst spot.
const meanPerFrame = (counts) => (counts.length ? Math.round(counts.reduce((a, b) => a + b, 0) / counts.length) : undefined)

let stamps = []
let calls = []
let triangles = []
let renderer
let savedAutoReset
let raf

function tick(now) {
  if (renderer) {
    const r = renderer.info.render
    // The first tick only marks the start: its counters cover part of a frame.
    if (stamps.length) {
      calls.push(r.drawCalls ?? r.calls) // WebGPURenderer keeps the per-frame count under drawCalls
      triangles.push(r.triangles)
    }
    renderer.info.reset()
  }
  stamps.push(now)
  raf = requestAnimationFrame(tick)
}

// Pass the three.js renderer to count draw calls and triangles too. Without it only frame times are captured.
export function start(threeRenderer) {
  stop()
  stamps = []
  calls = []
  triangles = []
  renderer = threeRenderer?.info?.render ? threeRenderer : undefined
  if (renderer) {
    // With autoReset on, the counters describe only the last render() call, and a post-processing
    // chain makes several per frame. The probe resets them itself, once per frame.
    savedAutoReset = renderer.info.autoReset
    renderer.info.autoReset = false
  }
  raf = requestAnimationFrame(tick)
}

export function stop() {
  if (raf === undefined) return
  cancelAnimationFrame(raf)
  raf = undefined
  if (renderer) renderer.info.autoReset = savedAutoReset
}

// longFrames is for a stutter that comes now and then: it keeps the first gap and the gaps above one second.
// frameMs goes to a file, one value per line. That is the form `perf-log.mjs record --frame-ms-file` of the perf-budget plugin reads.
export function report() {
  return { frameMs: frameDeltas(stamps), longFrames: longFrames(stamps), drawCalls: meanPerFrame(calls), triangles: meanPerFrame(triangles) }
}

if (typeof window !== 'undefined') window.__frameProbe = { start, stop, report }
