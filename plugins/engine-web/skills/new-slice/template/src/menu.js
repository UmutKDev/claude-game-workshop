// The menus: a stack of the screens in index.html. Only the screen on top is shown and takes input, and
// Back takes it off again. It holds no rule of the game and asks for everything through `actions`.
// An entry says what it does: data-open (a screen), data-setting (an option) or data-do (an action).
export function createMenu({ root, settings, actions }) {
  const screens = new Map([...root.querySelectorAll('[data-screen]')].map((one) => [one.dataset.screen, one]))
  const stack = [] // { name, from }: from is the entry the choice goes back to
  const entries = () => [...screens.get(stack.at(-1).name).querySelectorAll('button, input')]

  // Shows what holds now, also after a change that came from somewhere else.
  function sync() {
    for (const one of root.querySelectorAll('[data-setting]')) {
      const value = settings.get(one.dataset.setting)
      if (one.type === 'range') { one.value = value; one.nextElementSibling.textContent = `${value} %` }
      else { one.setAttribute('aria-checked', value); one.querySelector('b').textContent = value ? 'On' : 'Off' }
    }
  }
  function show(chosen) {
    const top = stack.at(-1)?.name
    root.hidden = !top
    for (const [name, one] of screens) one.hidden = name !== top
    sync()
    if (top) (chosen ?? entries()[0]).focus({ focusVisible: true }) // or no mark shows after a click with the mouse
    else document.activeElement?.blur()
  }
  const open = (name) => { stack.push({ name, from: document.activeElement }); show() }
  const close = () => { stack.length = 0; show() }
  const back = () => {
    if (stack.length === 1) { actions.resume(); return }
    show(stack.pop().from)
  }
  // by: 1 or -1 for a slider. A switch goes over either way.
  function change(one, by) {
    const { setting } = one.dataset
    settings.set(setting, one.type === 'range' ? Math.min(Number(one.max), Math.max(Number(one.min), Number(one.value) + by * Number(one.step))) : !settings.get(setting))
    sync()
  }
  function choose(one) {
    if (one.dataset.open) open(one.dataset.open)
    else if (one.dataset.setting) change(one, 1)
    else if (one.dataset.do === 'back') back()
    else { actions[one.dataset.do](); if (stack.length) sync() }
  }

  root.addEventListener('click', (event) => { const one = event.target.closest('button'); if (one) choose(one) })
  root.addEventListener('input', ({ target }) => { settings.set(target.dataset.setting, Number(target.value)); sync() })
  root.addEventListener('pointerover', (event) => event.target.closest('button, input')?.focus()) // one choice for mouse and keys

  const COMMANDS = {
    up: () => move(-1), down: () => move(1), left: () => turn(-1), right: () => turn(1), back,
    choose: () => { const one = document.activeElement; if (entries().includes(one) && one.type !== 'range') choose(one) },
  }
  function move(by) {
    const all = entries()
    const at = all.indexOf(document.activeElement)
    all[(at + by + all.length) % all.length].focus({ focusVisible: true })
  }
  function turn(by) { const one = document.activeElement; if (one?.dataset?.setting) change(one, by) }
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'choose', NumpadEnter: 'choose', Space: 'choose', Escape: 'back', KeyP: 'back' }

  return {
    get isOpen() { return stack.length > 0 },
    open, close,
    command: (name) => COMMANDS[name]?.(), // from a controller
    // True when the press belonged to the menu: then the game never hears of it.
    key({ code, repeat }) {
      if (!stack.length || code === 'Tab' || /^F\d/.test(code)) return false // F5 and F11 belong to the browser
      const name = KEYS[code]
      if (!repeat || /up|down|left|right/.test(name)) COMMANDS[name]?.() // a held Enter chooses once
      return true
    },
  }
}
