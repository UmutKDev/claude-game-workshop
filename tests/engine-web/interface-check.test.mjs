// The check of menus, settings and display. The judging is tested in node; the whole check runs on a
// small game made for it, once as it should be and once with its faults planted. Those two tests skip
// themselves when no Chromium is installed.
import { after, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findBrowser } from '../../plugins/engine-web/skills/web-real-input-playtest/kit/browser.mjs'
import { asText, check, contrast, crosses, faultOfPlan, judgeLook, longer, mixed } from '../../plugins/engine-web/skills/web-interface-check/kit/interface-check.mjs'

const root = realpathSync(mkdtempSync(join(tmpdir(), 'interface-check-')))
after(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }))
const needsBrowser = { skip: !findBrowser() && 'no Chromium or Chrome is installed', timeout: 180000 }

const box = (text, x, y, w, h, more) => ({ text, x, y, w, h, tall: 20, owner: text, scrolls: false, cut: false, ...more })
const screen = (texts, more) => ({ width: 800, height: 450, texts, bare: [], ...more })
const kinds = (look) => judgeLook(look).map(([kind]) => kind)

test('contrast is the ratio of WCAG', () => {
  assert.equal(contrast([255, 255, 255], [0, 0, 0]), 21)
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21, 'the order does not matter')
  assert.equal(contrast([118, 118, 118], [255, 255, 255]).toFixed(2), '4.54', 'the lightest grey that passes on white')
})

test('a short word grows more than a long text, as in the table of the W3C', () => {
  const grows = (text) => longer(text).length / text.length
  assert.ok(grows('Play') >= 1.9 && grows('Play') <= 2.6)
  assert.ok(grows('Go back to the last checkpoint') < 1.7)
  assert.ok(Math.abs(grows('x'.repeat(100)) - 1.3) < 0.03)
  assert.equal(longer('  '), '  ')
})

test('a text that wraps is compared line by line', () => {
  const wrapped = { x: 0, y: 0, w: 300, h: 60, lines: [{ x: 200, y: 0, w: 100, h: 30 }, { x: 0, y: 30, w: 120, h: 30 }] }
  assert.equal(crosses(wrapped, { x: 0, y: 0, w: 190, h: 30 }), false, 'the free corner of its box is not covered')
  assert.equal(crosses(wrapped, { x: 50, y: 30, w: 50, h: 30 }), true)
})

test('size, cut words and overlap are judged, and an empty screen is no pass', () => {
  assert.deepEqual(kinds(screen([])), ['nothing'])
  assert.deepEqual(kinds(screen([box('Play', 10, 10, 60, 20), box('Quit', 10, 50, 60, 20)])), [])
  assert.deepEqual(kinds(screen([box('tiny', 10, 10, 60, 20, { tall: 8 })])), ['small'])
  assert.deepEqual(kinds(screen([box('far', 760, 10, 60, 20)])), ['cut'])
  assert.deepEqual(kinds(screen([box('far', 760, 10, 60, 20, { scrolls: true })])), [], 'a list may go on below')
  assert.deepEqual(kinds(screen([box('a', 10, 10, 60, 20), box('b', 40, 12, 60, 20)])), ['overlap'])
  assert.deepEqual(kinds(screen([box('a', 10, 10, 60, 20)], { bare: [{ name: 'Volume', x: 30, y: 10, w: 100, h: 20 }] })), ['overlap'], 'a word on a slider')
  const under = box('Back', 10, 460, 60, 20, { scrolls: true, below: 'whole' })
  assert.deepEqual(kinds(screen([under])), ['below'], 'nothing tells the player that the page goes on')
  assert.deepEqual(kinds(screen([under, box('half', 10, 440, 60, 20, { scrolls: true, below: 'part' })])), [], 'a line cut by the edge does')
  const turned = judgeLook(screen([box('a', 10, 10, 60, 20, { turned: true }), box('b', 40, 12, 60, 20)]))
  assert.deepEqual(turned.map(([kind]) => kind), ['turned'], 'the box of a turned word is larger than its letters: said, not judged')
  const desk = box('fine', 10, 10, 60, 20, { tall: 14 })
  assert.deepEqual([kinds(screen([desk])), kinds(screen([desk], { width: 1920, height: 1080 }))], [[], ['desk']])
})

test('a half transparent word is measured as the eye gets it', () => {
  const white = { ink: [255, 255, 255], veil: 0 }; const faint = { ink: [31, 31, 31], veil: 0.88 }
  assert.ok(contrast(mixed(white, [32, 32, 40]), [32, 32, 40]) > 15)
  assert.ok(contrast(mixed(faint, [32, 32, 40]), [32, 32, 40]) < 2)
})

test('a wrong plan and wrong use are explained on one line, or a check would be switched off without a word', () => {
  assert.equal(faultOfPlan({ start: ['Enter'], effects: { Volume: 'game.volume' } }), null)
  assert.match(faultOfPlan({ menu: '#menu' }), /"menu" in the plan has to be a list and is a string/)
  assert.match(faultOfPlan({ setings: 'Options' }), /unknown entry "setings"/)
  const script = fileURLToPath(new URL('../../plugins/engine-web/skills/web-interface-check/kit/interface-check.mjs', import.meta.url))
  const wrong = join(root, 'wrong.json')
  writeFileSync(wrong, '{ "menu": "#menu" }')
  for (const use of [[], ['--folder', root, '--plan', wrong]]) {
    const r = spawnSync(process.execPath, [script, ...use], { encoding: 'utf8' })
    assert.deepEqual([r.status, r.stderr.trim().split('\n').length], [2, 1])
  }
})

// A game of three screens. ?bad=1 plants the faults named beside each `bad`.
const GAME = `<!doctype html><html lang="en"><meta charset="utf-8"><style>
  body { margin: 0; height: 100vh; overflow: hidden; background: #202028; color: #f4f4f4; font: 24px/1.4 sans-serif; }
  section { display: none; position: absolute; inset: 0; padding: 20px; overflow: auto; } section.on { display: block; }
  button { display: block; font: inherit; color: inherit; background: none; border: 0; } button:focus { color: #ffb44a; outline: 2px solid; }
  .row { display: flex; gap: 20px; } #toasts p { margin: 0; }
  .bad #credits p { color: #44444c; } .bad #note { white-space: nowrap; width: 200px; overflow: hidden; }
  .bad #toasts { position: absolute; left: 40%; top: 45%; width: 300px; height: 40px; } .bad #toasts p { position: absolute; inset: 0; }
</style><body>
<section id="title"><button data-go="play">Play</button><button data-go="settings">Settings</button><button data-go="credits">Credits</button></section>
<section id="settings"><div class="row"><span id="v">Volume</span><input type="range" min="0" max="10" value="8" aria-labelledby="v"></div>
  <button role="switch" id="shake" aria-label="Shake">Shake: On</button><p id="note">Changes hold at once and stay for the next visit.</p><button data-go="title">Back</button></section>
<section id="credits"><p>Made by one person in one week.</p><button data-go="title">Back</button></section>
<section id="paused"><button data-go="resume">Go on</button><button data-go="title">Leave</button></section>
<section id="play"><div id="toasts"></div></section>
<script>
  const bad = new URLSearchParams(location.search).has('bad'); if (bad) document.body.className = 'bad'
  const $ = (id) => document.getElementById(id)
  const kept = JSON.parse(localStorage.getItem('kept') ?? '{}')
  const game = window.game = { phase: 'title', time: 0, shots: 0, volume: kept.volume ?? 8, shake: kept.shake ?? true }
  const from = {}
  const keep = () => localStorage.setItem('kept', JSON.stringify(bad ? { shake: game.shake } : { volume: game.volume, shake: game.shake })) // bad: the volume is forgotten
  const shown = { shake: game.shake }
  const write = () => { document.querySelector('input').value = game.volume; $('shake').textContent = 'Shake: ' + (shown.shake ? 'On' : 'Off'); $('shake').setAttribute('aria-checked', shown.shake) }
  const show = (name, opener) => { for (const s of document.querySelectorAll('section')) s.classList.toggle('on', s.id === name); game.phase = name; write()
    if (opener) from[name] = opener; (from.back ?? $(name).querySelector('button, input'))?.focus(); from.back = null; if (name === 'play') document.activeElement.blur() }
  const go = (name, opener) => { if (name === 'play') { game.time = 0; game.shots = bad ? 1 : 0 } // bad: the press that starts also shoots
    if (name === 'title') from.back = from[game.phase]; show(name === 'resume' ? 'play' : name, opener) }
  addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return
    if (b.id === 'shake') { shown.shake = !shown.shake; if (!bad) game.shake = shown.shake; keep(); write() } else go(b.dataset.go, b) }) // bad: the switch does nothing
  addEventListener('input', (e) => { game.volume = Number(e.target.value); keep() })
  addEventListener('blur', () => { if (game.phase === 'play') show('paused') })
  let held = {}
  const act = (key) => { const all = [...document.querySelectorAll('section.on button, section.on input')]; const at = all.indexOf(document.activeElement)
    if (key === 'down') all[(at + 1) % all.length]?.focus({ focusVisible: true }); if (key === 'up') all.at(at - 1)?.focus({ focusVisible: true }); if (key === 'yes') document.activeElement.click?.()
    if (key === 'no') { if (game.phase === 'play') show('paused'); else if (game.phase === 'paused') go('resume'); else if (game.phase !== 'title' && !(bad && game.phase === 'credits')) go('title') } } // bad: no way back from the credits
  addEventListener('keydown', (e) => { const key = { ArrowDown: 'down', ArrowUp: 'up', Escape: 'no' }[e.code]; if (key) { e.preventDefault(); act(key) } })
  setInterval(() => { const pad = navigator.getGamepads()[0]; for (const [i, key] of [[13, 'down'], [12, 'up'], [0, 'yes'], [1, 'no']]) { const on = pad?.buttons[i].pressed; if (on && !held[key]) act(key); held[key] = on }
    if (game.phase === 'play' || (bad && game.phase === 'paused')) game.time += 0.05 // bad: the clock runs behind the pause
    $('toasts').innerHTML = game.phase === 'play' ? '<p>Hold on</p>' + (game.time > 0.5 ? '<p>A second word</p>' : '') : '' }, 50)
  show('title')
</script>`
writeFileSync(join(root, 'index.html'), GAME)
// A frame that can hold the focus lies round everything, the title stays under the other screens, the settings are a dialog, the title has one entry
// more once a run was played, and a strict policy forbids foreign styles.
const ODD = `<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-x'; style-src 'nonce-x'"><style nonce="x">
  body { margin: 0; background: #202028; color: #f4f4f4; font: 22px/1.4 sans-serif; } [hidden] { display: none !important; }
  button, a { display: block; font: inherit; color: inherit; background: none; border: 0; } dialog { background: #303040; color: inherit; } :focus { outline: 2px solid #ffb44a; }
  #credits { position: absolute; inset: 0; background: #202028; } .faint { color: rgba(255, 255, 255, .15); } .shrunk { transform: scale(.38); transform-origin: 0 0; }
</style><body><div id="app" tabindex="0">
<section id="title"><button data-go="play" id="more" hidden>Continue</button><button data-go="play">Play</button><button data-go="options">Options</button><button data-do="mute">Mute</button><button data-do="plus">One more</button><p>Players: <b id="n">1</b></p><a href="https://example.invalid/">Our site</a><button data-go="credits">Credits</button></section>
<section id="credits" hidden><p class="faint">Faint words</p><p class="shrunk">Shrunk words</p><button data-go="title">Back</button></section>
<dialog id="options"><button role="switch" id="shake">Shake</button><button data-go="sound">Sound</button><button data-go="title">Back</button></dialog>
<dialog id="sound"><label>Volume <input type="range" id="volume" min="0" max="10" value="8"></label><button data-go="options">Back</button><button data-go="title">Home</button></dialog></div>
<script nonce="x">
  const $ = (id) => document.getElementById(id)
  const game = window.game = { at: 'title', shake: localStorage.shake !== 'false' }
  const from = {}; const above = { options: 'title', sound: 'options' } // no way back from the credits
  $('more').hidden = !localStorage.played
  const show = (name, back) => { for (const id of ['title', 'credits']) $(id).hidden = id === 'title' ? name === 'play' : id !== name // the title stays under the other screens
    for (const id of ['options', 'sound']) { $(id).close(); if (id === name) $(id).showModal() }
    game.at = name; $('shake').setAttribute('aria-checked', game.shake); (back ?? document.getElementById(name)?.querySelector('button:not([hidden]), input'))?.focus({ focusVisible: true }) }
  addEventListener('click', ({ target }) => { const { go, do: act } = target.dataset
    if (go) { if (go === 'play') localStorage.played = 1; const back = above[game.at] === go ? from[game.at] : null; if (!back) from[go] = target; show(go, back) }
    if (act === 'mute') target.textContent = target.textContent === 'Mute' ? 'Unmute' : 'Mute'
    if (act === 'plus') $('n').textContent++
    if (target.id === 'shake') { game.shake = !game.shake; localStorage.shake = game.shake; target.setAttribute('aria-checked', game.shake) } })
  addEventListener('cancel', (e) => e.preventDefault(), true)
  addEventListener('keydown', (e) => { const all = [...($('sound').open ? $('sound') : $('options').open ? $('options') : $(game.at) ?? document.body).querySelectorAll('button:not([hidden]), a, input')]
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.code]; if (by) { e.preventDefault(); all[(all.indexOf(document.activeElement) + by + all.length) % all.length]?.focus({ focusVisible: true }) }
    if (e.code === 'Escape' && above[game.at]) show(above[game.at], from[game.at]) })
  show('title')
</script>`
const plan = { effects: { Volume: 'game.volume', Shake: 'game.shake' }, start: ['Enter'], playing: "game.phase === 'play'", clock: 'game.time', actions: 'game.shots', messages: '#toasts p' }
const quick = { folder: root, sizes: [[1280, 720], [800, 450]], seconds: 2.5 }

describe('in a browser', { concurrency: 2 }, () => { // two at a time: each check starts three browsers, and a small machine answers none of twelve
  test('a game without faults passes, with every part looked at', needsBrowser, async () => {
    const report = await check({ ...quick, plan })
    assert.deepEqual([report.faults, report.notChecked], [[], []], asText(report))
    assert.deepEqual(report.screens['first screen'], { Play: 'into play, or a page without a menu', Settings: '"Settings"', Credits: '"Credits"' })
    assert.deepEqual([report.settings.before.Volume, report.settings.again.Volume], ['8', '7'])
    assert.ok(report.messages.looks >= 10)
  })

  test('the planted faults are found, and what the plan leaves out is named as not checked', needsBrowser, async () => {
    const [bad, bare] = await Promise.all([check({ ...quick, plan: { ...plan, path: '?bad=1' } }), check({ ...quick })])
    const said = asText(bad)
    for (const words of [
      /settings: "Volume" was "7" and is "8" after a new start/,
      /settings: "Shake" shows "false" and changes nothing in the game/,
      /"Credits": Escape does not lead back to first screen/,
      /"Credits": "Made by one person in one week\." has a contrast of 1\.\d:1/,
      /"Settings": "Changes hold at once and stay for the ne.*is cut off/,
      /the press that starts the run also acts in it \(1\)/,
      /the game goes on behind the pause/,
      /two messages lie over each other/,
      /a message covers the middle of the picture/,
    ]) assert.match(said, words)
    assert.ok(bare.notChecked.some((one) => one.includes('no "playing"')) && bare.notChecked.some((one) => one.includes('whether "Volume" does what it says')))
  })

  // One page that is sound although it is unusual, and that holds four faults a hasty look walks past.
  test('unusual menus raise no false alarm, and faults do not hide behind them', needsBrowser, async () => {
    const odd = join(root, 'odd')
    mkdirSync(odd)
    writeFileSync(join(odd, 'index.html'), ODD)
    const report = await check({ ...quick, folder: odd, plan: { settings: 'Options', effects: { Shake: 'game.shake', Volume: '0' } } })
    assert.deepEqual(report.faults.map((one) => one.replace(/ \(.*\)$/, '').replace(/\d\.\d(?= px|:1 at)/, '#')).sort(), [
      '"Credits": "Faint words" has a contrast of #:1 at its worst place, 4.5:1 is asked',
      '"Credits": "Shrunk words" is # px tall, measured from the top of an h to the bottom of a p',
      '"Credits": Escape does not lead back to first screen',
      'settings: "Volume" on "Sound" was "7" and is "8" after a new start',
      'settings: "Volume" shows "7" and changes nothing in the game',
    ].sort(), asText(report))
    const { Play, Options, Credits, ...first } = report.screens['first screen']
    assert.deepEqual(first, { Mute: 'changes to "Unmute"', 'One more': 'changes something here', 'Our site': 'a link to another site, not opened' })
    assert.equal(report.screens['"Sound"'].Home, 'back to first screen')
  })

  test('the slice template passes its own plan', needsBrowser, async () => {
    // The real template with the stand-in for three.js, so that no network is needed: nothing is drawn.
    const slice = join(root, 'slice')
    cpSync(fileURLToPath(new URL('../../plugins/engine-web/skills/new-slice/template/', import.meta.url)), slice, { recursive: true })
    const edit = (from, to, find, put) => { const text = readFileSync(from, 'utf8'); assert.ok(text.includes(find), find); writeFileSync(to, text.replace(find, put)) }
    edit(join(slice, 'index.html'), join(slice, 'index.html'), 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js', './three.js')
    edit(fileURLToPath(new URL('./three-stub.mjs', import.meta.url)), join(slice, 'three.js'), '{ this.loop = callback }', '{ const tick = () => { callback(); requestAnimationFrame(tick) }; tick() }')
    const report = await check({ ...quick, folder: slice, plan: JSON.parse(readFileSync(join(slice, 'tests/interface-plan.json'), 'utf8')) })
    assert.deepEqual([report.faults, report.notes], [[], []], asText(report))
    assert.deepEqual(report.screens.pause, ['Go on', 'Settings', 'Start again'])
    assert.deepEqual(report.notChecked, ['play: hints and notices, because none came in 2.5 seconds'])
  })
})
