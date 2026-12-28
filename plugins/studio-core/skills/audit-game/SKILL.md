---
name: audit-game
description: >-
  Audits a game project read-only against seven contracts of this marketplace and prints findings
  with file, line and a mark: confirmed, likely or needs a run. Writes nothing. Türkçe: oyunu
  denetle.
disable-model-invocation: true
argument-hint: "[path or focus]"
---

# Audit game

A single-agent, read-only pass over a game project. It edits no file, writes no record and does not
run the game. Every finding carries a file, a line and a mark that says how sure it is, and the
report closes with what was not checked.

Source notes: the melee hit test table; the driving and flight test route, steps 2, 4 and 5; post 02 (00:10); post 13; the task-table row on restarting the web build (post 03); the "Sürüm uyuşmazlığına dikkat" paragraph.

Path or focus given by the user, if any: `$ARGUMENTS`

## The seven dimensions

| Key | Contract | Skill that fixes it, and the command the user runs |
| --- | --- | --- |
| `hit-contract` | One attack damages one target once. Damage and impact feedback come from one hit event. | `hit-feel:hit-event-contract` |
| `time-scale` | A freeze or slow motion ends on real time and is reset on restart and scene change. | `hit-feel:hitstop-and-time` |
| `restart-state` | A restart equals a fresh start: score, timers, input state and listeners. | `browser-game:restart-and-state-reset` in a web game |
| `asset-records` | Every asset file is covered by `atolye/asset-ledger.json`. | `asset-pipeline:license-ledger`; the user runs `/asset-pipeline:ledger-check` |
| `perf-claims` | A speed-up claim has entries in `atolye/perf-log.jsonl` taken under the same conditions. | `perf-budget:benchmark-route`; the user runs `/perf-budget:record-run` and `/perf-budget:compare-runs` |
| `version-pins` | Versions named in comments and docs agree with the version the project files pin. | `studio-core:engine-version-check` |
| `stacked-effects` | Visual techniques were added against a recorded baseline, one at a time. | `studio-core:one-variable-iteration`, `render-pipeline:staged-scene-build`; the user runs `/studio-core:baseline` and `/render-pipeline:add-layer` |

## Do this

1. Read the argument. A path limits the search to that folder. A dimension key, or a plain word
   that names one (hits, restart, assets, performance, versions, effects), limits the dimensions.
   With no argument, audit the whole project on all seven.
2. Read the engine and version: `node "${CLAUDE_PLUGIN_ROOT}/scripts/engine-detect.mjs" [path]`.
   The engine decides which search patterns apply. If two engines are found, audit each and say
   which finding belongs to which.
3. Read `${CLAUDE_SKILL_DIR}/references/audit-checklist.md`. It gives, for each dimension, what to
   search or read, what counts as a finding and how to confirm it.
4. Work through the dimensions in the table's order. Use search and read tools, the detector and
   read-only git commands (`git log`, `git status`). Skip dependency and engine cache folders.
5. Read the code around every match before it becomes a finding. A pattern match is a lead.
6. Give every finding one mark:

   | Mark | Meaning |
   | --- | --- |
   | `confirmed` | The code or record was read, the path was traced, and the fault is visible as written. |
   | `likely` | The code was read, but one link cannot be seen in text: wiring in a scene or binary asset, a callback registered elsewhere. |
   | `needs a run` | Only a run can settle it: a count, a timing, a value after restart, a frame. |

7. A dimension that does not apply (no combat code, no assets yet) is listed as not applicable with
   its reason. A missing `atolye/` record is reported as "no record", not as a fault in code.
8. Print the report below, in the user's language. Offer one next step for the first finding: the
   skill in its row, or the command the user runs. A name from another plugin of this marketplace
   is a suggestion unless that plugin is installed. Change nothing.

A deeper version exists as `/studio-core:deep-audit`: one reader per dimension and a second agent
that tries to refute each finding. It runs only when the user asks for it. Do not start it from
here; name it once at the end of the report. For hit code alone, `/hit-feel:hit-audit` goes
further than the first two dimensions here.

## Output

```
Game audit: <scope>. Engine: <name and version as read from project files>.
Dimensions audited: <keys>. Not applicable: <key and reason>.

| # | Dimension | File:line | What the code or record shows | Mark | Confirm by |
| 1 | time-scale | src/combat/hitstop.js:22 | sets timeScale to 0 on a hit; restart() in src/game.js:88 never sets it back | confirmed | finish a hit, restart, read the time scale |

No finding: <audited dimensions that came out clean>
Not checked: <folders, file types, engines or questions that could not be read, and why>
Next step: <one skill, or one command the user runs, for finding 1>
```

The row shows the format. It is not a finding. Order the rows by dimension, `confirmed` first.

## Verify

- Every finding has a file and a line number that exist. Re-open each one before printing.
- Every `confirmed` finding quotes behaviour that is in the file at that line.
- No runtime property is marked `confirmed`. A damage count, a freeze length or a state after
  restart is `needs a run` until it has been observed.
- `git status --short` is the same before and after the audit.
- "Not checked" names every dimension, folder and file type that was skipped. Binary scene and
  asset files (`.uasset`, `.umap`, `.unity` in binary form) cannot be searched as text: say so.
- End by stating which of these checks you ran and which you could not.

## Common mistakes

- Reporting search hits without reading the code around them.
- Marking something `confirmed` because the pattern is typical.
- Fixing a finding during the audit. The audit reports; the fix is a separate, single change.
- Recommending an engine upgrade because a newer version exists. That is not a finding.
- Treating a damage-over-time zone as a double hit. Deliberate repeated damage is not a finding;
  list it with one line.
- Calling a project clean when dimensions were skipped. Say which were audited.
- Starting the multi-agent audit unasked.
