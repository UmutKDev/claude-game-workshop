# Work orders

The first message of a thread. A thread starts without the project conversation: it has the project's instructions,
the repository with its `CLAUDE.md`, the project memory if it runs in the cloud, and this text. The form is in the
skill. Leave out a line that has nothing to say, except `The user said`, `Yours` and `Done means` (a computer list
has a form of its own). Keep the names of
the lines in English, because the threads look for them; write the rest in any language the user reads.

## Flow from the user's words

| The user says | Flow | Its design document, if the project has `design/` |
| --- | --- | --- |
| "I have an idea for a game", "what should it be" | the waves: `facts`, `design`, `slice` | all it writes |
| "Make a first version", "can I play it" | `slice` | `gdd.md` |
| "Add", "the player should be able to", a new enemy or rule | `mechanic` | `gdd.md` |
| "It shoots too early", "I have no time to react", "too easy": one rule that exists | `fix` | `gdd.md`, the lines with that value |
| "It does not work", "damage lands twice", an error | `fix` | none |
| "The hit is weak" | `feel` | none |
| "It feels slow", "the jump floats", "the turn is stiff" | `movement` | `gdd.md`, the lines with that value |
| "Better graphics, animations, enemies", "it feels cheap", "more realistic": a wish without a fault or a technique | `answer` first, with `studio-core:make-it-better`; its rounds become `look`, `feel`, `movement`, `mechanic`, `interface` or `sound` | none |
| "It looks flat", "I cannot see the turn" | `look` | `art-bible.md` when a rule of it changes |
| "What should it look like", "let us choose a style", "write an art bible" | `look`, on the computer, once a first version can be played: up to three directions, the user picks | `art-bible.md` |
| "The sound is late", "add music" | `sound` | `audio-direction.md` when a rule of it changes |
| "The second area is empty", "too hard here", "I get lost" | `level` | `levels.md` |
| "The menu is messy", "I cannot read the score", a key or touch wish | `interface` | `ux.md` |
| "Make an intro", "show how it ends", "the boss should enter with a camera move", "tell it in comic panels" | `cutscene`; `Yours` names input, time scale, camera and retry, so no thread that owns one of them runs beside it | `narrative.md`, when the game has a story |
| "After the scene I cannot move", "it freezes when I skip the ending" | `fix` | none |
| "Find me a tree", "may we use this model", "make a voice, a trailer, a rig" | `assets` | none |
| "I want to play with friends" | `mechanic`, split first: it touches nearly every system | `gdd.md`, `tdd.md` |
| "It stutters", "it freezes", "make it faster" with frame time meant | `performance` | none |
| "Is it ready", "try it" | `playtest` | none |
| "Check this pull request", "is this right" | `review` | none |
| "Write me a script for", an editor helper, a test runner | `tools` | none |
| "How does it work" | `answer` | none |

"Faster" can mean the game's pace (`movement`) or the frame time (`performance`). Ask when the sentence does not say it.
For a complaint, `Done means` begins with showing it: "first show the complaint on the real route as the game is now".
For `assets`, and for `sound` when the file does not exist yet, name under `Decided` the sites the user allowed and
whether the game will be sold; without that the thread only comes back to ask. For `performance` put
`game-records/baseline.json` and `game-records/perf-log.jsonl` under `Yours`, and the device and the target frame rate
under `Decided` or `Open`.

## Size

- **Quick**: one clear change in one place.
- **Standard**: one mechanic, one layer, one sound, or a fault with an unknown cause.
- **Large**: a new area, a new system or several disciplines. Split it into orders before you send it. The one
  exception is the first slice, which stays whole.

When in doubt take the smaller size; the thread can say that it is larger.

## A computer list

The one order that holds several results. The user sits down once, so it is not split.

```text
Order: computer list <number>
Flow: computer list. Place: the user's computer, folder <path>
Open first: <the editor, the browser, headphones; heavy programs closed>
1. <name>, branch <name> at <short commit>
   <the hand-over lines of that thread from "Not checked here" to "Accept when", copied unchanged, with the whole
   content of any helper file they need>
   Ask the user: "<the question, in their language>"
2. ...
Yours: game-records/ on the branch <name>; on the branch of an item only what its steps and its "If not" name
Records: <this thread writes one entry per item it judged, on the branch <name>, each with the branch and commit judged>
```

Measurements come first, before anyone has opened the game in that session. Items on the same branch stand together.
A new list for what is new; an item that was not judged goes into the next one.

## Example

```text
Order: heavier-sword-hit
Flow: feel. Size: standard. Place: cloud, because the project's tests count hits there; the judgement goes to the computer queue.
The user said: "the hit feels far too weak, and sometimes it does damage twice"
My reading: two things. The double damage is a fault and comes first, because every effect would fire twice too.
Known: thread "Record the baseline" measured the fixed scene; game-records/baseline.json is on main.
Decided: controls stay (user, 2026-12-20). Open: which effect comes first is yours to propose.
Yours: src/combat/, tests/combat*. The hit event is yours.
Not yours: src/scene/ and assets/ (thread "Dusk light").
Start from: main
Done means: one swing gives one damage, one sound and one spark in the tests; one impact layer is behind a switch,
  so the user can compare it off and on.
Records: return the five lines; the computer thread writes the entry after the user judged.
```
