// The plates of design/ux.md: start, fail and win text over the canvas, the stage label and the
// options line. DOM text, no three.js. It reads events and is told the stage and the sound switch;
// it changes nothing in the game. A recorded frame is the canvas alone, so it carries none of this.

const START = ['Duskway', 'Space or J: swing the staff', 'Arrows or A and D: steer', 'Enter or R: start']
const AGAIN = 'Enter or R: run again'
// The causes of run-failed.
const FAILED = {
  husk: 'A husk reached you',
  keeper: 'The keeper reached you',
  block: 'You ran into a stone block',
  edge: 'You left the road',
}
const WON = 'The keeper fell. You are through the gate.'

// plate and label are the two elements of index.html. demo: the run starts on load, so no start plate.
export function createHud({ plate, label, demo }) {
  let status = { stage: '', sound: true }
  const optionsLine = () => `1 to 6: stage (${status.stage}) · M: sound ${status.sound ? 'on' : 'off'}`
  let lines = null // what the plate shows, or null during a run
  const draw = () => {
    label.textContent = status.stage
    plate.hidden = !lines
    plate.replaceChildren(...(lines ? [...lines, optionsLine()] : []).map((text, i) => {
      const line = document.createElement(i === 0 ? 'strong' : 'span')
      line.textContent = text
      return line
    }))
  }
  const show = (text) => { lines = text; draw() }
  show(demo ? null : START)

  return {
    // The stage label and the options line follow a stage switch and the M key; no plate opens for them.
    setStatus(next) { status = { ...status, ...next }; draw() },
    on(event) {
      if (event.name === 'run-started') show(null)
      if (event.name === 'run-failed') show([FAILED[event.cause], AGAIN])
      if (event.name === 'run-won') show([WON, AGAIN])
    },
  }
}
