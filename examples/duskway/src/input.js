// Turns the keyboard, the touch buttons or the demo list into presses for run.js. It holds no rule:
// what a press does is decided in run.js and state.js.
import { playList } from './demo.js'

// Physical key positions (event.code), so A, D, J, R and M stay in place on a keyboard layout that moves the letters.
const KEYS = {
  Space: 'swing', KeyJ: 'swing',
  KeyR: 'restart', // a retry from the last checkpoint, at any time
  Escape: 'pause', KeyP: 'pause',
  KeyN: 'fresh', // a retry from the first region, checkpoint or not
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyM: 'sound',
  Digit1: 'stage', Digit2: 'stage', Digit3: 'stage', Digit4: 'stage', Digit5: 'stage', Digit6: 'stage', Digit7: 'stage', Digit8: 'stage',
}

// run: the run of run.js. demo: the list of demo.js, or null for live play; with a list the
// swing and steer keys are not read, and restart, the stage keys and M still are.
// menu: src/menu.js. While a screen is on it takes the keys, and the run gets none.
// onGesture is called for every key press and pointer press, inside the browser's own handler:
// the sound resumes its audio context there.
export function createInput({ run, demo = null, target = window, buttons = [], menu = null, onStage, onSound, onPause, onGesture }) {
  // key code or button element -> { side: 'left' or 'right', asked }. A restart drops what is held,
  // whoever asked for it: a steer key that is still down counts again only after it is pressed again.
  const held = new Map()
  const steer = (by) => {
    const sides = [...held.values()].filter((one) => one.asked === run.asked).map((one) => one.side)
    run.steer(Number(sides.includes('right')) - Number(sides.includes('left')), by)
  }
  const press = (action, by, source) => {
    if (action === 'pause') onPause?.()
    else if (action === 'restart' || action === 'fresh') run.restart(by, { fresh: Boolean(demo) || action === 'fresh' }) // the demo list is written from the first step of the road
    else if (demo) return
    else if (action === 'swing') run.press(by)
    else { held.set(source, { side: action, asked: run.asked }); steer(by) }
  }
  // A click with no pointer behind it, which is how a screen reader presses a button.
  for (const button of buttons) button.addEventListener('click', (event) => { if (event.detail === 0 && !['left', 'right'].includes(button.dataset.input)) press(button.dataset.input, 'click', button) })
  const release = (source, by) => { if (held.delete(source)) steer(by) }

  if (demo) playList(run, demo)

  target.addEventListener('keydown', (event) => {
    const action = KEYS[event.code]
    if (!event.repeat) onGesture?.()
    if (event.ctrlKey || event.metaKey || event.altKey) return // leave browser shortcuts such as reload alone
    if (menu?.key(event)) { event.preventDefault(); return }
    if (!action) return
    event.preventDefault() // Space and the arrows would scroll the page
    if (event.repeat) return // a held key acts once: one swing, one restart
    if (action === 'stage') onStage?.(Number(event.code.slice(-1)))
    else if (action === 'sound') onSound?.()
    else press(action, event.code, event.code)
  })
  target.addEventListener('keyup', (event) => release(event.code, event.code))
  // No keyup arrives for a key released while the window is not focused; without this it would stay held. With nothing held it does nothing: the demo list may be steering.
  target.addEventListener('blur', () => { if (held.size) { held.clear(); steer('blur') } })
  target.addEventListener('pointerdown', () => onGesture?.())

  // Each touch button names its action in data-input: left, right or swing.
  for (const button of buttons) {
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); press(button.dataset.input, 'touch', button) })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => release(button, 'touch'))
    button.addEventListener('contextmenu', (event) => event.preventDefault()) // a long press must not open a menu
  }
}
