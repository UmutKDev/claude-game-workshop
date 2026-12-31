# studio-team

A studio roster for a game project: ten agents shaped like a small game company. Each role owns one
short design document under `design/` in your game project and one kind of decision. The documents
are scoped to the first playable slice, and every statement in them is marked decided, assumed or
open.

What the roster is not: it is not a workforce. Ten roles are an inventory. They do not say how many
tasks were completed, or completed at the same time, and a task uses only the roles it needs. A
single bug needs no studio. The roles write documents; they write no game code, choose no engine
and never run the game, an editor, a build or a test.

## Install

```
/plugin install studio-team --marketplace UmutKDev/claude-game-workshop
```

Installing this plugin installs `studio-core` too: the roles read the engine and version the way
`studio-core:engine-version-check` does, scope their documents to `studio-core:playable-slice`, and
leave every record to the `game-records/` layout that `studio-core` defines.

## Org chart

```text
you                        the goal; the choice of engine, platform, genre and target frame rate
|
|-- Directors
|   |-- game-director        direction; settles conflicts between departments
|   |-- producer             order of work, what is cut, which roles are used
|   |-- technical-director   architecture, data, who owns time and input
|   |-- art-director         the look, and the order of visual layers
|   `-- audio-director       the sound, and how loudness is checked
|-- Designers
|   |-- game-designer        core loop, mechanics, tunable values
|   |-- level-designer       blockout, readability, the test route
|   |-- narrative-designer   the story, only when the game has one
|   `-- ux-designer          controls, HUD, menus, accessibility options
`-- Quality
    `-- qa-lead              what "works" means, and what counts as evidence
```

## Roles and documents

| Agent | Document | Limit | Holds |
| --- | --- | --- | --- |
| `game-director` | `design/vision.md` | 60 lines | player fantasy, three pillars, audience, what the game is not, the first playable slice |
| `producer` | `design/production-plan.md` | 120 lines | milestones that start with the slice, cut list, risks, dependencies between roles |
| `technical-director` | `design/tdd.md` | 180 lines | the technical design document, also called a software design document or SDD: engine and version as read, architecture, save format, hit-event flow, owners of time and input, budget, tests, build |
| `art-director` | `design/art-bible.md` | 120 lines | at most 1,200 words: numbered rules for readability, value and light, palette, shape and size, surface and detail, regions; the target frame; references with licences |
| `audio-director` | `design/audio-direction.md` | 120 lines | sonic palette, events mapped to sounds, music needs, sources and licences, the loudness check |
| `game-designer` | `design/gdd.md` | 180 lines | the game design document: core loop first, mechanics, tunable values, what is left for later |
| `level-designer` | `design/levels.md` | 120 lines | blockout plan, readability goals, the repeatable test route |
| `narrative-designer` | `design/narrative.md` | 60 lines | premise, characters, how the story reaches the player; written only for a game with a story |
| `ux-designer` | `design/ux.md` | 120 lines | control map, HUD, menus, feedback, accessibility options such as camera shake off |
| `qa-lead` | `design/test-plan.md` | 120 lines | what "works" means per feature, test tables, real-input playtest protocol, exit criteria, evidence rules |

Every role has the tools `Read, Grep, Glob, Write, Edit`. `technical-director` and `qa-lead` also
have `Bash`, for commands that read the project. A role cannot see your conversation, so Claude
passes it your goal word for word. It returns a short block: the document it wrote, how many
statements are decided, assumed and open, its open questions, conflicts with other documents, and
which role or specialist should act next.

The roles hand over to the specialists of the other plugins when those are installed:
`triage-lead` and `evidence-auditor` (studio-core), `technical-artist` and `frame-reviewer`
(render-pipeline), `combat-feel-engineer` and `hit-contract-auditor` (hit-feel), `sound-designer`
(game-audio), `asset-librarian` (asset-pipeline), `perf-analyst` (perf-budget) and `web-playtester`
(engine-web). Without the plugin, the specialist is named as a suggestion.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `team-roster` | knowledge | The org chart, who owns which document and decision, the specialists in the other plugins, and the smallest team for each kind of task. |
| `design-documents` | knowledge | The ten documents, their owners and limits, the three marks, how a document relates to a record in `game-records/`, and one template per document. |
| `thread-work-order` | knowledge | Carries out one work order in a thread of a Claude Code project: the flow, its skills, the agent that builds, the other agent that checks, and the report. `studio-coordinator` writes the orders. |
| `/studio-team:kickoff [idea]` | action, user-triggered | Takes an idea through vision, GDD, TDD, art and audio direction, production plan and test plan in one context. Writes seven files under `design/` and asks only questions whose answer changes a document. |

Knowledge skills load when the conversation calls for them. The action runs only when you type it.

## Workflow

`/studio-team:preproduction` is the multi-agent version of the kickoff. The game director writes
the vision first. The game designer then writes the GDD from it, and the technical director, the
art director and the audio director work from both in parallel. Last, the QA lead and then the
producer read everything, write the test plan and the production plan, and list where two
documents disagree. It runs only when you ask for it, and it assumes no engine. It returns a report
with the documents written or left unchanged, the open questions, the conflicts and the roles that
returned nothing.

## Marks and records

| Mark | Means |
| --- | --- |
| `[decided]` | You said it, or a project file shows it. The source is named beside it. |
| `[assumed]` | The role chose it to keep the slice moving. You have not confirmed it. |
| `[open]` | Nobody knows yet, and the answer changes the document. |

Engine, platform, genre and target frame rate are never assumed. A design document is a plan, not
a record: what was measured or tested stays in `game-records/`, and this plugin adds nothing there.

## What it needs

- Claude Code 2.1.275 or newer for the one-step install line above.
- A folder for the game. The documents are written to `design/` at its root.
- Optional: the other plugins of this marketplace, for the specialists named above.

The plugin has no hooks, no scripts and no settings, and it reaches no network host.

## What it deliberately does not do

- It does not choose an engine, a platform, a genre or a target frame rate.
- It does not write game code, scenes, assets or anything under `game-records/`.
- It does not design the whole game. Each document covers one loop and lists what waits.
- It does not test anything. A test plan is a plan; its results go into the records.
- It does not run all ten roles for every task, and it does not present a role count as capacity.
- It does not install the upstream template below, or copy any file from it.

## Credit

The roster is an addition at the owner's request, not part of the source notes. Its three-tier
shape follows common studio practice and
[Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (MIT), a
project template that organises agents around development roles. No file of that template is in
this plugin. In a project that holds the template, an unprefixed name such as `technical-director`
is the template's agent, and this plugin's agent is `studio-team:technical-director`. The
`studio-roles` skill of `studio-core` describes the template itself.
