// A cutscene from its plan file. No three.js and no page in here, so node can test it.
// clock(): seconds that stand still on pause. enter(): takes the controls. show(t): draws the scene at t.
// sound(t): starts what is heard from t on and returns what stops it, or nothing. finish(state): the one way out.
export const lastOf = (list, t) => list.findLast((entry) => entry.start <= t) ?? list[0]
export const part = (entry, t) => Math.min(1, Math.max(0, (t - entry.start) / entry.seconds))

export function createScene(plan, { clock, enter, show, sound, finish }) {
  let t = null // seconds since the scene began, null while it is not on
  let last = 0
  let silence
  const scene = {
    get t() { return t },
    start(at = 0) { if (t !== null) return; enter(); t = at; last = clock(); silence = sound(at) },
    frame() {
      if (t === null) return
      const now = clock()
      t = Math.min(t + now - last, plan.seconds)
      last = now
      show(t)
      if (t === plan.seconds) scene.finish()
    },
    finish() { if (t === null) return; t = null; try { silence?.() } finally { silence = null; finish(plan.finish) } },
  }
  return scene
}
