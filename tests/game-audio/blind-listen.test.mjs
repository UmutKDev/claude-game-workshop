// blind-listen.mjs: the order, the count, and the page in a muted browser. Nobody hears anything here.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { byChance, make, order, page, score } from '../../plugins/game-audio/scripts/blind-listen.mjs'
import { match } from '../../plugins/game-audio/scripts/audio-measure.mjs'
import { findBrowser, play } from '../../plugins/engine-web/skills/web-real-input-playtest/kit/browser.mjs'

const dir = realpathSync(mkdtempSync(join(tmpdir(), 'blind-listen-')))
after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }))
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0
const cli = fileURLToPath(new URL('../../plugins/game-audio/scripts/blind-listen.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })

test('the new version comes first in half of the turns, for every pair', () => {
  for (const [pairs, trials] of [[1, 8], [2, 8], [4, 16], [3, 6]]) {
    const turns = order(pairs, trials)
    assert.equal(turns.length, trials)
    for (let p = 0; p < pairs; p++) {
      const own = turns.filter(({ pair }) => pair === p)
      assert.equal(own.length, trials / pairs)
      assert.equal(own.filter(({ newFirst }) => newFirst).length, own.length / 2)
    }
  }
  assert.ok(new Set(Array.from({ length: 30 }, () => order(1).map(({ newFirst }) => Number(newFirst)).join(''))).size > 10, 'the order changes')
  for (const [pairs, trials] of [[1, 7], [1, 4], [3, 8], [1, 18], [1, NaN]]) assert.throws(() => order(pairs, trials), /do not fit/)
})

test('the count: 7 of 8 decides, 6 of 8 does not, and the order is taken out of the answers', () => {
  assert.equal(byChance(7, 8), 9 / 256)
  assert.equal(byChance(8, 8), 1 / 256)
  assert.equal(byChance(0, 8), 1)
  const turns = [true, false, true, false, true, false, true, false].map((newFirst) => ({ pair: 0, newFirst }))
  assert.deepEqual(score(turns, '1-lost 12121212 brighter, 2 or 3 times'), { chosen: 8, trials: 8, verdict: 'keep' })
  assert.equal(score(turns, '12121211').verdict, 'keep')
  assert.equal(score(turns, '12121111').verdict, 'undecided')
  assert.equal(score(turns, '21212121').verdict, 'revert')
  assert.equal(score(turns, '11111111').chosen, 4, 'always the first is no preference')
  for (const answers of ['1212121', '12121213', '']) assert.throws(() => score(turns, answers), /expected 8 digits/)
})

test('words in the listener\'s language are shown as text', () => {
  const html = page([['a.wav', 'b.wav']], { lang: 'de', title: 'Welche bleibt? <b>&</b>' })
  assert.match(html, /<html lang="de">/)
  assert.match(html, /Welche bleibt\? &#60;b&#62;&#38;&#60;\/b&#62;/)
  assert.match(html, /Keep the first/, 'what was not handed in stays English')
})

test('wrong usage exits with 2', () => {
  for (const [name, body] of [['broken.json', '{'], ['other.json', '{}']]) {
    writeFileSync(join(dir, name), body)
    const r = run('score', join(dir, name), '12121212')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /^\S+ is (missing or no valid JSON|no key file of this script)\n$/)
  }
  for (const args of [[], ['make', 'x'], ['make', 'x', '--pair', 'a.wav'], ['make', 'x', '--pair', 'a', 'b', '--trails', '8'], ['score', 'x.key.json']]) assert.equal(run(...args).status, 2, args.join(' '))
})

// Two sounds 6 dB apart, so that only a matched pair passes.
const tone = (name, volume, seconds = 1) => { const file = join(dir, name); assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=frequency=500:duration=${seconds}`, '-af', `volume=${volume}`, file]).status, 0); return file }

test('the page is made from copies at equal loudness, and gives nothing away', { skip: !hasFfmpeg && 'ffmpeg is not installed' }, () => {
  const [now, next] = [tone('husk-now.wav', 1), tone('husk-new.wav', 2)]
  const made = make(join(dir, 'listen'), [[now, next]])
  const files = readdirSync(join(dir, 'listen')).filter((name) => name.endsWith('.wav'))
  assert.equal(files.length, 2)
  assert.ok(Math.abs(match(...files.map((name) => join(dir, 'listen', name))).gainDbForB) < 0.05)
  const html = readFileSync(made.page, 'utf8')
  assert.doesNotMatch(html, /husk|newFirst|key\.json/)
  const printed = run('make', join(dir, 'again'), '--pair', now, next)
  assert.equal(printed.status, 0, printed.stderr)
  assert.doesNotMatch(printed.stdout, /true|false|first/i, 'nor does what the script prints')
  assert.match(run('make', join(dir, 'again'), '--pair', now, next).stderr, /is there already/)
  writeFileSync(join(dir, 'no-sound.mp4'), '')
  assert.equal(run('make', join(dir, 'failed'), '--pair', now, join(dir, 'no-sound.mp4')).status, 1)
  assert.ok(!existsSync(join(dir, 'failed')), 'a failed try leaves no folder in the way of the next')
})

test('recordings with a picture stay at equal loudness after coding', { skip: !hasFfmpeg && 'ffmpeg is not installed' }, () => {
  const clip = (name, sound) => { const file = join(dir, name); assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=64x64:d=4:r=10', '-f', 'lavfi', '-i', sound, '-ac', '2', '-c:v', 'mpeg4', '-c:a', 'aac', '-b:a', '256k', '-shortest', file]).status, 0); return file }
  make(join(dir, 'video'), [[clip('dull.mp4', 'sine=frequency=200:duration=4'), clip('bright.mp4', 'anoisesrc=d=4:c=white:a=0.3:seed=3')]])
  const files = readdirSync(join(dir, 'video')).filter((name) => name.endsWith('.mp4'))
  assert.equal(files.length, 2)
  assert.ok(Math.abs(match(...files.map((name) => join(dir, 'video', name))).gainDbForB) < 0.2)
})

const chromium = findBrowser()
test('a listener can go through the page with the buttons, and the line at the end can be counted', { skip: (!hasFfmpeg && 'ffmpeg is not installed') || (!chromium && 'no Chromium or Chrome is installed'), timeout: 120000 }, async () => {
  const folder = join(dir, 'played')
  writeFileSync(join(dir, 'words.json'), JSON.stringify({ progress: 'Turn {n}/{all}' }))
  assert.equal(run('make', folder, '--pair', tone('a.wav', 1, 0.5), tone('b.wav', 1.5, 0.5), '--words', join(dir, 'words.json')).status, 0)
  const { turns } = JSON.parse(readFileSync(`${folder}.key.json`, 'utf8'))
  await play({ folder }, async (at) => {
    await at.goto()
    for (const [i, { newFirst }] of turns.entries()) {
      assert.equal(await at.evaluate("document.getElementById('progress').textContent"), `Turn ${i + 1}/8`)
      assert.equal(await at.evaluate("document.getElementById('keep1').disabled"), true, 'no choice before both were played')
      if (i === 0) { // one at a time, and one that was broken off was not heard
        await at.click('#play1', 10)
        await at.click('#play2', 10)
        assert.equal(await at.evaluate('players[0].paused'), true)
        await at.until('heard.has(1)')
        assert.equal(await at.evaluate("document.getElementById('keep1').disabled"), true)
      }
      for (const n of [0, 1]) { await at.click(`#play${n + 1}`); await at.until(`heard.has(${n})`) }
      await at.click(newFirst ? '#keep1' : '#keep2') // this listener always keeps the new one
    }
    await at.evaluate("(() => { const field = document.getElementById('noticed'); field.value = 'brighter'; field.dispatchEvent(new Event('input')) })()")
    const line = await at.evaluate("document.getElementById('answers').textContent")
    assert.match(line, /^played [12]{8} brighter$/, 'it says which page it belongs to')
    const counted = run('score', `${folder}.key.json`, line)
    assert.match(counted.stdout, /kept 8 of 8 times.*0\.4 percent/)
    assert.match(counted.stdout, /keep: this listener/)
    const against = run('score', `${folder}.key.json`, line.replace(/[12]{8}/, (digits) => [...digits].map((d) => 3 - d).join('')))
    assert.match(against.stdout, /kept 0 of 8 times\. Guessing gets 0 or fewer in 0\.4 percent.*\nrevert:/)
    assert.deepEqual(at.log.filter(({ type }) => type === 'error'), [])
  })
  assert.ok(existsSync(folder))
})
