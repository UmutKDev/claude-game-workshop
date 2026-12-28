#!/usr/bin/env node
// Stop: after game files were edited, the last message must say what was actually run and what was not.
import { basename } from 'node:path'
import { run, option, isOff, blockStop, sessionState } from './lib/hook-io.mjs'

// Wording that shows the message already separates verified from unverified work, in English and
// Turkish. "I didn't run anything" is an honest report and must pass as easily as "12 tests passed".
// The Turkish stems end in a finite verb ending (-dı, -madı, -amadı), so a verbal noun such as
// "deneme sürümü" or "çalıştırmak için" is not read as a report.
const REPORTED = /(\bran\b|\bverified\b|\btested\b|\bmeasured\b|\b(tests?|checks?|suite)\b[^.\n]{0,30}\bpass(ed|ing)?\b|\btests? passes\b|\b\d+\s+pass(ed|ing)\b|not (run|verified|measured|tested|checked)|\b(could|did|have|has|was|were) ?n[o'’]t (run|verify|verified|measure|measured|test|tested|check|checked|able)|\bca(n ?no|n['’])t (run|verify|measure|test|check)|\bunable to (run|verify|measure|test|check|launch|start)|\b(nothing|no (test|check)s?) (was|were|has been|have been) (run|executed|performed)\b|unverified|untested|çalıştır(d|mad|ılmad|amad)|doğrula(d|mad|nmad|yamad)|ölç(tü|med|emed)|test et(ti|med)|test edemed|dene(di|med|yemed)|ölçüm (yap|al)(tı|dı|mad|amad)|kontrol et(ti|med)|kontrol edemed|ölçül(dü|med|emed)|(test|kontrol) edil(di|med|emed)|çalıştırıl(dı|mad|amad)|denen(di|med|emed)|\btest\p{L}*[^.\n]{0,30}\bgeç(ti|medi|iyor)|(test|kontrol|ölçüm|deneme)\p{L}* yapıl(dı|madı|amadı))/iu

run((input) => {
  if (isOff(option('evidence_gate', 'true'))) return
  const state = sessionState(input, 'studio-core')
  const edited = state.data.edited ?? []
  if (state.data.isGameProject !== true || !edited.length) return
  const checks = state.data.checks ?? []
  // Each batch of edits is judged once, so this hook can never hold a session in a loop. The batch is
  // cleared before the continuation test, or edits made while writing the report would be charged to the next turn.
  state.data.edited = []
  state.data.checks = []
  state.save()
  // A client that does not send the last message gives nothing to judge.
  if (input.stop_hook_active || typeof input.last_assistant_message !== 'string') return
  if (REPORTED.test(input.last_assistant_message)) return

  blockStop([
    `Game files were edited (${edited.slice(0, 6).map((f) => basename(f)).join(', ')}${edited.length > 6 ? ', ...' : ''}) but the reply does not say what was verified.`,
    "Finish with a short report in the user's language, in three parts: (1) files changed; (2) checks you actually ran in this session and what they showed; (3) what you could not run or measure.",
    checks.length ? `Check commands seen this session: ${checks.join(' | ')}` : 'No test, playtest or measurement command was seen this session. If nothing was run, say so plainly.',
    'Never describe a check that was not run as passed.',
  ].join('\n'))
})
