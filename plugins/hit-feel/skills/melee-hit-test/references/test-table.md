# The melee hit table as tests

The first three columns reproduce the melee hit test table in the source notes.
The fourth column is the assertion that makes each row automatic. Use it as a test list when the
project has a runner, and as a manual test plan when it does not.

| Event | Expected state in the game | Test | Automated assertion |
| --- | --- | --- | --- |
| The swing starts | The weapon trail and the swing sound may play | With no target present, no hit sound and no damage occur | After a full swing with no contact: hit events = 0, damage applied = 0, contact sound requests = 0 |
| A valid contact happens | For the same attack and target the damage rule runs once. Contact sound, reaction pose and sparks use the same contact information | Check that one hit is not counted again while the sword stays inside the target for several frames | After N frames of overlap in one swing: hit events = 1, health dropped by one hit's damage, every listener received the same event |
| The target goes back | Reaction animation and physical push are tuned separately | Next to a wall, check that the target does not pass through the surface | After the knockback has played out beside a wall: the target is on the near side of the wall in every frame |
| The hit stop ends | Motion continues. How the next input is handled is decided beforehand | Compare 0, 30 and 60 ms on the same attack. 60 ms is only the value in post 14's prompt | For 0, 30 and 60 ms: time scale is back to its earlier value at that many real milliseconds; a command given before, during or after is handled once |
| The finishing blow | Slow motion and fracture start only on the chosen end condition | Compare a normal hit, the final hit and the time scale after a restart | Normal hit: finisher events = 0. Final hit: finisher events = 1. After restart: time scale = 1 |

## Counts for the contact row

| Situation | Damage events | From |
| --- | --- | --- |
| One swing, target stays in the hitbox for several frames | 1 | Source notes, second example task |
| Two separate swings | 2 | Source notes, second example task |
| A swing that misses | 0, and no contact sound | Source notes, second example task and first table row |
| One swing through two targets | 1 each, or 1 in all when the game's rule is one target per swing | Added by this marketplace's hit contract |

## Row by row

Each block gives the arrangement, the action and the assertion in engine-neutral steps, then the
test in `kit/hit-kit.test.mjs` (in the `hit-event-contract` skill) that shows the same thing in
runnable form. Port the steps to the project's runner; do not copy the JavaScript into another
engine.

### 1. The swing starts

- Arrange: an attacker, no target in reach. Count hit events, damage and contact-sound requests.
- Act: begin the swing, advance through all of its active frames, end the swing.
- Assert: all three counts are 0. The swing sound and trail may have started.
- Kit test: `a miss produces no hit event, so no contact sound and no damage`.
- Also assert that contact reported after the swing ended does nothing.
  Kit test: `contact after the swing ended, or for an unknown swing, is ignored`.

### 2. A valid contact happens

- Arrange: a target with known health. Subscribe a damage listener and a sound listener to the hit
  event.
- Act: begin one swing. Report contact with the target on six consecutive frames. End the swing.
- Assert: health dropped by exactly one hit. The sound listener ran once. Both listeners received
  the same event object or the same contact point and direction.
- Kit tests: `one swing that overlaps the target for several frames deals damage once`,
  `every subscriber receives the same frozen event`.
- Repeat with two swings and expect two hits. Kit test: `two separate swings deal damage twice`.
- Repeat with two targets in one swing and expect the count of the game's rule. For one hit each:
  Kit test: `one swing can hit two different targets once each`.

### 3. The target goes back

- Arrange: the target standing next to a wall, the attacker on the open side, in the project's own
  physics.
- Act: land one hit and advance until the knockback has ended.
- Assert: in every frame the target is on the near side of the wall. Separately, run the same hit
  with knockback distance set to zero and assert that the reaction pose still plays: pose and push
  are two settings.
- Kit test: none. This row needs the engine's physics, so it is written in the engine.

### 4. The hit stop ends

- Arrange: a time-scale owner with a clock the test controls. An input buffer with the chosen
  policy.
- Act: for each of 0, 30 and 60 ms, request a freeze at a known time and read the scale one
  millisecond before the end and at the end. Then, for a 60 ms freeze, give one command one frame
  before it, in the middle of it, and one frame after it, in three separate runs.
- Assert: the scale is 0 before the end and back to its earlier value at the end. In each of the
  three runs the command is handled exactly once (or zero times in the middle run under `drop`).
- Kit tests: `hit stop of 0, 30 and 60 ms ends on real time and returns to full speed`,
  `the same command given just before, during and just after a 60 ms freeze is handled once each time`,
  `buffer policies: latest keeps one, all keeps order, drop discards presses made while frozen`,
  `a press older than the buffer window is not replayed`.
- Also buffer a press, restart the run, and assert that the press does not fire in the new run.
  Kit test: `clearing the buffer on restart drops a press from the previous run`.
- Manual part: play the three durations on the same attack and record which one reads best. State
  the frame rate; `60 ms is 1.8 frames at 30 FPS and 3.6 at 60 FPS` is the kit test for that sum.

### 5. The finishing blow

- Arrange: a target whose health makes the end condition false for the first hit and true for the
  second. Count finisher events.
- Act: land the first hit, then the second. Then start the finisher again and restart the run in
  the middle of its slow motion.
- Assert: finisher events are 0 after the first hit and 1 after the second. During the final hit
  the scale is the slow-motion value once any hit stop has ended. After the restart the scale is 1
  and the target is whole.
- Kit tests: `slow motion and hit stop combine to the slowest, then unwind independently`,
  `restart clears a finisher that is still running`.
- The end condition is the project's own rule. The kit does not test it.

## What these tests do not show

- That the hit feels good. They show that the rules hold; the feel is judged by playing against the
  fixed frame.
- That sound and contact coincide. Check that in two passes, one following only the sound and one
  following only the screen, with levels kept close between the versions being compared.
- That a freeze lasted a given time on screen. Log the game's real clock at the start and end of the
  freeze; a recording does not prove it.
