#!/usr/bin/env node
// Makes a page on which a person compares two versions of a sound without being told which is the new one, and
// counts the answers afterwards. The order goes into a key file that nobody opens before the answers are in.
// It plays nothing: the listener presses the buttons. Skill: game-audio:ab-listening.
import { randomInt } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { match } from './audio-measure.mjs'

const TRIALS = 8
const VIDEO = { '.mp4': ['aac', '.mp4'], '.mov': ['aac', '.mp4'], '.webm': ['libopus', '.webm'] }

// What the listener reads. --words hands in the same keys in the listener's language.
export const WORDS = {
  lang: 'en',
  title: 'Which one stays?',
  intro: 'You hear the same moment of the game twice, with one sound changed. Set the volume once and leave it. Choose the one you would keep, also when you are not sure. The order changes from turn to turn.',
  first: 'Play the first',
  second: 'Play the second',
  hint: 'Listen to both to the end, then choose.',
  keepFirst: 'Keep the first',
  keepSecond: 'Keep the second',
  progress: '{n} of {all}',
  noticed: 'What did you notice? One sentence. "Nothing" is a fine answer.',
  done: 'Done. Send this line to Claude:',
  broken: 'This sound cannot be played here. Tell Claude.',
}

// Every pair comes up equally often, and in half of its turns the new version comes first.
export function order(pairs, trials = TRIALS, random = randomInt) {
  if (!Number.isInteger(trials) || trials < 6 || trials > 16 || trials % (2 * pairs)) throw Object.assign(new Error(`${trials} turns do not fit ${pairs} pair(s): take an even number from 6 to 16 in which every pair comes up equally often both ways round`), { exitCode: 2 })
  const turns = Array.from({ length: trials }, (_, i) => ({ pair: Math.floor(i / 2) % pairs, newFirst: i % 2 === 0 }))
  for (let i = turns.length - 1; i > 0; i--) { const j = random(i + 1); [turns[i], turns[j]] = [turns[j], turns[i]] }
  return turns
}

// How often guessing alone picks the new version `chosen` times or more.
export function byChance(chosen, trials) {
  let ways = 1
  let sum = 0
  for (let k = trials; k >= chosen; k--) { sum += ways; ways = (ways * k) / (trials - k + 1) }
  return sum / 2 ** trials
}

// answers: the line the page ends with. In it stands one digit for each turn, 1 or 2: the version the listener would keep.
export function score(turns, answers) {
  const digits = answers.split(/\s+/).find((word) => /^[12]+$/.test(word) && word.length === turns.length)
  if (!digits) throw new Error(`expected ${turns.length} digits, each 1 or 2, got "${answers}"`)
  const chosen = turns.filter(({ newFirst }, i) => (digits[i] === '1') === newFirst).length
  const verdict = byChance(chosen, turns.length) <= 0.05 ? 'keep' : byChance(turns.length - chosen, turns.length) <= 0.05 ? 'revert' : 'undecided'
  return { chosen, trials: turns.length, verdict }
}

export function page(turns, words = {}, name = '') {
  const w = { ...WORDS, ...words }
  const text = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  const data = JSON.stringify({ turns, name, progress: w.progress, broken: w.broken }).replaceAll('<', '\\u003c')
  return `<!doctype html>
<html lang="${text(w.lang)}"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${text(w.title)}</title>
<style>
:root { color-scheme: light dark; font: 1.125rem/1.5 system-ui, sans-serif }
body { max-width: 34rem; margin: 2rem auto; padding: 0 1rem }
button, input { font: inherit; padding: .6rem 1rem; margin: .25rem .25rem .25rem 0 }
input { box-sizing: border-box; width: 100% }
video { display: block; width: 100%; margin: .5rem 0 }
output { display: block; padding: .6rem 1rem; border: 1px solid; user-select: all; overflow-wrap: anywhere }
[aria-pressed=true] { outline: 3px solid Highlight }
</style>
<h1>${text(w.title)}</h1>
<main id="turn">
  <p>${text(w.intro)}</p>
  <p id="progress" aria-live="polite"></p>
  <div id="stage"></div>
  <p><button id="play1">${text(w.first)}</button><button id="play2">${text(w.second)}</button></p>
  <p><button id="keep1" disabled>${text(w.keepFirst)}</button><button id="keep2" disabled>${text(w.keepSecond)}</button></p>
  <p id="hint">${text(w.hint)}</p>
</main>
<section id="end" hidden>
  <p><label for="noticed">${text(w.noticed)}</label><input id="noticed"></p>
  <p>${text(w.done)}</p>
  <output id="answers"></output>
</section>
<script>
const { turns, name, progress, broken } = ${data}
const $ = (id) => document.getElementById(id)
let turn = 0
let answers = ''
let players = []
let heard = new Set()
function show() {
  $('progress').textContent = progress.replace('{n}', turn + 1).replace('{all}', turns.length)
  heard = new Set()
  players = turns[turn].map((file) => Object.assign(document.createElement(/\\.(mp4|webm)$/.test(file) ? 'video' : 'audio'), { src: file, preload: 'auto', playsInline: true }))
  players.forEach((one, i) => {
    const pressed = (on) => $('play' + (i + 1)).setAttribute('aria-pressed', on)
    pressed(false)
    one.onplaying = () => pressed(true)
    one.onpause = () => pressed(false)
    one.onerror = () => { $('hint').textContent = broken }
    one.onended = () => { pressed(false); heard.add(i); open() }
  })
  open()
}
function open() { $('keep1').disabled = $('keep2').disabled = !($('hint').hidden = heard.size === 2) }
function play(i) {
  for (const one of players) one.pause()
  players[i].currentTime = 0
  $('stage').replaceChildren(...(players[i].tagName === 'VIDEO' ? [players[i]] : []))
  players[i].play()
}
function keep(i) {
  for (const one of players) one.pause()
  answers += i + 1
  if (++turn < turns.length) { show(); $('play1').focus(); return }
  $('turn').hidden = true
  $('end').hidden = false
  $('noticed').focus()
  report()
}
const report = () => { $('answers').textContent = [name, answers, $('noticed').value].filter(Boolean).join(' ') }
for (const i of [0, 1]) {
  $('play' + (i + 1)).onclick = () => play(i)
  $('keep' + (i + 1)).onclick = () => keep(i)
}
$('noticed').oninput = report
show()
</script>
</html>
`
}

function ffmpeg(args) {
  const { error, status, stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-n', ...args])
  if (error?.code === 'ENOENT') throw new Error('ffmpeg was not found on PATH')
  if (status !== 0) throw new Error(`ffmpeg failed: ${stderr.toString().trim().split('\n')[0]}`)
}

// pairs: [[the sound as it is, the new one], ...]. Copies are written at equal loudness; the originals stay as they are.
export function make(out, pairs, { trials = TRIALS, words = {} } = {}) {
  const turns = order(pairs.length, trials)
  const folder = resolve(out)
  const key = `${folder}.key.json`
  for (const path of [folder, key]) if (existsSync(path)) throw new Error(`${path} is there already: a comparison is made once, take another name`)
  const gains = pairs.map(([now, next]) => match(now, next).gainDbForB)
  const copies = pairs.flatMap((pair, p) => pair.map((file, isNew) => {
    const [codec, ext] = VIDEO[extname(file).toLowerCase()] ?? [null, '.wav']
    // The louder of the two is turned down, so that nothing clips. The name says nothing about which one it is.
    return { file, codec, gain: Math.min(0, isNew ? gains[p] : -gains[p]), name: `${randomInt(16 ** 6, 16 ** 7).toString(16)}${ext}` }
  }))
  mkdirSync(folder, { recursive: true })
  try {
    for (const { file, codec, gain, name } of [...copies].sort((a, b) => (a.name < b.name ? -1 : 1))) { // so that no time stamp tells the order
      // At FFmpeg's own bit rate AAC takes up to 2 dB from a noisy sound.
      const coded = codec ? ['-c:v', 'copy', '-c:a', codec, '-b:a', '256k'] : ['-vn', '-c:a', 'pcm_s16le']
      ffmpeg(['-i', file, '-map_metadata', '-1', '-af', `volume=${gain.toFixed(2)}dB`, ...coded, join(folder, name)])
    }
  } catch (e) { rmSync(folder, { recursive: true, force: true }); throw e }
  const [now, next] = [0, 1].map((which) => (pair) => copies[2 * pair + which].name)
  const played = turns.map(({ pair, newFirst }) => (newFirst ? [next(pair), now(pair)] : [now(pair), next(pair)]))
  writeFileSync(join(folder, 'index.html'), page(played, words, basename(folder)))
  writeFileSync(key, JSON.stringify({ pairs, gainDbForNew: gains, turns }, null, 2))
  return { page: join(folder, 'index.html'), key, trials: turns.length }
}

const USAGE = `Usage:
  blind-listen.mjs make  <folder> --pair <now> <new> [--pair <now> <new>] [--trials ${TRIALS}] [--words words.json]
  blind-listen.mjs score <folder>.key.json <digits>`

const json = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { throw new Error(`${file} is missing or no valid JSON`) } }

function main([command, target, ...rest]) {
  const usage = () => { throw Object.assign(new Error(USAGE), { exitCode: 2 }) }
  if (command === 'score' && target && rest.length) {
    const { turns } = json(target)
    if (!Array.isArray(turns)) throw new Error(`${target} is no key file of this script`)
    const { chosen, trials, verdict } = score(turns, rest.join(' '))
    const [side, chance] = chosen * 2 >= trials ? ['more', byChance(chosen, trials)] : ['fewer', byChance(trials - chosen, trials)]
    console.log(`The new version was kept ${chosen} of ${trials} times. Guessing gets ${chosen} or ${side} in ${(chance * 100).toFixed(1)} percent of cases.`)
    console.log({
      keep: 'keep: this listener prefers the new version.',
      revert: 'revert: this listener prefers the version that was there.',
      undecided: 'undecided: no preference was shown. That is common for a small difference and no proof that there is none. The version that was there stays, or the difference is made larger.',
    }[verdict])
    return console.log('It is the taste of one person, not of the players.')
  }
  if (command !== 'make' || !target || target.startsWith('--')) usage()
  const pairs = []
  const options = {}
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--pair' && rest[i + 2] && !rest[i + 2].startsWith('--')) pairs.push([rest[++i], rest[++i]])
    else if (rest[i] === '--trials' && rest[i + 1]) options.trials = Number(rest[++i])
    else if (rest[i] === '--words' && rest[i + 1]) options.words = json(rest[++i])
    else usage()
  }
  if (!pairs.length) usage()
  const made = make(target, pairs, options)
  console.log(`${made.page}\n${made.trials} turns, about ${Math.ceil(made.trials / 4)} minutes. The order is in ${made.key}: nobody opens it before the answers are in, Claude included.`)
}

const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = e.exitCode ?? 1 }
}
