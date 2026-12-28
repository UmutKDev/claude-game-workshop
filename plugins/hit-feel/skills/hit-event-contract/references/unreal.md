# Hit event contract in Unreal Engine (C++)

Written against Unreal Engine 5 C++: `UBoxComponent`, `OnComponentBeginOverlap`, `TSet`,
`TWeakObjectPtr` and a dynamic multicast delegate. `TObjectPtr` needs UE 5.0 or later. This code was
not compiled here. Read the engine version from the `*.uproject` file
(`studio-core:engine-version-check`) and confirm each signature against the installed version's
headers.

## The pattern

A box component on the weapon. It generates overlap events only during the active frames. It keeps
the actors already hit in this swing in a `TSet`, and it broadcasts one delegate per new actor.

```cpp
// WeaponHitComponent.h
#pragma once

#include "CoreMinimal.h"
#include "Components/BoxComponent.h"
#include "WeaponHitComponent.generated.h"

USTRUCT(BlueprintType)
struct FWeaponHit
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly) int32 AttackId = 0;
	UPROPERTY(BlueprintReadOnly) TObjectPtr<AActor> Target = nullptr;
	UPROPERTY(BlueprintReadOnly) float Damage = 0.f;
	UPROPERTY(BlueprintReadOnly) FVector Point = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) FVector Normal = FVector::ZeroVector;
	UPROPERTY(BlueprintReadOnly) FVector Direction = FVector::ZeroVector;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnWeaponHit, const FWeaponHit&, Hit);

UCLASS(ClassGroup = (Combat), meta = (BlueprintSpawnableComponent))
class UWeaponHitComponent : public UBoxComponent
{
	GENERATED_BODY()

public:
	UWeaponHitComponent();

	UPROPERTY(BlueprintAssignable) FOnWeaponHit OnWeaponHit;
	UPROPERTY(EditAnywhere) float Damage = 10.f;

	UFUNCTION(BlueprintCallable) void BeginAttack();
	UFUNCTION(BlueprintCallable) void EndAttack();

	virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;

protected:
	virtual void BeginPlay() override;

	UFUNCTION()
	void HandleBeginOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
		UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep, const FHitResult& SweepResult);

private:
	TSet<TWeakObjectPtr<AActor>> HitActors;   // for the current swing only
	int32 AttackId = 0;
	bool bAttackActive = false;
	FVector PreviousLocation = FVector::ZeroVector;
	FVector Travel = FVector::ZeroVector;
};
```

```cpp
// WeaponHitComponent.cpp
#include "WeaponHitComponent.h"
#include "GameFramework/Actor.h"

UWeaponHitComponent::UWeaponHitComponent()
{
	PrimaryComponentTick.bCanEverTick = true;
	SetGenerateOverlapEvents(true);
	SetCollisionEnabled(ECollisionEnabled::NoCollision);
}

void UWeaponHitComponent::BeginPlay()
{
	Super::BeginPlay();
	OnComponentBeginOverlap.AddDynamic(this, &UWeaponHitComponent::HandleBeginOverlap);
}

void UWeaponHitComponent::BeginAttack()
{
	++AttackId;
	HitActors.Reset();
	bAttackActive = true;
	PreviousLocation = GetComponentLocation();
	SetCollisionEnabled(ECollisionEnabled::QueryOnly);
}

void UWeaponHitComponent::EndAttack()
{
	bAttackActive = false;
	SetCollisionEnabled(ECollisionEnabled::NoCollision);
	HitActors.Reset();
}

void UWeaponHitComponent::TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction)
{
	Super::TickComponent(DeltaTime, TickType, ThisTickFunction);
	Travel = GetComponentLocation() - PreviousLocation;
	PreviousLocation = GetComponentLocation();
}

void UWeaponHitComponent::HandleBeginOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
	UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep, const FHitResult& SweepResult)
{
	if (!bAttackActive || !OtherActor || OtherActor == GetOwner() || HitActors.Contains(OtherActor))
	{
		return;
	}
	HitActors.Add(OtherActor);

	FWeaponHit Hit;
	Hit.AttackId = AttackId;
	Hit.Target = OtherActor;
	Hit.Damage = Damage;
	Hit.Direction = Travel.GetSafeNormal();
	// SweepResult is filled only when the overlap came from a swept move.
	Hit.Point = bFromSweep ? FVector(SweepResult.ImpactPoint) : GetComponentLocation();
	Hit.Normal = bFromSweep ? FVector(SweepResult.ImpactNormal) : -Hit.Direction;
	OnWeaponHit.Broadcast(Hit);
}
```

Why each part is there:

| Part | Reason |
| --- | --- |
| `HitActors` keyed by actor | A character with several collision components is one target. The set holds weak pointers because it is only compared, never dereferenced. |
| `Reset()` in `BeginAttack` and `EndAttack` | The set belongs to one swing. Emptying it in `TickComponent` removes the protection. |
| `OtherActor == GetOwner()` | The weapon overlaps the character that holds it. Extend this test if the weapon is a separate actor attached to the character. |
| `bFromSweep` | A weapon moved by animation does not sweep, so `SweepResult` is empty. The component location and the reverse of the blade's travel stand in for point and normal. |
| `Direction` | The blade's movement since the last tick: the direction sparks should fly. |

When the effect needs the true surface point and normal, trace or sweep from `PreviousLocation` to
the current location inside the handler and use that result. If the gamedev plugin is installed,
load `gamedev:unreal-cpp-gameplay` for the trace call; if it is not, name it to the user as a
suggestion and continue.

## Active frames

Call `BeginAttack()` and `EndAttack()` from the attack montage, for example from the begin and end of
an Anim Notify State, and from every place the attack can be interrupted. Both functions are
`BlueprintCallable`, so a Blueprint notify can call them.

## One event, many listeners

```cpp
// In the actor that owns the fight. Each handler is a UFUNCTION taking (const FWeaponHit& Hit).
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::ApplyHitDamage);
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::PlayContactSound);
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::SpawnSparks);
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::PlayReaction);
```

`SpawnSparks` places the effect at `Hit.Point` and orients it with `Hit.Direction.Rotation()`. If
damage is correct and only the sparks appear in the wrong place or fly the wrong way, and the gamedev
plugin is installed, load `gamedev:unreal-niagara`; if it is not, name it to the user as a suggestion.

The swing sound and the weapon trail start in `BeginAttack()`. They belong to the swing, so they
also play on a miss.

## Checks specific to Unreal

- Both components need Generate Overlap Events, and their collision responses to each other must
  resolve to Overlap: if either side ignores the other, no event is raised. If the handler never
  runs, check those two settings first.
- Start a swing with the blade already inside the target. Expected: 1 hit. If the count is 0, report
  it; do not move damage into `TickComponent` with `GetOverlappingActors`, which returns the same
  actor on every tick.
- To count hits through the editor: if the `unreal-bridge` plugin is installed and its editor
  connection works, load `unreal-bridge:unreal-hit-overlaps`, which reads the output log; if it is
  not, name it to the user as a suggestion and continue.
- `OnComponentHit` and `OnComponentBeginOverlap` are different events. Blocking collision raises
  the first, overlap the second. Use one of them as the single source of the hit event.

## Expected counts

| Situation | Damage events |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | 1 each |
