---
name: melee-hit-test
description: >-
  Turns the melee hit table into automated tests in the project's own runner: swing start, valid
  contact, knockback, the end of hit stop and the finishing blow. Use when hit code, hit stop, the
  input buffer or a finisher changed, or a double-hit fix must stay fixed. Türkçe: vuruş testi
  yaz, isabet testini otomatikleştir, hasar bir kez mi uygulanıyor. Not for the fix itself
  (hit-event-contract).
---

# Melee hit test

Every row of the melee hit table becomes a test that runs without a person watching, in the runner
the project already has. Each test can fail, and what cannot be automated is listed as manual
instead of being called passed.

Source notes: the melee hit test table, the second example task (one swing 1, two swings 2, a miss 0), post 14 (00:05,9 to 00:13,9, 00:19 to 00:30,9) and post 15 (00:08,8, 00:21,9).

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and effects.
2. Find the test runner the project already uses. Do not add one.

   | Project | Runner to look for | Where it shows |
   | --- | --- | --- |
   | Godot | GUT or GdUnit4 | `addons/gut/` or `addons/gdUnit4/` |
   | Unity | Unity Test Framework | `com.unity.test-framework` in `Packages/manifest.json`, test assemblies |
   | Unreal | Automation tests | Automation test sources in a module of the project |
   | Web | `node:test` or vitest | `scripts` and `devDependencies` in `package.json` |

   If there is no runner, or no access to the project or a place to run it, say exactly what is
   missing and hand over the table in `references/test-table.md` as a manual test plan. That is a
   valid result; an invented pass is not.
3. Make the logic reachable without rendering. The hit ledger, the time-scale owner and the input
   buffer are plain logic when time is passed in as an argument. The kit reads no clock for this
   reason, so a test advances frames by hand.
4. Read the model before writing: `${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.test.mjs`.
   Run it once to see the shape: `node --test "${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.test.mjs"`.
5. Write the tests row by row from `references/test-table.md`. It gives, for each event in the
   table, the expected state, the test and the assertion, and names the kit test that shows it.
6. For a bug report, write the failing test first. For the double-damage report: hold the weapon
   inside the target for several frames, expect one damage event, watch it fail, then fix.
7. Prove each test can fail. Break the protection on purpose (clear the hit set every frame, time
   the freeze on scaled time), see the test go red, and restore the code.
8. Run the project's suite and keep the output.

If the project is Godot and the gamedev plugin is installed, also load
`gamedev:godot-gdscript-headless-testing` for running the suite without the editor; if it is not
installed, name it to the user as a suggestion and continue. For a browser game, the same applies to
`gamedev:web-game-playtest` when the test must go through real key or touch input.

## What each row needs

| Table row | Automated part | Stays manual |
| --- | --- | --- |
| Swing starts | With no target: zero hit events, zero damage, no contact sound requested | Whether trail and swing sound look and sound right |
| Valid contact | Several frames of overlap give one hit event; all listeners get the same event | Whether sound and contact coincide to the eye and ear |
| Target goes back | Next to a wall, the target's position never crosses the wall | Whether pose and push look right together |
| Hit stop ends | The freeze ends on real time for 0, 30 and 60 ms; the next command is handled once | Which of the three durations feels right |
| Finishing blow | Normal hit: no finisher. Final hit: one. After restart: time scale 1 | Whether the finisher reads well |

The wall row needs the project's physics, so it is an in-engine test, not a kit-style logic test.
60 ms appears in these tests because post 14's prompt used it. It is an example value, like 0 and 30.

## Verify

| Check | Expected |
| --- | --- |
| Each of the five rows | At least one automated assertion, or listed as manual with the reason |
| The four counts | One swing 1, two swings 2, a miss 0, one swing through two targets 1 each |
| Each test with its protection removed | Fails |
| Suite run | Command, pass and fail counts, and the engine version it ran on, recorded |

Report the exact command that was run and its counts. List separately every row that has no
automated test and every test that was written but not run. A test that was written and never
executed is unverified.

## Common mistakes

- Installing a test framework the project does not have.
- Testing through the renderer when the rule is plain logic.
- Reading the real clock inside the test, which makes the freeze tests flaky.
- Testing only the case that works: one swing, one hit. The miss, the second swing, the edges of
  the freeze and the restart are where the faults are.
- Writing a test that passes with the bug present.
- Reporting the kit's passing tests as proof that the game is correct.
