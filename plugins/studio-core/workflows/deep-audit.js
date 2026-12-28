export const meta = {
  name: 'deep-audit',
  description: 'Read-only audit of a game project against the claude-game-workshop contracts: one reader per dimension, then an independent attempt to refute each finding',
  whenToUse: 'When the user asks for a thorough or multi-agent audit of a game project. For a quick single-agent pass the user can run /studio-core:audit-game instead.',
  phases: [
    { title: 'Read', detail: 'one reader per contract, read-only' },
    { title: 'Refute', detail: 'a second agent tries to disprove each finding' },
  ],
}

// args: an optional path or focus given by the user, for example "src/combat" or "only the sword".
const scope = typeof args === 'string' && args.trim() ? args.trim() : 'the whole project in the current working directory'

const RULES = `
You are auditing a game project. This is a READ-ONLY task: do not edit, create or delete files, do not
install anything, and do not run the game. You may read files and run read-only commands (grep, ls, git log, git status).
Scope: ${scope}.
First find out which engine the project uses from its own files (project.godot, ProjectSettings/ProjectVersion.txt,
*.uproject, package.json and its lockfile, Cargo.toml). Do not assume an engine.
Report only what you can point to. Every finding needs a file and a line. If the dimension does not apply to
this project (for example no combat code exists), return an empty list and say so in notApplicable.
Skip dependency and engine cache folders (node_modules, .git, .godot, Library, Intermediate, Binaries, build, dist).
`

const DIMENSIONS = [
  {
    key: 'hit-contract',
    ask: `Dimension: one attack must damage one target once, and damage, contact sound, sparks and the reaction pose must come from the same hit event.
Look for: damage or health changes applied from more than one callback; damage applied in a per-frame overlap path (OnTriggerStay, OnCollisionStay, get_overlapping_bodies, get_overlapping_areas, an intersects test inside an update loop) with no per-attack record of targets already hit; impact sound or particles triggered from the animation timeline or from a different callback than the damage; de-duplication by a time window instead of by attack.`,
  },
  {
    key: 'time-scale',
    ask: `Dimension: hit stop and slow motion must not leak.
Look for every write to a global or per-actor time scale (Time.timeScale, Engine.time_scale, SetGlobalTimeDilation, CustomTimeDilation, a timeScale property). For each, check three things: does the freeze end on real (unscaled) time, or on scaled time that stops at scale 0; is the scale reset on restart and on scene change; can two requests overlap so that the first to finish restores the wrong value.`,
  },
  {
    key: 'restart-state',
    ask: `Dimension: a restart must equal a fresh start.
Find the restart or retry path. List state that it does not reset: score, timers, time scale, velocity, held or buffered input, spawned objects, event listeners or signal connections added per run, audio still playing. A page reload or a full scene reload that genuinely recreates everything is a valid reset; say so if that is what the project does.`,
  },
  {
    key: 'asset-records',
    ask: `Dimension: every third-party model, texture, sound and font needs a recorded source and licence.
Look for asset files (glb, gltf, fbx, obj, blend, png, jpg, webp, exr, hdr, wav, ogg, mp3, flac, ttf, otf, woff2). Leave out everything under game-records/ in the project root: the captures in game-records/frames/ and the logs there are records, not assets, and need no licence entry. The record that counts is game-records/asset-ledger.json: an assets array whose entries have a path (a file, or a folder that covers everything under it) and a license. Report asset files or folders that no ledger entry covers, and entries with no license. A CREDITS or LICENSES file beside the assets is not a ledger record: mention it once in notChecked as "recorded elsewhere, not in the ledger". Do not guess a licence from a file name.`,
  },
  {
    key: 'perf-claims',
    ask: `Dimension: performance statements must rest on a measurement taken under stated conditions.
Look in commit messages (git log), README, docs and code comments for claims such as faster, optimised, 60 FPS, or a named technique introduced "for performance" (instancing, pooling, LOD, culling). For each, check whether a measurement exists: game-records/perf-log.jsonl entries before and after, a benchmark script, or numbers with device, resolution and route. Report claims with no measurement, and comparisons whose two sides were measured under different conditions.`,
  },
  {
    key: 'version-pins',
    ask: `Dimension: the code must match the engine or library version the project actually has installed.
Read the installed version from project files and the lockfile. Then look for signs of another version: comments or docs naming a different version, APIs or import paths that belong to a different major version or revision, two different versions of the same library in one repository, a declared range with no lockfile. Report only mismatches you can show from the files. A newer version existing upstream is NOT a finding.`,
  },
  {
    key: 'stacked-effects',
    ask: `Dimension: visual effects should be added one at a time against a fixed frame, so each can be judged.
Look for a fixed test setup: game-records/baseline.json, a debug or test scene, a seed parameter, a fixed camera for comparison. Then look at how effects arrived: a single commit or a single function that turns on many of bloom, screen-space reflections, ambient occlusion, god rays, colour grading, fog, shadow maps, particles, depth of field and lens effects at once, with no way to toggle each. Report missing baselines and effects that cannot be toggled individually.`,
  },
]

const FINDINGS = {
  type: 'object',
  properties: {
    engine: { type: 'string', description: 'Engine and version as read from project files, or "unknown"' },
    notApplicable: { type: 'string', description: 'Why this dimension does not apply, or empty' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          file: { type: 'string' },
          line: { type: 'integer' },
          claim: { type: 'string', description: 'What is wrong, in one sentence' },
          evidence: { type: 'string', description: 'The code or text that shows it, quoted briefly' },
          playerEffect: { type: 'string', description: 'What a player would notice' },
        },
        required: ['file', 'line', 'claim', 'evidence'],
      },
    },
    notChecked: { type: 'array', items: { type: 'string' }, description: 'What you could not check and why' },
  },
  required: ['engine', 'findings', 'notChecked'],
}

const VERDICTS = {
  type: 'object',
  properties: {
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          index: { type: 'integer', description: 'Position of the finding in the list you were given, from 0' },
          verdict: { type: 'string', enum: ['confirmed', 'refuted', 'needs-a-run'] },
          reason: { type: 'string' },
        },
        required: ['index', 'verdict', 'reason'],
      },
    },
  },
  required: ['verdicts'],
}

const results = await pipeline(
  DIMENSIONS,
  (d) => agent(`${RULES}\n${d.ask}`, { label: `read:${d.key}`, phase: 'Read', schema: FINDINGS }),
  (read, d) => {
    if (!read || !read.findings.length) return { ...read, verdicts: [] }
    return agent(
      `${RULES}\nAnother reviewer reported the findings below for this dimension:\n${d.ask}\n\nFindings (JSON):\n${JSON.stringify(read.findings, null, 2)}\n\nTry to REFUTE each one by reading the code yourself: open the file at the line, follow the callers, look for the guard or reset the reviewer may have missed. Return one verdict per finding. "confirmed" only if you read the code and the problem is there. "refuted" if the code already handles it; say where. "needs-a-run" if it can only be settled by running the game. When unsure, do not confirm.`,
      { label: `refute:${d.key}`, phase: 'Refute', schema: VERDICTS },
    ).then((v) => ({ ...read, verdicts: v ? v.verdicts : [] }), () => ({ ...read, verdicts: [] }))
  },
)

const report = { scope, confirmed: [], needsARun: [], unverified: [], refuted: 0, notApplicable: [], notChecked: [], failedDimensions: [] }
results.forEach((r, i) => {
  const key = DIMENSIONS[i].key
  if (!r) { report.failedDimensions.push(key); return }
  if (r.notApplicable) report.notApplicable.push(`${key}: ${r.notApplicable}`)
  for (const n of r.notChecked || []) report.notChecked.push(`${key}: ${n}`)
  r.findings.forEach((f, index) => {
    const v = (r.verdicts || []).find((x) => x.index === index)
    const item = { dimension: key, ...f, reason: v ? v.reason : 'no second reader returned a verdict' }
    // A finding with no verdict stays unverified; it is never counted as refuted or as confirmed.
    if (!v) report.unverified.push(item)
    else if (v.verdict === 'confirmed') report.confirmed.push(item)
    else if (v.verdict === 'needs-a-run') report.needsARun.push(item)
    else report.refuted += 1
  })
})
if (report.failedDimensions.length) log(`No result for: ${report.failedDimensions.join(', ')}. Those dimensions were not audited.`)
log(`${report.confirmed.length} confirmed, ${report.needsARun.length} need a run, ${report.unverified.length} unverified, ${report.refuted} refuted.`)
return report
