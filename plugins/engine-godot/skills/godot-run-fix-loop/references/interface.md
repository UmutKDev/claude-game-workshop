# Menus, settings and display in Godot

The Godot form of the `game-interface` plugin. If it is installed, load the skill for the task first: `game-interface:screens-and-settings`, `game-interface:play-display`,
`game-interface:menu-of-this-game` or `game-interface:interface-check`; if it is not, name it to the user as a suggestion. For nodes, anchors, containers and themes: `gamedev:godot-ui-control`, if
installed. This page holds what breaks a menu in 4.8 and what those skills do not say.

Read on 2026-12-31 in the source and the manual of Godot 4.8 (`4.8-stable`). Nothing here was run. Confirm in the installed version.

## Before the first menu

| Trap | The player meets | Do |
| --- | --- | --- |
| `ui_accept` and `ui_cancel` hold no controller button, only Enter, Space and Escape | the pad moves the selection and cannot press anything | add the bottom button to `ui_accept` and the right one to `ui_cancel` in the Input Map. `gamedev:godot-ui-control` says they come with it: they do not |
| A `project.godot` written by hand with content gets the old values | the interface does not grow with the window; the selection jumps to a wrong neighbour | write the four lines below. The Project Manager writes them by itself |
| A held pad direction moves the selection one step only | thirty presses through a list | a timer that sends the direction again after 0.5 s and then ten to twenty times a second, as a new event each time. `Slider` and `PopupMenu` repeat by themselves |
| `ScrollContainer.follow_focus` is off | arrows and pad skip the rows that are out of sight | set it to `true` |
| The list does not go round | a stop at the last entry | `focus_neighbor_bottom` of the last to the first, and back |

```ini
[display]
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"
[gui]
common/auto_focus_strategy=1
[input_devices]
joypads/ignore_joypad_on_unfocused_application=true
```

## Presses that go the wrong way

- **A press in the menu also acts in the game.** A focused button reacts to `ui_accept` and does not mark the event as handled, so Enter and Space reach `_unhandled_input` of the
  game as well. Pause the tree or switch the game's input off while a menu is open.
- **"Press a key" does not hear the arrows.** While something has the focus, arrows, Tab and the D-pad move it before `_unhandled_input` is asked. Catch the new key in
  `_input()` and call `get_viewport().set_input_as_handled()`. The example in `gamedev:input-systems` uses `_unhandled_input`.
- **A clicked button of the display is pressed again by Space.** It keeps the focus, and since 4.6 no ring shows it. `focus_mode = FOCUS_NONE` for buttons that belong to play.
- **An invisible panel takes the clicks.** Most controls stop the mouse; `Label` ignores it, containers and `TextureRect` pass it on. `MOUSE_FILTER_IGNORE` on the root of the display.
- **The ring after a click.** Since 4.6 a selection made by mouse shows no ring. `grab_focus()` shows it, `grab_focus(true)` hides it: take the second when the screen was opened with the mouse.

## Pause

`get_tree().paused = true` stops physics, and for nodes that can be paused also processing, input, animations, their sound players and particles. It does not stop:

- `get_tree().create_timer(t)`. Its second value is `true` and lets it run on: write `create_timer(t, false)` for everything in the game. Search the project for calls with one value.
- `TIME` in shaders. Water and glow go on moving. For what has to stand, a global uniform that a pausable node advances.
- functions connected to signals. They still run.
- tweens made on a node that goes on. `get_tree().create_tween()` stops, `node.create_tween()` follows its node: a pause menu makes its own on itself.

The menu and its sounds need `process_mode = PROCESS_MODE_ALWAYS`.

## Settings

| Setting | In Godot |
| --- | --- |
| Store | `ConfigFile` in `user://settings.cfg`. `load()` answers `OK` for an empty file and for one cut off between two entries: read each value with its default and limit it |
| Volume | the example in the manual is linear, 6 dB down in the middle. `AudioServer.set_bus_volume_linear(bus, value * value)`; mute the bus at 0 |
| Window | `MODE_EXCLUSIVE_FULLSCREEN` for a game, as the manual advises. Godot never changes the resolution of the screen: a list of resolutions does nothing in fullscreen. Offer window or fullscreen, and in 3D a render scale |
| Alt+Enter | since 4.8 it switches the window by itself and tells nobody. Read `get_window().mode` when the settings open. It is the action `ui_toggle_fullscreen` and can be taken out |
| Size of the interface | `get_window().content_scale_factor`. The room shrinks with it: 1920x1080 at 1.5 leaves 1280x720. With `scale_mode = integer` values under 2 do nothing. In 2D it scales the world too |
| Vertical sync, frame limit, smoothing | can change while the game runs. FSR only with Forward+ |
| Language | `TranslationServer.get_language_name()` answers in English: keep a small table with "Deutsch" |
| Less motion | `DisplayServer.accessibility_should_reduce_animation()`: Android, macOS, Windows; -1 means unknown |
| Bindings | `InputMap.load_from_project_settings()` is the reset. Store what was changed, load it before the first frame |

## Look

- One theme for the project. A second kind of button is a type variation (`theme_type_variation`), not twenty overrides.
- 4.8 has sounds in the theme for focus, hover, press and refusal. Set `audio/buses/gui_theme_bus`, or they run on `Master` and the player's volume for effects does nothing.
- `StyleBoxTexture` stretches its edges; set them to tile for wood or stone. Pictures stay pictures: only fonts and SVG files imported as `DPITexture` are drawn again at a larger size.
- A project with MSDF fonts from 4.7 gets smaller letters in 4.8: a fault that drew them 6.67 % too large is gone.
- Letters that the font lacks come from the system, except in a web export. Line breaks for Chinese, Japanese and Thai need `include_text_server_data`.

## Ready parts

None was run here. [Maaack's Menus Template](https://github.com/Maaack/Godot-Menus-Template) (MIT, for 4.8) brings main menu, options with key binding, pause, credits and saved settings. [Controller Icons](https://github.com/rsubtil/controller_icons)
(MIT) changes the button pictures with the device. Name them to the user and take one only on their word; the traps above hold for them too.

## Checks without a person

| Check | How |
| --- | --- |
| Focus and places at several sizes | the layout test in `gamedev:godot-ui-control`, headless. Add the sizes that a larger interface leaves |
| Cut words | `get_line_count()` against `get_visible_line_count()` of a `Label`; a `Label` with `clip_text` or an ellipsis against its minimum size |
| Longer language | pseudolocalization in the project settings. Its `expansion_ratio` is 0 until it is set; the manual calls 0.3 enough, short words need more |
| Walk by keys | a `SceneTree` script that sends `InputEventKey` with `Input.parse_input_event()` and reads `gui_get_focus_owner()`. Works headless; pictures do not |
| Settings | write, end the process, start it again, read the value and what it changes |
| Pause | read the state, pause, wait two seconds, read again |

GUT and gdUnit4 have no release that names 4.8 (2026-12-31); a plain script does. [Gua](https://github.com/gua-project/gua) tests menus by their words and states, for 4.7.

## Known faults of 4.8 that hit menus

- A button that is pressed while disabled and let go after it was enabled counts as pressed.
- A tooltip with words that wrap by themselves may not keep the place a script gives it.
- Web: no screen reader. `user://` is lost in private windows and in a frame when the browser refuses foreign storage. Fullscreen only from inside an input callback.

## Sources

At the tag `4.8-stable`: [input_map.cpp](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/core/input/input_map.cpp), [viewport.cpp](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/scene/main/viewport.cpp),
[base_button.cpp](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/scene/gui/base_button.cpp), [window.cpp](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/scene/main/window.cpp),
[config_file.cpp](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/core/io/config_file.cpp), the class reference, and the [manual on controllers](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/inputs/controllers_gamepads_joysticks.rst).
