// Looks for faults in the menus, the settings and the display of a browser game, with real key events
// in an unseen, muted Chromium. It changes nothing in the game and gives no mark.
//
//   node interface-check.mjs --folder my-game --plan my-game/tests/interface-plan.json --out /tmp/check
//   node interface-check.mjs --url http://localhost:8000/ --plan plan.json
//
// The plan tells it what no script can guess; every entry may be missing. Expressions run in the page.
//   {
//     "path": "?seed=1",                                what comes after the address
//     "ready": "window.__game?.phase === 'title'",      the first screen stands
//     "kept": { "my-game": "{\"size\":200}" },          what the storage holds at the start instead of nothing: a second run with the largest text
//     "menu": ["Escape"],                               keys that open the first menu, when the game begins without one
//     "ignore": "#touch",                               buttons that belong to the play, not to a menu
//     "tools": "#debug",                               a panel for the maker that no player gets to see
//     "selected": "window.__menu.selected",             the chosen entry, when the game does not use the focus of the page
//     "settings": "Settings",                           the entry that opens the settings
//     "effects": { "Camera shake": "window.__game.shake" },  what a setting really changes, by its name on the screen
//     "start": ["Enter"],                               the keys from the first screen into play
//     "playing": "window.__game.phase === 'playing'",
//     "clock": "window.__game.time",                    grows while the game runs and stands while it does not
//     "actions": "window.__game.shots",                 what the player has done in this run, 0 at its start
//     "pause": "Escape",
//     "messages": ".hint, .toast"                       hints and notices that come and go in play
//   }
//
// A FAULT is what a player meets. A NOTE needs a person or a reason. NOT CHECKED is no pass: a check
// that saw nothing says so. Words drawn inside the canvas are not seen at all. Every screen is opened as
// at a first visit, with empty storage, and a link to another site is never followed.
// Exit code: 0 no fault, 1 faults, 2 wrong use or a part that stopped early.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { play } from '../../web-real-input-playtest/kit/browser.mjs'

// Sizes with a reason: the most common monitor, a small laptop window, a handheld, 21:9, a frame on a portal, a phone both ways.
export const SIZES = [[1920, 1080], [1280, 720], [1280, 800], [2560, 1080], [800, 450], [390, 844], [844, 390]]
const SMALLEST = 9 // px from the top of an h to the bottom of a p: under it nobody reads, on any screen
const DESK = 18 // the same at 1080p on a monitor, Xbox Accessibility Guideline 101; a television needs 26
const SCREENS = 12 // shortcut: a game with more screens than this is walked in parts, raise it when one has more
const LOOK_EVERY = 150 // ms between two looks at the messages in play
const ENTRIES = 12 // shortcut: of a longer list, such as sixty levels, the first and the last ones are opened, raise it when each differs
const PLAN = { path: '', ready: '', kept: {}, menu: [], ignore: '', tools: '', selected: '', settings: '', effects: {}, start: [], playing: '', clock: '', actions: '', pause: '', messages: '' }

// --- What is judged, without a browser ---

const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
export const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }

// An entry of the plan with a wrong name or form would switch a check off without a word.
export function faultOfPlan(plan) {
  const form = (value) => (Array.isArray(value) ? 'list' : value === null ? 'null' : typeof value)
  for (const [name, value] of Object.entries(plan)) {
    if (!(name in PLAN)) return `the plan has an unknown entry "${name}"; it knows ${Object.keys(PLAN).join(', ')}`
    if (form(value) !== form(PLAN[name])) return `"${name}" in the plan has to be a ${form(PLAN[name])} and is a ${form(value)}`
  }
  return null
}

// What the eye gets: the colour of the letter as far as it covers, and the rest of what lies behind it.
export const mixed = ({ ink, veil }, behind) => ink.map((v, i) => v + veil * behind[i])

// How much longer a text can get in another European language: the table of IBM that the W3C publishes.
export function longer(text) {
  const n = text.trim().length
  const share = n <= 10 ? 1 : n <= 20 ? 0.8 : n <= 30 ? 0.6 : n <= 50 ? 0.4 : 0.3
  const more = Math.ceil(n * share)
  let filler = ''
  while (filler.length < more) filler += filler.length % 8 === 7 ? ' ' : 'ÅßéøČŁåЖ'[filler.length % 8]
  return n ? `${text.trimEnd()} ${filler.slice(0, Math.max(more - 1, 1))}` : text
}

const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1
const lines = (one) => one.lines ?? [one] // a text that wraps is as many boxes as it has lines
export const crosses = (one, other) => lines(one).some((a) => lines(other).some((b) => {
  const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return x > 3 && y > Math.min(a.h, b.h) * 0.4
}))

// look: what the page reported. Returns [kind, text] pairs; `size` stands in front of them later.
export function judgeLook({ width, height, texts, bare }) {
  if (!texts.length) return [['nothing', 'no text was found, so nothing was judged']]
  const found = []
  const window = { x: 0, y: 0, w: width, h: height }
  const say = (kind, list, what) => { if (list.length) found.push([kind, `${what(list[0])}${list.length > 1 ? ` and ${list.length - 1} more` : ''}`]) }
  say('small', texts.filter((t) => t.tall < SMALLEST), (t) => `"${t.text}" is ${t.tall.toFixed(1)} px tall, measured from the top of an h to the bottom of a p`)
  if (height >= 1080) say('desk', texts.filter((t) => t.tall >= SMALLEST && t.tall < DESK), (t) => `"${t.text}" is ${t.tall.toFixed(1)} px tall at this size, under the ${DESK} of the guideline for a monitor`)
  say('cut', texts.filter((t) => t.cut || (!t.scrolls && !inside(t, window))), (t) => `"${t.text}" is cut off or leaves the window`)
  const over = []
  texts.forEach((a, i) => {
    if (a.turned) return // its box is larger than its letters
    for (const b of texts.slice(i + 1)) if (!b.turned && a.owner !== b.owner && crosses(a, b)) over.push([a.text, b.text])
    for (const b of bare) if (!b.turned && crosses(a, b)) over.push([a.text, b.name])
  })
  say('overlap', over, ([a, b]) => `"${a}" lies over "${b}"`)
  if (!texts.some((t) => t.below === 'part')) say('below', texts.filter((t) => t.below === 'whole'), (t) => `"${t.text}" stands below the edge, and no cut line shows that the page goes on`)
  say('turned', texts.filter((t) => t.turned), (t) => `whether something lies over "${t.text}", which stands at an angle: look at the picture`)
  return found
}

// --- What runs in the page ---

// Defines window.__look once for each document. It reads and never writes, except where a name says so.
function helpers(ignore, tools) {
  const CHOICE = 'button, a[href], input:not([type=hidden]), select, textarea, [tabindex], [role=button], [role=menuitem], [role=switch], [role=slider], [role=option], [role=tab]'
  const SETTING = 'input:not([type=button]):not([type=submit]), select, textarea, [role=switch], [role=slider], [role=checkbox], [role=radio], [aria-checked], [aria-pressed]'
  const opacity = (e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o }
  const seen = (e) => opacity(e) > 0.1 && e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0
  // A slider that is drawn by other elements lies there unseen; then its label is what the player sees.
  const shown = (e) => (seen(e) && !forReaders(e) ? e : e.checkVisibility({ visibilityProperty: true }) ? [...(e.labels ?? [])].find(seen) : undefined)
  const fading = (e) => { for (let x = e; x; x = x.parentElement) if (x.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime) && a.effect.getKeyframes().some((k) => 'opacity' in k))) return true; return false }
  const entry = (e) => !e.querySelector(`canvas, ${CHOICE}`) // a frame round the menu or the picture that can hold the focus is none
  // Behind an open dialog nothing can be chosen, and its words are covered.
  const top = () => { const open = [...document.querySelectorAll(':modal')]; return open.findLast((e) => e.contains(document.activeElement)) ?? open.at(-1) ?? document }
  const clean = (text) => (text ?? '').replace(/\s+/g, ' ').trim()
  const labelOf = (e) => { const l = e.labels?.[0]?.cloneNode(true); l?.querySelectorAll('select, textarea, output, datalist').forEach((x) => x.remove()); return clean(l?.textContent) } // not the choices of a list
  const nameOf = (e) => clean(document.getElementById(e.getAttribute('aria-labelledby')?.split(' ')[0])?.textContent || e.getAttribute('aria-label') || labelOf(e) || e.textContent || e.title || e.name || e.id)
    .replace(e.matches(SETTING) ? /[\s:]*\b(on|off|high|medium|low|\d+ ?%?)$/i : /:\s*\S+$/, '') // "Sound: On" is the entry "Sound", and "Go on" stays
  const valueOf = (e) => (e.type === 'checkbox' || e.type === 'radio' ? String(e.checked) : 'value' in e && e.tagName !== 'BUTTON' ? String(e.value) : e.getAttribute('aria-valuenow') ?? e.getAttribute('aria-checked') ?? e.getAttribute('aria-pressed') ?? clean(e.textContent))
  const mine = (e) => !(ignore && e.closest(ignore))
  const choices = () => [...top().querySelectorAll(CHOICE)].filter((e) => entry(e) && mine(e) && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && !e.closest('[inert]') && e.tagName !== 'CANVAS' && shown(e) && !covered(shown(e)))
  const active = () => { const e = document.activeElement; return document.getElementById(e?.getAttribute('aria-activedescendant')) ?? e }
  const scroller = (e) => { for (let x = e.parentElement; x && x !== document.documentElement; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflow) && (x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1)) return x; const all = document.documentElement; if (all.scrollHeight > innerHeight + 1 && ![all, document.body].some((x) => /hidden|clip/.test(getComputedStyle(x).overflowY))) return all }
  // A list may go on below, but nobody scrolls a menu sideways.
  const cutBy = (e, r) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll/.test(s.overflow)) { const c = x.getBoundingClientRect(); return r.right > c.right + 1.5 || r.left < c.left - 1.5 } if (/hidden|clip/.test(s.overflow)) { const c = x.getBoundingClientRect(); if (r.right > c.right + 1.5 || r.left < c.left - 1.5 || r.bottom > c.bottom + 1.5 || r.top < c.top - 1.5) return true } } return false }
  const forReaders = (e) => { for (let x = e; x; x = x.parentElement) if (x.offsetWidth <= 1 && x.offsetHeight <= 1 && getComputedStyle(x).position === 'absolute') return true; return false } // words for a screen reader alone
  // Is the chosen entry in sight, inside the window and inside the list that scrolls?
  const inSight = (e) => { const r = e.getBoundingClientRect(); const c = scroller(e)?.getBoundingClientRect() ?? { top: 0, left: 0, bottom: innerHeight, right: innerWidth }; const y = (r.top + r.bottom) / 2; const x = (r.left + r.right) / 2; return y > Math.max(c.top, 0) && y < Math.min(c.bottom, innerHeight) && x > Math.max(c.left, 0) && x < Math.min(c.right, innerWidth) }
  // Under the edge of a page that scrolls: 'whole' when nothing of it shows, 'part' when the edge cuts it, which tells the player that it goes on.
  const hiddenBelow = (e, r) => { const c = scroller(e)?.getBoundingClientRect(); const edge = c && Math.min(c.bottom, innerHeight); return !c || r.bottom <= edge + 2 ? null : r.top >= edge - 4 ? 'whole' : 'part' }
  // Another screen may stand on this one with a ground of its own. Then nobody sees it, whatever its style says.
  const covered = (e) => {
    if (getComputedStyle(e).pointerEvents === 'none') return false // it is not found by its place, so nothing can be said
    const r = e.getBoundingClientRect()
    const points = [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => [r.left + r.width * k, r.top + r.height / 2]).filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight)
    return points.length > 0 && points.every(([x, y]) => {
      for (let h = document.elementFromPoint(x, y); h && !h.contains(e) && !e.contains(h); h = h.parentElement) { const s = getComputedStyle(h); if (paint(s.backgroundColor, opacity(h)).veil < 0.1 || s.backgroundImage !== 'none') return true }
      return false
    })
  }
  const pen = document.createElement('canvas').getContext('2d')
  const rect = (r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })
  // How much larger or smaller the letters are drawn than their font size says, and whether they stand at an angle.
  const drawn = (e) => {
    let k = visualViewport.scale * (e.currentCSSZoom ?? 1); let turned = false
    if (e.getScreenCTM) { const m = e.getScreenCTM(); return { k: Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), turned: Math.abs(m.b) + Math.abs(m.c) > 0.02 } }
    for (let x = e; x; x = x.parentElement) {
      const s = getComputedStyle(x)
      if (s.transform !== 'none') { const m = new DOMMatrix(s.transform); k *= Math.sqrt(Math.abs(m.m11 * m.m22 - m.m12 * m.m21)); turned ||= [m.m12, m.m13, m.m21, m.m23, m.m31, m.m32].some((v) => Math.abs(v) > 0.02) }
      if (s.scale !== 'none') { const [a, b = a] = s.scale.split(' ').map(Number); k *= Math.sqrt(Math.abs(a * b)) }
      turned ||= s.rotate !== 'none'
    }
    return { k, turned }
  }
  // Any colour CSS can write, laid on black and on white: that gives the letter's share and what shows through.
  const dye = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const paint = (colour, share) => {
    const on = (ground) => { dye.globalAlpha = 1; dye.fillStyle = ground; dye.fillRect(0, 0, 1, 1); dye.globalAlpha = share; dye.fillStyle = colour; dye.fillRect(0, 0, 1, 1); return [...dye.getImageData(0, 0, 1, 1).data].slice(0, 3) }
    const ink = on('#000'); const light = on('#fff')
    return { ink, veil: Math.min(1, Math.max(0, light.reduce((sum, v, i) => sum + v - ink[i], 0) / 765)) }
  }
  const nodes = () => { const w = document.createTreeWalker(top() === document ? document.body : top(), NodeFilter.SHOW_TEXT); const all = []; while (w.nextNode()) if (clean(w.currentNode.textContent) && !/^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(w.currentNode.parentElement.tagName)) all.push(w.currentNode); return all }
  window.__look = {
    // One screen is known by the entries it offers. With nothing to choose it is no menu.
    menu(selected) {
      const all = choices()
      const at = active()
      return {
        entries: all.map((e) => ({ name: nameOf(e), value: valueOf(e), setting: e.matches(SETTING), list: e.tagName === 'SELECT', tab: e.matches('[role=tab]'), away: e.matches('a[href]') && new URL(e.href).origin !== location.origin, ...rect(shown(e).getBoundingClientRect()) })),
        menu: all.some((e) => e.tabIndex >= 0 || e === at),
        selected: selected ?? (all.includes(at) ? nameOf(at) : null),
        inSight: !all.includes(at) || inSight(shown(at)),
        // What a press may change: the words, the marks of the entries, a new page, a wish for the full screen.
        words: nodes().filter((n) => !(tools && n.parentElement.closest(tools)) && seen(n.parentElement)).map((n) => clean(n.textContent)).join(' '),
        marks: all.map((e) => [...e.attributes].map((a) => `${a.name}=${a.value}`).join(' ')).join('|'),
        page: performance.timeOrigin, asked: window.__asked, origin: location.origin,
      }
    },
    texts() {
      const all = [...document.querySelectorAll(CHOICE)].filter(entry)
      const texts = nodes().filter((n) => !(tools && n.parentElement.closest(tools)) && seen(n.parentElement) && !forReaders(n.parentElement) && !covered(n.parentElement)).map((n) => {
        const e = n.parentElement
        const range = document.createRange()
        range.selectNodeContents(n)
        const r = range.getBoundingClientRect()
        const s = getComputedStyle(e)
        pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
        const m = pen.measureText('hp')
        const owner = all.findIndex((c) => c.contains(e))
        const { k, turned } = drawn(e)
        const ink = e instanceof SVGElement ? s.fill : s.webkitTextFillColor
        return { text: clean(n.textContent).slice(0, 40), ...rect(r), lines: [...range.getClientRects()].map(rect), px: parseFloat(s.fontSize) * k, tall: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k, turned, bold: Number(s.fontWeight) >= 700, color: paint(ink, opacity(e)), filled: s.webkitBackgroundClip.includes('text') || /^url/.test(ink), fading: fading(e), lined: s.textShadow !== 'none' || parseFloat(s.webkitTextStrokeWidth) > 0, off: Boolean(e.closest(':disabled, [aria-disabled=true]')), scrolls: Boolean(scroller(e)), below: hiddenBelow(e, r), cut: cutBy(e, r) || r.right > innerWidth + 1.5 || r.left < -1.5, owner: owner < 0 ? null : owner }
      }).filter((t) => t.w > 1 && t.h > 1)
      texts.forEach((t, i) => { t.owner ??= `text ${i}` })
      return { width: innerWidth, height: innerHeight, texts, bare: choices().filter((e) => seen(e) && !clean(e.textContent)).map((e) => ({ name: nameOf(e), turned: drawn(e).turned, ...rect(e.getBoundingClientRect()) })), shut: [...new Set([...document.querySelectorAll('*')].filter((e) => mine(e) && (e.shadowRoot || e.tagName === 'IFRAME') && seen(e)).map((e) => e.tagName.toLowerCase()))] }
    },
    lengthen(how) { for (const n of nodes()) if (!n.parentElement.closest('kbd, output') && !/^[\d\s%.,:]+$/.test(n.textContent)) { n.__was ??= n.textContent; n.textContent = how(n.__was) } },
    putBack() { for (const n of nodes()) if (n.__was !== undefined) n.textContent = n.__was },
    // Hides the words and leaves what lies behind them, for the measurement of contrast.
    words(on) { document.getElementById('__no-words')?.remove(); if (!on) document.head.append(Object.assign(document.createElement('style'), { id: '__no-words', textContent: '* { color: transparent !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; } svg text, svg tspan { fill: transparent !important; }' })) },
    async behind(png, texts) {
      const picture = new Image()
      picture.src = `data:image/png;base64,${png}`
      await picture.decode()
      const c = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height })
      const g = c.getContext('2d', { willReadFrequently: true })
      g.drawImage(picture, 0, 0)
      const k = picture.width / innerWidth
      return texts.map((t) => {
        const x = Math.max(0, Math.floor(t.x * k)); const y = Math.max(0, Math.floor(t.y * k))
        const w = Math.min(c.width - x, Math.ceil(t.w * k)); const h = Math.min(c.height - y, Math.ceil(t.h * k))
        if (w < 1 || h < 1) return []
        const d = g.getImageData(x, y, w, h).data
        const step = 4 * Math.max(1, Math.floor(d.length / 4 / 600))
        const out = []
        for (let i = 0; i < d.length; i += step) out.push([d[i], d[i + 1], d[i + 2]])
        return out
      })
    },
    messages(selector) { return [...document.querySelectorAll(selector)].filter((e) => seen(e) && clean(e.textContent)).map((e) => ({ text: clean(e.textContent).slice(0, 60), ...rect(e.getBoundingClientRect()) })) },
  }
}

// Runs before the page: a controller that does not exist, so that code which reads one can be tried (synthetic,
// never a real pad), and an ear for wishes that show nothing here. A new window is not opened.
function fakePad() {
  window.__asked = 0
  const { requestFullscreen } = Element.prototype
  Element.prototype.requestFullscreen = function (...how) { window.__asked++; return requestFullscreen.apply(this, how) }
  window.open = () => { window.__asked++; return null }
  let reads = 0
  const pad = { id: 'interface-check (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], timestamp: 0, buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }
  navigator.getGamepads = () => { reads++; return [pad, null, null, null] }
  window.__pad = { get reads() { return reads }, set(i, on) { pad.timestamp = performance.now(); pad.buttons[i] = { pressed: on, touched: on, value: Number(on) } }, plug: () => dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: pad })) }
}

// --- The checks ---

export async function check({ folder, url, plan = {}, out, sizes = SIZES, seconds = 10, minutes = 4, browser }) {
  const report = { faults: [], notes: [], notChecked: [], screens: {}, settings: {} }
  const add = (list, text) => { if (!list.includes(text)) list.push(text) }
  const fault = (text) => add(report.faults, text)
  const note = (text) => add(report.notes, text)
  const skipped = (text) => add(report.notChecked, text)
  if (out) mkdirSync(out, { recursive: true })

  // What every part of the check needs, in a browser of its own.
  const tools = async (page) => {
    const address = new URL(plan.path ?? '', url ?? page.address).href
    const origin = new URL(address).origin
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${fakePad})()` })
    await page.send('Page.setBypassCSP', { enabled: true }) // or a strict page refuses the style that hides its words
    const look = (call) => page.evaluate(`(window.__look || (${helpers})(${JSON.stringify(plan.ignore ?? '')}, ${JSON.stringify(plan.tools ?? '')}), window.__look.${call})`)
    const state = async () => ({ ...await look(`menu(${plan.selected ? `(${plan.selected})` : ''})`), playing: plan.playing ? Boolean(await page.evaluate(plan.playing)) : null })
    const id = (s) => (s.playing || !s.menu ? null : s.entries.map((e) => e.name).join(' | '))
    const settle = () => sleep(350) // a screen that fades in is measured when it stands
    const press = (key) => page.press(key, 30)
    const load = async ({ toMenu = true, fresh = true } = {}) => {
      if (fresh) { // from an empty page, because a game may still save while it is left
        await page.goto('about:blank')
        await page.send('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage,indexeddb,cookies' })
      }
      await page.goto(address)
      // What belongs to the page can be written only in it, so it loads once more when there was something to change.
      const put = `(() => { try { const n = sessionStorage.length; sessionStorage.clear(); const kept = Object.entries(${JSON.stringify(plan.kept ?? {})}); for (const [k, v] of kept) localStorage.setItem(k, v); return n + kept.length > 0 } catch { return false } })()`
      if (fresh && await page.evaluate(put)) await page.goto(address)
      if (plan.ready) await page.until(plan.ready, 60000)
      else await page.until("document.readyState === 'complete'")
      await settle()
      if (toMenu) for (const key of plan.menu ?? []) { await press(key); await settle() }
    }

    // Moves the selection to an entry with the key that points at it, else with any that moves on. No key is
    // tried twice from the same place, so this ends. Left and right would change a slider and are left out on one.
    const select = async (name) => {
      const tried = new Set()
      for (;;) {
        const { selected, entries } = await state()
        if (selected === name) return true
        const [from, to] = [selected, name].map((one) => entries.find((e) => e.name === one))
        const keys = ['ArrowDown', 'ArrowRight', 'Tab', 'ArrowUp', 'ArrowLeft']
        if (from && to) {
          const [dx, dy] = [to.x - from.x, to.y - from.y]
          const wanted = [Math.abs(dy) > from.h / 2 && (dy > 0 ? 'ArrowDown' : 'ArrowUp'), Math.abs(dx) > 2 && (dx > 0 ? 'ArrowRight' : 'ArrowLeft')].filter(Boolean)
          keys.sort((a, b) => (wanted.includes(b) ? 9 - wanted.indexOf(b) : 0) - (wanted.includes(a) ? 9 - wanted.indexOf(a) : 0))
        }
        const key = keys.find((one) => !tried.has(`${selected}|${one}`) && !(from?.setting && /Left|Right/.test(one)))
        if (!key) return false
        tried.add(`${selected}|${key}`)
        await press(key)
      }
    }

    // --- One screen: what is selected, what can be reached, what can be read ---
    const reach = async (title) => {
      const first = await state()
      if (!first.selected) fault(`${title}: opens with nothing selected, so keys and a controller have no start`)
      const names = first.entries.map((e) => e.name)
      const twice = names.filter((name, i) => names.indexOf(name) !== i)
      if (twice.length) skipped(`${title}: ${[...new Set(twice)].map((n) => `"${n}"`).join(', ')} stands there more than once, and only the first of them was tried`)
      const met = new Set(first.selected ? [first.selected] : [])
      let last = first.selected
      const small = [...sizes].filter(([w, h]) => w > h).sort((a, b) => a[0] * a[1] - b[0] * b[1])[0] // where a list first has to scroll
      if (small) { await page.resize(...small); await sleep(150) }
      for (let i = 0; i <= names.length + 1; i++) {
        await press('ArrowDown')
        const { selected, inSight } = await state()
        if (selected && !inSight) fault(`${title}: "${selected}" is chosen and out of sight in a window of ${small?.join('x') ?? 'this size'}`)
        if (selected) met.add(selected)
        else if (first.selected) { fault(`${title}: the selection is lost after ${i + 1} presses of the down arrow`); break }
        if (selected === last || selected === first.selected) break // it does not move, or it has come round
        last = selected
      }
      if (small) { await page.resize(1280, 720); await sleep(150) }
      const left = names.filter((name) => !met.has(name))
      const byTab = []
      for (const name of left) if (await select(name)) byTab.push(name)
      const never = left.filter((name) => !byTab.includes(name))
      const some = (list) => list.slice(0, 4).map((n) => `"${n}"`).join(', ') + (list.length > 4 ? ` and ${list.length - 4} more` : '')
      if (never.length) fault(`${title}: no key reaches ${some(never)}`)
      if (byTab.length) note(`${title}: the down arrow alone does not reach ${some(byTab)}`)
    }

    const readable = async (title, { inPlay = false } = {}) => {
      const found = new Map() // kind and text -> the sizes it shows at
      const crossings = new Map()
      const few = sizes.filter(([w, h]) => w * h < 1000000 && (w > h || w < 400)) // longer words run out of room in the small windows first
      for (const longWords of inPlay ? [false] : [false, true]) {
        const tried = longWords ? few : sizes
        if (longWords) await page.evaluate(`window.__look.lengthen(${longer})`)
        for (const [w, h] of tried) {
          const phone = Math.min(w, h) < 400
          await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: phone ? 2 : 1, mobile: phone })
          await page.send('Emulation.setTouchEmulationEnabled', { enabled: phone })
          await sleep(120)
          const seen = await look('texts()')
          if (seen.shut.length) skipped(`${title}: what stands inside ${seen.shut.map((n) => `<${n}>`).join(', ')} is not seen from outside`)
          for (const [kind, text] of judgeLook(seen)) {
            if (longWords && kind !== 'cut' && kind !== 'overlap') continue // longer words are no smaller
            const into = kind === 'overlap' ? crossings : found
            const key = `${kind}|${longWords}|${text}`
            into.set(key, [...(into.get(key) ?? []), `${w}x${h}`])
          }
          if (out && !longWords) await page.screenshot(join(out, `${title.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replaceAll(' ', '-').slice(0, 40)}-${w}x${h}.png`))
        }
      }
      await page.evaluate('window.__look.putBack()')
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: false })
      await page.resize(1280, 720)
      for (const [key, at] of [...found, ...crossings]) {
        const [kind, long, text] = key.split(/\|(true|false)\|/)
        const line = `${title}${long === 'true' ? ', with the longer words of another language' : ''}: ${text} (${at.length === (long === 'true' ? few : sizes).length ? 'at every size tried' : at.join(', ')})`
        if (kind === 'nothing' || kind === 'turned') { if (long === 'false') skipped(line) }
        else if (kind === 'desk' || kind === 'below' || long === 'true') note(line)
        else if (kind === 'overlap' && at.length === sizes.length) note(`${line}: the same everywhere, so it may be meant`)
        else fault(line)
      }
      await sleep(120)
    }

    // The words against what really lies behind them: three pictures, because the scene moves.
    const contrasts = async (title) => {
      const texts = (await look('texts()')).texts.filter((t) => !t.fading)
      if (!texts.length) { skipped(`${title}: contrast, because no text was found`); return }
      const pixels = texts.map(() => [])
      await page.evaluate('window.__look.words(false)')
      for (let i = 0; i < 3; i++) {
        await sleep(200)
        const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
        const behind = await page.evaluate(`window.__look.behind(${JSON.stringify(data)}, ${JSON.stringify(texts.map(({ x, y, w, h }) => ({ x, y, w, h })))})`)
        behind.forEach((some, k) => pixels[k].push(...some))
      }
      await page.evaluate('window.__look.words(true)')
      const low = []
      const filled = texts.filter((t) => t.filled)
      if (filled.length) skipped(`${title}: contrast of "${filled[0].text}"${filled.length > 1 ? ` and ${filled.length - 1} more` : ''}, whose letters are filled with a gradient or a picture`)
      texts.forEach((t, k) => {
        if (!pixels[k].length || t.filled) return
        const ratios = pixels[k].map((p) => contrast(mixed(t.color, p), p)).sort((a, b) => a - b)
        const worst = ratios[Math.floor(ratios.length * 0.05)] // a few pixels of a spark do not make a word unreadable
        const needed = t.off || t.px >= 24 || (t.bold && t.px >= 18.6) ? 3 : 4.5
        if (worst < needed) low.push({ ...t, worst, needed })
      })
      const line = ({ text, worst, needed }) => `${title}: "${text}" has a contrast of ${worst.toFixed(1)}:1 at its worst place, ${needed}:1 is asked`
      for (const t of low.filter((one) => !one.lined).slice(0, 4)) fault(line(t))
      for (const t of low.filter((one) => one.lined).slice(0, 2)) note(`${line(t)}; it has a shadow or an outline, so look at it`)
    }

    const goTo = async (path, how) => { await load(how); for (const entry of path) { if (!await select(entry)) return false; await press('Enter'); await settle() } return true }
    return { page, look, state, id, settle, press, load, select, reach, readable, contrasts, goTo, origin }
  }

  // --- The walk through all screens ---
  const withSettings = [] // the ways to screens that hold a setting
  async function menus({ state, id, settle, press, load, select, reach, readable, contrasts, goTo, origin }) {
    const names = new Map() // id of a screen -> what the report calls it
    const end = Date.now() + minutes * 60000
    // With "menu" the walk begins behind the title or the play; an entry may lead back there.
    if (plan.menu?.length) { await load({ toMenu: false }); const root = id(await state()); if (root) names.set(root, 'the screen before the menu') }
    const before = [...names.keys()]
    await load()
    const title = id(await state())
    if (!title) { skipped('the menus: nothing that can be chosen stands in the page. If a key opens the menu, name it in "menu". What is drawn in the canvas is not seen: check it by picture'); return }
    names.set(title, 'first screen')
    const queue = [{ screen: title, path: [], above: before }]
    let here = title
    for (const one of queue) {
      const label = names.get(one.screen)
      const there = async () => id(await state()) === one.screen || (await goTo(one.path) && id(await state()) === one.screen)
      if (here !== one.screen && !await there()) { skipped(`${label}: could not be reached a second time`); continue }
      const { entries } = await state()
      const edges = report.screens[label] = Object.fromEntries(entries.map((e) => [e.name, e.setting ? 'a setting' : 'not tried']))
      if (entries.some((e) => e.setting)) withSettings.push(one.path)
      await reach(label)
      await contrasts(label)
      await readable(label)
      // What moves by itself, such as a clock, is no answer to a press.
      const early = await state()
      await sleep(1100)
      const later = await state()
      const words = (s) => (early.words === later.words ? s.words : s.words.replace(/\d+/g, '#'))
      const marks = (s) => (early.marks === later.marks ? s.marks : '')
      const alike = (a, b) => { const of = (s) => JSON.stringify([words(s), marks(s), s.entries.map((e) => [e.name, e.value]), s.page, s.asked]); return of(a) === of(b) }
      const all = entries.filter((e) => !e.setting)
      const chosen = all.length > ENTRIES ? [...all.slice(0, ENTRIES - 2), ...all.slice(-2)] : all
      if (chosen.length < all.length) skipped(`${label}: ${all.length - chosen.length} of ${all.length} entries were not opened, from "${all[ENTRIES - 2].name}" on`)
      for (const [i, { name, tab, away }] of chosen.entries()) {
        const rest = () => chosen.slice(i).map((e) => `"${e.name}"`).join(', ')
        if (Date.now() > end) { skipped(`${label}: ${rest()}, because the walk took more than ${minutes} minutes`); break }
        if (away) { edges[name] = 'a link to another site, not opened'; continue }
        if (!await there()) { skipped(`${label}: ${rest()}, because this screen did not come back as it was`); break }
        if (!await select(name)) continue // already reported
        const old = await state()
        await press('Enter')
        await settle()
        let now
        try { now = await state() } catch { now = null } // the page was left
        if (now && now.origin !== origin) now = null
        const to = now && id(now)
        if (!to) { edges[name] = now ? 'into play, or a page without a menu' : 'out of the page'; here = null; await load(); continue }
        const changed = now.entries.length === old.entries.length ? now.entries.filter((e, k) => e.name !== old.entries[k].name) : []
        if (to === one.screen) {
          let same = alike(old, now)
          const option = entries.find((e) => e.setting && !e.list)?.name
          if (same && option && await select(option)) { // "First values" can only answer when a value was changed
            for (const key of ['ArrowLeft', 'ArrowRight', 'Enter']) { await press(key); if (!alike(old, await state())) break }
            if (await select(name)) { const other = await state(); await press('Enter'); await settle(); same = alike(other, await state()) }
          }
          if (same && tab) { edges[name] = 'the page that is open'; continue }
          edges[name] = same ? 'nothing' : now.page !== old.page ? 'loads the page again' : 'changes something here'
          if (same) fault(`${label}: "${name}" does nothing that can be seen`)
          continue
        }
        if (changed.length === 1 && old.entries[now.entries.indexOf(changed[0])].name === name) { edges[name] = `changes to "${changed[0].name}"`; continue } // Mute and Unmute
        if (one.above.includes(to)) { edges[name] = `back to ${names.get(to)}`; continue }
        if (!names.has(to)) {
          names.set(to, `"${name}"`)
          if (queue.length < SCREENS) queue.push({ screen: to, path: [...one.path, name], above: [...one.above, one.screen] })
          else skipped(`${names.get(to)}: more than ${SCREENS} screens`)
        }
        edges[name] = names.get(to)
        if (tab) continue // the next page of the same screen: Escape leaves both
        await press('Escape')
        await settle()
        const back = await state()
        if (id(back) !== one.screen && plan.menu?.length && !one.path.length) note(`${names.get(to)}: Escape does not lead back to ${label}; right when it is the title of the game`)
        else if (id(back) !== one.screen) fault(`${names.get(to)}: Escape does not lead back to ${label}`)
        else if (back.selected !== name) fault(`${label}: back from ${names.get(to)} the selection stands on "${back.selected}" and not on "${name}"`)
      }
      here = null
    }
  }

  // --- Settings: changed with keys, read again after a new start, and what they do in the game ---
  const wayToSettings = async ({ state }) => {
    const first = (await state()).entries
    const opener = first.find(({ name }) => (plan.settings ? name === plan.settings : /settings|options|preferences/i.test(name)))?.name
    return opener ? [opener] : first.some((e) => e.setting) ? [] : null
  }
  async function settings({ page, state, press, load, select, goTo }, path) {
    if (!path) { await load(); path = await wayToSettings({ state }) }
    const where = path?.length > 1 ? ` on "${path.at(-1)}"` : ''
    let first = true
    const read = async () => {
      const there = await goTo(path, { fresh: first })
      first = false
      return there ? Object.fromEntries((await state()).entries.filter((e) => e.setting).map((e) => [e.name, e.value])) : null
    }
    const effects = async () => Object.fromEntries(await Promise.all(Object.entries(plan.effects ?? {}).map(async ([name, code]) => [name, JSON.stringify(await page.evaluate(code))])))
    const before = path ? await read() : null
    if (!before || !Object.keys(before).length) return null
    const lists = (await state()).entries.filter((e) => e.list).map((e) => e.name)
    const screenWide = new Set() // no browser gives the full screen back without a press, so it cannot be kept
    for (const name of Object.keys(before)) {
      const value = async () => (await state()).entries.find((e) => e.name === name)?.value
      const did = await effects()
      const { asked } = await state()
      if (!await select(name)) continue
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'Enter', 'Space'].filter((key) => key !== 'ArrowDown' || lists.includes(name))) { if (await value() !== before[name]) break; await press(key) }
      if (await value() === before[name]) {
        if (lists.includes(name)) { await press('Escape'); skipped(`settings: "${name}"${where} is a list the browser draws itself and does not open here; try it by hand`) } else fault(`settings: "${name}"${where} cannot be changed with keys`)
        continue
      }
      await sleep(100)
      if ((await state()).asked !== asked) { screenWide.add(name); continue }
      if (name in did && (await effects())[name] === did[name]) fault(`settings: "${name}" shows "${await value()}" and changes nothing in the game`)
      if (!(name in did)) skipped(`settings: whether "${name}"${where} does what it says; give an expression for it in "effects"`)
    }
    const changed = Object.fromEntries((await state()).entries.filter((e) => e.setting).map((e) => [e.name, e.value]))
    const did = await effects()
    const again = await read()
    const does = await effects()
    for (const [when, values] of Object.entries({ before, changed, again })) report.settings[when] = { ...report.settings[when], ...values }
    for (const name of Object.keys(changed)) if (!screenWide.has(name) && again?.[name] !== changed[name]) fault(`settings: "${name}"${where} was "${changed[name]}" and is "${again?.[name]}" after a new start`)
    for (const name of Object.keys(did)) if (did[name] !== does[name] && again?.[name] === changed[name]) fault(`settings: "${name}" still shows "${again[name]}" after a new start and is no longer applied`)
    return path
  }

  // --- A controller, as far as code can show it ---
  async function controller({ page, state, id, press, load, select }) {
    await load()
    await page.evaluate('window.__pad.plug()')
    await sleep(300)
    if (!await page.evaluate('window.__pad.reads > 0')) note('controller: the page never asks for one, so a controller does nothing')
    else {
      const push = async (i, ms = 120) => { await page.evaluate(`window.__pad.set(${i}, true)`); await sleep(ms); await page.evaluate(`window.__pad.set(${i}, false)`); await sleep(200) }
      const start = await state()
      await push(13)
      const moved = await state()
      if (start.entries.length > 1 && moved.selected === start.selected) fault('controller: the pad down moves nothing in the menu (synthetic pad)')
      const target = plan.settings ?? start.entries.find(({ name }) => /settings|options|preferences/i.test(name))?.name
      const title = id(start)
      if (!target) skipped('controller: whether its buttons choose and go back; name an entry that opens a screen in "settings"')
      else if (await select(target)) {
        await push(0)
        const opened = id(await state())
        if (opened === title) fault(`controller: the bottom button does not choose "${target}" (synthetic pad)`)
        else { await push(1); if (id(await state()) !== title) fault('controller: the right button does not go back (synthetic pad)') }
      }
    }
  }

  // --- Play: the first press, the pause, the messages ---
  async function inPlay({ page, look, state, settle, press, load, reach, readable, contrasts }) {
    if (!plan.playing) { skipped('play, pause and messages: the plan has no "playing"'); return }
    const begin = async () => { await load({ toMenu: false }); for (const key of plan.start ?? ['Enter']) { await press(key); await sleep(250) } await page.until(plan.playing, 20000) }
    await begin()
    if (plan.actions) {
      await sleep(400)
      const done = Number(await page.evaluate(plan.actions))
      if (done) fault(`play: the press that starts the run also acts in it (${done})`)
    } else skipped('play: whether the press that starts the run also acts in it; give "actions"')
    await contrasts('in play')
    await readable('in play', { inPlay: true })

    if (!plan.clock) skipped('pause: whether the game really stands still; give "clock"')
    else {
      const clock = () => page.evaluate(plan.clock)
      await begin()
      const early = await clock()
      await sleep(600)
      if (await clock() === early) skipped('pause: the clock of the plan does not move in play')
      else {
        await press(plan.pause ?? 'Escape')
        await settle()
        const stood = await clock()
        const paused = await state()
        await sleep(800)
        if (await clock() !== stood) fault('pause: the game goes on behind the pause')
        else if (!paused.menu) fault('pause: the game stands and no screen says how to go on')
        else {
          report.screens.pause = paused.entries.map((e) => e.name)
          await reach('pause')
          await press(plan.pause ?? 'Escape')
          await sleep(700)
          if (await clock() === stood) fault('pause: the pause key does not lead back into play')
        }
        await begin()
        await page.evaluate("dispatchEvent(new Event('blur'))")
        await settle()
        const left = await clock()
        await sleep(600)
        if (await clock() !== left) note('pause: the game runs on when its window is no longer the one in use (synthetic event); a fast game should stop')
      }
    }

    if (!plan.messages) skipped('play: hints and notices; name them in "messages"')
    else {
      await begin()
      const shown = new Map()
      let looks = 0; let piled = 0; let covering = 0
      for (const end = Date.now() + seconds * 1000; (Date.now() < end || looks < 10) && await page.evaluate(plan.playing);) { // on a busy machine ten looks take longer
        const now = await look(`messages(${JSON.stringify(plan.messages)})`)
        const { w, h } = await page.evaluate('({ w: innerWidth, h: innerHeight })')
        looks++
        for (const { text } of now) shown.set(text, (shown.get(text) ?? 0) + 1)
        if (now.some((a, i) => now.slice(i + 1).some((b) => crosses(a, b)))) piled++
        if (now.some((a) => crosses(a, { x: w * 0.3, y: h * 0.35, w: w * 0.4, h: h * 0.45 }))) covering++
        await sleep(LOOK_EVERY)
      }
      report.messages = { looks, shown: Object.fromEntries(shown) }
      if (looks < 10) skipped(`play: hints and notices, because play ended after ${looks} looks`)
      else if (!shown.size) skipped(`play: hints and notices, because none came in ${seconds} seconds`)
      if (piled) fault(`play: two messages lie over each other in ${piled} of ${looks} looks`)
      if (covering) fault(`play: a message covers the middle of the picture in ${covering} of ${looks} looks`)
    }

  }

  // Side by side, each in a browser of its own, because most of the time is waiting. One that stops early is no pass.
  let tried // the way to the settings that were tried first
  const run = (name, part) => play({ folder, browser }, async (page) => {
    try { await part(await tools(page)) } catch (error) { report.stopped = true; skipped(`${name}: stopped early, ${error.message.split('\n')[0]}`) }
    for (const { text } of page.log.filter((one) => one.type === 'error')) fault(`error of the page: ${text.split('\n')[0].slice(0, 160)}`)
  })
  await Promise.all([run('menus', menus), run('settings, controller', async (t) => { tried = await settings(t); await controller(t) }), run('play', inPlay)])
  // Settings on a screen of their own, such as "Sound" behind "Settings", are known only after the walk.
  const more = withSettings.filter((path) => path.join('|') !== tried?.join('|'))
  if (more.length) await run('more settings', async (t) => { for (const path of more) await settings(t, path) })
  if (!tried && !more.length) skipped('settings: no screen with a switch or a slider was found; name its entry in the plan as "settings"')
  return report
}

export const asText = ({ faults, notes, notChecked }) => [
  ...faults.map((one) => `FAULT        ${one}`), ...notes.map((one) => `NOTE         ${one}`), ...notChecked.map((one) => `NOT CHECKED  ${one}`),
  `${faults.length} faults, ${notes.length} notes, ${notChecked.length} not checked`,
].join('\n')

async function main() {
  const { values } = parseArgs({ options: { folder: { type: 'string' }, url: { type: 'string' }, plan: { type: 'string' }, out: { type: 'string' }, browser: { type: 'string' } } })
  if (!values.folder === !values.url) { console.error('usage: node interface-check.mjs --folder <game folder> | --url <address> [--plan <file>] [--out <folder>] [--browser <path>]'); process.exit(2) }
  const plan = values.plan ? JSON.parse(readFileSync(values.plan, 'utf8')) : {}
  const wrong = faultOfPlan(plan)
  if (wrong) { console.error(wrong); process.exit(2) }
  const report = await check({ ...values, plan })
  if (values.out) writeFileSync(join(values.out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
  console.log(asText(report))
  process.exitCode = report.faults.length ? 1 : report.stopped ? 2 : 0
}

function startedDirectly() {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false }
}
if (startedDirectly()) await main().catch((error) => { console.error(error.message); process.exitCode = 2 })
