# Talk and quests in Unity

What breaks talk and quests in Unity. The rules that hold in every engine stand in `studio-core:make-it-better` under "Quests and people who talk": read them first.
Branches and conditions: `gamedev:dialogue-systems`; keys: `gamedev:unity-input-system`; free talk with a language model: `engine-unity:unity-local-dialogue`.

Read on 2027-01-02 in the makers' repositories and manuals. **Nothing here was run in Unity.** The code below was compiled with stand-ins for Unity's classes and pressed at four speeds: it opened one talk and took no answer at six and three presses a second. Try it in the installed version before you call it right.

## The talk key

`WasPressedThisFrame()` and `Input.GetKeyDown` are true for every script of the same frame. The box closes, and a figure whose `Update` comes later sees a fresh press and no talk. Ask one gate everywhere; it also holds against fast presses:

```csharp
public static class TalkGate
{
    const double Choose = 0.35, Again = 0.4, Act = 0.3;
    static double last, quiet, run, asked, closed;
    static object partner;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
    static void Reset() { last = run = asked = closed = -1000; quiet = 1000; partner = null; }   // also when the domain is not reloaded on Play

    static double Now => Time.realtimeSinceStartupAsDouble;                      // runs on when timeScale is 0
    public static void Press() { quiet = Now - last; last = Now; if (quiet >= Again) run = last; }
    public static void Asked() => asked = Now;                                   // the answers appear
    public static void Closed(object who) { closed = Now; partner = who; }       // the talk ends, with whom it was
    public static bool MayChoose => quiet >= Choose && last - asked >= Choose;
    public static bool MayTalk(object who) => !Equals(who, partner) || run > closed;
    public static bool MayAct => Now - closed >= Act;
}
```

`Press()` has to run once for each press of anything that confirms, before anybody asks: the interact key, the interface's Submit and its Click. Let one script with `[DefaultExecutionOrder(-1000)]` ask the three actions for `WasPressedThisFrame()` in `Update`,
and keep them in an action map that is never turned off: one that goes off with the figure's map hears nothing during a talk, and then no answer is ever taken. For an answer that costs something, set
`EventSystem.current.SetSelectedGameObject(null)` when the answers appear, so that an arrow has to choose first. The button's `onClick` asks `MayChoose`. When it is refused let the
buttons move a little, or the key seems broken. Beside somebody the key asks `MayTalk(who)` and does nothing else. Everything that is no talk, such as picking up, opening, striking, asks `MayAct` only.

Turning the action map of the figure off while the box is open is good, and not enough alone: it is turned on again in the frame in which the box closes.

## Letters and time

| Trap | The player meets | Do |
| --- | --- | --- |
| `Time.timeScale = 0` during a talk | in Yarn Spinner letters and fades stand still (3.3.2; a switch is an open proposal) | stop figures by a flag and leave the time alone |
| `text += letter` in TextMeshPro | a word begun on one line jumps to the next | set the full text and raise `maxVisibleCharacters` |
| The same in UI Toolkit | the element has no `maxVisibleCharacters` | write the unseen rest with a transparent colour tag |
| A reward in a coroutine | gone when the object is turned off or the scene changes | give it in the same method that marks it as taken, then save |

## Walking the story without the editor

Keep quest rules in plain C# without `UnityEngine`: a state that can be written as JSON, one method for the possible choices, one that carries a choice out. An EditMode test then makes every move a player can make, from a new game until no new state appears, and looks backwards from the endings.

## Yarn Spinner for Unity 3.3.2

[The repository](https://github.com/YarnSpinnerTool/YarnSpinner-Unity) is MIT. Work from it and the installed package, not from the makers' website, whose terms refuse automated reading. Its editions for Godot and Unreal carry other terms: copy nothing from them.

- **Decimals in commands follow the language of the computer.** On a German system a parameter of 0.7 became 7 ([issue 191](https://github.com/YarnSpinnerTool/IssuesDiscussion/issues/191), open). Turkish and French write a comma as well, so expect the same. Pass whole numbers,
  tenths of a second for example, or set `CultureInfo.DefaultThreadCurrentCulture` to the invariant one at the start.
- **`visited()` and `visited_count()` can return nothing** in this release; the repair is on the main branch. Until it is out keep your own variable for "met".
- **`<<once>>` forgets when the file changes.** The memory of a block hangs on the path of the file, the node and the number of the line, so one line above, or a build from another folder, plays it again. Put `<<once>>` on a single line that carries a written `#line:` id instead of round a block, or
  use a variable.

## ink 1.2 with the Unity package

- A variable that still holds its first value is not written into the save. Change `VAR gold = 0` to 50 in an update and old saves have 50 too. Set `VariablesState.dontSaveDefaultValues = false` before the first release.
- Visit counts hang on the name of the knot: a renamed knot counts as never seen.
- Set `story.onError`. Without it a lost place in an old save throws at the next `Continue()`.

## Assets from the store

The Asset Store's terms of December 2024 forbid training on assets and speak of using them "as inputs" for AI programs as well. Whether that reaches Claude reading the code of a bought quest or dialogue package is not said there. Tell the user before you
read such a folder, and let them decide. Packages from GitHub under MIT do not have this question.
