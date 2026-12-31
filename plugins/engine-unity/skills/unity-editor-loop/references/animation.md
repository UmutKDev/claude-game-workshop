# Figures that move in Unity

The Unity form of `character-motion:figure-motion`. Load that skill first if the `character-motion` plugin is installed; if it is not, name it to the user as a
suggestion. It holds the rules, the lengths of changes and the check. This page says what Unity does with them.

Read on 2026-12-31 in the documentation and the C# reference source of 6000.3 and 6000.7. **Nothing here was run**: no Unity was at hand. Confirm in the project's own version.

## Which animation system

The Animator. The new system shown in 2024 is in no Unity 6 version, and work on it was [paused in November 2025](https://digitalproduction.com/2025/11/26/unitys-2026-roadmap-coreclr-verified-packages-fewer-surprises/).
What the beta of 7000.0 has is a low-level code interface, `Unity.Animations`, without a state machine and for Generic clips only. Do not write code against posts of 2024.

The rules own the states. Let one script start every change with `CrossFadeInFixedTime` (seconds; `CrossFade` takes shares of the clip) instead of a web of arrows and `Any State`:
[Unity gives the same advice](https://unity.com/how-to/build-animator-controllers) for large controllers. For a handful of clips the Playables API plays them without a controller.

## What bites

- **Joints stand still outside the picture.** With `CullUpdateTransforms` the states go on and joints are not written; `CullCompletely` stops everything, root motion too, and Unity's page on
  performance recommends it without saying so. A figure that can hit gets `animator.cullingMode = AnimatorCullingMode.AlwaysAnimate`, and so does every figure in a test.
- **Events are hints.** A blend tree sends the events of every clip in it, and a weight limit in the handler does not sort them out safely. An attack that is broken off may never reach its closing event. The
  rules count the active steps. `OnStateExit` comes when the way out is complete or broken off, so it is a net under the hit area and not its end.
- **Physics.** A weapon collider moved by a clip needs `updateMode = Fixed`, a kinematic `Rigidbody` and `animatePhysics`, or physics and pose run on two clocks.
- **`Has Exit Time`** makes the answer to a press wait for the clip: off on every arrow that answers a press.
- **Root motion:** with `OnAnimatorMove` in a script, `applyRootMotion` does nothing and the script moves the body by `animator.deltaPosition`. `MatchTarget` needs `applyRootMotion`, works on layer 0 only and drops
  a call while another one runs.
- **`OnAnimatorIK`** needs four things: a Humanoid avatar, IK Pass on the layer, an Animator that plays, and the script on the Animator's own object.
- **A figure from a pool:** `ResetControllerState()` exists since 6000.3 and works fully from 6000.3.21f1.
- **Layer weights** set to 1 in one frame are a jump: move them with `Mathf.MoveTowards`.

## Feet that slide: four causes, tried one at a time

1. Speed: for clips with root motion the length of `clip.averageSpeed` against the speed of the body, for the others the check; thresholds of a blend tree at the clips' own speeds, left foot landing at the same share of each clip.
2. Humanoid clips on other leg lengths: `Foot IK` on the state. It works against sliding; no page of Unity says that it helps on slopes.
3. Compression: lower the error values of keyframe reduction, or switch it off once to compare. The position error is a share of the value, so a curve far from zero loses more. Two users
   report this cause; no measurement was found, and Unity's own guide names a missing Foot IK first.
4. Slopes: a ray from each foot and `OnAnimatorIK`, or a `TwoBoneIKConstraint` of the Animation Rigging package.

## Import as a script sets it

`Loop Time` restarts a clip, `Loop Pose` spreads the gap between last and first pose. In code: `ModelImporter.clipAnimations`, which is empty on the first import, so start from `defaultClipAnimations` in
`AssetPostprocessor.OnPreprocessAnimation`. The `.meta` file uses other names: `loopBlend` is `loopPose`, `loopBlendOrientation` is `lockRootRotation`, `loopBlendPositionY` is `lockRootHeightY`, `loopBlendPositionXZ` is
`lockRootPositionXZ`. `clipAnimations: []` means that nobody has changed the clips, and says nothing else. Once a clip was changed by hand, clips added to the file later do not appear by themselves.

With the editor open, `com.unity.pipeline` 1.2 reads and writes clips and controllers from the command line (`animation.clip`, `animation.animator`; `unity-cli.md`). It has no command for
blend trees, masks, IK Pass or Write Defaults.

## The pose log for the check

Compiled as C# 9 with stand-ins for Unity's types, and its output was read by the check. Not run in Unity. It needs `using System.Linq;` and `System.Collections.Generic`.

```csharp
// Unity 6. Call in LateUpdate, after the Animator. joints: the root or the hips first, without helper joints.
static string PoseLine(int step, string who, string state, IReadOnlyList<Transform> joints)
{
    var c = System.Globalization.CultureInfo.InvariantCulture;
    var parts = joints.Select(j => {
        Vector3 p = j.position; Quaternion q = j.localRotation;
        return string.Format(c, "\"{0}\":[{1:F4},{2:F4},{3:F4},{4:F4},{5:F4},{6:F4},{7:F4}]", j.name, p.x, p.y, p.z, q.x, q.y, q.z, q.w);
    });
    return $"{{\"step\":{step},\"who\":\"{who}\",\"state\":\"{state}\",\"joints\":{{{string.Join(",", parts)}}}}}";
}
```

In a test: PlayMode, `AlwaysAnimate`, `animator.updateMode` as in the game, a fixed `Time.captureDeltaTime`. `AnimationClip.SampleAnimation` posed a figure in the editor and did nothing in a built player in one report (7000.0 beta).

## Many figures

One Skinned Mesh Renderer for each figure: Unity says that two can double its drawing. In one published measurement (7000.0 beta, 55 joints, a laptop i7-13620H) 1,000 figures took 2.2 ms of the main thread for the
Animator alone. In the same one `Optimize Game Objects` made the whole frame slower. Mesh LOD does not make the skin cheaper: the full mesh is always bent.

## Sources

6000.7: [culling](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/animatorcullingmode/cullupdatetransforms.md), [OnStateExit](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/statemachinebehaviour/onstateexit.md),
[OnAnimatorIK](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/monobehaviour/onanimatorik.md), [clip import](https://docs.unity.com/en-us/engine/6000.7/manual/assets-and-media/asset-types/models/importing/class-animation-clip.md),
[Mesh LOD](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/graphics-performance-profiling/lod/mesh-lod/mesh-lod-introduction.md); [names in the .meta](https://raw.githubusercontent.com/Unity-Technologies/UnityCsReference/6000.7.0f1/Modules/AssetPipelineEditor/Public/ModelImporting/ModelImporter.bindings.cs);
[events, by users](https://discussions.unity.com/t/blend-trees-animation-events/735019); [Foot IK](https://docs.unity3d.com/Packages/com.unity.timeline@1.8/manual/insp-clip-anim.html); [the measurement](https://qiita.com/UnagiHuman/items/8e067f8cd350b1cf870e).
Controllers, blend trees and layers: `gamedev:unity-animation`, if that plugin is installed.
