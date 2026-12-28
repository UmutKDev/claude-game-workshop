// Turns the keyboard, the touch buttons or the demo list into presses for run.js. It holds no rule:
// what a press does is decided in run.js and state.js.
import { playList } from './demo.js'

// Physical key positions (event.code), so A, D, J, R and M stay in place on a keyboard layout that moves the letters.
const KEYS = {
  Space: 'swing', KeyJ: 'swing',
  Enter: 'restart', KeyR: 'restart', // the start input and the retry are one input
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyM: 'sound',
  Digit1: 'stage', Digit2: 'stage', Digit3: 'stage', Digit4: 'stage', Digit5: 'stage', Digit6: 'stage',
}

// run: the run of run.js. demo: the list of demo.js, or null for live play; with a list the
// swing and steer keys are not read, and restart, the stage keys and M still are.
// onGesture is called for every key press and pointer press, inside the browser's own handler:
// the sound resumes its audio context there.
export function createInput({ run, demo = null, target = window, buttons = [], onStage, onSound, onGesture }) {
  const held = new Map() // key code or button element -> 'left' or 'right'
  const steer = (by) => {
    const sides = [...held.values()]
    run.steer(Number(sides.includes('right')) - Number(sides.includes('left')), by)
  }
  const press = (action, by, source) => {
    if (action === 'restart') {
      // A restart drops what is held: a steer key that is still down counts again only after it is pressed again.
      held.clear()
      run.restart(by)
    } else if (demo) return
    else if (action === 'swing') run.press(by)
    else { held.set(source, action); steer(by) }
  }
  const release = (source, by) => { if (held.delete(source)) steer(by) }

  if (demo) playList(run, demo)

  target.addEventListener('keydown', (event) => {
    const action = KEYS[event.code]
    if (!event.repeat) onGesture?.()
    if (!action || event.ctrlKey || event.metaKey || event.altKey) return // leave browser shortcuts such as reload alone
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

  // Each touch button names its action in data-input: left, right, swing or restart.
  for (const button of buttons) {
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); press(button.dataset.input, 'touch', button) })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => release(button, 'touch'))
    button.addEventListener('contextmenu', (event) => event.preventDefault()) // a long press must not open a menu
  }
}
