// Fast regression check with SYNTHETIC input, behind ?selftest=1. It plays the demo list on the
// run it is given, in fixed ticks of 1/60 s, and holds the counted events against the expected
// ones. No key event and no finger is involved, so input.js is never exercised: a pass here does
// not count as a playtest.
// In the page the run is the page's own, with every stage that is switched on subscribed, so the
// digest of ?selftest=1&stage=1 and of ?selftest=1&stage=6 can be compared: a stage changes no rule.
import { STEP } from './state.js'
import { EVENT_NAMES, countEvents, digest, playList } from './demo.js'

const TICK_LIMIT = 20000 // a freeze adds ticks, never steps; this is far above both
const SYNTHETIC = 'scripted input: a regression check, not a playtest'

// run: a run whose beforeStep already plays the demo list. advance: one tick of the page (the run,
// then the stages), or of the run alone. fresh: makes the run record a restart must give back.
export function runSelftest({ run, expected, fresh, advance = (seconds) => run.tick(seconds) }) {
  run.restart('selftest', { fresh: true })
  let ticks = 0
  do { advance(STEP); ticks++ } while (run.record.state.phase === 'running' && ticks < TICK_LIMIT)
  const events = run.log.events.filter((e) => e.run === run.runNumber)
  const counts = countEvents(events)
  const hits = events.filter((e) => e.name === 'hit')
  const steps = run.record.state.step
  run.restart('selftest', { fresh: true })
  advance(0)
  const checks = [
    { name: 'the counted events equal the expected ones', ok: EVENT_NAMES.every((name) => counts[name] === expected[name]) },
    { name: 'run-won is the last event', ok: events.at(-1)?.name === 'run-won' },
    { name: 'one swing, one hit: every hit has a swing of its own', ok: new Set(hits.map((e) => e.swingId)).size === hits.length },
    { name: 'a restart gives back a fresh run record', ok: JSON.stringify(run.record) === JSON.stringify(fresh()) },
  ]
  return { ok: checks.every((c) => c.ok), synthetic: SYNTHETIC, counts, expected, digest: digest(events), steps, ticks, checks }
}

// The stage parity check, behind window.__duskway.eventsDigest(): plays the demo list once at each
// stage of `stages` and returns the digest of each event list by step. A stage changes no rule, so
// `same` must be true; a stage whose digest differs raises other events, or raises them at other
// steps. Synthetic, as the self-test is. setStage(n) switches the stages; run, advance and fresh as
// above. Afterwards the run plays what it played before, and a fresh run is left started.
export function stageDigests({ run, list, expected, stages, setStage, fresh, advance }) {
  const before = run.beforeStep
  playList(run, list)
  const rows = stages.map((stage) => {
    setStage(stage)
    const { ok, digest: of, steps, ticks } = runSelftest({ run, expected, fresh, advance })
    return { stage, ok, digest: of, steps, ticks }
  })
  run.beforeStep = before
  return { same: new Set(rows.map((row) => row.digest)).size === 1, synthetic: SYNTHETIC, stages: rows }
}
