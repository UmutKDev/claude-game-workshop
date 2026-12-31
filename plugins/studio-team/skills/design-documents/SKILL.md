---
name: design-documents
description: >-
  Defines the ten design documents the studio roles keep under design/ in a game project: owner,
  limit, marks, template. Use when writing or reviewing a vision, GDD, TDD, art bible, audio or test
  plan, or when a game's look or art style is still open. Not for measured records under
  game-records/ (studio-core:one-variable-iteration).
---

# Design documents

A design document states intent before something is built. It has one owner, one file, a page limit
and a mark on every statement that says how sure the statement is. Each document is scoped to the
first playable slice, so it stays short enough to be read before every change.

Source notes: the rules under "How should Claude use this document?" (start from the user's goal and
the existing project; do not derive genre, engine, platform or target frame rate from examples; ask
only about the point that changes the solution) and the third example task (one player action, one
goal, one fail condition, a quick retry). The ten documents, their owners and their page limits are
not from the source notes. They are this plugin's choice and follow common studio practice.

## The ten documents

All of them live in the user's game project, in `design/` at the project root. One page is 60 lines
of Markdown. The limit counts every line of the file.

| File | Owner | Limit | Holds | Template |
| --- | --- | --- | --- | --- |
| `design/vision.md` | `studio-team:game-director` | 60 lines | player fantasy, three pillars, audience, what the game is not, the first playable slice | `references/vision.md` |
| `design/production-plan.md` | `studio-team:producer` | 120 lines | milestones from the slice onward, cut list, risks, dependencies between roles | `references/production-plan.md` |
| `design/tdd.md` | `studio-team:technical-director` | 180 lines | the technical design document, also called a software design document or SDD | `references/tdd.md` |
| `design/art-bible.md` | `studio-team:art-director` | 120 lines | at most 1,200 words: numbered rules for what must be read, value and light, palette, shape and size, surface and detail, regions; the target frame; references | `references/art-bible.md` |
| `design/audio-direction.md` | `studio-team:audio-director` | 120 lines | sonic palette, events mapped to sounds, music needs, sources, the loudness check | `references/audio-direction.md` |
| `design/gdd.md` | `studio-team:game-designer` | 180 lines | the game design document: core loop, mechanics, tunable values, what is left for later | `references/gdd.md` |
| `design/levels.md` | `studio-team:level-designer` | 120 lines | blockout plan, readability goals, the repeatable test route | `references/levels.md` |
| `design/narrative.md` | `studio-team:narrative-designer` | 60 lines | premise, characters, how the story reaches the player; only for a game with a story | `references/narrative.md` |
| `design/ux.md` | `studio-team:ux-designer` | 120 lines | control map, HUD, menus, feedback, accessibility options | `references/ux.md` |
| `design/test-plan.md` | `studio-team:qa-lead` | 120 lines | what "works" means per feature, test tables, playtest protocol, exit criteria, evidence rules | `references/test-plan.md` |

The templates are in `${CLAUDE_SKILL_DIR}/references/`. Each holds one block to copy and fill. Two more files there belong to
the look: `references/look-options.md` is the way to choose it, with up to three directions in the running game, and
`references/style-families.md` says what makes voxel, low poly, pixel art and other families hold or break.

## The marks

Every statement in a document starts with one of three marks. In the art bible the rule number comes first.

| Mark | Means | Needs |
| --- | --- | --- |
| `[decided]` | The user said it, or a project file shows it. | The source beside it: the user's words, or the file it was read from. |
| `[assumed]` | The owner chose it to keep the slice moving. The user has not confirmed it. | To be cheap to change. It is counted in the report to the user. |
| `[open]` | Nobody knows yet, and the answer changes the document. | To be written as a question. Nothing is built on it. |

- Engine, platform, genre and target frame rate are never `[assumed]`. They are `[decided]` from the
  project or the user, or they are `[open]`.
- `[open]` becomes `[decided]` when the user answers. `[assumed]` becomes `[decided]` when the user
  confirms it. A `[decided]` statement that newer words of the user or the present project files contradict is replaced,
  with the new source and date beside it, and named in the report. Nothing else moves a mark.

## Documents and records

A document is a plan. A record under `game-records/` is what happened. This skill adds no record and
no field: `studio-core:one-variable-iteration` is the single definition of the records.

| A document says | The record that holds what happened |
| --- | --- |
| `tdd.md`: the device, resolution and target frame rate the user chose | `game-records/baseline.json` (`device`, `resolution`, `target_fps`); measurements in `game-records/perf-log.jsonl` |
| `levels.md`: the repeatable test route | `game-records/baseline.json` (`scene`, `start`, `camera`, `seed`, `route`, `route_steps`) |
| `gdd.md`: a tunable value and its starting value | one entry per value tried in `game-records/iterations.md` |
| `art-bible.md` and `audio-direction.md`: the sources and licences intended | one entry per asset file in `game-records/asset-ledger.json` |
| `test-plan.md`: what "works" means and the playtest protocol | the `Check` and `Result` lines of an `iterations.md` entry; captures in `game-records/frames/` |

A document never holds a result. It names the record. When the two disagree about what was measured,
the record is right and the document is updated. A baseline value is never copied from an `[assumed]`
or `[open]` statement: the baseline takes a value from a project file or from the user, or it is `null`.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. With no project yet, the engine is the user's choice and stays `[open]` until
   they answer.
2. Choose the documents the task needs and no others. `studio-team:team-roster` gives the smallest
   team for each kind of task. `narrative.md` is written only for a game with a story.
3. Read what exists in `design/` and `game-records/`. Update an existing document in place and keep
   its `[decided]` statements that still hold. If `design/` holds files another tool wrote, for example a
   `design/gdd/` folder from a project template, read them as input and leave them unchanged.
4. Read the template of the document, copy its block and fill it. Keep the headings and their order. In a game with
   no art and no approved look, keep the look of the art bible `[assumed]`, and choose it by `references/look-options.md` as
   soon as the blockout can be played.
5. Scope every section to the first playable slice (`studio-core:playable-slice`). What goes beyond
   it gets one line and no design in the document's later section, if its template has one
   (`gdd.md`, `levels.md`, `narrative.md`, `ux.md`). In any other document it is left out and named
   in the report, for the producer's cut list.
6. Mark every statement. Give each `[decided]` its source.
7. Ask the user only a question whose answer changes the document, and at most one when a single
   document is written. A kickoff, which the user runs as `/studio-team:kickoff`, asks its own short
   list once for all its documents. Record the rest as `[open]`, the one that changes the most first.
8. Check the limit with `wc -l design/<file>.md`, and the words of the art bible with `wc -w`. Over the limit, cut the later section first; a
   document without one loses detail the slice does not touch. Never cut a mark or an open question
   to fit.
9. End the document with its "Next" line: the role or specialist that acts on it, and what it needs.
10. When two documents disagree, record the conflict in both owners' reports. A pillar in
    `design/vision.md` decides; if no pillar covers it, the user decides.
11. Close with `studio-core:verification-report`. Writing a document is not a test: say which files
    were written, what was read, and what was not checked.

## Verify

| Check | Expected |
| --- | --- |
| `wc -l design/*.md`, `wc -w design/art-bible.md` | every file is within its limit |
| `grep -c "\[decided\]\|\[assumed\]\|\[open\]" design/<file>.md` and a read of the file | every statement carries exactly one mark |
| `grep -n "\[assumed\]" design/*.md` | no line assumes an engine, a platform, a genre or a target frame rate |
| Read each `[decided]` line | it names the user's words or a project file |
| `git status --short` | only files under `design/` changed; nothing under `game-records/` and no game file |

Report which of these you ran and which you did not.

## Common mistakes

- Designing the whole game before one loop plays.
- Marking a guess `[decided]`.
- Taking 60 ms, 16.7 ms or 33.3 ms from the source notes as a target. They are examples.
- Writing a test result into a document instead of naming the record.
- Writing all ten documents for a one-line fix.
- Writing a narrative document for a game that has no story.
