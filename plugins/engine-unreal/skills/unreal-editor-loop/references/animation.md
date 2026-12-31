# Figures that move in Unreal

The Unreal form of `character-motion:figure-motion`. Load that skill first if the `character-motion` plugin is installed; if it is not, name it to the user as a
suggestion. It holds the rules, the lengths of changes and the check. This page says what Unreal does with them. No linked skill covers Unreal's animation system.

Read on 2026-12-31 in the source of 5.9.0 and Epic's documentation. **Nothing here was run in the engine.** What names a file was read there.

## First look

1. Which skeleton, which clips, which Animation Blueprint. The engine's templates already hold 98 Mannequin assets (walk and jog in eight directions, jump, four attacks, rifle, pistol, six deaths), an
   Animation Blueprint and an idle/walk/run blend space: `Templates/TemplateResources/High/Characters/Content/Mannequins/Anims`. The C++ Third Person template has a combat variant with combo and input cache.
   A first game needs no download.
2. Content from Fab: read its field "Allows usage with AI". The Game Animation Sample and Lyra say No. Whether a coding assistant may work in such a project
   [was asked and not answered](https://forums.unrealengine.com/t/noai-content-inputs-or-training-inputs/2838630) by the end of 2026. Tell the user and let them decide before you open such files.
3. Stay with the Animation Blueprint. The new framework (UAF) and Mover are experimental in 5.9, and an Epic engineer [advised against UAF](https://forums.unrealengine.com/t/general-questions-on-uaf/2729521)
   without a special reason (May 2026). Motion Matching is ready since 5.4 and lives from many marked clips.

## Who can do what

| Work | By script or tool in 5.9 |
| --- | --- |
| Anim Graph, state machines, rules of transitions | the experimental toolset `AnimBlueprintToolset` of the editor's own server (`epic-mcp.md`): `Schema` and `Docs` first, then `Read`, `Edit`, and read back. It changes graphs that exist and cannot make a new one |
| Notifies, sync markers, curves, root motion on or off | Python `unreal.AnimationLibrary` |
| Blend spaces | `BlendSpaceController` |
| Clips onto another skeleton | the IK Rig plugin's tools, or `RunBatchRetarget` |
| Pose of a clip at a time, joint by joint | Python `unreal.AnimPoseExtensions` |
| Sections of a montage, custom transition graphs, new layer inputs | the user, by hand. `AnimationAssistantToolset` is about Control Rig and Sequencer and does none of this |

## The usual build

- **Walking:** the capsule moves the body, clips stay on the spot. A blend space for walk and run; inside one blend space the engine keeps the clips at the same share. Separate players need a sync group.
- **Attacks, dodges:** a montage in a slot. Only montages carry root motion as preset, which also suits play over a network.
- **Changes:** `Inertialization` on the transition needs an Inertialization or Dead Blending node further along the graph, or nothing blends. Presets: 0.2 s for a transition, 0.25 s for a montage.
- **Values** for the graph (speed, direction, in the air) are read in `Blueprint Thread Safe Update Animation`.

## What bites

- **Joints stand still when nobody looks.** The mesh of a Character refreshes its joints only when it was drawn within the last second (`Character.cpp`, line 126: `AlwaysTickPose`). An enemy behind the camera then
  strikes with a weapon that does not move. A drawn shadow counts as drawn, so it does not show in every scene. For figures that can hit:
  `GetMesh()->VisibilityBasedAnimTickOption = EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones`, and no update rate optimization on them: off the screen it updates every fourth frame all the same. A run with `-nullrhi` draws nothing and
  should show the same fault (conclusion).
- **Notifies are hints.** They come from clips with almost no weight, while a montage that is broken off sends none any more. A notify state is told apart by "was it there last frame": an attack that
  begins again can lose its second Begin, if the state begins at the very start of the montage. Of an attack that
  is broken off, a Branching Point state ends only after the blend out, perhaps inside the next attack. So code empties the list of those already hit when an attack starts, and ignores an End of an older one.
- **Root motion is read from joint 0 only.** Mixamo skeletons begin at the hips. The automatic retarget setup knows them and builds a root from the hips, unless an extra joint sits above.
- **From Blender by FBX:** the empty above the skeleton is left out only when it is called `Armature`; any other name becomes an extra root joint. An import of clips alone needs a skeleton to be named.
- **A door that turns does not stop** at somebody in its way: a turn without a change of place runs no collision test.
- **`FInterpTo` depends on the frame rate.** In C++ take `FMath::CriticallyDampedSmoothing` or `ExponentialSmoothingApprox`.

## Feet, cheapest first

Rate from speed (`SetPlayrateToMatchSpeed` of the Animation Locomotion Library, beta), sync markers for left and right (the modifier `FootstepAnimEventsModifier` estimates them, once the foot joints are named), stride and orientation warping
(plugin off by preset). The Foot Placement node is experimental.

## The pose log for the check (not run)

For a clip: `AnimPoseExtensions` in editor Python, one line for each frame. For the running game, in C++ after the mesh was updated (`RegisterOnBoneTransformsFinalizedDelegate` of the mesh component), for each joint: the place from
`GetBoneTransform(Name, RTS_World)`, the rotation from `GetBoneTransform(Name, RTS_ParentBoneSpace)`. Unreal has z up and centimetres: write `[Y, Z, X] / 100` for the place. The rotation may stay as it is, because only
turns between two steps are read. Give the test figure `AlwaysTickPoseAndRefreshBones`.

A picture shows less than the numbers here: the recording tools of the Rewind Debugger do not hand out notifies, so count steps and blows by a line in the log.

## Many figures

Two switches are off as preset: update rate optimization on the mesh, and the Animation Budget Allocator, which needs its plugin, `a.Budget.Enabled 1` and "Enable Animation Budget" in the world (Epic's page says it is on;
the source says 0). Its plan is 1.0 ms. Epic recommends 15 Hz or less for most figures at a distance. Measure with `engine-unreal:unreal-frame-capture`.

## Movement from text

5.9 brings NVIDIA's Kimodo as an experimental editor plugin. On first use it loads about 18.5 GB and needs an account with access to Llama 3; without an NVIDIA card it runs slowly on the processor, and a Mac is not
mentioned. Only when the user asks for it, with the download said beforehand.

## Sources

[Release notes of 5.9](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-9-release-notes), [notifies](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-notifies-in-unreal-engine),
[the lost Begin](https://forums.unrealengine.com/t/animnotifies-not-reliable-in-certain-circumstances/2657832), [sync groups](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-sync-groups-in-unreal-engine),
[optimisation](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-optimization-in-unreal-engine), [Motion Matching ready](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-4-release-notes?application_version=5.4).
In the source of 5.9.0: `Character.cpp`, `SkinnedMeshComponent.cpp`, `AnimMontage.cpp`, `AnimNotifyQueue.cpp`, `AnimSequence.cpp`, `IKRetargetBatchOperation.cpp`, `AnimationBudgetAllocatorCVars.cpp`.
