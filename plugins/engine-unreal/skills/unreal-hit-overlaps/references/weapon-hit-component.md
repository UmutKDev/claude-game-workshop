# Weapon hit component for the hit contract (Unreal Engine, C++)

Written against Unreal Engine 5 C++: `UBoxComponent`, `OnComponentBeginOverlap`, `TSet`,
`TWeakObjectPtr` and a dynamic multicast delegate. `TObjectPtr` needs UE 5.0 or later. This code was
not compiled here. Read the engine version from the `*.uproject` file
(`studio-core:engine-version-check`) and confirm each signature against the installed version's
headers.

The steps, the counting and the expected counts are in this skill's SKILL.md. This file holds the
component and the reason for each of its parts.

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

	UFUNCTION(BlueprintCallable) int32 BeginAttack();      // returns the number of this attack
	UFUNCTION(BlueprintCallable) void EndAttack(int32 Id);  // does nothing for an older attack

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

int32 UWeaponHitComponent::BeginAttack()
{
	++AttackId;
	HitActors.Reset();
	bAttackActive = true;
	PreviousLocation = GetComponentLocation();
	SetCollisionEnabled(ECollisionEnabled::QueryOnly);
	return AttackId;
}

void UWeaponHitComponent::EndAttack(int32 Id)
{
	if (Id != AttackId)
	{
		return;
	}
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

The stand-in point is the centre of the weapon box and the stand-in normal is not the surface
normal. When an effect needs a point on the target's surface and a normal that leaves it, replace
the two lines that fill `Hit.Point` and `Hit.Normal` with the code in `hit-point-and-normal.md`, the
other file of this skill. Its Limits table covers the exact normal: a trace or sweep from
`PreviousLocation` to the current location inside the handler.

## Active frames

Call `BeginAttack()` at the first active frame and `EndAttack()` at the last, with the number the first one returned, and also from
every place the attack can be interrupted. Let the attack's own count of time decide when. Both functions are `BlueprintCallable`, so an
Anim Notify State can call them too.

Do not trust the End of a notify state alone. Of an attack that is broken off a Branching Point state ends only after the blend out,
perhaps inside the next attack: its old number then does nothing. And an attack that begins again at once can lose its second Begin,
when the state begins at the very start of the montage.

## One event, many listeners

```cpp
// In the actor that owns the fight. Each handler is a UFUNCTION taking (const FWeaponHit& Hit).
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::ApplyHitDamage);
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::PlayContactSound);
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::SpawnSparks);
Weapon->OnWeaponHit.AddDynamic(this, &AFightDirector::PlayReaction);
```

`SpawnSparks` places the effect at `Hit.Point` and orients it with `Hit.Direction.Rotation()` or
with `Hit.Normal.Rotation()`. Its body and the choice between the two are in
`hit-point-and-normal.md`. If damage is correct and only the sparks appear in the wrong place or fly
the wrong way, that file is the fix, and the effect itself belongs to the Niagara skill SKILL.md
step 9 names.

The swing sound and the weapon trail start in `BeginAttack()`. They belong to the swing, so they
also play on a miss.

## Checks specific to Unreal

- Both components need Generate Overlap Events, and their collision responses to each other must
  resolve to Overlap: if either side ignores the other, no event is raised. If the handler never
  runs, check those two settings first.
- `OnComponentHit` and `OnComponentBeginOverlap` are different events. Blocking collision raises
  the first, overlap the second. Use one of them as the single source of the hit event.
- The swing that starts with the blade already inside the target is a row of the Verify table in
  SKILL.md.
