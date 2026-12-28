---
name: add-juice
description: >-
  Adds one impact layer to a hit that obeys the hit contract, with the same checks before and after.
  Writes game files, captures in game-records/frames/ and one game-records/iterations.md entry.
disable-model-invocation: true
argument-hint: "[layer]"
---

# Add juice

Adds one impact layer and nothing else. It starts only when the hit contract holds, because a layer
on a broken hit hides the fault. The step ends with the same checks repeated and a recorded
decision: keep or revert.

Source notes: post 14 (00:05.9 to 00:13.9, 00:19 to 00:30.9) and its prompt, post 15 (00:08.8, 00:21.9), and the melee hit test table.

Layer named by the user, if any: `$ARGUMENTS`

This is the change loop of `studio-core:one-variable-iteration`, narrowed to one impact layer. That
skill is the single source for the records under `game-records/` and for the entry format used in step 11.

## Layers

| Layer | Subscribes to | Read first | Named check |
| --- | --- | --- | --- |
| `hit-flash` | Hit event | `impact-layers` | One flash per hit event, none on a miss |
| `hit-reaction` | Hit event | `impact-layers` | Visible with knockback turned off |
| `knockback` | Hit event | `impact-layers` | Beside a wall the target does not pass through the surface |
| `impact-sound` | Hit event | `impact-layers` | Silent on a miss; sound and contact coincide |
| `weapon-trail` | Swing start and end | `impact-layers` | Plays on a miss too; nothing reads it as contact |
| `sparks` | Hit event | `impact-layers` | At the contact point, flying the way the blade travels, in both swing directions |
| `hit-stop` | Hit event | `hitstop-and-time`, `input-through-freeze` | Ends on a clock that goes on during the freeze; the next command is handled once |
| `camera-shake` | Hit event | `impact-layers` | With shake off, the hit still reads |
| `radial-blur` | Hit event | `impact-layers` | The next threat stays readable; cost measured |
| `emissive-weapon` | Weapon state | `impact-layers` | Not confused with the target's hit flash |
| `slow-motion` | Finisher event | `finisher-conditions`, `hitstop-and-time` | Not on a normal hit; time scale 1 after restart |
| `fracture` | Finisher event | `finisher-conditions` | Only on the end condition; enemy whole after restart; cost measured |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and effects. Answer in the user's language.
2. Settle on one layer. If the input is empty, ask what the player is missing in the hit and offer
   two or three layers from the table. If it names several, take the first, list the others as
   queued and say so. If it names something not in the table, list the valid names.
3. Check the hit contract. All three must hold:
   - The code has one hit event, and damage plus every existing hit effect subscribe to it.
   - One swing held inside the target for several frames gives 1 damage event, two swings give 2,
     a miss gives 0. Count now, by an existing automated test that is run in this session or in
     the running game. A count from memory or from an earlier session does not qualify.
   - An attack begins and ends, and contact outside it does nothing.
4. If any of the three fails or cannot be established, stop. Do not add the layer. Tell the user
   which one is missing and why the layer waits: a layer subscribed to a hit that fires twice fires
   twice, and a layer with its own trigger plays on a miss, so the new effect would hide the fault
   it sits on. Point to `hit-event-contract` for the fix, and say that the user can run
   `/hit-feel:hit-audit` for a full list.
5. Load `game-records/baseline.json`. If it is missing, stop and record one first, as
   `studio-core:one-variable-iteration` describes; the user can also run `/studio-core:baseline`.
   The comparison needs the same attack, target, start positions, camera and light both times.
6. Read the skills in the "Read first" column. Then state, before any edit: the one change, what
   the player should notice, and the named check.
7. Record "before": the three counts from step 3, the named check as it stands without the layer,
   and a capture of the hit from the baseline view where a capture path exists, saved as
   `game-records/frames/NN-<change>-before.png`. NN is the number of the entry step 11 will write. For
   `radial-blur`, `fracture` and particle-heavy `sparks`, also a frame-time measurement: if the
   `perf-budget` plugin is installed, load `perf-budget:benchmark-route`; if it is not, name it to
   the user as a suggestion, continue, and write "cost not measured".
8. Implement the layer as one more subscriber, behind a switch that can be turned off at run time.
   Read the contact point and direction from the event. Add no second trigger, change no damage
   code and touch no other layer. The `combat-feel-engineer` agent can do this step in a separate
   context.
9. Record "after" under the same conditions: the same counts, the named check, the capture as
   `game-records/frames/NN-<change>-after.png`, and the measurement if one was taken before.
10. Decide. Keep the layer when the counts are unchanged, the named check passes and nothing the
    player must read was lost. Otherwise revert this step's edits only.
11. Append one entry to `game-records/iterations.md`, in the only format allowed there:

    ```markdown
    ## 04 · 2026-12-28 · sparks on sword contact
    - Change: spark burst subscribed to the hit event; nothing else touched.
    - Player should notice: where the blade landed and which way the force went.
    - Check: counts for one swing, two swings and a miss; left-to-right and right-to-left swing from the baseline view.
    - Result: ran the counts before and after (1, 2, 0 both times) and both swing directions; sparks follow the blade. Not run: frame time on the target device.
    - Decision: keep
    ```

    The values are an example. Use today's date and the next free number. `Result` separates what
    was run from what was not, and carries the reason for a revert. `Decision` is `keep` or
    `revert`. Counts and what was seen go inside `Check` and `Result`; add no other field.
12. Stop. Report the decision and the queued layers. The next layer is a new run of this action.

## Verify

| Check | Expected |
| --- | --- |
| Counts before and after | Identical: 1 for one swing, 2 for two, 0 for a miss |
| A swing that misses, with the layer on | The layer does not fire, unless it is `weapon-trail` or `emissive-weapon` |
| Switch off | The hit behaves as in the "before" record |
| Edits in this run | One layer. No change to damage, to the hit event or to another layer |
| `game-records/iterations.md` | One new entry with the heading and all five lines, naming one change |
| Captures, where one could be taken | `game-records/frames/NN-<change>-before.png` and `-after.png`, NN equal to the entry number |
| Cost, for the heavier layers | Two measurements under the same conditions, or the words "cost not measured" |

Report which of these were run and which were not, in the user's language. A layer that was coded
but not seen in the running game is reported as unverified.

## Common mistakes

- Adding the layer "for now" although the contract check failed.
- Giving the layer its own overlap test or animation trigger instead of the hit event.
- Adding a second layer because it is small: sparks plus a little shake.
- Tuning damage or knockback values while adding a visual layer.
- Copying 60 ms, or any other number from the posts, as the setting.
- Writing the entry before the "after" checks were run.
