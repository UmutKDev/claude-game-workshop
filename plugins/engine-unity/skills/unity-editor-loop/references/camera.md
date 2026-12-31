# The camera in Unity

The Unity form of `render-pipeline:camera-faults` and `render-pipeline:follow-camera-readability`. Load them first if the `render-pipeline` plugin is installed;
if it is not, name it to the user as a suggestion. They hold the faults, the numbers and the checks. This page says how Unity does it.

Read on 2026-12-31: Cinemachine 3.1.8 in its source, the manual of Unity 6.7. No Unity was at hand and nothing here was run. Confirm against the project's version
(`studio-core:engine-version-check`). From Unity 6.6 on Cinemachine comes with the editor and carries its number; propose no other version there. Up to 6.5 the last one is 3.1.8. The
values below were not compared with the source of 6.6 and later.

## A camera behind the hero

1. The hero: a `CharacterController` moved in `Update`, or a `Rigidbody` with *Interpolate* on, moved in `FixedUpdate` only. Never both. *Interpolate* is off at first.
2. An empty child "CameraTarget" at chest height. A script turns it from the look input and limits the pitch, for example from -30 to 70 degrees.
3. A Cinemachine Camera with **Third Person Follow**, tracking that child. Unity's own starter set uses 4 m, damping 0.1 / 0.25 / 0.3 and a vertical angle of 40.
4. **Tick *Avoid Obstacles*. It is off at first**, though the manual reads as if it were always on. Only world layers in the filter, the hero's tag as *Ignore Tag*, damping 0 into a collision
   and 0.5 out of it. Set the lens's near distance to 0.1 and the radius to 0.15 to 0.2: it has to be at least 1.25 times the near distance at 40 degrees and 16:9. The starter set's 0.15 is too small for
   its near distance of 0.2 (calculated, not seen).
5. Leave the Brain as it is (Smart Update, blends in Late Update). Its blend between two cameras is 2 s, long for play.
6. Teleport: `CinemachineCore.OnTargetObjectWarped(cameraTarget, delta)` with the **tracked child**, not the hero, or nothing happens. An interpolated body ignores a new Transform until
   `Physics.SyncTransforms`. Restart: `CinemachineCore.ResetCameraState()`.

## Traps

| What happens | Why | Cure |
| --- | --- | --- |
| The camera goes through walls | step 4 | tick it; walls need colliders |
| The hero trembles | no *Interpolate*, or the body is moved through its Transform or `MoveRotation` | step 1; turn it with `angularVelocity` in `FixedUpdate` |
| The mouse is faster on a slow computer | the Input Axis Controller multiplies by the frame time. The package's own look action takes that out again, your own action does not | tick *Cancel Delta Time* for the mouse binding, not for the stick, and not together with the processor of the package's action |
| "The camera does not turn" after a camera of version 2 was rebuilt by hand | components no longer read input by themselves | add an Input Axis Controller |
| Orbital Follow starts at the hero's side | its first yaw is the world's, not the hero's | recentring on, a binding that locks to the target, or set the axis |
| It pumps at trees and poles | everything on the layer counts | a layer of its own for what pushes; *Minimum Occlusion Time* in the Deoccluder ignores what hides for a moment, *Smoothing Time* holds the near distance |
| A test says "never hidden" | `IsTargetObscured` stays false until *Shot Quality Evaluation* is on, which it is not at first | better count for yourself. Switched on it needs a *Look At* target, tests one ray to one point, and says "hidden" also when the target is outside the picture |
| Shake moves the crosshair although noise is cancelled | that needs a *Pivot Offset* that is not zero, and zero is the start | set it |
| Everything shakes at an explosion far away | a new Impulse Source is *Uniform*, without falloff | type *Dissipating* or *Propagating* |
| The upright phone cuts the sides | *FOV Axis: Horizontal* only converts the number that is typed | set `Camera.HorizontalToVerticalFieldOfView(across, aspect)` by script when the shape changes |

## Which part for which wish

| Wish | Part |
| --- | --- |
| Behind the hero, over the shoulder | Third Person Follow; the shoulder is `CameraSide`, 0 left to 1 right, eased for a swap |
| Aiming | a second camera at about 0.4 of the distance with **Third Person Aim**, blend 0.2 s, as in Unity's sample. Shoot at its `AimTarget`, which sees what stands before the hero |
| Free orbit | Orbital Follow with a Deoccluder |
| Several fighters | Target Group with Group Framing; narrow its limits for angle and dolly by hand |
| Turning back behind the hero | *Recentering*: off at first, then 1 s wait and 2 s way |
| Several rooms | a camera each with a priority; Confiner 2D |
| Two players | one Brain and one channel for each; without channels both show the same |
| Arms in first person (URP) | a Render Objects feature with its own angle, or an Overlay camera |

Damping in Cinemachine is the time until 1 percent is left: rate = 4.6 / damping. `SmoothDamp`'s time is the lag itself.

## When something hides the hero

A Render Objects feature draws the hero's layer again with *Depth Test: Greater* and a flat material: the shape through walls. Dissolve a wall with alpha clipping and a dither pattern in Shader Graph, driven by
a sphere cast from the hero to the camera. Both are general practice and were not run here.

## The log

`render-pipeline`'s `scripts/camera-log.mjs` reads one line for each drawn frame. In a component with a late execution order:

```csharp
void LateUpdate() {
    Vector3 e = cam.transform.position, a = e + cam.transform.forward, h = hero.position;
    writer.WriteLine(FormattableString.Invariant($"{{\"t\":{Time.frameCount / rate},\"eye\":[{e.x},{e.y},{e.z}],\"aim\":[{a.x},{a.y},{a.z}],\"fov\":{cam.fieldOfView},\"aspect\":{cam.aspect},\"near\":{cam.nearClipPlane},\"hero\":{{\"at\":[{h.x},{h.y},{h.z}],\"size\":[0.7,1.8,0.7]}},\"things\":[{boxes}]}}"));
}
```

The Brain writes the camera in `LateUpdate` too, so give this component an order after it, or write in `CinemachineCore.CameraUpdatedEvent`. `rate` is a float, 75 and then 144, and `Time.captureDeltaTime = 1f / rate` fixes the game time of each picture.
`boxes` are the walls and obstacles near the hero; while it is empty, nothing about sight is checked.
Mute with `AudioListener.volume = 0`.
