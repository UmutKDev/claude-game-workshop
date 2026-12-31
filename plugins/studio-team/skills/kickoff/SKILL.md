---
name: kickoff
description: >-
  Takes a game idea through vision, GDD, TDD, art and audio direction, production plan and test
  plan, each scoped to the first playable slice. Writes seven documents under design/.
disable-model-invocation: true
argument-hint: "[idea]"
---

# Kickoff

Takes one game idea through seven short documents in a fixed order, in this context, and stops
before any game code is written. Each document keeps to its limit and to the first playable slice,
and every statement in it is marked decided, assumed or open.

Source notes: the rules under "How should Claude use this document?" (start from the user's goal and
the existing project; ask only about the point that changes the solution) and the third example task
(one player action, one goal, one fail condition, a quick retry; controls and camera first). The
seven documents and their order are this plugin's choice, not from the source notes.

The idea given by the user, if any: `$ARGUMENTS`

## The order

| # | Document | Written in the role of | Reads | Limit |
| --- | --- | --- | --- | --- |
| 1 | `design/vision.md` | game director | the idea, the project | 60 lines |
| 2 | `design/gdd.md` | game designer | the vision | 180 lines |
| 3 | `design/tdd.md` | technical director | the vision, the GDD, project files | 180 lines |
| 4 | `design/art-bible.md` | art director | the vision, the GDD | 120 lines, 1,200 words |
| 5 | `design/audio-direction.md` | audio director | the vision, the events of the GDD | 120 lines |
| 6 | `design/production-plan.md` | producer | all five | 120 lines |
| 7 | `design/test-plan.md` | QA lead | the GDD, the TDD | 120 lines |

`design/levels.md`, `design/narrative.md` and `design/ux.md` are not part of a kickoff. They are
written when the slice needs them; `studio-team:team-roster` says which role to use. If the user
asks for fewer than seven, write only those and list the rest as not written: seven documents are
the full kickoff, not a quota.

## Do this

1. Read the idea. If it is empty and the project holds no game, ask for the idea in one question
   and stop. If it is empty and a game exists, the goal is that game's first playable slice; say so.
2. Read the project: the engine and version (`studio-core:engine-version-check`), every file in
   `design/`, and the records in `game-records/`. In an existing project keep its engine, version
   and controls. Update an existing document in place and keep its `[decided]` statements.
3. Load `studio-team:design-documents`. It defines the marks, the limits and the relation to the
   records, and holds one template per document: `references/vision.md`, `references/gdd.md`,
   `references/tdd.md`, `references/art-bible.md`, `references/audio-direction.md`,
   `references/production-plan.md` and `references/test-plan.md`.
4. Collect the questions before writing anything. A question is asked only when its answer changes
   a document:

   | Question | Asked when | Changes |
   | --- | --- | --- |
   | Which engine or library? | no project exists yet | the TDD |
   | Which platform and input device? | the project does not show it | the vision, the TDD |
   | Which target device and frame rate? | the user has not said | the TDD, the test plan |
   | Which of two actions is the game? | the idea names more than one | the vision, the GDD |

   Ask them in one message, in the user's language, and no more than these four. An answer the
   user does not give becomes an `[open]` statement. Never fill it from an example, and never take
   the genre, the engine, the platform or a frame rate from a source post.
5. Write the documents in the order of the table, one at a time. For each: copy the block of its
   template, fill it, keep the headings and their order, and mark every statement.
   If the game has no art and no approved look yet, the look in the art bible stays `[assumed]`: the user chooses it later in the running game, by `references/look-options.md` of
   that skill. Say so in the report.
6. Scope each document to the first playable slice: one player action, one goal, one fail condition
   and a fast retry (`studio-core:playable-slice`). Anything beyond it gets one line in the
   document's later section if its template has one (of these seven only `gdd.md`); otherwise it
   is left out of the document and goes into the cut list of the production plan.
7. After each document run `wc -l` on it, and `wc -w` on the art bible. Over the limit, cut the later section first; a document
   without one loses detail the slice does not touch. Never cut a mark or an open question to fit.
8. If the four parts of the slice are still `[open]` after the vision, stop and ask: no later
   document can be written without them.
9. Read all seven documents once more and list where two of them disagree: a mechanic the TDD has
   no owner for, an event the audio direction names and the GDD does not raise, a layer the art
   bible wants and the budget has no room for, a feature the test plan cannot observe. Write the
   list into the "Conflicts between documents" table of the production plan. A pillar of the vision
   settles a conflict; if no pillar covers it, it is a question for the user.
10. Write no game code, no record under `game-records/` and no file outside `design/`. Install
    nothing.
11. Print the report below, in the user's language, and close as `studio-core:verification-report`
    describes: writing a document is not a test.

```text
KICKOFF: <the idea in one line>
ENGINE: <engine and version> [<file it was read from>] | not chosen, open question

| Document | Lines / limit | decided | assumed | open |
| --- | --- | --- | --- | --- |
| design/vision.md | <n> / 60 | <n> | <n> | <n> |
(one row per document written)

OPEN QUESTIONS: <at most five, the one that changes the most first> | none
CONFLICTS: <document against document, and what settles it> | none
NOT WRITTEN: design/levels.md, design/narrative.md, design/ux.md, and any of the seven that was skipped, with the reason
NEXT: <the first build step, for example the controls of the slice>
RAN: <files read, commands run>
NOT RUN: <what no document can show: nothing was built, played or measured>
```

The next step is building the slice (`studio-core:playable-slice`). If `engine-web` is installed and
the user chose a three.js build in the browser, the user can run `/engine-web:new-slice`; if it is
not, name it as a suggestion and continue. A multi-agent version of this command exists as
`/studio-team:preproduction`: the director writes the vision, the game designer the GDD, three
leads work from both in parallel, then the QA lead and the producer list the conflicts. It runs
only when the user asks for it. Do not start it from this command.

## Verify

| Check | Expected |
| --- | --- |
| `wc -l design/*.md` | each of the seven files is within its limit |
| `grep -c "\[decided\]\|\[assumed\]\|\[open\]" design/<file>.md` and a read of the file | every statement carries one mark |
| `grep -n "\[assumed\]" design/*.md` | no line assumes an engine, a platform, a genre or a target frame rate |
| Read each `[decided]` line | it names the user's words or a project file |
| `git status --short` | only files under `design/` changed |
| The report | it lists open questions and conflicts, or says there are none |

Report which of these you ran and which you did not.

## Common mistakes

- Asking ten questions before writing a line. Ask only what changes a document.
- Designing the full game. The documents describe one loop, and a list of what waits.
- Marking the engine or a frame rate `[assumed]` because an example used it.
- Padding a document to its limit. The limit is a ceiling.
- Starting to build before the report is printed.
- Treating seven written documents as progress on the game. Nothing has been played yet.
