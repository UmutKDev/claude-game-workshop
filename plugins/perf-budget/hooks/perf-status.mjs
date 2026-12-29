#!/usr/bin/env node
// SessionStart: when the project keeps a performance log, show the last recorded run and the
// conditions a new measurement has to match. A project without the log gets no output.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { run, addContext, gameDirs } from './lib/hook-io.mjs'
import { DEFAULT_LOG, CONDITIONS, readLog, withinBudget } from '../scripts/perf-log.mjs'

// Log values are free text from a project file and end up in Claude's context: keep each one short and quoted.
const quoted = (value) => JSON.stringify(String(value).slice(0, 60))
const ms = (value) => value.toFixed(1)

function lastRun({ dir, name }) {
  const at = `${name && `${name}/`}${DEFAULT_LOG}`
  let last
  // shortcut: reads the whole log to reach its last line; read only the tail once a log passes a few megabytes.
  try { last = readLog(join(dir, DEFAULT_LOG)).at(-1) } catch { return [] } // a line that is not JSON
  const numbers = [last?.avgMs, last?.p95Ms, last?.budgetMs, last?.targetFps]
  if (typeof last?.label !== 'string' || !numbers.every(Number.isFinite) || CONDITIONS.some((k) => !last[k])) return []
  return [
    `perf-budget: last recorded run ${quoted(last.label)}: avg ${ms(last.avgMs)} ms, p95 ${ms(last.p95Ms)} ms; budget ${ms(last.budgetMs)} ms at ${last.targetFps} FPS, p95 ${withinBudget(last.p95Ms, last.budgetMs) ? 'within' : 'over'} budget (3% tolerance). Conditions: ${CONDITIONS.map((k) => `${k} ${quoted(last[k])}`).join(', ')}${last.content ? `, content ${quoted(last.content)}` : ''}.`,
    `A new measurement is comparable with this one only under the same device, resolution, route and seed${last.content ? ', and the same --content' : ''}. Values above are read from ${at}.`,
  ]
}

run((input) => addContext('SessionStart', gameDirs(input, (dir) => existsSync(join(dir, DEFAULT_LOG))).slice(0, 3).flatMap(lastRun).join('\n')))
