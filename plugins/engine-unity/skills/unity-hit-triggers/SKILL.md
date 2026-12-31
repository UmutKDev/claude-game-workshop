---
name: unity-hit-triggers
description: >-
  Applies the hit contract in Unity: a trigger hitbox enabled only during active frames, a
  per-swing set of targets, one event carrying the hit data. Use when a melee swing damages twice,
  a miss plays the contact sound, sparks and damage disagree, or OnTriggerEnter hit detection is
  being wired. Not for layers or Rigidbody setup (gamedev:unity-physics).
---

# Unity hit triggers

In Unity, one swing damages one target once, and damage, sound and sparks read the same event
payload. This skill is the Unity form of the hit contract: the `WeaponHitbox` script, the engine
details that change the count, and the counting. The engine-neutral contract is in the `hit-feel`
plugin.

Source notes: post 14 (00:05.9 to 00:13.9), post 15 (00:08.8 and 00:14.2), the melee hit test
table, and the engine-choice paragraph (Unity, `unity-physics`). The bridge used here for
counting, MCP for Unity, is not in the source notes; this plugin was added at the owner's request.

## Do this

1. Read the editor version from `ProjectSettings/ProjectVersion.txt`
   (`studio-core:engine-version-check`). Keep the existing controls and effects. The names below
   are Unity 6 (6000.x) C# for 3D physics, and nothing here was compiled: confirm each call
   against the installed version. A 2D game uses `OnTriggerEnter2D(Collider2D other)` and
   `OnTriggerStay2D`. 3D and 2D physics do not interact, so use the pair the project already uses.
2. Read `references/weapon-hitbox.md` in this skill's folder. It holds the `WeaponHitbox` script
   and the listener wiring. If the hit-feel plugin is installed, also load
   `hit-feel:hit-event-contract` for the engine-neutral contract. If it is not installed, name it
   to the user as a suggestion and continue: the three parts below are complete without it.
3. Reproduce and count before changing anything. The weapon stays inside the target for several
   frames; count the damage events. With the bridge connected and steps 2 to 4 of
   `engine-unity:unity-editor-loop` done: add a temporary `Debug.Log` where damage is applied,
   with a fixed marker, the attack id and the target name in the message. Call `refresh_unity`
   with a compile request and read the console for compile errors; without it play mode can start
   on the code from before the edit and the count reads 0. Then call `manage_editor` with `play`,
   ask the user to make the swing and say when it is done, then call `read_console` with
   `filter_text` set to the marker and a `count` above its default of 10, then `manage_editor`
   with `stop`. Count the lines. The tool names are from MCP for Unity v10.4.0 as read in its
   repository, not from a running server.
4. Search the project for every place that applies damage or plays impact feedback
   (`OnTriggerEnter`, `OnTriggerStay`, `OnCollisionEnter`, `OnCollisionStay`, `Physics.Overlap`,
   the damage method). More than one trigger is the bug. Damage or a health change inside a Stay
   message is a candidate for the double hit.
5. Apply the three parts one at a time and re-count after each.

| Part | What the player notices | How | Test |
| --- | --- | --- | --- |
| Hitbox enabled only during active frames | A resting weapon never hurts anyone. | The hitbox collider is a trigger and is disabled in `Awake`. `BeginAttack()` enables it at the first active frame and `EndAttack()` disables it at the last, both called by the attack's own code; an Animation Event may ask for it. The handler also tests a plain `active` flag. | Walk the idle weapon into the target: 0 events. |
| Per-swing set | One swing costs the target one hit, however long the blade stays inside. | A `HashSet<GameObject>`, cleared in `BeginAttack()` and `EndAttack()`. `Add` returns false for a target already in it, and the handler returns. | Hold the blade inside for several frames: 1 event. |
| One event with data | Sound, sparks and the reaction agree on where the hit was. | One event, `HitLanded`, whose `HitInfo` holds attack id, target, damage, point and direction. Damage, contact sound, sparks and reaction are separate listeners. | A miss plays no contact sound. Sparks start at the reported point. |

6. Get these Unity details right. Each one changes the count or the place of the effect.
   - Raise the event from `OnTriggerEnter`, never from `OnTriggerStay`. Enter is sent once, when
     the overlap begins. Stay is sent on every physics step while the overlap lasts.
   - Enter alone is not enough. A target with two colliders raises it twice, and a blade that
     leaves and re-enters during one swing raises it again. The set is what makes the rule hold.
   - Key the set by the character, not by the collider: `other.attachedRigidbody.gameObject` when
     there is a Rigidbody, otherwise `other.gameObject`. Change that line if the project
     identifies characters another way, for example by a component on the root.
   - Trigger messages carry no contact data. `other.ClosestPoint(transform.position)` stands in
     for the contact point, so put the hitbox object on the striking part of the blade.
   - Direction is the hitbox's movement since the previous physics step, kept in `FixedUpdate`.
     Sparks read it from the payload; they do not compute their own.
   - Trigger messages are sent only when at least one of the two objects has a `Rigidbody` (a
     kinematic one is enough) and the hitbox collider has Is Trigger set. Check this first when
     `OnTriggerEnter` never fires.
   - An Animation Event reaches scripts on the GameObject that holds the Animator. When the hitbox
     sits on a child weapon, put a small forwarding method on the animated object. An attack that is
     broken off may never reach its closing event, and a blend tree sends the events of all its clips:
     call `EndAttack()` in code wherever the attack can be interrupted. `OnStateExit` comes after the
     blend out, so it is a net and not the end.
   - A hitbox on a joint stands still when the Animator does not write joints. Set
     `animator.cullingMode = AnimatorCullingMode.AlwaysAnimate` on every figure that can hit.
7. Start the swing sound and the weapon trail in `BeginAttack()`, not in a `HitLanded` listener.
   They belong to the swing and also play on a miss.
8. If the gamedev plugin is installed, also load `gamedev:unity-physics` for layers, the collision
   matrix and Rigidbody setup. If it is not, name it to the user as a suggestion and continue.

## Verify

| Situation | Expected `HitLanded` count |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | The game's rule decides: 1 each when a swing may strike several, 1 in all when it may strike one |
| Idle weapon pushed into the target, no swing | 0 |
| One swing into a target with two colliders under one Rigidbody | 1 |
| A swing that starts with the blade already inside the target | 1 |

The last row depends on the engine reporting an overlap that already exists when the collider is
enabled. Test it in the installed version. If it gives 0, report it and solve it with the physics
skill, not by moving damage into `OnTriggerStay`.

Count with `read_console` when the bridge is connected. Otherwise ask the user to press Play and
read the Console window with its Collapse option off, because Collapse merges identical lines.
Where the project has a test runner, the same rows can be written as tests;
`engine-unity:unity-editor-loop` says how to run them through the bridge. Remove the temporary
`Debug.Log` afterwards. Report which rows were run, by whom, and which were not.

## Common mistakes

- Applying damage in `OnTriggerStay`, or from an overlap query in `Update` or `FixedUpdate`. That
  is one hit per step.
- Keying the set by collider. A character with a body collider and a hurtbox then takes two hits
  per swing.
- Clearing the set in `Update`, which removes the protection.
- Deduplicating by time instead of by swing. A fast second swing is swallowed.
- Playing the contact sound from an Animation Event. It then plays on a miss.
- Wiring sparks to a second callback such as `OnCollisionEnter` on the target, beside the event.
- Counting from the default 10 console entries and reporting that number as the count.
- Leaving the editor in play mode or the temporary log in the code.
- Counting from memory of the run instead of from the console.
