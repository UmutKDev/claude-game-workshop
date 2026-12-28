# Hit point and normal for effects (Unreal)

Written against the Unreal Engine 5 C++ API. It was not compiled. Confirm every name against the
engine version in the project's `.uproject` before relying on it.

This file covers one thing: the point and the normal that the hit delegate carries, so that sparks
start on the target's surface and leave it. The weapon component around it (the per-swing set, the
delegate, the active frames) is in `hit-feel:hit-event-contract`, file `references/unreal.md`. The
names below follow that file: `FWeaponHit`, `Hit.Point`, `Hit.Normal`, `Hit.Direction`.

## Why the sweep result is not enough

| Case | What the handler receives | Result if used blindly |
| --- | --- | --- |
| The collider was moved with a sweep | `bFromSweep` is true and `SweepResult` holds the impact point and normal. | Correct. |
| The collider rides an animated bone, which is the usual melee case | `bFromSweep` is false and `SweepResult` is empty. | Sparks at the world origin or another unrelated place. |
| The handler falls back to the collider's own location | A point at the centre of the weapon box. | Sparks inside the blade or inside the target, not on the surface. |

## In the begin-overlap handler

Replace the lines that fill `Hit.Point` and `Hit.Normal` with this. It runs after the per-swing set
has accepted the actor.

```cpp
	if (bFromSweep)
	{
		Hit.Point = SweepResult.ImpactPoint;
		Hit.Normal = SweepResult.ImpactNormal;
	}
	else
	{
		// An animated blade overlaps without a sweep, so SweepResult is empty here.
		const FVector Blade = GetComponentLocation();
		FVector OnTarget = Blade;
		const float Distance = OtherComp ? OtherComp->GetClosestPointOnCollision(Blade, OnTarget) : -1.f;
		Hit.Point = Distance > 0.f ? OnTarget : Blade;
		Hit.Normal = (Blade - OtherActor->GetActorLocation()).GetSafeNormal();
	}
```

## In the spark listener

```cpp
void AFightDirector::SpawnSparks(const FWeaponHit& Hit)
{
	// X axis of the system along the normal. For a system that emits along Z use
	// FRotationMatrix::MakeFromZ(Hit.Normal).Rotator() instead.
	UNiagaraFunctionLibrary::SpawnSystemAtLocation(this, SparkSystem, Hit.Point, Hit.Normal.Rotation());
}
```

`SparkSystem` is a `UNiagaraSystem` property on the listening actor. The file includes
`NiagaraFunctionLibrary.h`, and the game module's `Build.cs` lists the `Niagara` module.

Normal or direction: sparks along `Hit.Normal` leave the surface. Sparks along `Hit.Direction`
follow the blade, which is what post 15 (00:14.2) asks for. Choose one per effect, say which, and
test that one. Either way the effect reads it from the delegate and computes nothing itself.

## Blueprint

| C++ | Blueprint node |
| --- | --- |
| `bFromSweep`, `SweepResult` | the From Sweep and Sweep Result pins of On Component Begin Overlap |
| `GetClosestPointOnCollision` | Get Closest Point on Collision, on the other component |
| `Hit.Normal.Rotation()` | Make Rot from X |
| `FRotationMatrix::MakeFromZ` | Make Rot from Z |
| `SpawnSystemAtLocation` | Spawn System at Location |

## Limits

| Limit | What to do |
| --- | --- |
| Without a sweep, `Normal` is the direction from the target's origin to the blade, not the true surface normal. | For an exact normal, trace from the blade's previous position to its current one against the target and read the trace result. If the gamedev plugin is installed, load `gamedev:unreal-cpp-gameplay` for the trace call; if it is not, name it to the user as a suggestion. |
| `GetClosestPointOnCollision` returns 0 or less when the blade origin is inside the collider or the collider has no simple collision. The code then uses the blade origin. | Put the weapon box's origin on the striking part of the blade, and check the target has simple collision. |
| Which local axis a Niagara system emits along depends on how it was authored. | Open the system, or spawn it once with a known rotation and look. If the gamedev plugin is installed, load `gamedev:unreal-niagara`. |

## Tests

| Situation | Expected |
| --- | --- |
| Hit on the target's left side, then on its right side | Sparks start at each contact and leave the surface both times. |
| Target placed far from the world origin | Sparks at the target, none at the origin. |
| Target with only complex collision | The fallback point is used; say so in the report. |
