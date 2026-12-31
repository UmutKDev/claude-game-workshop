// Keyboard, controller and on-screen buttons write one plain object. game.js reads that object and knows
// nothing about where a press came from. While a menu is open it takes every press and the game gets none.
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

// The standard mapping of the browser: 0 is the bottom button, 1 the right one, 9 Start, 12 to 15 the cross.
const PAD = { 0: 'start', 3: 'restart', 12: 'up', 13: 'down', 14: 'left', 15: 'right' }
const PAD_MENU = { 0: 'choose', 1: 'back', 9: 'back', 12: 'up', 13: 'down', 14: 'left', 15: 'right' }
const STICK = 0.4 // less than this is a stick that does not rest in the middle
const REPEAT = { first: 500, then: 100 } // ms: a direction held in a menu goes on

// menu: what menu.js returns. onPause: Escape, P, or Start on a controller.
// Returns { input, afterTick, poll, drop, tap }. Call poll() once a frame and afterTick() after every simulation step.
export function createInput({ menu, onPause }) {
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
    if (event.ctrlKey || event.metaKey || event.altKey) return // leave browser shortcuts such as reload alone
    if (menu.key(event)) { event.preventDefault(); return }
    if (event.code === 'Escape' || event.code === 'KeyP') { if (!event.repeat) onPause(); return }
    if (!channel) return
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

  // A controller has no events for its buttons, so it is asked once a frame. It is there after its first press.
  const held = new Map() // button of the controller -> when it acts again in a menu
  const pads = () => { try { return [...(navigator.getGamepads?.() ?? [])] } catch { return [] } } // a portal's frame may forbid it, and then it throws
  function poll(now) {
    const pad = pads().find((one) => one?.mapping === 'standard')
    if (!pad) return
    const [x, y] = pad.axes
    const pushed = { 12: y < -STICK, 13: y > STICK, 14: x < -STICK, 15: x > STICK }
    for (const i of [0, 1, 3, 9, 12, 13, 14, 15]) {
      const down = pad.buttons[i]?.pressed || pushed[i]
      const next = held.get(i)
      if (!down) { if (next !== undefined) { held.delete(i); release(`pad ${i}`) } continue }
      if (next === undefined) {
        held.set(i, now + REPEAT.first)
        if (menu.isOpen) menu.command(PAD_MENU[i])
        else if (i === 9) onPause()
        else if (PAD[i]) press(`pad ${i}`, PAD[i])
      } else if (menu.isOpen && i > 11 && now >= next) { held.set(i, now + REPEAT.then); menu.command(PAD_MENU[i]) }
    }
  }

  return {
    input, poll,
    // When a menu opens: what is held, on a controller too, counts again only after a new press.
    drop() { clear(); sync(); for (const i of held.keys()) held.set(i, Infinity) },
    tap(channel) { press('menu', channel); release('menu') },
    // A press and release that both land between two steps would never be read. It stays set until
    // one step has seen it; this is what lets a quick tap on Start or Restart register.
    afterTick() { if (unread.size) { unread.clear(); sync() } },
  }
}
