# Frame probe script (Godot)

Written against Godot 4 in GDScript, using `Time.get_ticks_usec()` and the `Performance` monitors.
It was not run in an editor. Read the project's version from `project.godot` first
(`studio-core:engine-version-check`) and confirm each call against the installed version. Godot 3
names its monitors differently, so this file does not apply there as written.

What each sampled value is for, and the steps of a capture, are in this skill's SKILL.md.

## The probe

Add this script to a node in the baseline scene. Set both lengths from the project's agreed warm-up
and capture time. They have no default on purpose.

```gdscript
# frame_probe.gd, written against Godot 4. Test code: keep it out of release exports.
extends Node

@export var warmup_seconds := 0.0
@export var capture_seconds := 0.0
@export var output_path := "user://frame-ms.txt"

var _frame_ms := PackedFloat32Array()
var _draw_calls := PackedInt32Array()
var _process_ms_max := 0.0
var _start_usec := 0
var _last_usec := 0
var _done := false


func _ready() -> void:
	_start_usec = Time.get_ticks_usec()


func _process(_delta: float) -> void:
	if _done:
		return
	var now := Time.get_ticks_usec()
	var elapsed := (now - _start_usec) / 1000000.0
	if elapsed >= warmup_seconds + capture_seconds:
		_save()
		return
	if elapsed < warmup_seconds:
		return
	if _last_usec != 0:
		_frame_ms.append((now - _last_usec) / 1000.0)
		_draw_calls.append(int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)))
		_process_ms_max = maxf(_process_ms_max, Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0)
	_last_usec = now


func _save() -> void:
	_done = true
	if _frame_ms.is_empty():
		push_error("frame probe: nothing captured; set warmup_seconds and capture_seconds")
		return
	var file := FileAccess.open(output_path, FileAccess.WRITE)
	if file == null:
		push_error("frame probe: cannot write %s" % output_path)
		return
	for ms in _frame_ms:
		file.store_line(str(ms))
	file.close()
	var total := 0
	for n in _draw_calls:
		total += n
	print("frame probe: %d frames, mean draw calls %d, highest TIME_PROCESS %.2f ms, file %s" % [
		_frame_ms.size(), roundi(float(total) / _draw_calls.size()), _process_ms_max,
		ProjectSettings.globalize_path(output_path)])
```

## What it writes and prints

| Output | Content |
| --- | --- |
| The file at `output_path` | One frame time per line, in milliseconds, for the capture window only |
| The printed line | The number of frames, the mean draw calls per frame, the highest `TIME_PROCESS` reading in milliseconds, and the operating-system path of the file |
| An error in the output | Nothing was captured because the lengths were not set, or the file could not be written |

The script keeps the highest `TIME_PROCESS` reading during the capture. It is a cross-check only;
SKILL.md says why.
