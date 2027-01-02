# Talk and quests in Godot

What breaks talk and quests in Godot. The rules that hold in every engine stand in `studio-core:make-it-better` under "Quests and people who talk": read them first.
Nodes and signals: `gamedev:godot-signals-groups`; boxes and focus: `references/interface.md`.

Read on 2027-01-02 in the source and manual of Godot 4.8 (`4.8-stable`) and of the add-ons named. **Nothing here was run**, the code below included. Try it in the installed version before you call it right.

## The talk key

`set_input_as_handled()` does not touch the `Input` object. A figure that asks `Input.is_action_just_pressed("interact")` in `_physics_process` still sees the press the box has used, one tick later, when the box is already closed. So it talks again or swings.

- Let the figure react in `_unhandled_input(event)`. Then marking the press as handled in the box is enough for that press, if the box gets it first: `_unhandled_input` goes from the bottom of the tree upwards, so the box stands below the figure, in a
  `CanvasLayer` at the end for example.
- Or keep `Input` and ask one gate everywhere. It also holds against fast presses, which marking does not:

```gdscript
# talk_gate.gd, an autoload named TalkGate
extends Node
const CHOOSE := 350
const AGAIN := 400
const ACT := 300
var _last := -100000
var _quiet := 100000
var _run := -100000
var _asked := -100000
var _closed := -100000
var _partner: Object = null

func _input(event: InputEvent) -> void:
	# Everything that confirms. is_action_pressed leaves out the repeats of a held key.
	var click := event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT
	if click or event.is_action_pressed("interact") or event.is_action_pressed("ui_accept"):
		var now := Time.get_ticks_msec()
		_quiet = now - _last
		_last = now
		if _quiet >= AGAIN:
			_run = now

func asked() -> void: _asked = Time.get_ticks_msec()     # the answers appear
func closed(who: Object) -> void:                        # the talk ends, with whom it was
	_closed = Time.get_ticks_msec()
	_partner = who
func may_choose() -> bool: return _quiet >= CHOOSE and _last - _asked >= CHOOSE
func may_talk(who: Object) -> bool: return who != _partner or _run > _closed
func may_act() -> bool: return Time.get_ticks_msec() - _closed >= ACT
```

Set `process_mode = PROCESS_MODE_ALWAYS` on it if the tree is paused during a talk. The gate must hear a press before the box does. `_input` goes from the bottom of the tree upwards, so an autoload is asked last of all, yet still before any button and before every
`_unhandled_input`. So let the box read the key in `_unhandled_input` or through its buttons, never in `_input`.
For an answer that costs something, call `grab_focus()` on none of the buttons until an arrow is pressed.

A focused `Button` takes `ui_accept` by itself. Connect `pressed` to a function that asks `may_choose()` first. When it is refused let the buttons move a little, or the key seems broken. Beside somebody the key asks
`may_talk(who)` and does nothing else. Everything that is no talk, such as picking up, opening, striking, asks `may_act()` only.

## Pause and letters

| Trap | The player meets | Do |
| --- | --- | --- |
| `get_tree().paused = true` during a talk | the letters stand still, no key goes on | `process_mode = PROCESS_MODE_WHEN_PAUSED` or `ALWAYS` on the box, or do not pause and only stop the figures |
| `visible_characters` with the default setting | a word begun on one line jumps to the next | `visible_characters_behavior = TextServer.VC_CHARS_AFTER_SHAPING` on the `Label` or `RichTextLabel` |
| A flag "in a talk" that only a signal clears | after a change of scene in the middle of a talk nobody can be spoken to | clear it in `_exit_tree()` of the box as well |
| A reward on `create_timer()` | gone after a reload or a change of scene | give it in the same function that marks it as taken |

## Walking the story without a window

Keep quest rules in a script that extends `RefCounted` and touches no node: state in a `Dictionary`, one function for the possible choices, one that carries a choice out. A second script that `extends SceneTree`, loads the rules, walks in `_init()` and ends with
`quit()` can then make every move a player can make, from a new game until no new state appears, and look backwards from the endings: `godot --headless --audio-driver Dummy --script tests/story_walk.gd`.

## Dialogue Manager 4.3.0

[Dialogue Manager](https://github.com/nathanhoad/godot_dialogue_manager) is MIT and needs Godot 4.6 or later. Read its version in `plugin.cfg` first.

- **A condition in the old form is no error.** `- Text [if x]` compiles, the answer is always allowed, and `[if x]` stands on the button. The form of today is `- Text [if x /]`, with the space. The same holds for random lines that begin with
  `%`, and one page of its own manual still shows the old form there. To find them, take the lines that begin with `- ` or `%`, strike out every `[if ... /]`
  and every pair `[if ...] ... [/if]`, which are right, and look at each `[if` that is left.
- **The example balloons let words jump.** They hold a plain `RichTextLabel`. One line in `_ready()` of your balloon: `dialogue_label.visible_characters_behavior = TextServer.VC_CHARS_AFTER_SHAPING`.
- **Answers that are not allowed are shown in grey**, not hidden, unless `hide_failed_responses` is set on the menu node.
- **The id of a line is its place in the file.** A save in the middle of a talk goes wrong when a line is added above. Save between talks. If it must be inside one, give the line a written `[ID:...]`, save that and the path of the file, and come back with
  `static_id_to_line_id()`. Without the written id the talk begins near its start. A talk entered by a jump with return loses its way back in either case.
- **The example balloon waits 0.02 s for each letter on a line with `[next=auto]`**, with no least time: short lines are gone before they are read. Write your own time in your balloon.

## QuestSystem 2.0.3

[QuestSystem](https://github.com/shomykohai/quest-system) is MIT. Four points from its code, before it is taken for a game:

- `serialize()` writes name, description and objective into the save and puts them back: corrected and translated texts turn old again. Override it and save state only.
- Restoring takes entries out of the list it is walking through; with two active quests the second can be skipped. Test a save with two.
- With "allow repeating completed quests" switched on, `start_quest` returns early for every new quest.
- A quest holds one objective, true or false. Counting belongs to you.
