# Figures that move in Godot

The Godot form of `character-motion:figure-motion`. Load that skill first if the `character-motion` plugin is installed; if it is not, name it to the user as a
suggestion. It holds the rules, the lengths of changes and the check. This page says what Godot does with them.

Read on 2026-12-31 in the source, the class reference and the manual of 4.8. **Nothing here was run**: no Godot was at hand. Confirm in the project's own version, above
all what stands without a link.

## Which clock

| What | Set | Why |
| --- | --- | --- |
| The body | `_physics_process`, moved by code | it answers in the next step |
| `AnimationTree`, clips that stay on the spot | leave `callback_mode_process` at idle | joints are not interpolated between two physics steps: on the physics clock they step visibly on a fast screen |
| Root motion | `callback_mode_process = PHYSICS`, `root_motion_local = true`, then `velocity = quaternion * get_root_motion_position() / delta` | in idle mode the movement is cleared at every drawn frame, so a script on the physics step loses some or takes it twice |
| Tests and a game that repeats exactly | `MANUAL` and `advance(1.0 / 60)` | the same clip poses at every run. Leg solvers and springs keep the skeleton's own clock |

Root motion only for single moves whose way matters, such as a lunge. At the end of a clip that does not loop the last step is wrong up to 4.8 (a repair is open for 4.9).

## What bites

- **`play()` is a cut.** The preset blend time of `AnimationPlayer` is 0. Give one: `play(&"hit", 0.05)`, or `set_blend_time(from, to, seconds)` for a pair.
- **Walk and run drift apart** in a blend space. Since 4.7 set `sync_mode` to `SYNC_MODE_CYCLIC_MUTABLE`; the preset does not keep them in step. Every point has to be a plain
  `AnimationNodeAnimation`, or the whole tree stops without a word. `SYNC_MODE_CYCLIC_CONSTANT` does nothing until `cyclic_length` is above 0. In 4.3 to 4.6: `use_custom_timeline`, `stretch_time_scale`
  and one `timeline_length` on each clip, with `sync` on.
- **Method keys are hints.** They are called for every clip that still has any weight, so a blow that was broken off can open its hit area while it fades, and two walks in a blend call two
  footsteps. In a tree at a low frame rate the last key of a clip that does not loop can come twice ([issue 112860](https://github.com/godotengine/godot/issues/112860), open). Let the rules count steps.
- **`animation_finished` never comes** for a clip that was broken off by another `play()`. `await` on it then waits for some later clip.
- **A limb jumps to the rest pose** in a tree when one of two clips has no track for it. Give both the same tracks; `RESET` is ignored for skeleton joints.
- **`advance_expression`** is worked out on the tree itself until `advance_expression_base_node` points at the body. An expression that fails says nothing.
- **Freezing one figure:** `process_mode = PROCESS_MODE_DISABLED` on the tree, or `speed_scale = 0` on an `AnimationPlayer` without a tree. A tree has no `speed_scale`; a `TimeScale` node at its root slows it.
  Do not switch `active` off and on, that begins again at 0. Leg solvers and springs run on the skeleton's own clock and go on.

## Clips from a file

- The loop comes from the name: `-loop`, `_loop`, `-cycle`, `_cycle` at the end. The glTF reader also loops every clip whose name begins or ends with "loop" or "cycle": `Motorcycle` loops.
- An entry for a clip under `_subresources/animations` in the `.import` file switches the loop off unless it says `settings/loop_mode`. The entry has the name after the ending was cut.
- Figures from two makers: a `BoneMap` with `SkeletonProfileHumanoid` on import renames joints and brings the rest poses together. An A-pose also needs `fix_silhouette`. Leave "Except Bone Transform" off: it
  deletes the tracks it is meant to keep ([issue 123782](https://github.com/godotengine/godot/issues/123782)).
- A clip changed in `EditorScenePostImport` is not in the file that was saved: [the saving comes first](https://github.com/godotengine/godot/issues/85738).
- A mesh added by script stays stiff since 4.6: its `skeleton` path is empty now. Set it.

## Looks, feet, hair

Children of `Skeleton3D`, worked from top to bottom after the clip: `LookAtModifier3D` (chest above head), `TwoBoneIK3D` for legs (4.6), its foot turned by a `CopyTransformModifier3D` with position
and scale switched off, `SpringBoneSimulator3D` last. `SkeletonIK3D` is deprecated.

- `TwoBoneIK3D` needs a pole node and does not turn the foot: without the second node it tilts, on flat ground too.
- `get_bone_global_pose()` in `_process` gives the pose of the clip, before the modifiers. The final one is there while `skeleton_updated` is sent, or on a `BoneAttachment3D`.
- Springs swing differently at another frame rate. `modifier_callback_mode_process = PHYSICS` on the skeleton cures it, at the price of visible steps on fast screens. Call `reset()` after a teleport (conclusion).
- `physical_bones_start_simulation(["Hips"])` lets everything below fall. A name that is no joint lets the whole body fall.

## Drawn frames

`AnimatedSprite2D.play()` with another name begins at picture 0. To go on in the same step of the walk: `play(&"run")`, then `set_frame_and_progress(frame, progress)` with the two values read before.

## The pose log for the check (not run)

```gdscript
# Godot 4.8. One line for a figure and step. Joints that only steer the authoring rig are left out.
func pose_line(step: int, who: String, state: String, skeleton: Skeleton3D) -> String:
    var joints := {}
    for i in skeleton.get_bone_count():
        var bone := skeleton.get_bone_name(i)
        if bone.contains("IK") or bone.containsn("control"):
            continue
        var p := (skeleton.global_transform * skeleton.get_bone_global_pose(i)).origin
        var q := skeleton.get_bone_pose_rotation(i)
        joints[bone] = [p.x, p.y, p.z, q.x, q.y, q.z, q.w]
    # false: keep the order. Sorted names would put another joint than the hips first
    return JSON.stringify({"step": step, "who": who, "state": state, "joints": joints}, "", false)
```

The first joint counts as the body, so the skeleton has to begin with the root or the hips. Store the lines with `FileAccess.open("user://poses.jsonl", FileAccess.WRITE)`. A run with `--headless` works out poses, so this needs no graphics card and runs in a cloud thread: tree in `MANUAL`
mode, `advance(1.0 / 60)`, then the line. It holds the clip's pose, without look-at and leg solver. An enemy with a `VisibleOnScreenEnabler3D` never wakes up in such a run: switch it off for the test.

## Many figures

Joints are worked out for figures nobody sees, and the skin always for the whole mesh, whatever level of detail is drawn. Stop far figures (tree and skeleton), or update half of them at every other
frame. Crowds without blending: [Godot Vertex Animation Textures](https://github.com/antzGames/Godot_Vertex_Animation_Textures_Plugin) (MIT).

## Sources

4.8: [AnimationMixer](https://github.com/godotengine/godot/blob/4.8-stable/scene/animation/animation_mixer.cpp), [blend space](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/AnimationNodeBlendSpace1D.xml),
[glTF names](https://github.com/godotengine/godot/blob/4.8-stable/modules/gltf/gltf_document.cpp), [import](https://github.com/godotengine/godot/blob/4.8-stable/editor/import/3d/resource_importer_scene.cpp),
[skeleton](https://github.com/godotengine/godot/blob/4.8-stable/scene/3d/skeleton_3d.cpp), [leg solver](https://github.com/godotengine/godot/blob/4.8-stable/scene/3d/two_bone_ik_3d.cpp),
[springs](https://github.com/godotengine/godot/issues/103229), [retargeting](https://docs.godotengine.org/en/4.8/tutorials/assets_pipeline/retargeting_3d_skeletons.html). Tracks, trees and tweens:
`gamedev:godot-animation`, if that plugin is installed.
