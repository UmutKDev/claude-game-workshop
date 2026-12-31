export const meta = {
  name: 'preproduction',
  description: 'Multi-agent kickoff of a game idea: the game director writes the vision, the game designer writes the GDD from it, three leads write their design documents from both in parallel, then the QA lead and the producer plan the work and list conflicts between documents',
  whenToUse: 'When the user asks for a multi-agent or studio-team kickoff of a game idea. For a single-agent pass the user can run /studio-team:kickoff instead.',
  phases: [
    { title: 'Vision', detail: 'the game director writes design/vision.md' },
    { title: 'Departments', detail: 'the game designer writes the GDD; then technical director, art director and audio director, in parallel' },
    { title: 'Plan', detail: 'the QA lead, then the producer, read every document and list conflicts' },
  ],
}

// args: the game idea in the user's words, for example "a one-button rhythm runner", or an object { idea: "..." }.
const idea = (typeof args === 'string' ? args : args && typeof args.idea === 'string' ? args.idea : '').trim()
const goal = idea || 'none was passed. The goal is then the first playable slice of the game that already exists in this folder. If there is no game either, write nothing, set written to false and put the one question to ask the user in openQuestions.'

const RULES = `
You are one role of a small game studio team, working on the game project in the current working directory.
The user's idea or goal, word for word: ${goal}

Hard rules:
- Start from the user's goal and the existing project. First read the project's own files: the engine and its version
  (project.godot, ProjectSettings/ProjectVersion.txt, *.uproject, package.json and its lockfile, Cargo.toml), every
  document under design/ and the records under game-records/. Do not assume an engine. In an existing project keep its
  engine, version and controls (key and input layout).
- Never invent the engine, the platform, the genre or the target frame rate. Take each from the project or from the
  user's words; otherwise record it as an open question. You cannot ask the user: put the question whose answer changes
  your document the most first in openQuestions.
- Mark every statement in your document [decided] (the user said it or a project file shows it; name the source),
  [assumed] (you chose it to keep the first playable slice moving) or [open] (a question; nothing is built on it).
- Scope the document to the first playable slice: one player action, one goal, one fail condition and a fast retry.
  What goes beyond it gets one line in your document's later section if it has one (the GDD has); otherwise leave it
  out of the document.
- Keep to the line limit given below. Count the lines of the file after writing it. Never cut a mark or an open
  question to fit.
- Change only your own document. Do not edit another document, game code or anything under game-records/. If your
  document already exists, update it and keep its [decided] statements.
- Never install anything, never use the network, and do not run the game, an editor, a build or a test.
- Never present an unrun check as passed. A document is a plan: nothing was built, played or measured. Say what you
  read and what you did not check.
- Name which role or specialist should act next. A specialist of another plugin (hit-feel:combat-feel-engineer,
  hit-feel:hit-contract-auditor, game-audio:sound-designer, render-pipeline:technical-artist,
  render-pipeline:frame-reviewer, perf-budget:perf-analyst, asset-pipeline:asset-librarian,
  engine-web:web-playtester) is a suggestion unless you can see that its plugin is installed.
- Numbers in example material (a 60 ms hit stop, 16.7 ms and 33.3 ms per frame) are examples, not targets.
- If the skill studio-team:design-documents can be loaded, load it and use its template for your document, with the
  headings in the template's order. If it cannot, write the parts listed below in that order.
`

const DIRECTOR = {
  role: 'game-director', file: 'design/vision.md', limit: 60,
  holds: 'one page: the player fantasy; exactly three pillars, each with what the player notices and one feature it rules out; the audience; what the game is not; the first playable slice (one player action, one goal, one fail condition, fast retry) with a "done when" line that can be observed; the rule that a pillar settles a conflict between documents; open questions; who acts next.',
}

const DESIGNER = {
  role: 'game-designer', file: 'design/gdd.md', limit: 180,
  holds: 'the game design document (GDD): the core loop first and complete before anything else (one player action, one goal, one fail condition, fast retry); the mechanics the loop needs, each with its rule, what the player notices and a test that can be observed; the events the game raises, by name; a table of tunable values (where each lives, a starting value, a range to try, what the player notices); what is deliberately left for later; open questions; who acts next.',
}

// These three read the vision and the GDD, so they start after the game designer.
const LEADS = [
  {
    role: 'technical-director', file: 'design/tdd.md', limit: 180,
    holds: 'the technical design document (TDD), also called a software design document or SDD: the engine and version exactly as read from the project, with the file; the architecture as modules with one responsibility each; the data and save format; the hit-event flow and the one owner each of the hit event, the time scale, input and restart; the performance budget the user chose (device, resolution, target frame rate; open if the user has not chosen); the test strategy, naming only a runner the project already has; how the project is built and run, copied from its files; risks; open questions; who acts next.',
  },
  {
    role: 'art-director', file: 'design/art-bible.md', limit: 120,
    holds: 'the art bible, at most 1,200 words, as numbered rules, each a must or a should: what must always stay readable, ranked; a style statement tied to things that are visible; the order from dark to light and the main light; a palette by role; shape and size of player, threat and goal; surface and detail; one row per region; the settings that decide the look; the order of visual layers from plain volumes to finishing effects, one layer per row; the reference list with each source and its licence as read from the source (open if you could not read it); open questions; who acts next. If the game has no art and no approved look yet, the look stays assumed, version 0.1, and the user chooses it later in the running game. Write one sentence a rule.',
  },
  {
    role: 'audio-director', file: 'design/audio-direction.md', limit: 120,
    holds: 'the audio direction: the sonic palette; the event list mapped to sounds; ambience, or none in the slice; music needs, kept apart from effects; sources and licences as read from each source; how loudness will be checked by measuring the game\'s own output, and what a person has to listen for; open questions; who acts next. You cannot hear: describe no sound as heard.',
  },
]

const PRODUCER = {
  role: 'producer', file: 'design/production-plan.md', limit: 120,
  holds: 'the production plan: milestones that start with the first playable slice (its "done when" line copied from the vision), each done when something can be observed; a cut list; risks, each with the sign that it is happening and a first response; dependencies between roles; the roles this project uses and the ones it does not (an inventory, not a measure of work done); the table of conflicts between documents, holding the conflicts the QA lead reported and the ones you find; dates only if the user gave them; open questions; who acts next.',
}

const QA = {
  role: 'qa-lead', file: 'design/test-plan.md', limit: 120,
  holds: 'the test plan: what "works" means for each feature of the GDD, as something that can be observed; test tables; the playtest protocol with real input (start, play, fail on purpose, retry with one input, then check score, control state and errors), with synthetic input reported apart; exit criteria (a frame time criterion only if the user chose a target frame rate); the evidence rules (a check counts when it leaves a trace; evidence older than the last edit does not count; ran, synthetic and not run are reported apart; "feels better" is confirmed only as far as its observable part is); open questions; who acts next.',
}

const DOC_PROPERTIES = {
  written: { type: 'boolean', description: 'true if your document exists under design/ after your turn: written, updated, or read and left unchanged because nothing had to change (say which in reason)' },
  reason: { type: 'string', description: 'Written, updated or left unchanged; or why there is no document' },
  lines: { type: 'integer', description: 'Line count of the document after your turn, 0 if there is none' },
  engine: { type: 'string', description: 'Engine and version as read from project files with the file, or "not chosen"' },
  decided: { type: 'integer', description: 'Statements marked [decided]' },
  assumed: { type: 'integer', description: 'Statements marked [assumed]' },
  open: { type: 'integer', description: 'Statements marked [open]' },
  openQuestions: { type: 'array', items: { type: 'string' }, description: 'At most three, the one that changes the document most first' },
  next: { type: 'string', description: 'The role or specialist that should act next, and what it needs' },
  notChecked: { type: 'array', items: { type: 'string' }, description: 'What you did not read, run or check' },
}
const DOC_REQUIRED = ['written', 'lines', 'engine', 'decided', 'assumed', 'open', 'openQuestions', 'next', 'notChecked']
const DOC = { type: 'object', properties: DOC_PROPERTIES, required: DOC_REQUIRED }
const PLAN = {
  type: 'object',
  properties: {
    ...DOC_PROPERTIES,
    conflicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          documents: { type: 'string', description: 'The two documents and sections that disagree' },
          disagreement: { type: 'string', description: 'What they disagree on, in one sentence' },
          settledBy: { type: 'string', description: 'The pillar of the vision that decides, "the user", or "open"' },
        },
        required: ['documents', 'disagreement', 'settledBy'],
      },
    },
  },
  required: [...DOC_REQUIRED, 'conflicts'],
}

// A call that fails counts as no result: the role goes to failedRoles and the run continues to its report.
const run = async (r, phase, reads, schema = DOC) => {
  try {
    return await agent(
      `${RULES}\nYour role: ${r.role}. Your document: ${r.file}, at most ${r.limit} lines.\nIt holds ${r.holds}\n\n${reads}`,
      { label: r.role, phase, schema },
    )
  } catch (e) {
    log(`${r.role} failed: ${e && e.message ? e.message : e}`)
    return null
  }
}

const report = { idea: idea || 'none passed', engine: 'unknown', documents: [], openQuestions: [], conflicts: [], notChecked: [], failedRoles: [], notPartOfThisRun: ['design/levels.md (level-designer)', 'design/narrative.md (narrative-designer)', 'design/ux.md (ux-designer)'] }
const collect = (r, result) => {
  if (!result) { report.failedRoles.push(r.role); return }
  report.documents.push({ role: r.role, file: r.file, written: result.written, reason: result.reason || '', lines: result.lines, limit: r.limit, overLimit: result.lines > r.limit, engine: result.engine, decided: result.decided, assumed: result.assumed, open: result.open, next: result.next })
  for (const q of result.openQuestions) report.openQuestions.push(`${r.role}: ${q}`)
  for (const n of result.notChecked) report.notChecked.push(`${r.role}: ${n}`)
  // A conflict that a later role repeats word for word is counted once.
  for (const c of result.conflicts || []) {
    if (!report.conflicts.some((x) => x.documents === c.documents && x.disagreement === c.disagreement)) report.conflicts.push({ reportedBy: r.role, ...c })
  }
}

// An args value that holds no idea is not read as "no idea": the roles would write for a goal the user did not give.
if (args != null && typeof args !== 'string' && !idea) {
  log('args was given but holds no idea: pass a string, or an object with a string "idea". No role was started.')
  return { ...report, stoppedAt: 'args' }
}

const vision = await run(DIRECTOR, 'Vision', 'You write first. Every other role reads your page, so it must stand on its own.')
collect(DIRECTOR, vision)
if (vision) report.engine = vision.engine
if (!vision || !vision.written) {
  log(vision
    ? 'There is no vision to build on, so no other document was started. See openQuestions for what the user has to answer.'
    : 'No result came back from the game director, so no document was started.')
  return { ...report, stoppedAt: 'Vision' }
}

// Read when each prompt is built, so a role that failed earlier is named to the roles that follow.
const missing = () => (report.failedRoles.length ? ` No result came back from: ${report.failedRoles.join(', ')}. Their documents may be missing: say so, and do not write them.` : '')

collect(DESIGNER, await run(DESIGNER, 'Departments',
  'Read design/vision.md first and build on its pillars and its first playable slice. You write before the other departments, and they take the names of events and features from your document: name them plainly.'))
const leads = await parallel(LEADS.map((r) => () => run(r, 'Departments',
  `Read design/vision.md and design/gdd.md first. Build on the pillars and the first playable slice of the vision, and use the names of events and features exactly as the GDD writes them. If design/gdd.md does not exist, work from the vision alone and say so in notChecked.${missing()} The other two departments are writing at the same time: design/tdd.md, design/art-bible.md and design/audio-direction.md may not exist yet, so do not wait for them and do not write them.`)))
leads.forEach((d, i) => collect(LEADS[i], d))

// The QA lead writes first, so the producer can read the test plan and put every conflict into one table.
const DISAGREE = 'a mechanic of the GDD that the TDD gives no owner, an event the audio direction names and the GDD does not raise, a visual layer the art bible wants and the budget has no room for, a feature the test plan cannot observe. For each, name the pillar of the vision that settles it, or "the user", or "open". Do not edit the other documents.'
const qa = await run(QA, 'Plan',
  `Read every document under design/ before you write: vision.md, gdd.md, tdd.md, art-bible.md and audio-direction.md.${missing()} The production plan is written after yours: do not wait for it. Then write your own document, and return in conflicts every place where two documents disagree: ${DISAGREE}`, PLAN)
collect(QA, qa)
// The producer returns only what it adds, so no conflict is counted twice and none of the QA lead's is dropped.
collect(PRODUCER, await run(PRODUCER, 'Plan',
  `Read every document under design/ before you write: vision.md, gdd.md, tdd.md, art-bible.md, audio-direction.md and test-plan.md.${missing()} Then write your own document. The QA lead reported these conflicts (JSON): ${JSON.stringify((qa && qa.conflicts) || [])}. Copy them into the conflicts table of your document and add every other place where two documents disagree: ${DISAGREE} Return in conflicts only the ones you added.`, PLAN))

const written = report.documents.filter((d) => d.written)
const over = written.filter((d) => d.overLimit).map((d) => d.file)
const engines = [...new Set(report.documents.map((d) => d.engine))]
if (report.failedRoles.length) log(`No result for: ${report.failedRoles.join(', ')}. Those documents were not written by this run.`)
if (over.length) log(`Over the line limit: ${over.join(', ')}.`)
if (engines.length > 1) log(`The roles did not report the engine in the same words: ${engines.join(' | ')}. Compare them before anything is built.`)
log(`${written.length} of 7 documents written or left unchanged, ${report.openQuestions.length} open questions, ${report.conflicts.length} conflicts reported. Not part of this run: levels, narrative and UX. Nothing was built, played or measured. Count the words of design/art-bible.md with wc -w: at most 1,200.`)
return report
