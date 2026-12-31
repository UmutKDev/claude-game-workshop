// What a player may set. Menu, storage and start all read this one list, so none can know an option
// the others do not. Every entry here does something: add `volume` together with the first sound.
export const SETTINGS = {
  size: { first: 100, valid: (v) => [100, 125, 150, 175, 200].includes(v) }, // percent, of every word on the screen
  shadows: { first: true, valid: (v) => typeof v === 'boolean' },
}
const KEY = 'slice-settings' // give each game its own: pages on one address share the storage

// fixed: what the address asks for. It wins for this visit and is not kept. storage: a function, because a
// page in a frame may not even name the storage. apply: called with all values at the start and after each change.
export function createSettings({ fixed = {}, storage = () => window.localStorage, apply }) {
  let chosen = {}
  try {
    for (const [name, value] of Object.entries(JSON.parse(storage().getItem(KEY)) ?? {})) if (SETTINGS[name]?.valid(value)) chosen[name] = value
  } catch { /* no storage, or a damaged entry: the first values stand */ }
  const first = Object.fromEntries(Object.entries(SETTINGS).map(([name, one]) => [name, one.first]))
  const values = () => ({ ...first, ...chosen, ...fixed })
  const change = (next) => {
    chosen = next
    try { storage().setItem(KEY, JSON.stringify(chosen)) } catch { /* it holds for this visit */ }
    apply(values())
  }
  apply(values())
  return {
    get: (name) => values()[name],
    set(name, value) { if (SETTINGS[name]?.valid(value)) change({ ...chosen, [name]: value }) },
    reset: () => change({}),
  }
}
