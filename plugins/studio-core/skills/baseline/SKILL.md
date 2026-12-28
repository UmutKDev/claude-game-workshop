---
name: baseline
description: >-
  Records the fixed test conditions of a game project from its files and the user's answers, never a
  guessed value. Writes game-records/baseline.json.
disable-model-invocation: true
argument-hint: "[scene or route to fix, optional]"
---

# Baseline

Writes one file, `game-records/baseline.json`, in the user's game project. Every value in it is read from a
project file or given by the user. A value that is neither is written as `null`, never invented.

Source notes: the driving and flight test route, step 2 (record start position, light, camera distance
and the starting value of the random scatter; replay the same route after every change) and step 5
(same device, resolution and route for cost).

Scene or route named by the user, if any: `$ARGUMENTS`

## Do this

1. Read the engine and version: `node "${CLAUDE_PLUGIN_ROOT}/scripts/engine-detect.mjs"` from the
   project root. If more than one engine is found, ask which one the baseline is for. Change no
   version and no control.
2. Read the schema: `${CLAUDE_PLUGIN_ROOT}/skills/one-variable-iteration/references/baseline-schema.md`.
   It holds the field table, the rules and the places to look per engine.
3. If `game-records/baseline.json` exists, read it. This run is then an update: keep every field the user
   did not ask to change, and fill only fields that are `null` or named by the user.
4. Read what the project files hold: `scene`, `start`, `camera`, `light`, `seed`, `resolution`. Note
   the file each value came from. If the user named a scene or a route, use that one.
5. Ask once, in one message and in the user's language, for what could not be read. Always include
   `target_fps`, `device`, `route` and `route_steps` when they are still `null`. If the user does not
   know a value, it stays `null`.
6. Write the file with two-space indentation. Create the `game-records/` folder if it is missing. Write
   nothing else.
7. Show the result as a table: field, value, and where it came from (a file path, "user", or "not
   known").
8. On an update, list the fields that changed. If `device`, `resolution`, `route` or `seed` changed,
   tell the user that measurements recorded before this change cannot be compared with later ones.

## Verify

| Check | Expected |
| --- | --- |
| `node -e "JSON.parse(require('fs').readFileSync('game-records/baseline.json','utf8'))"` | exits 0 |
| Every non-null value | traced to a file path or to the user's answer |
| `target_fps` | `null`, or the number the user gave |
| `seed` when placement is random but not seeded | `null`, with a line in `notes` |
| Files changed by this run | `game-records/baseline.json` only |
| On an update | fields the user did not name are unchanged |

Report which of these you checked. Say plainly which fields are still `null` and what each one blocks:
without `target_fps` there is no frame budget, without `seed` scattered scenes cannot be compared,
without `route_steps` nobody can repeat the run.

## Common mistakes

- Writing 60 into `target_fps` because the source notes use it in an example.
- Filling `device` with the development machine when the game targets a handset. Ask.
- Choosing the best-looking spot as the start. The baseline should show the problem being worked on.
- Overwriting an existing baseline instead of updating it, which silently ends the old series.
- Converting units or angles to another convention. Keep the engine's own.
- Adding a seed to the game's code from this action. That is a change to the game, with its own
  iteration entry.
