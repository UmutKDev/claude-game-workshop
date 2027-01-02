# Talk and quests in Unreal

What breaks talk and quests in Unreal. The rules that hold in every engine stand in `studio-core:make-it-better` under "Quests and people who talk": read them first.
Input: `gamedev:unreal-enhanced-input`; widgets and focus: `references/interface.md`.

Read on 2027-01-02 in the files of Unreal 5.9.0 and in the repositories of the plugins named. **Nothing here was run.** Try it in the installed version before you call it right.

## What the engine brings

| Part | State in 5.9.0 | For a small game |
| --- | --- | --- |
| CommonConversation | experimental, version 0.1, off by default; no support for saves, 37 places marked TODO | not as the base of a game that is saved |
| StateTree | neither beta nor experimental; on in a default project, because GameplayStateTree is on and needs it | fits quest steps and figures. Epic's toolset for it is experimental and off by default; it edits and compiles an existing tree, and the user has to create the asset in the Content Browser |
| Gameplay Tags | on | names for facts. A map from tag to number in the save object is enough for a small story; the Gameplay Ability System is not needed for it |
| Data Tables | on | lines and quests as rows: Claude can write them as CSV or JSON, and the user can read them |

## The talk key

The rule is that of every engine: an answer only after 0.35 s without a press, the same person again only after a pause of 0.4 s, nothing selected where an answer costs something, and a sign on the screen when a press is refused. One place keeps the times, a `UGameInstanceSubsystem` for example, and the
figure's interact action, the box and the attack all ask it.

- Take `FPlatformTime::Seconds()` and not the time of the world: that one stands still in a pause.
- Count presses before widgets and player get them. A focused button keeps Enter, Space and the pad's button to itself, so an Input Action never hears those, and an answer would be refused for ever. In C++ an `IInputProcessor`, registered with
  `FSlateApplication::Get().RegisterInputPreProcessor`, sees every key and every click first (`HandleKeyDownEvent`, `HandleMouseButtonDownEvent`; leave out repeats, return `false`). In Blueprint the box's `OnPreviewKeyDown` does for keys.
- For the figure's own action take `ETriggerEvent::Started`. `Triggered` comes in every frame while the key is held.
- Taking an Input Mapping Context away while the box is open is good. When it comes back, a key that is still down is ignored until it is let go, as long as `bIgnoreAllPressedKeysUntilRelease` keeps its default. That covers one press and not somebody who
  presses fast.
- `OnClicked` asks the gate first. For a costly answer give the focus to the box and not to a button.

## Rewards, endings, saves

- Give a reward in the function that marks it as taken and call `SaveGameToSlot` right there. A `Delay` node or a timer in an actor is gone with the actor or the level.
- An ending on a timer needs a second way: when the talk or the menu closes, ask whether it is due.
- No timer of the world runs in a pause. What is due then comes afterwards, perhaps in the middle of the next talk.

## Plugins

Each is MIT and was read, not run. The user adds them; none is needed for a few quests.

| Plugin | For | Know before |
| --- | --- | --- |
| [Not Yet: Dialogue](https://github.com/NotYetGames/DlgSystem) 18.0.8 | talk as a graph, for 5.7 to 5.9 | can be written out and read back as JSON, so Claude can check the lines |
| [SUQS](https://github.com/sinbad/SUQS) | quests as tables, with saves, branches and time limits; called beta by its maker, 5.9 not named | the traps below |

**SUQS.** Quest tables that are loaded by folder are missing from the finished game: enter the folder under "Additional Asset Directories To Cook". In the editor everything works, so try a packaged build. A save needs an explicit `Serialize` call; marking the
object as `SaveGame` is not enough. Never change the id of a quest or a task and never delete a quest: both break old saves. Keep the old one and add the new one beside it.

The Yarn Spinner edition for Unreal is a pre-release whose makers advise against shipping with it, and its terms do not allow its code or manual to be taken into other tools: copy nothing from it.

## Walking the story

Lines and quests in tables can be written out as JSON, and a small script over them finds dead ends and prints the table of lines, as long as the conditions stand in the tables too. Conditions in Blueprint graphs stay unseen:
say so in the report. An automation test in C++ can walk rules that stand in plain structs.
