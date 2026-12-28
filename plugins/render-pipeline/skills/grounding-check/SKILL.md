---
name: grounding-check
description: >-
  Diagnoses one floating object in order (contact, directional shadow, contact darkening) and
  reports the first failing step. Changes nothing in the game; saves one capture to
  game-records/frames/.
disable-model-invocation: true
argument-hint: "[object]"
---

# Grounding check

Diagnoses one object in a fixed order and changes nothing in the game. The result names the first
failing step, shows the evidence for it, and proposes one fix. Steps that were not looked at are
reported as not checked, never as passed.

Source notes: the symptom table row for the car that floats above the ground (post 01 at 00:18.3
and post 04 at 00:20.6), post 01 (00:20.5) and post 04 (00:18.1).

Object named by the user, if any: `$ARGUMENTS`

## The order

| Step | Question | Passes when |
| --- | --- | --- |
| 1 Contact | Does the wheel or base meet the surface? | No gap and no sinking, at rest and after a reset |
| 2 Directional shadow | Does the object cast a shadow in the light's direction, and does the shadow begin at the object? | The shadow falls on the side away from the light and touches the wheels or base |
| 3 Contact darkening | Is the join between object and ground darker, also where no directional shadow falls? | The join is darker in the shade spot as well as in the sun spot |

The order is the one the source notes give: wheel contact first, then the directional shadow, then
contact darkening at the base of rocks and kerbs. A later step cannot repair an earlier one. The
background for each step is in `light-and-grounding`.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Change no
   file of the game, no setting and no control. Answer in the user's language.
2. Settle on one object. If the input is empty, ask which object. If the user named several, take
   the first and list the others as queued.
3. Fix the view. Use the camera from `game-records/baseline.json`. If the file is missing, say so, use
   the game's normal play camera, and note in the report that the view is not a recorded baseline.
   Pick a sun spot and a shade spot on the route. The camera angle is the same at both.
4. Step 1, contact. Use numbers where the project has them: the lowest point of the visible wheel
   or base against the ground height under it, visible wheel radius against physics radius,
   suspension rest length, the model's pivot. Where there are no numbers, capture a low side view
   at ground level. Check at rest and after a reset.
5. If step 1 fails, stop. Do not go on to shadows: a shadow drawn under a real gap confirms the gap.
6. Step 2, directional shadow. Read the scene: is there a directional light that casts, does the
   object cast, does the ground receive? Capture the sun spot. Look at where the shadow begins. A
   shadow that starts away from the wheel is a fail even though a shadow exists.
7. If step 2 fails, stop.
8. Step 3, contact darkening. Read whether ambient occlusion or a baked equivalent is on. Capture
   the shade spot from the same camera angle, and look at the join under the object and at the
   base of the nearest rock or kerb.
9. Save one capture, the one that shows the first failing step (the side view for step 1, the sun
   spot for step 2, the shade spot for step 3), as `game-records/frames/NN-<change>-before.png`, the
   naming of `studio-core:one-variable-iteration`. `NN` is the number the next entry in
   `game-records/iterations.md` will have, and `<change>` is the short name of the fix that step 10
   proposes (`08-shadow-before.png`). It is the "before" frame of that fix: name the file and the
   spot in the report, so that the "after" frame is taken from the same spot under the same name.
   Show the other captures in the reply and do not save them. If no step fails, no fix and no
   entry follow: save none. Use the capture path the project already has. If nothing in this
   session can capture a frame, ask the user for the views you need and mark every step you could
   not see as "not checked".
10. Report in the format below. Propose one fix for the first failing step and say how it is
    applied: the method is in `light-and-grounding`, and for a shadow or contact darkening layer
    the user can run `/render-pipeline:add-layer`. Do not apply it in this run, and write no entry
    to `game-records/iterations.md`: nothing was changed.
11. For where a switch or value lives in the project's engine, use the engine plugin for it. If
    it is installed, load `engine-godot:godot-layer-switches`,
    `engine-unity:unity-layer-switches`, `engine-unreal:unreal-layer-switches` or
    `engine-web:web-layer-switches`. If it is not, name it as a suggestion and find the switch in
    the project's own code.

## Report format

```text
Grounding check: <object>
Engine: <name and version read from the project>
View: <baseline camera | play camera, no recorded baseline>; sun spot <where>, shade spot <where>

1 Contact             pass | fail | not checked   <evidence: numbers, or what the capture showed>
2 Directional shadow  pass | fail | not checked   <evidence>
3 Contact darkening   pass | fail | not checked   <evidence>

First failing step: <1, 2, 3 or none>
Saved: <game-records/frames/NN-<change>-before.png, taken at <spot> | nothing, and why>
Fix to try next: <one sentence, one change>
Ran: <what was actually read, measured or seen>
Not checked: <what was not, and why>
```

A step after the first failure is "not checked". If all three pass and the object still seems to
float, say so and point to `surface-detail` for a collision surface that does not follow the
visible ground. For scale and pivot after an export from Blender: if the blender-bridge plugin is
installed, point to `blender-bridge:blender-export-check`; if it is not, name it as a suggestion.

## Verify

| Check | Expected |
| --- | --- |
| Files of the game changed by this run | None. At most one capture was added under `game-records/frames/`, named `NN-<change>-before.png` after the proposed fix; none when every step passed. |
| Each "pass" or "fail" | Backed by a number read from the project or by a capture that was seen |
| Sun and shade captures | Same camera angle |
| Steps after the first failure | Marked "not checked" |
| The proposed fix | One change, for the first failing step only |

The success test for the later fix comes from the source notes: at the same camera angle the
vehicle sits on the ground in both shade and sun. Report which checks you ran and which you could not.

## Common mistakes

- Starting with the shadow because it is the most visible part.
- Marking step 3 as passed from the sun spot alone. In sun the directional shadow hides whether
  contact darkening exists.
- Reporting "pass" for a step that was read from settings but never seen in a frame, without saying so.
- Fixing while diagnosing. The fix is a separate, recorded step.
- Proposing three fixes at once. Then no single one can be judged.
