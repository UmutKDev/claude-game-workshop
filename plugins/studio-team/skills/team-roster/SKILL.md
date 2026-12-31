---
name: team-roster
description: >-
  Maps a task to the smallest set of studio roles: ten agents in three tiers, the design document
  and decision each owns, and the specialists in the other plugins. Use when the user asks who
  should do what, wants a game studio team, or a task spans design, tech, art and audio. Not for the
  upstream 49-agent template (studio-core:studio-roles).
---

# Team roster

Ten roles shaped like a small game company. Each owns one document under `design/` in the game
project and one kind of decision, and a task goes only to the roles it needs. The roster divides
decisions; it is not a count of workers.

Source notes: post 16 (00:43.2), the "Choosing an engine and tools" row for Claude Code Game
Studios, the claim check "16 · The number of roles in a template does not measure workforce", and
the glossary entry "Agent". The roster itself is not from the source notes. It was added at the
owner's request, and its three tiers follow common studio practice and
Donchitos/Claude-Code-Game-Studios (MIT), from which no file is copied.

## Org chart

```text
user                       the goal; the choice of engine, platform, genre and target frame rate
|
|-- Directors
|   |-- game-director        design/vision.md            direction; settles conflicts between departments
|   |-- producer             design/production-plan.md   order of work, what is cut, which roles are used
|   |-- technical-director   design/tdd.md               architecture, data, who owns time and input
|   |-- art-director         design/art-bible.md         the look, and the order of visual layers
|   `-- audio-director       design/audio-direction.md   the sound, and how loudness is checked
|-- Designers
|   |-- game-designer        design/gdd.md               core loop, mechanics, tunable values
|   |-- level-designer       design/levels.md            blockout, readability, the test route
|   |-- narrative-designer   design/narrative.md         the story, only when the game has one
|   `-- ux-designer          design/ux.md                controls, HUD, menus, accessibility options
`-- Quality
    `-- qa-lead              design/test-plan.md         what "works" means, and what counts as evidence
```

Every role is an agent of this plugin, named `studio-team:<role>`. A role writes its own document
and no other file, and it writes no game code. The documents, their limits and their templates are
in `studio-team:design-documents`.

## The two cautions from the source notes

1. **A role count does not measure work done.** Ten roles are an inventory. They do not say how
   many tasks were completed, or completed at the same time. Never present the roster as ten
   workers or as throughput.
2. **Use only the roles a real task needs.** Start from the task, not from the chart. Zero roles is
   a valid answer.

## Specialists in the other plugins

The roles decide and write. These agents change or inspect the game. `studio-core` is always
installed with this plugin. For any other row: if the plugin is installed, delegate to the agent; if
it is not, name it to the user as a suggestion and continue.

| Need | Specialist |
| --- | --- |
| Which problem to fix first in an existing game | `studio-core:triage-lead` |
| Checking a report before the user is told it is verified | `studio-core:evidence-auditor` |
| One visual layer in engine code; judging the before and after frames, or the stills of a cutscene | `render-pipeline:technical-artist`, `render-pipeline:frame-reviewer` |
| Hit code; a read-only audit of it | `hit-feel:combat-feel-engineer`, `hit-feel:hit-contract-auditor` |
| A contact sound built and measured | `game-audio:sound-designer` |
| Finding assets and reading their terms | `asset-pipeline:asset-librarian` |
| Frame time before and after one change | `perf-budget:perf-analyst` |
| A second, independent playtest of a web build | `engine-web:web-playtester` |

## Smallest team for a task

| Task | Roles | Then |
| --- | --- | --- |
| A single bug, for example a hit that lands twice | none | `studio-core:symptom-triage` and the skill it names |
| One effect, one visual layer, one sound | none | the discipline's skill or specialist above |
| Tuning one value | none | `studio-core:one-variable-iteration`; `game-designer` only if the intent behind the value changes |
| A new mechanic in an existing game | `game-designer`, then `qa-lead` | build it as one change |
| A new level or route | `level-designer` | `qa-lead` if the test route changes |
| Controls, HUD or a menu | `ux-designer` | existing controls are kept |
| The look or the sound has no direction | `art-director` or `audio-director` | the specialists above |
| Engine choice, structure, save format | `technical-director` | the engine stays the user's choice |
| Scope keeps growing | `producer` | the cut list |
| Two documents disagree | `game-director` | a pillar decides, else the user |
| A new game from an idea | `game-director`, `game-designer`, `technical-director`; art, audio, producer and QA when the slice needs them | `studio-core:playable-slice` |
| A story | `narrative-designer` | only when the game has one |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Name the task in one sentence and find its row. If the row says none, say so and follow the
   "Then" column. Answer in the user's language.
3. For each role chosen, give the reason in one line: the decision or the document that is missing.
4. Order the roles so that each one can read the documents it depends on: vision first, then the
   documents built on it, the production plan and the test plan last.
5. Delegate one role at a time. A role cannot see the conversation: pass the user's goal word for
   word, the project root, the answers the user already gave and which plugins are installed.
6. Read the block a role returns. Take its open questions to the user, asking only those whose
   answer changes a document. Take a conflict between documents to `studio-team:game-director`.
7. Follow the role's "next" line only if the task still needs it.
8. Build from the documents with `studio-core:playable-slice`. For a whole new game the user can run
   `/studio-team:kickoff` in one context, or ask for `/studio-team:preproduction`, the multi-agent
   version, which runs only when the user asks for it.
9. Close with `studio-core:verification-report`: the roles used and why, the documents written, the
   roles left out, and what was not checked.

## Verify

- The reply names the task and each chosen role with its reason, or says that no role is needed.
- Every document written is read by a later role, a specialist or the build step.
- Each role changed only its own file: `git status --short` lists only the expected `design/` files.
- The number of roles is stated as an inventory, never as work done.
- Report which of these you checked and which you could not.

## Common mistakes

- Running the whole roster for one bug.
- Presenting ten roles as ten workers, or as ten things running at once.
- Using the roster to plan threads. The roles work inside one thread; `studio-team:thread-work-order` says when.
- Letting a role choose the engine, the platform, the genre or the target frame rate.
- Delegating to a role without passing the user's goal, so it designs from nothing.
- Confusing `studio-team:technical-director` with an agent of the same bare name in a project that
  holds the upstream template; there the unprefixed name is the template's agent.
