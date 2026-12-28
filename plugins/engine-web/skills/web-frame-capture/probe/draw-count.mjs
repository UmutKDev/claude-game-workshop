// Counts the draw calls of whole frames on a WebGL2 context, for a browser game whose renderer object
// is not reachable from the page. No dependencies: copy this file next to the game's dev-only code.
// It sees every pass that draws through the context, the shadow pass included. It counts no triangles.

const DRAWS = ['drawArrays', 'drawElements', 'drawRangeElements', 'drawArraysInstanced', 'drawElementsInstanced']
// On the extension object, not on the context. One such call draws many ranges and counts as one here.
const MULTI_DRAWS = ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']

// Wraps every draw function. take() returns the calls since the last take(); restore() puts the functions back.
// One count at a time: a second wrapper over the first would count wrong and stay behind after restore().
const counting = new WeakSet()
export function wrapDraws(gl) {
  if (counting.has(gl)) throw new Error('this context is already being counted: let that count finish, or reload the page')
  counting.add(gl)
  let count = 0
  const undo = []
  for (const [target, names] of [[gl, DRAWS], [gl.getExtension('WEBGL_multi_draw'), MULTI_DRAWS]]) {
    for (const name of names) {
      const original = target?.[name]
      if (!original) continue
      target[name] = function (...args) { count++; return original.apply(this, args) }
      undo.push(() => { target[name] = original })
    }
  }
  return {
    take() { const calls = count; count = 0; return calls },
    restore() { for (const put of undo) put(); counting.delete(gl) },
  }
}

// One count for each of the next `frames` animation frames. It waits for frames, so a hidden tab never answers.
export function countDraws(gl, frames = 3) {
  const draws = wrapDraws(gl)
  const counts = []
  let started = false
  return new Promise((done) => {
    const tick = () => {
      const calls = draws.take()
      if (started) counts.push(calls) // the first tick only marks the start: its count covers part of a frame
      started = true
      if (counts.length < frames) return requestAnimationFrame(tick)
      draws.restore()
      done(counts)
    }
    requestAnimationFrame(tick)
  })
}
