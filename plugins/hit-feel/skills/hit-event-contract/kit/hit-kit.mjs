// Engine-agnostic reference for the hit contract. Copy the pattern into the project's own language;
// in a JavaScript game these classes can be imported as they are. No clock is read here: the caller
// passes time in, so every behaviour is testable frame by frame.

// One attack damages one target once, however many frames the weapon stays inside it.
// Damage, sound, sparks and the reaction pose all subscribe to the same event, so they cannot disagree.
export class HitLedger {
  #nextAttackId = 1
  #hitTargets = new Map()
  #listeners = new Set()

  beginAttack() {
    const id = this.#nextAttackId++
    this.#hitTargets.set(id, new Set())
    return id
  }

  endAttack(attackId) {
    this.#hitTargets.delete(attackId)
  }

  onHit(listener) {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  // Call on every frame of overlap. Returns the hit event the first time, null on repeats,
  // and null for an attack that was never begun or has already ended.
  contact(attackId, targetId, info = {}) {
    const seen = this.#hitTargets.get(attackId)
    if (!seen || seen.has(targetId)) return null
    seen.add(targetId)
    const event = Object.freeze({ ...info, attackId, targetId })
    for (const listener of this.#listeners) listener(event)
    return event
  }
}

// Hit stop and slow motion both change the time scale. Each request has an owner and expires on
// REAL time: a freeze timed on scaled time never ends, because scaled time stops at scale 0.
export class TimeScale {
  #requests = new Map()

  request(owner, scale, realNowMs, durationMs = Infinity) {
    if (!(scale >= 0 && scale <= 1)) throw new RangeError(`time scale must be between 0 and 1, got ${scale}`)
    // A deadline that is NaN never passes, and "1000" + 60 is "100060": either one is the freeze that never ends.
    if (!Number.isFinite(realNowMs) || typeof durationMs !== 'number' || !(durationMs >= 0)) throw new RangeError(`request needs the real time in ms and a duration of 0 or more, got ${realNowMs} and ${durationMs}`)
    this.#requests.set(owner, { scale, until: realNowMs + durationMs })
  }

  release(owner) {
    this.#requests.delete(owner)
  }

  // Call on restart and on scene change, so a finisher's slow motion cannot leak into the next run.
  reset() {
    this.#requests.clear()
  }

  value(realNowMs) {
    // No request expires against a time that is missing or NaN: the same endless freeze, without an error.
    if (!Number.isFinite(realNowMs)) throw new RangeError(`value needs the real time in ms, got ${realNowMs}`)
    let scale = 1
    for (const [owner, r] of this.#requests) {
      if (realNowMs >= r.until) this.#requests.delete(owner)
      else scale = Math.min(scale, r.scale)
    }
    return scale
  }
}

// What happens to a command pressed during a freeze is a design decision; make it once, here.
//   latest: keep the most recent press (usual choice for action games)
//   all:    keep every press in order (combo strings)
//   drop:   discard presses made while frozen (only useful as a comparison case)
export class InputBuffer {
  #pending = []
  #windowMs
  #policy

  constructor({ windowMs = 150, policy = 'latest' } = {}) {
    if (!['latest', 'all', 'drop'].includes(policy)) throw new RangeError(`unknown policy ${policy}`)
    this.#windowMs = windowMs
    this.#policy = policy
  }

  press(command, realNowMs, frozen = false) {
    if (frozen && this.#policy === 'drop') return
    if (this.#policy === 'latest') this.#pending.length = 0
    this.#pending.push({ command, at: realNowMs })
  }

  // Call on death, pause, restart and scene change, so a press from the last run is not replayed in the next.
  clear() {
    this.#pending.length = 0
  }

  // Returns nothing while frozen. Afterwards returns each buffered command exactly once,
  // skipping presses older than the buffer window.
  consume(realNowMs, frozen = false) {
    if (frozen) return []
    const ready = this.#pending.filter((p) => realNowMs - p.at <= this.#windowMs).map((p) => p.command)
    this.#pending.length = 0
    return ready
  }
}

// A freeze is only visible in whole frames. 60 ms is 1.8 frames at 30 FPS and 3.6 at 60 FPS.
export const framesFor = (durationMs, fps) => (durationMs * fps) / 1000
