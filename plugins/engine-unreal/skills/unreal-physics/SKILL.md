---
name: unreal-physics
description: >-
  Makes Unreal physics act alike at every frame rate and lets a script try it without a window:
  substepping, fast balls, triggers, pushing crates, restart, dead settings. Use when bodies fall in
  slow motion, a ball passes a wall or a goal, a crate flies off on another PC, or a restart keeps
  speed. Not for swings (unreal-hit-overlaps).
---

# Unreal physics

Physics that looks right in the editor can still differ on a slower or faster computer, let a ball
through a wall, or keep its speed after a restart. This skill holds the few settings and calls that
matter and a script that plays the project's physics and prints what is wrong.

The script and the settings need Unreal on the same machine. In a cloud thread of a Claude Code project
it is not there: write the code and hand the trial over (`studio-core:where-work-runs`).

Source notes: none. This skill is this marketplace's addition.

Written for Unreal 5.9 and run with 5.9.0 on one Mac, without a window or sound. Nothing was run with
another version, and no person has judged how any of it feels. Read the project's version first
(`studio-core:engine-version-check`) and confirm each name in it.

## What goes wrong, and the cure

| What the player sees | Cause | Cure |
| --- | --- | --- |
| Below 30 frames a second things fall in slow motion, the character does not | Physics takes one step a frame, and no step is longer than 1/30 s | `bSubstepping=True`, see step 2 |
| A small fast ball passes a wall | One step carries it across | Use CCD on the ball. Not enough against a wall that code moves: let that wall travel at most half its thickness in one frame |
| A goal or a checkpoint misses a fast ball | A trigger only sees where the ball stands at the end of a step | Each tick a sphere trace from the last place to this one, `SphereTraceMultiForObjects` with WorldDynamic, and look for the goal among the hits. The Visibility channel found none, the Single form stops at a larger zone around the goal |
| The same push makes a thing five times as fast on a fast PC | `AddImpulse` in a tick: 290 cm/s at 30 frames, 1,430 at 144 | An impulse once per event. A lasting push as `AddForce` every tick: 580 and 596, below 30 frames only with step 2 |
| Walking into a crate shoots it away on a slow PC, or does not move it at all | The character's own push depends on the frame rate | Your own push, step 5 |
| After a restart a thing flies on | A teleport keeps the speed | Both velocities to zero after the teleport; for a character `StopMovementImmediately()` |
| A rolling ball sounds like a machine gun | It sends a hit event in every step | Compare the strength of the impulse in the event; `MinDeltaVelocityForHitEvents` changed nothing here |
| A ball will not roll faster than some speed | Turning is limited to 3,600 degrees a second, 62.8 radii a second | `SetPhysicsMaxAngularVelocityInDegrees` on that ball |

## Do this

1. Look for how the project moves things: `AddImpulse`, `AddForce`, `SetActorLocation`,
   `SetPhysicsLinearVelocity`, and in Blueprints the nodes of the same names on Event Tick. A push that
   sits in a tick and is not a force is the first suspect.
2. Unless the project has decided otherwise, propose this in `Config/DefaultEngine.ini` and ask before
   the change, because it touches every physics object:

   ```ini
   [/Script/Engine.PhysicsSettings]
   bSubstepping=True
   ```

   Free bodies then fell alike from 10 to 144 frames a second; at 8 the slow motion was back. The price:
   late frames spend about twice as long on physics, and at 15 and 30 frames a walking character may no longer
   move a heavy crate at all. So where the player pushes things, do step 5 in the same change.

   Where thrown or toppling things decide the result (towers, bowling, billiards), this is not enough: in one tower
   game the same throw scored 5, 4 and 0 at 144, 60 and 15 frames. Give physics its own fixed clock there instead of
   substepping; every throw then scored the same at 15, 60 and 144:

   ```ini
   [/Script/Engine.PhysicsSettings]
   bTickPhysicsAsync=True
   AsyncFixedTimeStepSize=0.008333
   MaxPhysicsDeltaTime=0.1
   [ConsoleVariables]
   p.Chaos.AccelerationStructureUseDynamicTree=0
   ```

   The last line is a cure found by trying: without it 2 of 20 and, in a second game, 18 of 400 hard throws went into or
   through a wall although Use CCD was on; with it and with walls set to Static none of 680. Why is not known.
3. Before setting any other physics option, read `${CLAUDE_SKILL_DIR}/references/settings.md`. At least
   19 options that the editor shows are read by no code in 5.9.
4. Give things their weight on purpose. A cube of 1 m weighs 178 kg and not 1,000; an impulse is in
   kg cm/s, so to change speed by 300 cm/s multiply by the mass, or tick Vel Change.
5. Where the player pushes things, switch the character's own push off (`bEnablePhysicsInteraction = false` on
   the movement component) and give the pushed body a speed from the capsule's hit event. In `BeginPlay`:
   `GetCapsuleComponent()->OnComponentHit.AddDynamic(this, &AHero::OnCapsuleHit);`, and the function is a
   `UFUNCTION()` in the header. In Blueprints it is the capsule's On Component Hit with the same steps:

   ```cpp
   void AHero::OnCapsuleHit(UPrimitiveComponent*, AActor*, UPrimitiveComponent* Other, FVector, const FHitResult& Hit)
   {
       if (!Other || !Other->IsSimulatingPhysics() || Other->GetMass() > HeaviestPush) return;
       if (FMath::Abs(Hit.ImpactNormal.Z) > 0.7) return; // stands or lands on it
       const FVector Way = (Other->GetComponentLocation() - GetActorLocation()).GetSafeNormal2D();
       const FVector Speed = Other->GetPhysicsLinearVelocity();
       const double Along = FVector::DotProduct(Speed, Way);
       if (Along < PushSpeed) Other->SetPhysicsLinearVelocity(Speed + Way * (PushSpeed - Along));
   }
   ```

   With step 2 done and `PushSpeed` 200 a crate went 5.4, 6.4, 6.6 and 6.7 m in 4 s at 15, 30, 60 and 144
   frames, the walk up to it included, at 37 and at 178 kg. The character's own push gave 95, 29, 11 and 11 m
   for the light one. The rule was run from Python; the C++ compiled in 5.9.0 and was not
   played. The switch also takes the figure's weight away: a see-saw or a raft no longer feels it.
6. Write the restart as one function that every physical actor goes through:

   ```cpp
   void PutBack(UPrimitiveComponent* Body, const FTransform& Start)
   {
       Body->SetWorldTransform(Start, false, nullptr, ETeleportType::TeleportPhysics);
       Body->SetPhysicsLinearVelocity(FVector::ZeroVector);
       Body->SetPhysicsAngularVelocityInDegrees(FVector::ZeroVector);
   }
   ```

   Opening the level again resets bodies and time dilation, and leaves console variables as they are.
7. Tell the user what the trial does and ask before the first run: it starts a second Unreal without a
   window for one to two minutes and makes the folders `Saved`, `Intermediate`, `DerivedDataCache`,
   `Content/Collections` and `Content/Developers` where they are missing, which version control will show. Save
   open work first. A C++ project has to be built. On macOS:

   ```bash
   "/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor-Cmd" "$PWD/MyGame.uproject" /Engine/Maps/Entry -game -unattended -nullrhi -nosplash -NoSound -stdout -FullStdOutLogOutput -EnablePlugins=PythonScriptPlugin -EnablePython -ExecCmds="py ${CLAUDE_SKILL_DIR}/kit/physics_trial.py" -benchmark -fps=15 | grep TRIAL
   ```

   On Windows the program is `Engine\Binaries\Win64\UnrealEditor-Cmd.exe`; that was not tried. The
   switch `-EnablePlugins` turns Python on for this run only, so the `.uproject` stays as it is.
8. Run it at 15, 60 and 144. Then put a level of the game in place of `/Engine/Maps/Entry`
   (`/Game/Maps/Level1`): it is left alone for 15 s, and the script names what fell out, was pushed
   aside at the start, never rests or is small and without CCD. A fall counts from 50 m on. These are questions to
   look into: a ball that starts on a slope is named too.

## Verify

- The trial at 15 frames says FAIL before the setting and ok after it. In a project that had the setting
  all along, add `"-ini:Engine:[/Script/Engine.PhysicsSettings]:bSubstepping=False"` once, in quotes and
  before `| grep`, to see that it can fail.
- `TRIAL end, 0 FAIL` for each level, and each `note` line was read, not only the count.
- Restart ten times in a play session: places and speeds as at the first start.
- Lines starting with `TRIAL` are the only evidence. No line means the script did not run: say so.
- Weight, bounce and the feel of a push need a person. Ask the user to play and say what was not judged.

## Common mistakes

- Trying to cure bounces that die too early with "Bounce Threshold Velocity". No code reads it; slow
  hits stop bouncing below about 17 cm/s at 60 frames, and `p.CollisionRestitutionThreshold` changes it.
- Turning on hit events and hearing nothing: Simulation Generates Hit Events is off on the component.
- Building on Mover, Chaos Vehicles, Water or Buoyancy without telling the user that Epic marks them
  experimental in 5.9.
- Judging physics by a frame in the editor's viewport while it is not playing.
