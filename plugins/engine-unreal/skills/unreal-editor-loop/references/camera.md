# The camera in Unreal

The Unreal form of `render-pipeline:camera-faults` and `render-pipeline:follow-camera-readability`. Load them first if the `render-pipeline` plugin is installed;
if it is not, name it to the user as a suggestion. They hold the faults, the numbers and the checks. This page says how Unreal does it.

Read on 2026-12-31 in the source, the settings and the C++ templates of Unreal Engine 5.9.0. Run that day in Play-in-Editor on macOS, silent and without a window, with fixed game time:
the stock arm and the one below passing a wall, and the stock lag at 30, 60 and 144 frames a second. What ran is marked; the rest is read. Confirm in the project's version
(`studio-core:engine-version-check`). Lengths are centimetres, angles are across the picture.

## A camera behind the hero

1. A `SpringArmComponent` on the capsule: length 400, *Use Pawn Control Rotation* on the **arm** only, collision test on. That is Epic's third-person template (300 in Unreal 4).
2. The camera at the arm's end, with *Use Pawn Control Rotation* off. Shift the view with *Socket Offset* or *Target Offset* of the arm. An offset on the camera itself is not covered by the wall test.
3. The Camera channel set to **Ignore** on the capsule and the mesh of every other character, on carried weapons and on small props. The stock profiles *Pawn* and *CharacterMesh* block it, so an
   enemy who passes pulls the camera in.
4. No camera lag to begin with. If it is wanted: speed about 10 and *Camera Lag Max Distance* 100 to 200, as Epic's support advised for stutter.
5. The way out from a wall is smoothed in a small subclass:

```cpp
// SoftArm.h
UCLASS(meta = (BlueprintSpawnableComponent))
class USoftArm : public USpringArmComponent
{
    GENERATED_BODY()
    float Arm = -1.f; // the length that the walls leave, kept from frame to frame; below 0: no frame yet
public:
    void Snap() { Arm = -1.f; } // after a teleport or a restart
protected:
    virtual FVector BlendLocations(const FVector& Desired, const FVector& Hit, bool bHit, float DeltaTime) override;
};

// SoftArm.cpp
FVector USoftArm::BlendLocations(const FVector& Desired, const FVector& Hit, bool bHit, float DeltaTime)
{
    const FVector From = PreviousArmOrigin; // where the sweep began
    const float Free = FVector::Dist(From, bHit ? Hit : Desired);
    Arm = Arm < 0.f || Free < Arm ? Free : FMath::Lerp(Arm, Free, 1.f - FMath::Exp(-6.f * DeltaTime)); // in at once, out softly
    return From + (Desired - From).GetSafeNormal() * Arm;
}
```

Compiled with 5.9.0 and run past the same wall: in from 400 to about 140 in one frame, out again to 95 percent of the way in 0.5 s, the same at 30, 60 and 144 frames a second. `Snap()` was compiled and not called.

## Traps

| What happens | Why | Cure |
| --- | --- | --- |
| The camera leaps out from behind a wall | the arm knows two places, the hit and the wished one, and nothing between. Run: from 143 to 400 in one frame of 1/60 s | step 5 |
| It moves in when an enemy walks by | step 3 | step 3 |
| Stutter with camera lag at an uneven frame rate | the gap itself depends on the frame rate. Run, at 600 cm/s and speed 10: 65 behind at 30 frames a second, 50 at 60, 56 at 144. Substeps only soften a single long frame | lag off, or a small greatest distance |
| The stick turns faster on a fast computer | the third-person template hands the stick to `AddControllerYawInput` in each frame, and its mapping holds a dead zone and nothing else (listed in the engine). Worked out: 2.5 degrees a frame, so 150 a second at 60 frames and 300 at 120 | *Scale By Delta Time* and a scalar on the stick's mapping, never on the mouse's; then turn the stick for one second at 30 and at 120 |
| "Degrees per second" come out 2.5 times too large, or the pitch is upside down | `BaseGame.ini` still holds `InputYawScale=2.5` and `InputPitchScale=-2.5`, and they act while *Enable Legacy Input Scales* is on, which is the start | divide by them, or switch the option off and look at the pitch again |
| Shots miss while the view shakes | `GetPlayerViewPoint` gives the camera **after** the shakes | aim from the control rotation or from the camera component |
| A shake moves nothing far away | a new shake pattern shifts by 1 cm and does not turn | raise its rotation amplitude |
| Twenty shakes at once | they add up without a limit | *Single Instance* |
| Long smears at 60 frames a second | motion blur is on and made for 30 | target rate 0 or 60, or off |
| The picture has effects nobody chose | a new project starts with motion blur, vignette, bloom and automatic exposure | look at them one by one: `engine-unreal:unreal-layer-switches` |
| After a teleport the view travels | the arm has no call for it | lag off for one frame, `Snap()` on the soft arm, and `SetGameCameraCutThisFrame()` |

## Angles and shapes

- 90 is across the picture at the camera's own 16:9, that is 59 vertical. Since 5.3 the **vertical** angle is kept when the window changes its shape (`AspectRatioAxisConstraint` in `BaseEngine.ini`; Unreal 4 kept the other). An upright phone
  loses the sides: 35 across at 9:16.
- The probe of the arm is a ball of 12, the near plane lies at 10 and its corners at 15.2. Whether that can be seen at a wall was not tried; 16 is on the safe side.
- Arms in first person: *First Person* rendering (beta since 5.6) with an angle and a scale of its own. It replaces the tricks with a second camera.
- Orthographic works with Lumen, Nanite and virtual shadow maps in 5.9; the manual names what is still wrong with it.

## Ready parts

| Part | State |
| --- | --- |
| Spring arm, `PlayerCameraManager`, `SetViewTargetWithBlend` | for a small game this is enough. Without a time the change of view is a cut |
| Camera shakes | in the plugin *EngineCameras* since 5.5, on at first; C++ that uses them has to name it |
| **Gameplay Cameras** | do not begin a game on it. It is on at first and still marked experimental in 5.9; a member of Epic's staff wrote in September 2026 that [its development has ended](https://forums.unrealengine.com/t/future-plans-for-the-gameplay-camera-system/2843198). Its former maker goes on with a copy outside the engine |

## When something hides the hero

*Render Custom Depth* on the hero and a post-process material that draws a flat shape where the custom depth lies behind the scene depth. For walls a masked material with a dither and a sphere around the line
from camera to hero. Both are general practice and were not run here.

## The log

`render-pipeline`'s `scripts/camera-log.mjs` reads one line for each drawn frame, after a first line `{"up":"z","metres":0.01}`. Take the picture's own point, after shakes: `PlayerCameraManager->GetCameraCacheView()` gives location,
rotation and the angle across. The log wants the vertical one: `2 x atan(tan(across / 2) / AspectRatio)`, with the `AspectRatio` of the same view info and not the window's. `aspect` in the log is the window's,
`t` is the number of the drawn frame divided by the rate, `size` is width, depth, height, and `yaw` is in radians.

Run without a window, silent and with a fixed game time: `-game -NullRHI -NoSound -UseFixedTimeStep -FPS=75`, then with 144. `-FixedSeed` holds the random numbers.
