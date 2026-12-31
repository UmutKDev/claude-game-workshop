---
name: unreal-hit-overlaps
description: >-
  Applies the hit contract in Unreal: begin-overlap with a per-swing set of hit actors, one
  delegate, effects spawned at the hit point along the hit normal. Use when one swing damages an
  actor twice, a miss plays the impact sound, or sparks appear in the wrong place or direction. Not
  for building the Niagara system (gamedev:unreal-niagara).
---

# Unreal hit overlaps

In Unreal, one swing damages one actor once, and damage, sound and sparks read the same delegate
payload. Sparks start at the hit point and leave along the hit normal. This skill is the Unreal
form of the hit contract: the weapon component, the hit point and normal, and the counting. It is
complete for Unreal by itself; the engine-neutral contract is named in step 2.

Source notes: post 14 (00:05.9 to 00:13.9, and 00:16.4), post 15 (00:08.8 and 00:14.2), the melee
hit test table, and the engine-choice paragraph (Unreal, `unreal-niagara`).

## Do this

1. Read the engine version from the project's `.uproject` (`studio-core:engine-version-check`).
   Keep the existing controls and effects.
2. If the hit-feel plugin is installed, load `hit-feel:hit-event-contract` for the engine-neutral
   contract and its tested kit. If it is not installed, name it to the user as a suggestion and
   continue with the three parts below.
3. Decide which fault it is. They have different fixes.
   - Damage count is wrong: parts 1 and 2.
   - Damage is right, sparks are misplaced or misdirected: part 3 only. Do not touch the damage path.
4. Reproduce and count before changing anything. Add a temporary log line where damage is applied.
   Ask the user to press Play and hold the weapon inside the target for several frames. With the
   editor connected, read the lines back with the log tool that `unreal-editor-loop` names for this engine version.
5. Search the project for every place that applies damage or spawns impact feedback
   (`OnComponentBeginOverlap`, `ApplyDamage`, the spawn calls, anim notifies). More than one trigger
   is the bug.
6. Apply the parts one at a time and re-count after each. The component is in
   `references/weapon-hit-component.md`, with the reason for each part: a `UBoxComponent` subclass
   that uses `OnComponentBeginOverlap`, a `TSet<TWeakObjectPtr<AActor>>` and one dynamic multicast
   delegate. Adapt it to the project's own classes; do not replace working code with it.

| Part | What the player notices | How | Test |
| --- | --- | --- | --- |
| 1. Collide only during active frames | A resting weapon never hurts anyone. | The weapon collider has collision off by default. The swing turns it on at the first active frame and off at the last, from code. An anim notify may ask for it; code decides, because of a broken-off attack the End can come late, inside the next one. | Walk the idle weapon into the target: 0 events. |
| 2. Per-swing set of actors | One swing costs the target one hit, however many of its components the blade touches. | A set of actors, emptied when a swing starts. The begin-overlap handler returns early for an actor already in the set. | Hold the blade inside for several frames: 1 event. |
| 3. One delegate with point and normal | Sound, sparks and the reaction agree on where the hit was and which way it faced. | The handler fills one struct and broadcasts one delegate. The spark listener spawns at `Point`, rotated to `Normal`. | A miss plays no contact sound. Sparks start on the target's surface and leave it. |

   A blade that hangs on a joint moves only while the joints are refreshed. The mesh of a Character refreshes them only
   when it was drawn within the last second, so an enemy behind the camera swings a weapon that stands still. Set
   `VisibilityBasedAnimTickOption` of every figure that can hit to `AlwaysTickPoseAndRefreshBones`, and keep update rate
   optimization off for it (read in the source of 5.9.0, not run).
7. For a Blueprint-only project the same three parts are: On Component Begin Overlap, a Set of
   Actor references, and one Event Dispatcher.
8. Know why sparks land in the wrong place. The begin-overlap event carries a sweep result, but it
   is filled only when the overlap came from a swept move. A blade carried by an animated bone
   overlaps without a sweep, so the point in that result is empty. Compute the point and normal
   from the target's collision: read `references/hit-point-and-normal.md` for the C++ and the
   Blueprint nodes.
9. Check the effect's own axis. A rotation built from the normal points the system's X axis along
   it. A system authored to emit along Z needs the rotation built from Z instead. If the gamedev
   plugin is installed, load `gamedev:unreal-niagara` for the system itself. If it is not, name it
   to the user as a suggestion and continue.

## Verify

| Situation | Expected |
| --- | --- |
| One swing, target stays inside for several frames | 1 broadcast |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | The game's rule decides: 1 each when a swing may strike several, 1 in all when it may strike one |
| One swing touching the target's capsule and its mesh | 1 |
| A swing that starts with the blade already inside the target | 1. If the count is 0, report it. |
| The same swing with the attacker outside the picture for more than a second | 1. If the count is 0, the joints were not refreshed |
| Hit on the target's left side, then on its right side | sparks start at each contact and leave the surface both times |
| Hit while the target stands away from the world origin | sparks at the target, not at the origin |

Count broadcasts in the log when the editor is connected. For spark position, use the capture tool that
`unreal-editor-loop` names for this engine version if it shows the play view; otherwise ask the user to look.
Remove the temporary log line afterwards. Report which rows were run, by whom, and which were not.

## Common mistakes

- Keying the set by component. A character with a capsule and a mesh then takes two hits per swing.
- Reading `SweepResult.ImpactPoint` when `bFromSweep` is false. Sparks then appear at the world
  origin or another unrelated place.
- Leaving "Generate Overlap Events" off on one of the two components and concluding the code is wrong. On the mesh of a
  Character it is off as preset.
- Emptying the set every tick, which removes the protection.
- Moving damage into `TickComponent` with `GetOverlappingActors`, for example to catch a swing that
  starts inside the target. It returns the same actor on every tick.
- Deduplicating by time instead of by swing. A fast second swing is swallowed.
- Spawning sparks from an anim notify. They then appear on a miss.
- Fixing a spark placement fault by editing the damage code.
