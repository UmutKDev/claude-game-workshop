# Clips from Blender

For a figure that moves. Read it when clips are written by a script, or when an exported clip is missing, begins late, runs at another speed or
stands still.

Run in Blender 5.3.0 on 2026-12-31 without a window, on a small rig made by script, with the glTF exporter. The FBX rows were run the same day.

## Traps

| Seen in the game | Cause in Blender | Cure |
| --- | --- | --- |
| The clip lasts longer or shorter than meant | keys lie on frames and not on seconds, and a new scene stands at 24 frames a second | set `scene.render.fps` before the first key |
| A hitch at the start; the clip begins at 0.03 s | the first key lies on frame 1 | begin at frame 0, and export with `export_anim_slide_to_zero` |
| Only one clip arrives for each figure | two rigs in one export: only the action that is assigned now is written, and nothing warns | each clip on an NLA track of its own |
| Clips of another figure arrive as well | one rig in the export: every action of the file that turns joints is added, those of a deleted rig too | export with `export_animation_mode='NLA_TRACKS'`, or switch `export_anim_single_armature` off |
| A clip is gone after the file was reopened | an action that nothing uses is not saved | an NLA track, or a fake user |
| A clip in which nothing moves | keys were written to `rotation_euler` of a joint that works with quaternions. The only sign is a warning about several rotation modes | write `rotation_quaternion` |
| The leg stands still, only a helper moves | inverse kinematics, with sampling switched off on export | leave `export_force_sampling` on, or bake first |
| The travel of the figure moved from the root to the hips | "deformation bones only" on export drops a root that is not marked as deforming | mark the root as deforming, or leave the switch off |
| Extra joints that end in `_end`; clips called `Rig\|Walk` | FBX export: `add_leaf_bones` is on as preset, and names are put together from rig and action | switch it off, or export glTF |

A script from before 5.0 stops at `action.fcurves`, which is gone. Curves are reached through the slot, as below. Writing poses alone needs none of that: the first
`keyframe_insert` makes slot, layer and strip.

## Writing clips by script (run)

Poses in, clips out. It works for blows, reactions, idles and doors. For a walk of a person take a ready clip first: a model that writes poses gets the
[whole movement right and exact places wrong](https://arxiv.org/html/2505.21531v2), and a developer who made many such figures with Claude Code calls them
[passable and leaves the verdict to a person](https://www.tylermorgan.me/project/agentic-animations/).

```python
import bpy
from math import radians
from mathutils import Euler
from bpy_extras.anim_utils import action_get_channelbag_for_slot

FPS = 30

def add_clip(rig, name, poses, even=False):
    """poses: [(seconds, {bone: (x, y, z) in degrees}, {bone: (x, y, z) in metres, along the axes of the bone})]. For a loop the last pose repeats the first.
    even: no slowing down at each pose. For walks and runs, or the foot on the ground stops at every key."""
    scene = bpy.context.scene
    scene.render.fps, scene.render.fps_base = FPS, 1.0
    rig.animation_data_create()
    action = bpy.data.actions.new(name)
    rig.animation_data.action = action            # slot, layer and strip come with the first key
    turned = sorted({b for _, turns, _ in poses for b in turns})
    moved = sorted({b for _, _, moves in poses for b in moves})
    for seconds, turns, moves in poses:
        frame = round(seconds * FPS)              # keys lie on frames; the first one on 0
        for b in turned:
            bone = rig.pose.bones[b]
            bone.rotation_mode = 'QUATERNION'
            q = Euler([radians(v) for v in turns.get(b, (0, 0, 0))]).to_quaternion()
            if q.dot(bone.rotation_quaternion) < 0: q.negate()   # the short way round
            bone.rotation_quaternion = q
            bone.keyframe_insert('rotation_quaternion', frame=frame)
        for b in moved:
            rig.pose.bones[b].location = moves.get(b, (0, 0, 0))
            rig.pose.bones[b].keyframe_insert('location', frame=frame)
    if even:
        for curve in action_get_channelbag_for_slot(action, action.slots[0]).fcurves:
            for key in curve.keyframe_points: key.interpolation = 'LINEAR'
    rig.animation_data.action = None              # one track for each clip: nothing is lost on saving or export
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
    track.mute = True
    for bone in rig.pose.bones:                   # the next clip starts from the rest pose
        bone.rotation_quaternion, bone.location = (1, 0, 0, 0), (0, 0, 0)
    return action

def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_animation_mode='NLA_TRACKS',
                              export_force_sampling=True, export_anim_slide_to_zero=True, export_optimize_animation_size=False)
```

For a clip that is seen from the game's camera write three to five poses first: ready, drawn back, contact, followed through, ready. Set their times
from the rules of the game, so that the contact lies on the step that hurts. Then look, and only then add poses.

A walk with straight supporting legs, of leg length L and swing A:

- at 0, 1/2 and 1 of the clip the legs stand apart by A, and the hip sinks by L x (1 - cos A);
- at 1/4 and 3/4 the leg that comes forward bends at the knee, and the other one is straight;
- the ankle turns against thigh and shin, so that the sole stays level. Without it the toes drill into the ground, and the check says that the feet touch only at the end of a step;
- `even=True`. With the usual slow-in and slow-out the foot on the ground stops at every key;
- it covers 4 x L x sin(A) in one round. In the trial (L 0.85 m, A 25 degrees, one second) that is 1.44 m/s, and the check read 1.39.

## Check

1. Reopen the `.blend` file and list `bpy.data.actions`: every clip is still there.
2. If the `character-motion` plugin is installed, load `character-motion:figure-motion` and run its script on the exported file: `clips` for names, seconds, loop and
   speed, `sheet` for a picture. The first walk of the trial had knees that bent forwards; the numbers did not say so, the picture did. If the plugin is not
   installed, name it to the user as a suggestion and look at twelve stills from the side.
3. In the engine: the same names, the same seconds, and the figure moves.

## Sources

[glTF exporter](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html), [FBX exporter](https://docs.blender.org/manual/en/5.3/addons/import_export/scene_fbx.html),
[what 5.0 removed](https://projects.blender.org/blender/blender-developer-docs/raw/branch/main/docs/release_notes/5.0/python_api.md),
[slotted actions](https://developer.blender.org/docs/release_notes/4.4/upgrading/slotted_actions/).
