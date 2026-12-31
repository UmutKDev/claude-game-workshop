// What a run shows over the canvas, and what the plate at either end says. DOM text, no three.js. It
// reads the events and the state and changes nothing in the game. A recorded frame is the canvas
// alone, so it carries none of this. Which screen is on is the business of src/menu.js; index.html
// holds every element and says how each looks and fades.
import { regionAt } from './route.js'
import { HEARTS } from './state.js'

// The causes of run-failed: what happened, and what to do about it the next time.
const FAILED = {
  husk: ['A husk reached you', 'It leaps when it is close. Strike as it leaves the ground, or step aside: it cannot turn in the air.'],
  stalker: ['A stalker ran you down', 'It jumps away from an early swing. Let it come close, then strike.'],
  archer: ['You ran into an archer', 'It stands still while it aims. Strike it as you pass.'],
  bolt: ['An archer hit you', 'The bright line on the road is where the bolt will fly. Step off it, or strike the bolt away.'],
  keeper: ['The keeper struck you down', 'It moves aside after each hit, and later it raises a shield. Follow it, and wait for the shield to come down.'],
  block: ['You ran into what lay on the road', 'Something lies behind most of the fights. Look past the dead as you strike.'],
  edge: ['You left the road', 'Let go of the key a little before you are there.'],
}
const SCREENS = { 'run-started': 'run', 'run-failed': 'lost', 'run-won': 'won' }
const HINT_AFTER = 75 // steps: the title has faded and the road is in view
const BLOCK_SEEN = 40 // metres: how far ahead of a block the steer hint comes up

export const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${(Math.floor(seconds * 10) / 10 % 60).toFixed(1).padStart(4, '0')}`

// What one walk of the road adds up to, over every try it took: a walk begins at the first region
// and goes on through its retries until the gate is passed or the player starts again from the first.
export function createTally() {
  const fresh = () => ({ tries: 0, seconds: 0, last: 0, from: 0, felled: new Map() })
  let walk = fresh()
  return {
    get tries() { return walk.tries },
    get seconds() { return walk.seconds + walk.last }, // of the tries before, and of this one up to its last event
    get from() { return walk.from }, // where a retry starts: the last checkpoint passed
    felled: (kind) => [...walk.felled.values()].filter((one) => one.kind === kind).length,
    on(event) {
      if (event.name === 'run-started') {
        if (event.fresh) walk = fresh()
        walk.tries++
        walk.seconds += walk.last
        // What was felled beyond the checkpoint stands on the road again.
        for (const [id, one] of walk.felled) if (one.distance >= event.from) walk.felled.delete(id)
      }
      if (event.name === 'checkpoint') walk.from = event.distance
      if (event.name === 'hit' && event.felled) walk.felled.set(event.targetId, { kind: event.targetKind, distance: event.point.distance })
      walk.last = event.time
    },
  }
}

// Which hint shows now, or null: how to swing and steer in the first region, then what a bolt and a
// raised shield ask for. used: { swing, steer, bolt, guard }, what the player has done once.
export function hintFor(state, route, used) {
  const { distance } = state.runner
  if (state.phase !== 'running') return null
  const near = (enemy) => enemy.distance - distance < 40
  if (!used.guard && state.enemies.some((enemy) => enemy.mode === 'guard')) return 'guard'
  if (!used.bolt && state.enemies.some((enemy) => enemy.mode === 'aim' && near(enemy))) return 'bolt'
  if (state.from > 0 || distance >= route.checkpoints[1]) return null
  if (!used.swing) return state.step > HINT_AFTER ? 'swing' : null
  if (!used.steer && route.blocks.some((block) => block.distance > distance && block.distance - distance < BLOCK_SEEN)) return 'steer'
  return null
}

// plate and label are the two elements of index.html main.js hands in; the rest are found beside
// them. screen(name): told when the phase changes, 'run', 'lost' or 'won'.
export function createHud({ plate, label, screen = () => {} }) {
  const root = plate.parentElement
  const find = (name) => root.querySelector(`[data-hud="${name}"]`)
  const [head, line, stats, again, road, fill, marks, boss, bossLeft, banner, hint, hearts, heartsLeft, blow, toast, words] = ['head', 'line', 'stats', 'again', 'road', 'fill', 'marks', 'boss', 'boss-left', 'banner', 'hint', 'hearts', 'hearts-left', 'blow', 'toast', 'words'].map(find)
  const make = (tag, className, ...children) => {
    const made = document.createElement(tag)
    made.className = className
    made.append(...children)
    return made
  }
  const tally = createTally()
  const used = { swing: false, steer: false, bolt: false, guard: false }
  let bolts = 0 // seen on the way
  let stop = null // the stop to announce: { at, back }, back when it was reached on the way
  let ended = null // the event that ended the run, until the next update has written the screen for it
  let shown = {} // what the elements say now, so that a tick writes only what has changed
  const changed = (key, value) => shown[key] !== value && ((shown[key] = value), true)

  // A new element each time, so that its fade starts again.
  const announce = (title, below) => banner.replaceChildren(make('div', 'fade', make('strong', '', title), ...(below ? [make('span', '', below)] : [])))

  const stopAt = (route, distance) => route.stops.findLast((stop) => distance >= stop.at)
  const row = (name, value) => [make('dt', '', name), make('dd', '', value)]
  function writeEnd(event, { route }) {
    const won = event.name === 'run-won'
    const from = tally.from
    const [what, advice] = won ? ['The gate is open', 'The keeper has fallen, and the road is quiet behind you.'] : FAILED[event.cause]
    head.textContent = what
    line.textContent = advice
    const all = (kind) => `${tally.felled(kind)} of ${route.enemies.filter((enemy) => enemy.kind === kind).length}`
    stats.replaceChildren(...(won ? [...row('Time', formatTime(tally.seconds)), ...row('Husks felled', all('husk')), ...row('Stalkers felled', all('stalker')), ...row('Archers felled', all('archer')), ...row('Tries', String(tally.tries))] : [...row('Reached', `${Math.floor(event.distance)} m of ${route.length} m, ${regionAt(event.distance).title}`)]))
    again.textContent = won ? 'Run again' : from ? `Go on from ${stopAt(route, from).title}` : 'Try again'
    plate.dataset.checkpoint = String(!won && from > 0) // the way back to the start is offered only when it is another way
  }

  return {
    // In a corner, for a reader of the repository: the stage, while the game does not show all of
    // it, and a word when something did not load.
    setStatus({ stage, whole, note = '' }) {
      label.replaceChildren(...(whole ? [] : [make('span', '', `Stage ${stage}`)]), ...(note ? [make('strong', '', note)] : []))
      label.hidden = whole && !note
    },
    // A word that fades by itself: the sound or the stage has been switched by a key.
    say(text) { toast.replaceChildren(make('div', 'fade', text)) },
    on(event) {
      tally.on(event)
      if (SCREENS[event.name]) screen(SCREENS[event.name])
      if (event.name === 'run-started') { stop = { at: event.from, back: false }; blow.replaceChildren() }
      if (event.name === 'checkpoint') stop = { at: event.distance, back: true }
      if (event.name === 'hurt' || event.name === 'run-failed') blow.replaceChildren(make('div', 'fade'))
      if (event.name === 'bolt-struck' || (event.name === 'bolt-loosed' && ++bolts > 2)) used.bolt = true
      if (event.name === 'hit' && event.targetKind === 'keeper' && event.hpLeft < 2) used.guard = true
      if (event.name === 'run-failed' || event.name === 'run-won') ended = event
    },
    // Called once a tick, after the events of its steps.
    update(ctx) {
      const { state, route, moment } = ctx
      // What is said in a scene. It fades out with the words still in it.
      const told = moment?.phase === 'scene'
      const line = told ? moment.scene.line(moment.seconds) : ''
      if (changed('line', line)) {
        words.classList.toggle('on', Boolean(line))
        if (line) words.textContent = line
      }
      if (changed('told', told) && !told) words.textContent = '' // or a screen reader finds it at the start of the next one
      if (ended) { writeEnd(ended, ctx); ended = null }
      if (stop) { announce(stopAt(route, stop.at).title, stop.back ? 'Checkpoint reached. Hearts restored.' : ''); stop = null }
      if (changed('marks', route)) marks.replaceChildren(...route.checkpoints.slice(1).map((at) => { const mark = make('i', ''); mark.style.left = `${(at / route.length) * 100}%`; return mark }))
      const part = Math.min(1, state.runner.distance / route.length)
      if (changed('part', part)) fill.style.transform = `scaleX(${part})`
      if (changed('percent', Math.floor(part * 100))) road.setAttribute('aria-valuenow', String(shown.percent))

      const { hearts: left } = state.runner
      if (changed('hearts', left)) {
        hearts.dataset.left = String(left)
        heartsLeft.textContent = `${left} of ${HEARTS} hearts left`
      }

      const keeper = state.enemies.find((enemy) => enemy.kind === 'keeper')
      const awake = Boolean(keeper?.wokeAt && keeper.hp)
      const woken = changed('awake', awake)
      if (woken) boss.classList.toggle('on', awake)
      if (keeper && changed('hp', keeper.hp)) boss.dataset.left = String(keeper.hp)
      // Written only while the bar shows, so that a screen reader speaks when the keeper wakes and not before.
      if (changed('left', awake ? `${keeper.hp} of 4 hits left` : '')) bossLeft.textContent = shown.left

      used.swing ||= state.swings > 0
      used.steer ||= state.runner.steered !== 0
      if (changed('hint', hintFor(state, route, used))) for (const one of hint.children) one.classList.toggle('on', one.dataset.hint === shown.hint)
    },
  }
}
