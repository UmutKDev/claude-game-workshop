// Record mode (?record=<set>&post=<origin>): a plain async loop that does not depend on
// requestAnimationFrame. It advances one tick of 1/60 s, draws, sends the frame to
// tools/capture-server.mjs as a PNG and waits for the answer before the next tick.
// A frame is addressed by step: before ?fromStep= the loop advances without drawing or sending.

export const RECORD_TICK = 1 / 60 // a tick of a recording is always this long, whatever the display does
const MAX_FRAMES = 10000 // the capture server numbers frames 0 to 9999

// The loop alone, apart from the canvas and the network, so node can test what it asks for.
// advance(seconds): one tick of the run and the stages. step(): the run's step number. ended():
// the run is over. capture(index): draws the current state, sends it as frame `index`, waits.
// The first frame shows the first tick in which `fromStep` has run; each later frame is `every`
// ticks on. With frames null the last frame is the first one that shows the ended run.
export async function recordLoop({ fromStep, frames, every }, { advance, step, ended, capture }) {
  while (step() < fromStep && !ended()) advance(RECORD_TICK)
  for (let sent = 0; ;) {
    await capture(sent++)
    if (sent === (frames ?? MAX_FRAMES) || (frames === null && ended())) return sent
    for (let i = 0; i < every; i++) advance(RECORD_TICK)
  }
}

// The label of ?caption=, drawn into the frame by the game: light text on a dark plate, top left.
function drawCaption(pen, text, height) {
  const size = Math.round(height * 0.04)
  pen.font = `${size}px system-ui, sans-serif`
  pen.textBaseline = 'middle'
  const pad = Math.round(size * 0.5)
  pen.fillStyle = 'rgba(20, 18, 28, 0.75)'
  pen.fillRect(pad, pad, Math.ceil(pen.measureText(text).width) + pad * 2, size + pad * 2)
  pen.fillStyle = '#f4efe6'
  pen.fillText(text, pad * 2, pad * 2 + size / 2)
}

// options: the checked options. canvas: the WebGL canvas. draw(): draws the current state now.
// Resolves with the number of frames sent, after the server has taken `done`.
// With ?mask=1 each frame is followed by its mask, sent as the set "<set>-mask" (src/mask.js).
export async function record(options, { canvas, advance, draw, drawMask, step, ended }) {
  const { set, post } = options.record
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  const pen = copy.getContext('2d')
  const send = async (path, body) => {
    const answer = await fetch(`${post}/${path}`, { method: 'POST', body })
    if (!answer.ok) throw new Error(`the capture server answered ${answer.status} to ${path}: ${(await answer.text()).trim()}`)
  }
  const sent = await recordLoop(options, {
    advance, step, ended,
    async capture(index) {
      draw()
      pen.drawImage(canvas, 0, 0) // in the same task as the draw, so the canvas still holds the frame
      if (options.caption) drawCaption(pen, options.caption, copy.height)
      await send(`frame/${set}/${index}`, await new Promise((done) => copy.toBlob(done, 'image/png')))
      if (!options.mask) return
      drawMask()
      pen.drawImage(canvas, 0, 0)
      await send(`frame/${set}-mask/${index}`, await new Promise((done) => copy.toBlob(done, 'image/png')))
    },
  })
  await send(`done/${set}`)
  document.title = `recorded ${set} ${sent}`
  return sent
}
