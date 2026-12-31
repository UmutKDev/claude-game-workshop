// The page's query string, read by one pure function into one checked options object, so node can
// test it. index.html lists what each option is for.
export const STAGES = 8
// The frame of a recording when the address names no size: the owner's measuring frame.
export const RECORD_SIZE = Object.freeze({ width: 1280, height: 720 })
const MAX_FRAMES = 10000 // the capture server numbers frames 0 to 9999
const MAX_CAPTION = 60
const SET = /^[a-z0-9-]{1,35}$/ // a set name as tools/capture-server.mjs takes it, with room for "-mask"
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'] // the only pages that server takes frames from

// Frames go to this machine only: anything else in ?post= is refused here, before a frame is sent.
function localOrigin(text) {
  let url
  try { url = new URL(text) } catch { return null }
  return ['http:', 'https:'].includes(url.protocol) && LOCAL_HOSTS.includes(url.hostname) ? url.origin : null
}

// reducedMotion is the browser's prefers-reduced-motion setting, handed in by main.js.
// A value an option does not take changes nothing; it is named in `problems` for the console.
export function readOptions(search = '', { reducedMotion = false } = {}) {
  const params = new URLSearchParams(search)
  const problems = []
  const refuse = (name, expects) => { problems.push(`?${name}=${params.get(name)} is ignored: it takes ${expects}`) }
  const whole = (name, fallback, min, max) => {
    const text = params.get(name)
    if (text === null) return fallback
    if (/^\d+$/.test(text) && Number(text) >= min && Number(text) <= max) return Number(text)
    refuse(name, `a whole number from ${min} to ${max}`)
    return fallback
  }

  // shortcut: no upper limit, and a browser gives a smaller canvas than asked when the size is beyond what the GPU allows; add a limit if a saved frame ever comes out smaller than the capture size.
  const size = /^([1-9]\d*)x([1-9]\d*)$/.exec(params.get('capture') ?? '')
  if (params.has('capture') && !size) refuse('capture', '<width>x<height>')

  let record = null
  if (params.has('record') || params.has('post')) {
    const set = params.get('record') ?? ''
    const post = localOrigin(params.get('post') ?? '')
    if (SET.test(set) && post) record = { set, post }
    else refuse('record', 'a set name of 1 to 35 of a-z, 0-9 and "-", with &post=<the capture server on localhost, 127.0.0.1 or [::1]>')
  }

  const selftest = params.get('selftest') === '1'
  const shake = params.get('shake')
  return {
    stage: whole('stage', STAGES, 1, STAGES),
    off: (params.get('off') ?? '').split(',').map((id) => id.trim()).filter(Boolean),
    // A recording and the self-test play the demo list, and their run starts on load.
    demo: params.get('demo') === '1' || selftest || Boolean(record),
    selftest,
    // The address wins, then the browser's setting. A recording reads the address only, so one set records the same on every machine.
    shakeAsked: ['0', '1'].includes(shake), // in the address: it wins over what the player has set
    shake: shake === '0' ? false : shake === '1' || Boolean(record) || !reducedMotion,
    calm: reducedMotion && !record, // no decorative camera move: the title, the way into a run and the win stand still
    sound: params.get('sound') !== '0',
    // Plain flags for the stage that owns the layer: stage 1 reads neither.
    shadows: params.get('shadows') !== '0',
    instancing: params.get('instancing') !== '0',
    capture: size ? { width: Number(size[1]), height: Number(size[2]) } : record ? { ...RECORD_SIZE } : null,
    record,
    mask: params.get('mask') === '1',
    caption: (params.get('caption') ?? '').slice(0, MAX_CAPTION),
    fromStep: whole('fromStep', 0, 0, 999999),
    frames: whole('frames', null, 1, MAX_FRAMES),
    every: whole('every', 1, 1, 600),
    problems,
  }
}
