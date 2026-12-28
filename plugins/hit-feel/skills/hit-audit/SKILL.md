---
name: hit-audit
description: >-
  Searches combat code for damage, impact feedback, time-scale writes and input reads a freeze could
  swallow, and reports file, line and the rule each breaks. Reads only; writes nothing.
disable-model-invocation: true
argument-hint: "[path]"
---

# Hit audit

Finds and reports. It changes no file, runs no game and writes no record. Every finding carries a
file, a line, the rule it breaks and whether the code was read or only matched by a pattern.

Source notes: post 14 (00:05.9 to 00:13.9, 00:19 to 00:30.9), post 15 (00:08.8, 00:21.9), the melee hit test table and the second example task.

Path given by the user, if any: `$ARGUMENTS`

## The rules being checked

| Id | Rule | Skill that fixes it |
| --- | --- | --- |
| C1 | An attack has an identity: it begins and ends | `hit-event-contract` |
| C2 | A hit is (attack, target), counted once | `hit-event-contract` |
| C3 | One hit event; damage, sound, sparks and reaction subscribe to it | `hit-event-contract` |
| C4 | No hit event, no contact feedback and no damage | `hit-event-contract` |
| C5 | Nothing fires outside a swing | `hit-event-contract` |
| T1 | A freeze or slow motion ends on a clock that goes on during a freeze: real (unscaled) time or a count of main-loop ticks | `hitstop-and-time` |
| T2 | Restart and scene change put the time scale back | `hitstop-and-time` |
| T3 | One owner writes the time scale; overlapping requests resolve to the slowest and end on their own | `hitstop-and-time` |
| I1 | A command given around a freeze is handled once, by a policy decided in one place | `input-through-freeze` |
| F1 | Slow motion, fracture and combo finishers fire only on the chosen end condition | `finisher-conditions` |

## Do this

1. Scope: the path given, or the project root. Read the engine and version from project files
   (`studio-core:engine-version-check`). Answer in the user's language.
2. Skip generated and vendored folders: `node_modules`, `.godot`, `Library`, `Temp`, `Intermediate`,
   `Binaries`, `Saved`, `dist`, `build`.
3. Search with these regular expressions. Use the lines for the engine in use and the lines
   marked "any".

   ```text
   contact, Godot        area_entered|body_entered|get_overlapping_(bodies|areas)
   contact, Unity        On(Trigger|Collision)(Enter|Stay)(2D)?
   contact, Unreal       OnComponentBeginOverlap|OnComponentHit|GetOverlappingActors
   contact, web          intersects(Box|Sphere)   (plus the physics library's collision callbacks)
   damage, any           \w*[Dd]amage\w*\s*\(
   health, any           ([Hh]ealth\w*|[Hh][Pp])\s*[-+*/]?=[^=>]
   feedback, Godot       \.play\(|emitting\s*=|\.restart\(
   feedback, Unity       PlayOneShot|\.Play\(|Instantiate\(|SetTrigger\(
   feedback, Unreal      PlaySoundAtLocation|SpawnSystemAtLocation|SpawnEmitterAtLocation|PlayAnimMontage
   feedback, web         \.play\(|\.start\(
   time scale, any       (Engine\.(time_scale|TimeScale)|\.timeScale|CustomTimeDilation)\s*[-+*/]?=[^=>]|SetGlobalTimeDilation
   timers, any           create_timer|WaitForSeconds|Invoke\(|SetTimer\(|setTimeout
   edge input, any       is_action_just_pressed|GetButtonDown|GetKeyDown|[Ww]asPressedThisFrame|keydown|pointerdown
   fixed step, any       _physics_process|FixedUpdate
   restart, any          reload_current_scene|change_scene_to|LoadScene|OpenLevel|[Rr]estart
   ```

   The feedback, timer and restart lines are wide on purpose. Keep only matches that sit in hit
   handling, next to a time-scale write, or in the restart path.
4. Read the code around every kept match. A pattern match is a lead, not a finding.
5. Trace each hit from contact to effect. For every weapon or projectile answer: where does an
   attack begin and end, where is contact detected, what stops a second count, and from which
   callback each of damage, sound, sparks, flash, reaction, hit stop and shake is triggered.
6. Classify with the table below.

   | Seen in the code | Rule |
   | --- | --- |
   | Hit handling with no attack id and no begin or end | C1 |
   | Damage in a path that runs on every frame or physics step, with no per-swing set of targets | C2 |
   | A hit set that is cleared every frame, or duplicates filtered by elapsed time | C2 |
   | Damage and feedback triggered from different callbacks | C3 |
   | Contact sound, sparks or flash started from the animation timeline or the swing start | C4 |
   | A hitbox that stays live outside the active frames, or contact handled after the attack ended | C5 |
   | A freeze ended by a timer that runs on scaled time | T1 |
   | No reset of the time scale in the restart or scene-change path | T2 |
   | More than one place that writes the time scale, or an effect that saves and restores the old value. The `timeScale` of one animation action, mixer, tween or sprite is a playback speed and is not such a place | T3 |
   | An edge-triggered input read inside a fixed-step callback | I1 |
   | A command handled at press time and again from a buffer, or no decision at all for presses during a freeze | I1 |
   | Slow motion or fracture started without testing an end condition, or the condition tested in several places | F1 |

   A deliberate damage-over-time zone is not a C2 finding. List it under "Not findings" with one line.
7. For a large project, the search can be handed to the `hit-contract-auditor` agent. Give it the
   scope; it returns findings in the same format.

## Output

```
Hit audit: <scope>. Engine: <name and version as read from project files>.
Files searched: <count>. Patterns used: <rows>.

| # | File:line | What the code does | Rule | Why it breaks the rule | Basis |
| 1 | player/sword.gd:41 | applies damage inside _physics_process over get_overlapping_bodies() | C2 | no per-swing set; the target is counted on every step | read |

Rules with no finding: <ids>
Not findings: <file:line and the reason, one line each>
Not checked: <what could not be searched or read, and why>
Fix order: C2 and C3 first, then T1 to T3, then I1, then F1.
```

`Basis` is `read` when the surrounding code was read and the path traced, and `pattern` when only
the match was seen. The row above shows the format; it is not a finding.

## Verify

| Check | Expected |
| --- | --- |
| Every finding | Has a file, a line number that exists, a rule id and a basis |
| Every `read` finding | The quoted behaviour is in the file at that line |
| Files changed by this run | None |
| "Not checked" | Lists every folder, engine or pattern that was skipped |

State plainly that this audit read code and did not run the game. Whether a hit really doubles is
proven by counting in the running game (`hit-event-contract`) or by a test (`melee-hit-test`).

## Common mistakes

- Reporting every pattern match as a fault without reading the code.
- Calling the contract sound because one weapon is. Each weapon and projectile is traced on its own.
- Fixing while auditing. This run ends with the report.
- Leaving out what was not searched.
