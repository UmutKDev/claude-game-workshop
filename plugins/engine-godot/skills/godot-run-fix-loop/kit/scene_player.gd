# NOT RUN: written against the Godot 4.8 class reference, no engine was there. Plays a cutscenes/<id>.json.
# Children: Camera3D "Cam", Label "Text", AudioStreamPlayer "Voice". Input action "skip_scene", which does nothing in play.
# The level holds, by node name, the cast, a sound player for every "sound" and a Camera3D "cam-<shot id>" for a shot without
# "eye" and "aim". It has hold(on: bool): input, HUD, enemies, music, time scale, the cast's own clips; and apply(finish: Dictionary).
class_name ScenePlayer extends CanvasLayer
var scene := {}  # empty: nothing runs, and finish() does nothing
var kept := {}  # what enter() took
var heard := {}  # id -> the player that was started for it
var level: Node
var now := 0.0
var held := 0.0
func enter(path: String, in_level: Node) -> void:
	var plan: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(path))
	finish()
	plan.merge({"lines": [], "cues": []})
	for list in [plan.shots, plan.cues]: list.sort_custom(func(a, b): return a.start < b.start)
	scene = plan; level = in_level; now = 0.0; held = -INF  # -INF: a key held since before the scene does not skip it
	kept = {"camera": get_viewport().get_camera_3d(), "places": {}}
	for actor in scene.cast.map(_named).filter(func(a): return a is Node3D): kept.places[actor] = actor.global_transform
	level.hold(true); show_at(0.0)
func _process(delta: float) -> void:
	if scene.is_empty(): return
	now += delta
	held = held + delta if Input.is_action_pressed("skip_scene") else 0.0
	if held >= 0.5 or now >= scene.seconds: finish()
	else: show_at(now)
func show_at(t: float) -> void:  # from the time alone. shortcut: "blend" plays as a hard cut; mix two views when a plan needs it
	var shot: Dictionary = scene.shots.filter(func(s): return s.start <= t).back()
	var placed: bool = shot.has("eye") and shot.has("aim")
	var cam: Camera3D = $Cam if placed else _named("cam-" + shot.id)
	if placed: cam.look_at_from_position(_mix(shot, "eye", "eyeEnd", t), _mix(shot, "aim", "aimEnd", t))
	cam.fov = shot.get("fov", 75.0 if placed else cam.fov); cam.make_current()
	var on: Array = scene.lines.filter(func(l): return l.start <= t and t < l.start + l.seconds)
	$Text.text = "\n".join(on.map(func(l): return "%s: %s" % [l.speaker, l.text] if l.has("speaker") else l.text))
	for line in on.filter(func(l): return l.has("audio")): _once(line, $Voice, t)
	var poses := {}
	for cue in scene.cues.filter(func(c): return c.start <= t):
		if cue.has("from"): _named(cue.who).global_position = _mix(cue, "from", "to", t)
		if cue.has("sound"): _once(cue, _named(cue.sound), t)
		if cue.has("clip"): poses[cue.who] = cue  # the latest one poses the actor
	for cue in poses.values():
		var anim: AnimationPlayer = _named(cue.who).find_children("*", "AnimationPlayer", true, false)[0]
		if anim.assigned_animation != cue.clip: anim.stop(true); anim.assigned_animation = cue.clip
		anim.seek(t - cue.start, true, true)  # update_only: the clip's method and audio keys stay silent
func finish() -> void:  # the only way out: natural end, skip, pause menu
	if scene.is_empty(): return
	var over := scene; scene = {}  # first, so that a second call finds nothing to do
	for player in heard.values(): player.stop()
	heard.clear(); $Text.text = ""
	for actor in kept.places: actor.global_transform = kept.places[actor]
	if kept.camera: kept.camera.make_current()
	level.hold(false); level.apply(over.finish)  # what lasts comes last
func _once(entry: Dictionary, player: Node, t: float) -> void:
	if heard.has(entry.id): return
	if entry.has("audio"): player.stream = load("res://" + entry.audio)
	player.play(t - entry.start); heard[entry.id] = player  # in this order: a missing node is an error here and does not break finish()
func _named(who: String) -> Node: return level.find_child(who, true, false)
func _mix(e: Dictionary, from: String, to: String, t: float) -> Vector3:
	var a: Array = e[from]; var b: Array = e.get(to, a)
	return Vector3(a[0], a[1], a[2]).lerp(Vector3(b[0], b[1], b[2]), clampf((t - e.start) / maxf(e.get("seconds", 0.0), 0.001), 0.0, 1.0))
