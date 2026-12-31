// The code printed in the web-audio skill, in a real browser with real key events. Muted, and measured where the
// sound leaves the page. Skips itself when no Chromium is installed; nothing here uses the network.
// On a busy machine a hit reaches the audio thread late: its beginning is cut off, and after 0.14 s nothing is left to
// hear. So what must have sounded is counted by the sources that started and ended, and a peak is only held against a limit.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { findBrowser, play } from '../../plugins/engine-web/skills/web-real-input-playtest/kit/browser.mjs'

const skill = readFileSync(new URL('../../plugins/engine-web/skills/web-audio/SKILL.md', import.meta.url), 'utf8')
const printed = (start) => skill.match(new RegExp('```js\\n(\\s*' + start + '[\\s\\S]*?)```'))[1]
const folder = realpathSync(mkdtempSync(join(tmpdir(), 'web-audio-browser-')))
after(() => rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }))

// The page's own context plays into a tap that keeps the last 0.7 s. Space strikes and P pauses, as a game's own keys would.
writeFileSync(join(folder, 'index.html'), `<!doctype html><script type="module">
window.AudioContext = class extends AudioContext {
  constructor() { super(); this.tap = new AnalyserNode(this, { fftSize: 32768 }); this.tap.connect(super.destination) }
  get destination() { return this.tap }
  started = 0
  ended = 0
  createOscillator() { const source = super.createOscillator(); this.started++; source.addEventListener('ended', () => this.ended++); return source }
}
${printed('export function createSound').replace('export ', '')}
import { encodeWav } from './wav.mjs'
let paused = false
const isPaused = () => paused
${printed('let sound = null')}
addEventListener('keydown', (event) => {
  if (event.code === 'Space') sound?.hit()
  if (event.code === 'KeyP') rest(paused = !paused)
  if (event.code === 'KeyR') { paused = false; sound?.stopAll() } // a restart that forgets to call rest()
})
window.game = {
  get state() { return sound && { context: sound.context.state, voices: sound.voices, started: sound.context.started, ended: sound.context.ended } },
  hits(n, apart = 0) { const now = sound?.context.currentTime; for (let i = 0; i < n; i++) sound?.hit(now + i * apart) }, // apart: seconds
  // Step 6 as it is printed, without the click that would start a download.
  async file() {
${printed('const offline').replace(/.*link\.click\(\).*/, '')}
    return [...new Uint8Array(wav.slice(0, 4)), wav.byteLength]
  },
  sleep: () => sound.context.suspend(),
  peak() { const heard = new Float32Array(32768); sound.context.tap.getFloatTimeDomainData(heard); return heard.reduce((most, v) => Math.max(most, Math.abs(v)), 0) },
  async render(play, seconds = 0.5) {
    const offline = new OfflineAudioContext(1, 48000 * seconds, 48000)
    play(createSound(offline))
    return [...(await offline.startRendering()).getChannelData(0)]
  },
}
</script>`)

copyFileSync(new URL('../../plugins/engine-web/skills/web-audio/kit/wav.mjs', import.meta.url), join(folder, 'wav.mjs'))

const chromium = findBrowser()
const needsBrowser = { skip: !chromium && 'no Chromium or Chrome is installed', timeout: 120000 }
const ONE_HIT = 0.63 // the peak of one printed hit, measured

test('keys that are no gesture make no context, and what was struck meanwhile does not come out in a heap', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    for (const key of ['ShiftLeft', 'Escape']) {
      await page.press(key)
      assert.equal(await page.evaluate('game.state'), null, `${key} makes no context`)
      await page.evaluate('game.hits(5)')
    }
    await page.press('KeyD')
    await page.until("game.state?.context === 'running'")
    await sleep(300)
    assert.ok(await page.evaluate('game.peak()') <= ONE_HIT + 0.01, 'five waiting hits gave a peak of 3.2')
  })
})

test('the first key that counts strikes at once, once', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    await page.press('ShiftLeft')
    await page.press('Space')
    await page.until('game.state?.ended') // only a source that was played to its end says so
    assert.equal(await page.evaluate('game.state.started'), 1)
    assert.ok(await page.evaluate('game.peak()') <= ONE_HIT + 0.01, 'one hit, and no louder')
  })
})

test('a context that sleeps later, in a pause or a hidden tab, gives back one hit and not five', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    await page.press('KeyD')
    await page.until("game.state?.context === 'running'")
    await page.evaluate('game.sleep()')
    await page.evaluate('game.hits(5)')
    await page.press('KeyD')
    await page.until("game.state?.context === 'running'")
    await sleep(300)
    assert.ok(await page.evaluate('game.peak()') <= ONE_HIT + 0.01)
  })
})

test('five struck by one blow are one hit, also 2 ms apart, and one that comes 30 ms later is another', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    await page.press('KeyD')
    await page.until("game.state?.context === 'running'")
    for (const [n, apart, heard] of [[5, 0, 1], [5, 0.002, 1], [2, 0.03, 2]]) {
      const before = await page.evaluate('game.state.started')
      await page.evaluate(`game.hits(${n}, ${apart})`)
      assert.equal(await page.evaluate('game.state.started') - before, heard, `${n} hits, ${apart} s between them`)
      await page.until('game.state.voices === 0') // or the next blow falls into this one
    }
  })
})

test('no key wakes the sound in a pause or a hidden tab, and it comes back with the game', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    const state = () => page.evaluate('game.state?.context')
    await page.press('KeyD')
    await page.until("game.state?.context === 'running'")
    await page.press('KeyP')
    for (const key of ['ShiftLeft', 'KeyD']) { await page.press(key); assert.equal(await state(), 'suspended', `${key} in the pause`) }
    await page.press('KeyP')
    await page.until("game.state.context === 'running'")
    const hide = (hidden) => page.evaluate(`(() => { Object.defineProperty(document, 'hidden', { value: ${hidden}, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })()`)
    await hide(true)
    await page.until("game.state.context === 'suspended'")
    await hide(false)
    await page.until("game.state.context === 'running'")
    await page.press('KeyP')
    await hide(true)
    await hide(false)
    await sleep(100)
    assert.equal(await state(), 'suspended', 'a paused game stays silent when its tab comes back')
  })
})

test('a restart out of the pause does not leave the game silent for good', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    for (const key of ['KeyD', 'KeyP', 'KeyR', 'KeyD']) await page.press(key)
    await page.until("game.state.context === 'running'", 2000)
  })
})

test('P as the first key pauses a game that makes no sound', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    await page.press('KeyP')
    await sleep(100)
    assert.notEqual(await page.evaluate('game.state?.context'), 'running')
    await page.press('KeyP')
    await page.until("game.state?.context === 'running'")
  })
})

test('the file of step 6 is a WAV of one second', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    assert.deepEqual(await page.evaluate('game.file()'), [82, 73, 70, 70, 44 + 48000 * 4])
  })
})

test('a restart in the middle of a sound is silence 30 ms later, and the hit after it is heard', needsBrowser, async () => {
  await play({ folder }, async (page) => {
    await page.goto()
    const largest = (samples) => samples.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
    const stopped = await page.evaluate('game.render((sound) => { sound.hit(0); sound.stopAll(0.05) })')
    assert.ok(largest(stopped.slice(0, 2400)) > 0.5)
    assert.equal(largest(stopped.slice(0.08 * 48000)), 0)
    const again = await page.evaluate('game.render((sound) => { sound.hit(0); sound.stopAll(0); sound.hit(0) })')
    assert.ok(largest(again) > 0.5, 'a hit in the same moment as the restart')
  })
})
