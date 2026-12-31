# Menus, settings and display in Unreal

The Unreal form of the `game-interface` plugin. If it is installed, load the skill for the task first: `game-interface:screens-and-settings`, `game-interface:play-display`,
`game-interface:menu-of-this-game` or `game-interface:interface-check`; if it is not, name it to the user as a suggestion. No skill of the linked catalog is about UMG.

**Tried** on 2026-12-31 in Unreal Engine 5.9.0 on one Mac, without a window, in a project made for it: what stands under "Claude builds the widget", the rows on input but for the one on the pause key under UI Only, the pause of timers, `Delay`
and animations, the first three rows on settings, the rows on bindings, the scale and the font sizes, and the checks marked so. **Read** only, in the installed source and in Epic's pages: the rest, above all Common UI,
sounds in a pause and packaged games. Other versions differ: confirm in the project's own.

## UMG or Common UI

Epic's page names two cases for Common UI: [interfaces in many layers, and several platforms](https://dev.epicgames.com/documentation/en-us/unreal-engine/design-guidelines-for-using-commonui-in-unreal-engine).
A game for mouse and keyboard with three menus can stay on UMG. With pad pictures, stacked dialogs or a console in sight take Common UI from the start; then:

- The viewport class has to derive from `CommonGameViewportClient`. In 5.9 nothing says so when it is missing.
- An activatable widget starts with everything off: `bAutoActivate`, `bIsBackHandler`, `bIsModal`, `bAutoRestoreFocus`.
- No button pictures come with it; they are filled into a controller data asset.
- Working with Enhanced Input is a project switch, off, and needs a new start of the editor. Epic calls the input routing beta.

## Claude builds the widget

The editor's own server (`epic-mcp.md`) reaches `UMGEditor.WidgetBlueprintEditorSubsystem`: `CreateWidgetBlueprint`, `CreateAndAddWidget`, `MoveWidget`, `RemoveWidget`, `BindToEventProperty`,
`CompileWidgetBlueprint`, and `ExportWidgetPreviewToPNG` for a picture. Python calls the same functions.

1. Ask for the skill of the engine about UMG first (`ToolsetRegistry.AgentSkillToolset`). Names of properties differ for each class: list them, then set them.
2. `CreateAndAddWidget {widgetBlueprint, widgetClass, widgetDisplayName, parentWidget}` gives the widget and its `slot`. Place, margin and alignment belong to the slot, not to the widget. Both are set with
   `EditorToolset.ObjectToolset` `SetProperties {instance, values: "{\"text\": \"Play\"}"}`.
3. `BindToEventProperty {widgetBlueprint, eventName, propertyName, propertyClass}` makes an empty event node, after the widget was compiled once. What it does is written with the Blueprint tools.
4. Not while the game plays in the editor: compiling is refused. Save as a step of its own.
5. For the picture start the editor with `-RenderOffscreen` in place of `-nullrhi`: no window opens, and there is a renderer. The PNG has no ground, so white words vanish on a white page. Give the widget a
   fixed design size when two pictures are compared.
6. From Python a text written as a plain string can never be translated. Take `unreal.NSLOCTEXT('Menu', 'Play', 'Play')`, or `SetProperties`, whose texts can be. Python has no `create` for a widget in play:
   `unreal.WidgetLibrary.get_default_object().call_method('Create', (world, cls, pc))`.

## Input and selection

| Trap | The player meets | Do |
| --- | --- | --- |
| The outline of the selection is drawn only after a key or pad has moved it | the menu opens and nothing seems chosen | project setting Render Focus Rule: Always (tried) or Non Pointer; or a look of your own for the focused state, because the engine's is one thin line. Python does not reach the setting, `ConfigSettingsToolset.SetSectionProperties` does (`Project`, `Engine`, `UI`). On phones it is never drawn |
| A widget that is hidden, or not built yet, cannot take the focus, and nothing is written in the log | dead keys after an opening animation | give the focus when it is visible. The engine tries again once, in the same frame |
| `Is Focusable` is off for a new widget; UI Only then writes `Attempting to focus Non-Focusable widget` in the log | the same. With it on alone the menu holds the focus and the arrows reach no button | on, and `desiredFocusWidget` set to `{"widgetName": "PlayButton"}`; or give the focus to the first button |
| `Set Input Mode UI Only` keeps the keys from the controller | the pause key cannot close the pause | the widget handles Escape and the pad's right button in `On Key Down`; or Game and UI |
| An input action sleeps while the game is paused | the key that pauses does not go on | tick Trigger When Paused on that action |

## Pause

`Set Game Paused` stops the world, its timers and its sounds. It does not stop:

- animations and `Delay` in widgets, because Slate drives them. That is what a menu needs; `Set Timer` in a widget stands still.
- sounds that count as sounds of the interface. `Play Sound 2D`, `Spawn Sound 2D` and `Create Sound 2D` do by themselves: music started that way plays on. Clear `Is UI Sound` on it if it has to stop.

## Settings

`UGameUserSettings` holds resolution, window mode, vertical sync, frame limit, dynamic resolution, HDR and the quality levels, and nothing else: volumes, language, subtitles and the size of the interface are yours.

| Trap | Do |
| --- | --- |
| `ApplySettings` changes the picture and saves at once; a normal end of the game saves too | keep the old mode and size yourself, call `ApplyResolutionSettings`, ask, count down with `Delay`. Yes: `ConfirmVideoMode`, `SaveSettings`. No: set the old values, apply, confirm, save |
| `RevertVideoMode` neither changes the window nor saves; in a window the new size is confirmed as soon as it is applied, so nothing is left to go back to | not enough alone |
| `-ResX`, `-ResY` and `-windowed` win over the menu if Check For Command Line Overrides is on | off for the menu's own button |
| `r.VSync` under `[SystemSettings]` | the player's choice does nothing: take the line out |
| Bindings: a mapping context is known to the settings only with `bNotifyUserSettings` | set it when the context is added. `MapPlayerKey` says nothing about a key that is taken, one press then does both, and it does not save: ask `GetMappingNamesForKey`, then `SaveSettings` |
| Bindings lie in a save slot, the picture in `GameUserSettings.ini` | "Reset all" clears both |

The ini lies in the project's `Saved/Config` in development and in the player's own folder in a shipped game: try the round trip in a packaged build too. For volumes one
sound mix with a class for each is enough: push the mix once at the start, or the values are not heard, and set the fade to 0, or a slider answers after a second.

## Sizes

- The scale follows the shorter side: 720 gives 0.67, 800 gives 0.74, 1080 gives 1, 1440 gives 1.33, 4K gives 2 (`WidgetLayoutLibrary.get_viewport_scale`). Draw at 1920x1080. On a handheld of 1280x800 24 px become 18.
- A font size counts points at 96 to the inch: 18 px are 13.5, 26 px are 19.5. A project made in the editor's wizard shows pixels in the panel instead, one with a `.uproject` written by hand shows points.
- `UUserInterfaceSettings` has `ApplicationScale` for a setting "size of the interface".
- `Safe Zone` round each full screen, once. On a monitor try it with `r.DebugSafeZone.TitleRatio 0.9`.
- Lists and rows in right-to-left languages turn only with Flow Direction Preference set to Culture.
- A binding of a property is asked every frame. Set texts when something changes.

## Checks without a person

| Check | How |
| --- | --- |
| Picture with the interface | the console command `Shot showui filename=<path> -nosuffix`, with `-game`: in the editor it takes the whole editor. `Shot` alone and `HighResShot` leave the interface out and say nothing (tried) |
| Sizes | `-game -RenderOffscreen -ResX=1280 -ResY=800 -windowed -NoSound`, one start for each (tried). `r.SetRes` in play stops at the size of the display |
| Walk by keys | the experimental `SlateInspectorToolset` in play in the editor: `Snapshot`, `PressKey` also with pad keys, `Screenshot`. Its `true` does not mean that the selection moved: read it. `InputToolset.ApplyInput` goes past UI Only (read) and proves nothing about a menu |
| One screen against an approved picture | `FunctionalUIScreenshotTest`. It takes no clicks: looks only |
| Longer language | `-culture=LEET` changes every text that can be translated (tried); what stays English was set as a plain string |

## Sources

In `Engine/`: `Source/Editor/UMGEditor/Public/WidgetBlueprintEditorSubsystem.h`, `Source/Runtime/Engine/Private/GameUserSettings.cpp` and `UserInterfaceSettings.cpp`,
`Source/Runtime/Engine/Private/GameplayStatics.cpp`, `Plugins/EnhancedInput/Source/EnhancedInput/Public/InputAction.h`, `Plugins/Runtime/CommonUI`, `Config/BaseEngine.ini`.
