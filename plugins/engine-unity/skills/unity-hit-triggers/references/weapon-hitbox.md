# The WeaponHitbox script and its listeners

Written against Unity 6 (6000.x) C#, using only `MonoBehaviour` physics messages, `Collider`
members and `HashSet<T>`, which have been stable for many releases. This code was not compiled in an
editor here. Read the editor version from `ProjectSettings/ProjectVersion.txt`
(`studio-core:engine-version-check`) and confirm each call against the installed version.

This file holds the code, in its 3D form. SKILL.md holds the rules the code carries: step 1 names
the 2D messages, steps 5 and 6 give the reason for each part, and "Verify" gives the counts to
expect.

## The script

```csharp
using System;
using System.Collections.Generic;
using UnityEngine;

public struct HitInfo
{
    public int AttackId;
    public GameObject Target;
    public float Damage;
    public Vector3 Point;
    public Vector3 Direction;
}

// On the weapon, next to its trigger collider.
public class WeaponHitbox : MonoBehaviour
{
    public event Action<HitInfo> HitLanded;

    [SerializeField] Collider hitbox;
    [SerializeField] float damage = 10f;

    readonly HashSet<GameObject> hitThisSwing = new HashSet<GameObject>();
    int attackId;
    bool active;
    Vector3 previousPosition;
    Vector3 travel;

    void Awake()
    {
        hitbox.enabled = false;
    }

    public void BeginAttack()
    {
        attackId++;
        hitThisSwing.Clear();
        active = true;
        previousPosition = transform.position;
        hitbox.enabled = true;
    }

    public void EndAttack()
    {
        active = false;
        hitbox.enabled = false;
        hitThisSwing.Clear();
    }

    void FixedUpdate()
    {
        travel = transform.position - previousPosition;
        previousPosition = transform.position;
    }

    void OnTriggerEnter(Collider other)
    {
        if (!active) return;
        // A character can have several colliders. Count the character, not the collider.
        GameObject target = other.attachedRigidbody != null ? other.attachedRigidbody.gameObject : other.gameObject;
        if (!hitThisSwing.Add(target)) return;
        HitLanded?.Invoke(new HitInfo
        {
            AttackId = attackId,
            Target = target,
            Damage = damage,
            Point = other.ClosestPoint(transform.position),
            Direction = travel.normalized,
        });
    }
}
```

`hitThisSwing.Add(target)` is the test and the insert in one step.

## One event, many listeners

```csharp
// On the object that owns the fight. Every reaction to a hit is subscribed here and nowhere else.
void OnEnable()
{
    weapon.HitLanded += ApplyDamage;
    weapon.HitLanded += PlayContactSound;
    weapon.HitLanded += SpawnSparks;
    weapon.HitLanded += PlayReaction;
}

void OnDisable()
{
    weapon.HitLanded -= ApplyDamage;
    weapon.HitLanded -= PlayContactSound;
    weapon.HitLanded -= SpawnSparks;
    weapon.HitLanded -= PlayReaction;
}
```

`ApplyDamage`, `PlayContactSound`, `SpawnSparks` and `PlayReaction` are the project's own methods,
each taking a `HitInfo`.

If the team wires listeners in the Inspector, expose a `UnityEvent<HitInfo>` instead of the C# event.
Check that the installed editor shows a generic `UnityEvent` field in the Inspector before choosing
this. Either way there is one event, and nothing else triggers hit feedback.
