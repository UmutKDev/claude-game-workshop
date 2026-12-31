# NOT RUN: written against the Godot 4.8 class reference, no engine was there.
# A fresh clone needs the import first:  godot --headless --path . --import
# godot --headless --path . --fixed-fps 60 --quit-after 20000 --script res://tests/skip_test.gd
# Passed only when the output holds "SKIP TEST 5 of 5" and no line with ERROR. The exit code alone proves nothing.
extends SceneTree
const LEVEL := "res://levels/keep.tscn"  # holds a ScenePlayer node, and hold(), apply(), dump() -> Dictionary
const PLAN := "res://cutscenes/drawbridge.json"

func _initialize() -> void:
	await process_frame  # before the first frame the root is not in the tree
	var end: float = JSON.parse_string(FileAccess.get_file_as_string(PLAN)).seconds
	var leave := {"left-first": 0.0, "left-middle": end / 2, "left-last": end - 2.0 / 60, "left-by-key": -1.0}
	var untouched: String = await _play("untouched", NAN)
	var watched: String = await _play("watched", INF)
	var good := int(watched != untouched)  # a dump that does not see the scene's result would let every skip pass
	for run in leave:
		var same: bool = await _play(run, leave[run]) == watched
		good += int(same)
		print(run, ": ", "same" if same else "DIFFERENT")
	print("SKIP TEST %d of 5, dumps in %s" % [good, OS.get_user_data_dir()])
	quit(0 if good == 5 else 1)

func _play(run: String, at: float) -> String:  # INF: watch it, -1: hold the key, NAN: do not start it
	var level: Node = load(LEVEL).instantiate()
	root.add_child(level)
	await physics_frame
	var player := level.get_node("ScenePlayer")
	if not is_nan(at): player.enter(PLAN, level)
	await process_frame
	if at < 0.0:
		await process_frame  # the scene has to see the key up once, or it counts as held since before
		Input.action_press("skip_scene")
	while not player.scene.is_empty() and (at < 0.0 or player.now < at): await process_frame
	if at < 0.0 and player.now > 1.0: push_error("the key did not skip the scene")
	if not player.scene.is_empty():
		player.scene.seconds = 0.0  # leave it inside the player's own _process, as the watched run does, or play is a step further on
		await process_frame
	for press in 5: player.finish()
	Input.action_release("skip_scene")
	await physics_frame  # the first step of play, with every deferred call done
	var state: Dictionary = level.dump()
	var sounds: Array = level.find_children("*", "AudioStreamPlayer", true, false)
	sounds += level.find_children("*", "AudioStreamPlayer3D", true, false)
	state.engine = {
		"time_scale": Engine.time_scale, "paused": paused, "camera": str(level.get_path_to(root.get_camera_3d())),
		"sounds": sounds.filter(func(s): return s.playing).map(func(s): return str(s.name)),
	}
	var text := JSON.stringify(state, "  ")
	FileAccess.open("user://%s.json" % run, FileAccess.WRITE).store_string(text)
	level.free()
	return text
