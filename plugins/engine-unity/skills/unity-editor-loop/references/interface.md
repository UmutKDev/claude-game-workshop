# Menus, settings and display in Unity

The Unity form of the `game-interface` plugin. If it is installed, load the skill for the task first: `game-interface:screens-and-settings`, `game-interface:play-display`,
`game-interface:menu-of-this-game` or `game-interface:interface-check`; if it is not, name it to the user as a suggestion. No skill of the linked catalog is about Unity's interface systems;
`gamedev:game-ui-ux` holds a few lines on scaling and focus.

Read on 2026-12-31 in the manual, the public C# source and the packages of Unity 6.3 LTS (6000.3.31f1) and 6.7 LTS (6000.7.1f1), Input System 1.20.2. Nothing here was run: no Unity was at hand.
The two versions differ much, so read `ProjectSettings/ProjectVersion.txt` first and confirm each name in the project's own.

## uGUI or UI Toolkit

Keep what the project has. For a new one:

| Version | Unity's own page says | Take |
| --- | --- | --- |
| 6.3 | recommends uGUI for the running game, UI Toolkit as the alternative | uGUI for a small game |
| 6.7 | recommends neither; UI Toolkit still lacks buttons wired in the Inspector, a navigation order set by hand, lit interface in the world, 3D objects between its elements | UI Toolkit is a sound start for menu, settings and display (this page's judgement); uGUI if one of the four is needed |

## uGUI

| Trap | The player meets | Do |
| --- | --- | --- |
| `Canvas Scaler` starts with Constant Pixel Size | a tiny menu on a 4K screen | Scale With Screen Size, 1920x1080. Up to 6.6 the reference starts at 800x600 |
| Its Match is 0, the width | at 32:9 everything twice as tall as drawn | 0.5 or 1 for a wide game, or Expand |
| A click on the empty ground clears the selection | keys and pad are dead | untick Deselect On Background Click on `InputSystemUIInputModule`, and select again when nothing is selected |
| The module of the old input system | no answer to a pad | replace `StandaloneInputModule` |
| One changing number rebuilds the whole Canvas | hitches, with hundreds of elements | what changes often gets a nested Canvas |
| Menu animation with an Animator | the pause menu stands still | Update Mode Unscaled Time |

Since 6.6 there is a `SafeArea` component. Font assets made with Extended ASCII lack six Turkish letters; the upper-case style of TextMeshPro follows `CultureInfo.CurrentCulture`, which
is the player's system until the game sets it to its own language.

## UI Toolkit

| Trap | The player meets | Do |
| --- | --- | --- |
| Up to 6.6: with `Time.timeScale = 0` a held direction moves the selection once only | the pause menu feels broken; a quick test with single presses misses it | an `EventSystem` with `InputSystemUIInputModule` in the scene, which counts in real time (read, not tried), or 6.7. `gamedev:game-ui-ux` says UI Toolkit needs no module: true for its working, not for this fault |
| A `Slider` moves by a hundredth of its range | a hundred presses for the volume | `SliderInt` from 0 to 10 |
| New Panel Settings scale by the physical size of the screen, 1200x800 | another size than drawn | Scale With Screen Size, 1920x1080, and a Match |
| Nothing is chosen on opening | the first press lands somewhere | `Focus()` on the first entry when a screen opens, and again after a `UIDocument` was enabled anew |
| A dialog does not hold the selection | an entry behind it is pressed | `SetEnabled(false)` on the screen below, or `display: none` |
| `ScrollView` does not follow | the chosen row is out of sight | on `FocusInEvent` call `ScrollTo` with the element |
| `ClickEvent` does not come from a pad | the button works with the mouse only | `button.clicked` |
| No `:focus-visible` in USS | a ring after each click | a class of your own for the device in use |
| Bindings are updated every frame | time spent for nothing | a source that reports its changes |
| Before 6000.7.1f1: a tap is lost while another finger moves | the pause button beside a touch stick fails | 6000.7.1f1 |

Transitions run in real time, also while the game stands. From 6.5 `Panel Renderer` stands in for `UI Document`; its tree is ready in `RegisterUIReloadCallback`, not in `OnEnable`. `z-index`, `gap`,
`box-shadow` and gradients need 6.7, `backdrop-filter` 6.6 with URP; before that they do nothing.

Unity's own example for the safe area in UI Toolkit takes `safeArea.y` for the upper edge, where `safeArea.yMax` belongs. Turn pixels into panel units with `RuntimePanelUtils.ScreenToPanel`.

## Pause

- `Time.timeScale = 0` stops physics, scaled animation and `WaitForSeconds`. It does not stop sound: `AudioListener.pause = true`, and `ignoreListenerPause` on the sources of menu sounds and pause music. That
  flag is set by code, it is not kept in the scene.
- Vibration goes on until `PauseHaptics()`.
- `Update` runs on. Whatever reads input or counts with `unscaledDeltaTime` needs the pause as well.

## Settings

| Setting | In Unity |
| --- | --- |
| Store | `PlayerPrefs`: the registry on Windows, a plist on macOS, IndexedDB with at most 1 MB on the web. Open text. On Linux it lies in the same folder as the saves |
| Volume | an exposed parameter of the mixer: `20 * log10(v * v)` with v held at 0.01 or more, and -80 at 0. Not in `Awake` or `OnEnable`: there `SetFloat` is lost, take `Start` |
| Window | exclusive fullscreen exists on Windows only; elsewhere it becomes a borderless window |
| Frame limit | `targetFrameRate` does nothing while `vSyncCount` is above 0. On phones the game runs at 30 until `targetFrameRate` is set |
| Bindings | `PerformInteractiveRebinding`, `SaveBindingOverridesAsJson`; Unity's sample `RebindingUI` shows the screen (`gamedev:unity-input-system`, if installed) |
| Device in use | `PlayerInput` reports a change through its Behavior: `OnControlsChanged` as a message, the C# event only with Invoke C Sharp Events |

A click on the interface also reaches a game action on the same button. Nothing prevents it by itself: switch the action map of the game off while a menu is open.

## Checks without a person

| Check | How |
| --- | --- |
| Is something chosen | uGUI: `EventSystem.current.currentSelectedGameObject`. UI Toolkit: `panel.focusController.focusedElement`; without an `EventSystem` the first is always empty |
| Sizes | `PlayModeWindow.SetCustomRenderingResolution(w, h, name)` in the editor, then a picture. Not in batch mode: `WaitForEndOfFrame` never comes there |
| Cut words | `isTextOverflowing` and `isTextTruncated` of TextMeshPro; the first knows the height only |
| Walk with keys | the test fixture of the Input System sends pad and keys. The key helper of the UI Test Framework makes no navigation, so it cannot walk a menu |
| Longer language | the pseudo-localisation of the Localization package |
| Settings | write, leave play mode, enter it, read; once more in a build, where the store is another one |

[Gua](https://github.com/gua-project/gua) (MIT, young, not run here) tests menus by words and state in 6000.5 and later with Mono.

## Sources

The comparison for [6.3](https://docs.unity.com/en-us/engine/6000.3/manual/uitoolkits/ui-system-compare) and [6.7](https://docs.unity.com/en-us/engine/6000.7/manual/uitoolkits/ui-system-compare),
[InputSystemUIInputModule](https://github.com/Unity-Technologies/InputSystem/blob/1.20.2/Packages/com.unity.inputsystem/InputSystem/Runtime/Plugins/UI/InputSystemUIInputModule.cs),
[InputSystemProvider](https://github.com/Unity-Technologies/InputSystem/blob/1.20.2/Packages/com.unity.inputsystem/InputSystem/Runtime/Plugins/InputForUI/InputSystemProvider.cs),
[Slider](https://github.com/Unity-Technologies/UnityCsReference/blob/6000.7.1f1/Modules/UIElements/Core/Controls/Slider.cs) and [NavigateFocusRing](https://github.com/Unity-Technologies/UnityCsReference/blob/6000.7.1f1/Modules/UIElements/Core/GameObjects/NavigateFocusRing.cs) in Unity's public source.
