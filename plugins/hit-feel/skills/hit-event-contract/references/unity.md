# Hit event contract in Unity

Written against Unity 6 (6000.x) C#, using only `MonoBehaviour` physics messages, `Collider`
members and `HashSet<T>`, which have been stable for many releases. This code was not compiled in an
editor here. Read the editor version from `ProjectSettings/ProjectVersion.txt`
(`studio-core:engine-version-check`) and confirm each call against the installed version.

For a 2D game the messages are `OnTriggerEnter2D(Collider2D other)` and `OnTriggerStay2D`. 3D and 2D
physics do not interact, so use the pair the project already uses.

## Enter, not Stay

| Message | When Unity sends it | Use for damage |
| --- | --- | --- |
| `OnTriggerEnter` | Once, when the overlap begins | Yes, with a per-swing set |
| `OnTriggerStay` | On every physics step while the overlap lasts | No. One swing would damage on every step |

`OnTriggerEnter` alone is not enough. A target with two colliders raises it twice, and a blade that
leaves and re-enters during one swing raises it again. The per-swing set is what makes the rule hold.

## The pattern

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

Why each part is there:

| Part | Reason |
| --- | --- |
| `hitThisSwing.Add(target)` | `HashSet.Add` returns false for a target already in the set, so the test and the insert are one step. |
| `Clear()` in `BeginAttack` and `EndAttack` | The set belongs to one swing. Clearing it in `Update` removes the protection. |
| `attachedRigidbody` | Groups a character's colliders under one target. Change this line if the project identifies characters another way, for example by a component on the root. |
| `ClosestPoint` | Trigger messages carry no contact data. The closest point on the target's collider to the weapon stands in for the contact point. |
| `travel` | The blade's movement since the last physics step: the direction sparks should fly. |

## Active frames

Call `BeginAttack()` at the first active frame of the attack clip and `EndAttack()` at the last, with
Animation Events. An Animation Event reaches scripts on the GameObject that holds the Animator, so
when the hitbox sits on a child weapon, put a small forwarding method on the animated object. Call
`EndAttack()` as well wherever the attack can be interrupted.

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

If the team wires listeners in the Inspector, expose a `UnityEvent<HitInfo>` instead of the C# event.
Check that the installed editor shows a generic `UnityEvent` field in the Inspector before choosing
this. Either way there is one event, and nothing else triggers hit feedback.

The swing sound and the weapon trail start in `BeginAttack()`. They belong to the swing, so they
also play on a miss.

## Checks specific to Unity

- Trigger messages are sent only when at least one of the two objects has a `Rigidbody` (a kinematic
  one is enough) and the hitbox collider has Is Trigger set. If `OnTriggerEnter` never fires, and the
  gamedev plugin is installed, load `gamedev:unity-physics`; if it is not, name it to the user as a
  suggestion and continue.
- Start a swing with the blade already inside the target. Expected: 1 hit. If the count is 0, report
  it and fix it with the physics skill, not by moving damage into `OnTriggerStay`.
- Search the project for `OnTriggerStay` and `OnCollisionStay`. Any damage or health change inside
  them is a candidate for the double-hit bug.

## Expected counts

| Situation | Damage events |
| --- | --- |
| One swing, target stays in the hitbox for several frames | 1 |
| Two separate swings | 2 |
| A swing that misses | 0, and no contact sound |
| One swing through two targets | 1 each |
