---
name: input-through-freeze
description: >-
  Decides once what happens to a command given right before, during and right after a hit stop, and
  tests that it is handled exactly once. Use when a press is lost or fires twice around a hit, or
  control feels broken after hit stop was added. Not for the length of the freeze
  (hitstop-and-time).
---

# Input through a freeze

What happens to a press made around a hit stop is a design decision. It is made once, in one place,
and tested at three moments. A strong hit then never costs the player their next command.

Source notes: post 14 (00:19 to 00:30.9), post 15 (00:21.9), the symptom row on a strong hit that breaks control, the melee hit test table, and the skill-selection row for a command lost after contact.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and bindings; this skill changes when a command is handled, not which key
   gives it.
2. Reproduce first. Give the same command at three moments and count how often it is handled:
   one frame before the freeze starts, in the middle of the freeze, one frame after it ends.
   Write the three counts down.
3. Choose the policy with the user if the project has not chosen one. The kit names three:

   | Policy | During the freeze | What the player notices | Fits |
   | --- | --- | --- | --- |
   | `latest` | Keeps only the most recent press | The last thing pressed happens when motion resumes | Most action games |
   | `all` | Keeps every press, in order | A string of presses plays out in order | Combo strings |
   | `drop` | Discards presses | Presses made during the freeze do nothing | A comparison case. This is the lost-command complaint |

4. Put the decision in one buffer between reading input and acting on it. The kit's `InputBuffer`
   (`${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.mjs`) is the model:

   | Call | Effect |
   | --- | --- |
   | `new InputBuffer({ windowMs, policy })` | `policy` is `latest`, `all` or `drop`. `windowMs` is how long a press stays valid, in the unit of `now` |
   | `press(command, now, frozen)` | Records a press with its time stamp, as the policy allows |
   | `consume(now, frozen)` | Returns nothing while `frozen` is true, and keeps the presses. Otherwise returns each buffered command once, skips presses older than the window and empties the buffer |
   | `clear()` | Drops every pending press |
   | `toJSON()` | The pending presses as plain data, so a test can see that a restart left none |

   Pass `true` as `frozen` to `consume` also while the character cannot act, for example during an
   attack in progress. Otherwise `consume` hands the press out in a step that cannot use it, and it
   is gone. If attack and dodge are allowed at different moments, give each its own buffer: out of a
   shared one, `consume` hands over the attack in a step that allows only the dodge, and the attack is gone.

   In a JavaScript game import the class. In another engine, port the idea.
5. Capture presses where they cannot be missed. Fixed-step and physics callbacks may not run at all
   while the time scale is 0, so a pressed-this-frame read made there is lost. Record the press in
   the engine's input event callback or per-frame update, and confirm in the installed version
   which callbacks still run during the freeze.
6. Pick one clock for the buffer, use it in every call and test it. The kit works with either:
   - The clock that ends the freeze (`hitstop-and-time`): real time or a count of ticks. A press ages
     during the freeze, so `windowMs` must be longer than the freeze plus the lead time to honour.
   - The count of game steps, which stops during a freeze. A press does not age in the freeze, and
     `windowMs` is a number of steps.

   The default of 150 is a starting value in milliseconds, not a number from the source notes. With
   ticks or steps, always pass a window.
7. Act only on what `consume` returns. A command handled at press time and again from the buffer
   is the double-fire bug.
8. Discard pending presses on restart, death, pause and scene change. With the kit, call
   `clear()`. Do not replace the buffer with a new one: an input handler that still holds the old
   buffer would go on writing presses nobody reads.

For action names, bindings, deadzones and rebinding: if the gamedev plugin is installed, load
`gamedev:input-systems` (or `gamedev:unity-input-system`, `gamedev:unreal-enhanced-input` for those
engines), and `gamedev:physics-tuning` for the fixed timestep; if it is not, name them to the user
as suggestions and continue. The source notes pair this fault with those two disciplines.

## Verify

The same command, one press per run, with a freeze in the middle:

| Press moment | `latest` | `all` | `drop` |
| --- | --- | --- | --- |
| One frame before the freeze | handled once | handled once | handled once |
| During the freeze | handled once, when motion resumes | handled once, when motion resumes | not handled |
| One frame after the freeze | handled once | handled once | handled once |

The attack that caused the freeze is usually still in its recovery when motion resumes. When that
recovery is longer than the window, the press lapses under `latest` and `all` too, and that is
correct, not the lost command of `drop`. Run the table with an attack that can be followed at once,
or count from the first step that allows an attack: a press within the window before that step is
handled once, in it.

Further checks:

| Check | Expected |
| --- | --- |
| Two different presses in one buffer during one freeze | `latest`: the second only. `all`: both, in order. `drop`: none |
| A press older than the window | Not replayed |
| Any single press | Never handled twice |
| Restart while a press is buffered | The press does not fire in the new run |

The kit asserts the three moments, the three policies, the window on both clocks, a press held
through an attack in progress and `clear()` on restart. Run it as the reference shape:
`node --test "${CLAUDE_PLUGIN_ROOT}/skills/hit-event-contract/kit/hit-kit.test.mjs"`, then write
the same test against the game's own input path (`melee-hit-test`). Use real key, button or touch
input where a playtest tool exists; a test that calls the handler directly skips the path that
loses the press.

Report which moments and policies were actually run and which were not.

## Common mistakes

- Leaving the outcome to whichever callback happens to run during the freeze.
- Reading pressed-this-frame in a fixed-step callback that is skipped at scale 0.
- Replaying a press long after the player made it. The window exists to prevent that.
- Shipping `drop` by accident, then tuning the freeze shorter to hide it.
- Testing only the middle of the freeze. The frames at its two edges are where presses get lost or
  doubled.
