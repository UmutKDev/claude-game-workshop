# The camera in Godot

The Godot form of `render-pipeline:camera-faults` and `render-pipeline:follow-camera-readability`. Load them first if the `render-pipeline` plugin is installed;
if it is not, name it to the user as a suggestion. They hold the faults, the numbers and the checks. This page says how Godot does it.

Read on 2026-12-31 in the documentation and the source of Godot 4.8. No Godot was at hand: nothing here was run, the script included. Confirm against the project's
version (`studio-core:engine-version-check`), and call the camera working only after a log or a person has shown it.

## A camera behind the hero

1. Switch on *Physics > Common > Physics Interpolation* in the project settings (3D: since 4.4). Without it a hero moved in the physics step stands still for one or two pictures on a fast screen.
2. Scene: `CharacterBody3D`, below it a `Node3D` "Rig" at chest height **inside** the capsule with *Physics Interpolation Mode* Off, below it the `Camera3D`. Turn the hero's
   mesh and not the body, or the rig turns with him. This works from 4.5 on; in 4.4 set the rig to `top_level` and place it from `body.get_global_transform_interpolated()`.
3. Mouse look turns the rig at once in `_unhandled_input`, with `screen_relative` and never with `delta`. A stick is multiplied by `delta`.
4. The arm is a cast of a ball, in at once and out softly. Script on the rig:

```gdscript
extends Node3D
@export var arm_length := 4.0
@export_flags_3d_physics var wall_mask := 1 # only what pushes the camera
@onready var body: CollisionObject3D = get_parent()
@onready var camera: Camera3D = $Camera3D
var ball := SphereShape3D.new()
@onready var arm := arm_length

func _ready() -> void:
	ball.radius = 0.2 # at least 1.55 x near at 60 degrees and 16:9; narrower than the capsule

func _process(delta: float) -> void:
	var cast := PhysicsShapeQueryParameters3D.new()
	cast.shape = ball
	cast.transform.origin = get_global_transform_interpolated().origin
	cast.motion = global_basis.z * arm_length
	cast.collision_mask = wall_mask
	cast.exclude = [body.get_rid()]
	var free := arm_length * get_world_3d().direct_space_state.cast_motion(cast)[0]
	arm = free if free < arm else lerpf(arm, free, 1.0 - exp(-6.0 * delta))
	camera.position.z = arm
```

With physics on its own thread the space may be asked in `_physics_process` only. After a teleport call `reset_physics_interpolation()` on the body and set `arm` in the same frame.

## SpringArm3D is no spring

It is a last safety and not a camera (read in `spring_arm_3d.cpp`, 4.8).

| It | So |
| --- | --- |
| jumps in and out in one physics step; there is no smoothing to switch on | smooth the way out yourself, as above |
| uses `margin` only when it falls back to a single line | with the camera as its child, or with a shape, the number does nothing. For distance from the wall set a `SphereShape3D` |
| ignores a wall that it touches at its start | keep the start inside the hero's capsule, not at the shoulder or above the head |
| moves every `Node3D` child, not the camera alone | nothing else below it |
| hits the hero | `add_excluded_object(body.get_rid())` |

## Two dimensions

- `Camera2D` with `position_smoothing_enabled`: the speed is a rate per second, not pixels, whatever its description says. 3 to 15 is safe at 60 frames a second. Above the frame rate it begins to swing.
- Limits hold the camera inside the level; `offset`, where shake belongs, comes after them and can show the edge. Leave a border.
- `reset_smoothing()` after a teleport.
- `ignore_rotation` is on at first, so a roll does nothing until it is off.
- If the feel changes when physics interpolation goes on, smooth in a node of your own and leave the built-in smoothing off (issue 95869, open).

## When something hides the hero

| Tool | Limit |
| --- | --- |
| Stencil mode X-Ray of `BaseMaterial3D` (marked experimental): the hero's shape through walls | takes `next_pass` |
| `GeometryInstance3D.transparency` on the thing in between, found with a cast from the hero to the camera | Forward+ only |
| Distance fade, *Pixel Dither*, on the hero's own material | for "the camera is in his head", for example from 0.8 to 0.3 m. It measures the distance to the camera, so it is no answer to a wall in between |

## Angles, shapes, first person

- `Camera3D.fov` is 75 and vertical while `keep_aspect` is `KEEP_HEIGHT`, the default: 108 across at 16:9, which is wide for a camera behind a hero, and 47 on an upright phone. For a game that is
  only played upright the documentation advises `KEEP_WIDTH`.
- To place the hero aside without turning use `PROJECTION_FRUSTUM` with `frustum_offset`. `h_offset` and `v_offset` move the camera.
- A weapon in first person: `use_fov_override` and `use_z_clip_scale` in its material (since 4.5). The second viewport of older lessons is no longer needed.
- Two players: one `SubViewport` each in a `SubViewportContainer` with `stretch`. In 3D they share the world by themselves, in 2D `world_2d` has to be handed over. The official split-screen demo draws
  both views also while they are one.

## Phantom Camera

[The add-on](https://github.com/ramokz/phantom-camera) (0.12.1.1, MIT, Godot 4.4 or later) is good for rooms, dead zones, groups and moves between several cameras. Read in its code and its open issues: its third-person mode no longer
uses `SpringArm3D`, though its page still says so; a wall still makes it jump; a shoulder offset breaks its wall test; there is no lock-on, no turning back behind the hero, no answer to what hides the hero.
For third person in narrow rooms try it at a wall before you decide.

## The log

`render-pipeline`'s `scripts/camera-log.mjs` reads one line for each drawn frame. At the end of the rig's `_process`:

```gdscript
var drawn := body.get_global_transform_interpolated() # global_position would be the last physics step
var hero := drawn.origin
var cam := drawn * transform * camera.transform
var eye := cam.origin
var aim := eye - cam.basis.z
file.store_line(JSON.stringify({ t = time, eye = [eye.x, eye.y, eye.z], aim = [aim.x, aim.y, aim.z], fov = camera.fov, near = camera.near,
	aspect = get_viewport().get_visible_rect().size.aspect(), hero = { at = [hero.x, hero.y, hero.z], size = [0.7, 1.8, 0.7] }, things = boxes }))
```

`time` is a count of these calls divided by the frame rate, and `boxes` the walls and obstacles near the hero; while it is empty, nothing about sight is checked. Run the project with `--fixed-fps 75 --audio-driver Dummy`, then with 144, on a scripted route. `--fixed-fps` cuts the tie to the real clock, so it runs as fast as the computer can.

`DisplayServer.accessibility_should_reduce_animation()` (4.5 or later) gives the system's wish for less movement: 1, 0, or -1 for "not known", which it also gives on iOS, Linux and the web, and before 4.8 on Android. At -1 ask the player.
