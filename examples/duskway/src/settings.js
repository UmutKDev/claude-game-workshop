// What a player may set in the menu, kept in the browser between visits when it lets the page. Only
// what the player has chosen is kept: the rest follows the defaults and the system.
// `apply` is called with every value once at the start and again after each change.
const KEY = 'duskway-settings'
export const DEFAULTS = Object.freeze({ sound: true, music: 1, effects: 1, shake: true, calm: false, quality: 'high' })

const valid = (name, value) => (typeof DEFAULTS[name] === 'number' ? typeof value === 'number' && value >= 0 && value <= 1 : name === 'quality' ? ['high', 'low'].includes(value) : typeof value === 'boolean')

// start: what the system asks for. fixed: what the address asks for, which wins for this visit and is
// not kept. storage: a function, because a page in a sandbox may not even name the storage.
export function createSettings({ start = {}, fixed = {}, storage = () => globalThis.localStorage, apply = () => {} } = {}) {
  const chosen = {}
  try {
    for (const [name, value] of Object.entries(JSON.parse(storage().getItem(KEY)) ?? {})) if (name in DEFAULTS && valid(name, value)) chosen[name] = value
  } catch { /* no storage, or not what this version wrote: nothing was chosen */ }
  const values = { ...DEFAULTS, ...start, ...chosen, ...fixed }
  apply({ ...values })
  return {
    get: (name) => values[name],
    set(name, value) {
      if (!(name in DEFAULTS) || !valid(name, value)) return false
      values[name] = chosen[name] = value
      try { storage().setItem(KEY, JSON.stringify(chosen)) } catch { /* it holds for this visit */ }
      apply({ ...values })
      return true
    },
  }
}
