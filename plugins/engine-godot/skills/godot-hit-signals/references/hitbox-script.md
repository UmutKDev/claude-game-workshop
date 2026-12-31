# Hitbox script for the hit contract (Godot)

Written against Godot 4 GDScript: `Area3D`, its `area_entered` and `body_entered` signals, the
`monitoring` property, `set_deferred`, and the `signal.connect(callable)` / `signal.emit()` syntax.
Godot 3 uses a different connect syntax. This code was not run in an editor here. Read the project's
version from `project.godot` (`studio-core:engine-version-check`) and confirm each call against the
installed version before relying on it.

For a 2D game use `Area2D` and `Node2D`; the signal names are the same.

The steps, the counting and the expected counts are in this skill's SKILL.md. This file holds the
script and the reason for each of its parts.

## The pattern

One hitbox `Area3D` on the weapon. It watches for overlaps only during the active frames of the
attack. It keeps the targets already hit in this swing, and it emits one signal per new target.

```gdscript
# weapon_hitbox.gd, on an Area3D that is a child of the weapon
extends Area3D

signal hit_landed(hit: Dictionary)

@export var damage: float = 10.0

var _attack_id: int = 0
var _active: bool = false
var _hit_targets: Dictionary = {}   # target -> true, for the current swing only
var _previous_position: Vector3
var _travel: Vector3

func _ready() -> void:
	monitoring = false
	area_entered.connect(_on_contact)
	body_entered.connect(_on_contact)

func begin_attack() -> void:
	_attack_id += 1
	_hit_targets.clear()
	_active = true
	_previous_position = global_position
	set_deferred("monitoring", true)

func end_attack() -> void:
	_active = false
	_hit_targets.clear()
	set_deferred("monitoring", false)

func _physics_process(_delta: float) -> void:
	_travel = global_position - _previous_position
	_previous_position = global_position

func _on_contact(node: Node3D) -> void:
	if not _active:
		return
	var target := _target_of(node)
	if _hit_targets.has(target):
		return
	_hit_targets[target] = true
	hit_landed.emit({
		"attack_id": _attack_id,
		"target": target,
		"damage": damage,
		"point": global_position,
		"direction": _travel.normalized(),
	})

# A character can have several hurtboxes. Count the character, not the collider.
func _target_of(node: Node3D) -> Node:
	return node.owner if node is Area3D else node
```

Why each part is there. Each one changes the count or the place of the effect:

| Part | Reason |
| --- | --- |
| `_active` next to `monitoring` | `monitoring` is changed with `set_deferred`, so it flips at the end of the frame. The flag decides whether a contact counts, and the handler tests it; `monitoring` keeps the area from reporting overlaps outside the swing. |
| `set_deferred("monitoring", ...)` | Godot refuses to change monitoring while it is delivering an overlap signal. |
| `_hit_targets` cleared in `begin_attack` and `end_attack` | The set belongs to one swing. Clearing it per frame removes the protection. |
| `_target_of` | The set is keyed by the enemy, not by the collider: a head hurtbox and a body hurtbox on one enemy are one target. `owner` is the root of the scene the hurtbox was saved in; change this line if the project links hurtbox to character another way. |
| `point` | Area signals pass the node that entered and carry no contact point. The hitbox position stands in for it, so put the hitbox origin on the striking part of the blade. |
| `direction` | The blade's travel since the last physics step gives the direction sparks should fly. Sparks read it from the payload; they do not compute their own. |

## Active frames

Call `begin_attack()` at the first active frame and `end_attack()` at the last, from the attack's own
count of physics steps. If the attack can be interrupted (stagger, death, scene change), call
`end_attack()` there too. A Call Method track in the attack's animation can call both, with three
traps (read in the source of 4.8): a clip that is fading out still calls it, so an attack that was
broken off can open the hitbox again; the call comes at the end of the step; and near the end of a
clip that does not loop, in an `AnimationTree`, a key can come twice at a low frame rate
([issue 112860](https://github.com/godotengine/godot/issues/112860)). So let the method ask whether
this attack still runs, and ignore every other call.

The swing sound and the weapon trail start in `begin_attack()`, as SKILL.md step 7 says.

## One event, many listeners

```gdscript
# In the scene that owns the fight. Every reaction to a hit is connected here and nowhere else.
func _ready() -> void:
	var hitbox: Area3D = $Player/Sword/Hitbox
	hitbox.hit_landed.connect(_apply_damage)
	hitbox.hit_landed.connect(_play_contact_sound)
	hitbox.hit_landed.connect(_spawn_sparks)
	hitbox.hit_landed.connect(_play_reaction)

func _apply_damage(hit: Dictionary) -> void:
	hit.target.take_damage(hit.damage)   # the project's own damage method
```

## Checks specific to Godot

- Hitbox and hurtbox must see each other: the hitbox's collision mask includes the hurtbox's layer.
  If the signal never fires, and the gamedev plugin is installed, load `gamedev:godot-physics`; if it
  is not, name it to the user as a suggestion and continue.
- The swing that starts with the blade already inside the target, and the per-frame overlap query,
  are covered in SKILL.md under Verify and Common mistakes.
