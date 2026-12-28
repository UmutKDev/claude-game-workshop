# Capturing frame times and draw calls in Godot

Written against Godot 4 in GDScript, using `Time.get_ticks_usec()` and the `Performance` monitors.
It was not run in an editor. Read the project's version from `project.godot` first. Godot 3 names
its monitors differently, so this file does not apply there as written.

## What is sampled, every frame, in `_process`

| Value | Source | Used for |
| --- | --- | --- |
| Frame time | wall-clock gap between two `_process` calls, from `Time.get_ticks_usec()` | the frame-time file |
| Draw calls | `Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)` | `--draw-calls` |
| Process time | `Performance.get_monitor(Performance.TIME_PROCESS)`, in seconds | a cross-check only |

Why the wall clock and not `delta`: the `delta` passed to `_process` follows `Engine.time_scale`.
Hit stop and slow motion would shrink the sample.

Why `TIME_PROCESS` is only a cross-check: it is the engine's own figure for the process step, the
same monitor the Debugger's Monitors tab shows. What it includes and how often the engine refreshes
it are version matters. Read the `Performance` class reference of the installed version before
quoting it, and do not build a 95th percentile from it unless that reference says it is updated
every frame. The script below keeps its highest reading during the capture.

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

The printed line gives the operating-system path of the file and the mean draw calls per frame.

## Run a capture

1. Open the baseline scene in a windowed run on the target device, at the baseline resolution.
2. Drive the route as the baseline describes it, from the moment the scene starts. The probe skips
   the warm-up, samples for the capture length and writes the file by itself.
3. Record with the command in SKILL.md step 8. Pass the printed path as `--frame-ms-file` and the
   printed mean as `--draw-calls`.
4. Put vsync and any frame cap into `--notes`: the project setting
   `display/window/vsync/vsync_mode` and `Engine.max_fps`. Keep both the same in every run.

`Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME` counts primitives of every kind, not triangles only.
If it is recorded under `--triangles`, say so in the notes.

## Confirm against the installed version

| Check | Expected |
| --- | --- |
| The script parses and the scene runs with the node added | no script errors in the output |
| `frames` in the printed line | close to `capture_seconds` times the frame rate |
| Hide one visible mesh and capture again | mean draw calls fall. If the count stays the same or reads 0, the monitor does not report what this file assumes in this version or build. |
| Draw calls in an exported build | above 0. The class reference notes that some monitors work only in debug builds; if the count is 0, capture in a debug export. |
| The file | one number per line with a decimal point |

## Limits

- A `--headless` run draws nothing. It gives no draw calls and no GPU cost, so it cannot stand in for
  the target device.
- A run inside the editor carries the editor's own load. Use an exported build on the target device
  for any number that is reported as the device's.
- The frame gap is CPU, GPU and waiting for the display together. It does not say which one is slow.
- If the gamedev plugin is installed, load `gamedev:performance-optimization` for profiling inside
  Godot. Its notes describe a bundled headless frame-statistics script and state that the script
  cannot establish GPU time, first-use hitches or real frame pacing. If the plugin is not installed,
  name the skill to the user as a suggestion and continue.
