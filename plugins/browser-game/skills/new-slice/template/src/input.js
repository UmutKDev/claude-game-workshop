// Keyboard and on-screen buttons write one plain object. game.js reads that object and knows nothing
// about where a press came from.
import { CHANNELS } from './game.js'

// Physical key positions (event.code), so WASD stays in the same place on a non-QWERTY layout.
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Enter: 'start', Space: 'start',
  KeyR: 'restart',
}

// Returns { input, afterTick }. Call afterTick() once after every simulation step.
export function createInput() {
  const input = Object.fromEntries(CHANNELS.map((c) => [c, false]))
  const down = new Map() // key code or button element -> the channel it is holding
  const unread = new Set() // channels pressed since the last simulation step

  const sync = () => {
    for (const c of CHANNELS) input[c] = unread.has(c)
    for (const c of down.values()) input[c] = true
  }
  const clear = () => { down.clear(); unread.clear() }
  const press = (source, channel) => {
    // Restart drops everything else that is held. A key that is still down counts again only after
    // it is released and pressed, so the new run cannot start already moving.
    if (channel === 'restart') clear()
    down.set(source, channel)
    unread.add(channel)
    sync()
  }
  const release = (source) => { down.delete(source); sync() }

  window.addEventListener('keydown', (event) => {
    const channel = KEYS[event.code]
    if (!channel || event.ctrlKey || event.metaKey || event.altKey) return // leave browser shortcuts such as reload alone
    event.preventDefault() // arrows and Space would scroll the page
    if (!event.repeat) press(event.code, channel) // auto-repeat would bring back a key that restart or blur cleared
  })
  window.addEventListener('keyup', (event) => release(event.code))
  // No keyup arrives for a key released while the window is not focused; without this it would stay held.
  window.addEventListener('blur', () => { clear(); sync() })

  for (const button of document.querySelectorAll('[data-input]')) {
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); press(button, button.dataset.input) })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => release(button))
    button.addEventListener('contextmenu', (event) => event.preventDefault()) // a long press must not open a menu
  }

  return {
    input,
    // A press and release that both land between two steps would never be read. It stays set until
    // one step has seen it; this is what lets a quick tap on Start or Restart register.
    afterTick() { if (unread.size) { unread.clear(); sync() } },
  }
}
