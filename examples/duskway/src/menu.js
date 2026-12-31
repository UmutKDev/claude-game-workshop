// The menus: which screen of index.html is on top, where the focus is, and what a key or a click on
// a choice does. DOM, no three.js. It changes the game through `game` (src/main.js) alone.
//
// The screens are a stack. At its foot stands the screen of the phase: the title before a run, the way
// out of a scene while one is on, the pause while a scene or a run waits, the plate at either end, and
// nothing while a run goes on. Settings, the page of keys and the page of stages lie on top of it, and
// Back takes the top one off. Only the screen on top is visible, so the focus cannot leave it.
const EARLY = { lost: 600, won: 1700 } // ms: a swing pressed a moment too late does not choose anything on a plate that is still coming up
const STEP = 0.1 // of a slider, a press

// root: #hud. game: what main.js lets a screen ask for.
export function createMenu({ root, game }) {
  const screens = new Map([...root.querySelectorAll('[data-screen]')].map((one) => [one.dataset.screen, one]))
  let phase = null // title, scene, run, lost or won
  let over = [] // the screens that were opened on top, the last one visible
  const cameFrom = [] // the element that opened each of them, for the way back
  let shownAt = 0
  const now = () => performance.now()

  const foot = () => (phase === 'title' ? 'title' : game.paused ? 'pause' : phase === 'scene' ? 'scene' : phase === 'run' ? null : 'plate')
  const top = () => over.at(-1) ?? foot()
  const choices = () => [...(screens.get(top())?.querySelectorAll('button, input') ?? [])].filter((one) => !one.disabled && one.getClientRects().length) // not the ones this plate has no use for

  // Writes what each switch and slider stands at now.
  function sync() {
    for (const one of root.querySelectorAll('[data-setting]')) {
      const { setting: name } = one.dataset
      const value = game.settings.get(name)
      if (one.type === 'range') {
        one.value = String(Math.round(value * 100))
        one.setAttribute('aria-valuetext', `${one.value} %`)
        one.nextElementSibling.textContent = `${one.value} %`
      } else if (name === 'quality') one.textContent = value === 'high' ? 'High' : 'Low'
      else {
        one.setAttribute('aria-checked', String(value))
        one.textContent = value ? 'On' : 'Off'
      }
    }
    for (const one of root.querySelectorAll('[data-stage]')) {
      if (Number(one.dataset.stage) === game.stages.now) one.setAttribute('aria-current', 'true')
      else one.removeAttribute('aria-current')
    }
  }
  function show(focus = null) {
    root.dataset.phase = phase
    root.dataset.top = top() ?? 'run'
    delete root.dataset.again
    shownAt = now()
    sync()
    if (!top() || top() === 'scene') document.activeElement?.blur()
    else (focus ?? choices()[0])?.focus({ preventScroll: true })
  }

  function change(one, by) { // by: -1 or 1 for a slider; a switch goes over either way
    const { setting: name } = one.dataset
    if (one.type === 'range') game.settings.set(name, Math.round(Math.min(1, Math.max(0, Number(one.value) / 100 + by * STEP)) * 100) / 100)
    else if (name === 'quality') game.settings.set(name, game.settings.get(name) === 'high' ? 'low' : 'high')
    else game.settings.set(name, !game.settings.get(name))
    sync()
  }
  // A page longer than the window follows the keys: down to the choice, and up to its first line.
  function move(to, first) {
    to?.focus()
    if (to === first) screens.get(top()).scrollTop = 0
    else to?.scrollIntoView?.({ block: 'nearest' })
  }
  const back = () => {
    if (over.length) { over.pop(); show(cameFrom.pop()) }
    else if (game.paused) game.resume()
  }
  // A press too many on the title must not lose the scene: there the first one asks for a second.
  const skip = () => {
    if (top() !== 'scene' || 'again' in root.dataset) { game.skip(); return }
    root.dataset.again = ''
    choices()[0]?.focus({ preventScroll: true }) // a screen reader says the button's new words
  }
  const DO = {
    skip, start: () => game.start(), retry: () => game.retry(), fresh: () => game.start(),
    pause: () => game.pause(), resume: () => game.resume(), quit: () => game.quit(), back,
  }
  function choose(one) {
    const { do: name, open, stage, setting } = one.dataset
    if (open) { over.push(open); cameFrom.push(one); show() }
    else if (stage) { game.stages.set(Number(stage)); sync() }
    else if (setting) change(one, 1)
    else DO[name]?.()
  }

  // The page of stages is written from the list the game has.
  screens.get('stages')?.querySelector('[data-list]').replaceChildren(...game.stages.names.map((name, i) => {
    const one = document.createElement('button')
    one.type = 'button'
    one.dataset.stage = String(i + 1)
    one.append(Object.assign(document.createElement('b'), { textContent: String(i + 1) }), ` ${name}`)
    one.disabled = i + 1 > game.stages.last
    return one
  }))

  root.addEventListener('click', (event) => {
    const one = event.target.closest('button')
    if (one) choose(one)
  })
  root.addEventListener('input', ({ target }) => { if (target.type === 'range') { game.settings.set(target.dataset.setting, Number(target.value) / 100); sync() } })
  // One selection for the hand on the mouse and the hand on the keys.
  root.addEventListener('pointerover', (event) => event.target.closest('.menu button, .menu input')?.focus({ preventScroll: true }))

  return {
    sync,
    get top() { return top() },
    // The phase of the game has changed, or the pause has: whatever was open on top is closed.
    phase(name) { phase = name; over = []; cameFrom.length = 0; show() },
    paused() { over = []; cameFrom.length = 0; show() },
    // A key press while a screen is on. True when the screen has taken it. The keys 1 to 8 and M are
    // the game's own on every screen, and so is what belongs to the browser.
    key({ code, repeat }) {
      if (!top()) return false
      const list = choices()
      const at = list.indexOf(document.activeElement)
      const one = list[at]
      if (/^Digit|^Numpad(?!Enter)|^F\d|^Tab$|^KeyM$|^Home$|^End$|^Page/.test(code)) return false
      if (top() === 'scene') {
        // Space skips nothing: it is the swing, and the press after the last would land in the run.
        if (!repeat && /^(Numpad)?Enter$/.test(code)) choose(one ?? list[0])
        else if (!repeat && (/^(Escape|KeyP)$/.test(code) || (code === 'Space' && one?.dataset.do === 'pause'))) game.pause()
        return true
      }
      if (code === 'ArrowUp' || code === 'KeyW') move(list[(at <= 0 ? list.length : at) - 1], list[0])
      else if (code === 'ArrowDown' || code === 'KeyS') move(list[(at + 1) % list.length])
      else if (/^(Arrow(Left|Right)|KeyA|KeyD)$/.test(code)) { if (one?.dataset.setting) change(one, code === 'ArrowRight' || code === 'KeyD' ? 1 : -1) }
      else if (repeat) return true
      else if (code === 'Escape' || code === 'KeyP' || code === 'Backspace') back()
      else if (/^(Enter|NumpadEnter|Space)$/.test(code)) {
        const early = top() === 'plate' && (code === 'Space' || phase === 'won') && now() - shownAt <= EARLY[phase]
        if (one && one.type !== 'range' && !early) choose(one)
      } else if (code === 'KeyR' && phase !== 'title') game.retry()
      else if (code === 'KeyN' && phase !== 'title') game.start()
      return true
    },
  }
}
