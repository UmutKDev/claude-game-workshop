# The scene file

One JSON file per cutscene, beside the game's other data: `cutscenes/<id>.json`, or the folder the
project already uses for such data. It is the plan and the thing that is checked. In a game whose
code can read it (three.js, Godot) the scene plays from this file, so plan and scene cannot drift
apart. Where an editor holds the timeline (Unity, Unreal) the timeline is built from it, and after a
change there the file is brought up to date: by an export script when there is one, else by whoever
made the change.

```json
{
  "id": "drawbridge",
  "tells": "The guard lets the bridge down, so the way back is open from now on.",
  "form": "three held shots; from the lever the player cannot see the bridge",
  "plays": "once, the first time the lever is pulled; never again on a retry",
  "skip": "hold Enter for half a second. Enter does nothing in play, and pause has its own button",
  "seconds": 7,
  "cast": ["chain", "guard", "bridge"],
  "shots": [
    { "id": "chain", "start": 0, "seconds": 2.5, "subject": "chain", "eye": [4, 1.6, 3], "aim": [0, 1.2, 0], "fov": 35, "note": "the chain runs, nobody in sight yet" },
    { "id": "guard", "start": 2.5, "seconds": 2, "subject": "guard", "with": ["chain"], "note": "from behind: this game has no faces that move" },
    { "id": "bridge", "start": 4.5, "seconds": 2.5, "subject": "bridge", "note": "from the player's own place, so the cut back to play is short" }
  ],
  "lines": [
    { "id": "drawbridge-01", "start": 2.6, "seconds": 2, "speaker": "guard", "text": "Bridge is coming down!\nMind your feet!", "audio": "voice/drawbridge-01.wav" }
  ],
  "cues": [
    { "id": "chain-turns", "start": 0, "seconds": 4.5, "who": "chain", "clip": "Chain_Turn" },
    { "id": "guard-turns-in", "start": 0, "seconds": 2.5, "who": "guard", "clip": "Walk", "from": [6, 0, 2], "to": [3, 0, 2] },
    { "id": "guard-shouts", "start": 2.6, "seconds": 1.2, "who": "guard", "clip": "Guard_Shout" },
    { "id": "bridge-lowers", "start": 4.5, "seconds": 2.2, "who": "bridge", "clip": "Bridge_Lower", "sound": "bridge-slam", "leaves": { "bridge.down": true } }
  ],
  "finish": { "bridge.down": true, "scenes.drawbridge": "seen" }
}
```

## The fields

All times are seconds from the start of the scene, with at least three decimals when they come from frames. A start
belongs to the entry, an end to the next one.

| Field | Meaning |
| --- | --- |
| `tells` | one sentence: what the player knows afterwards that play does not show. No sentence, no scene |
| `form` | the form from `scene-forms.md`, and why no cheaper one carries it |
| `plays` | when it plays, and what a retry, a load and a second visit do |
| `skip` | how the player leaves it |
| `seconds` | the whole length |
| `cast` | everyone and everything the scene moves, shows or lets speak. The names are the project's own; a voice nobody sees needs no model |
| `shots` | the cameras. `subject` is what the shot has to show, `with` who else must be in the frame. `eye`, `aim` and `fov` (vertical, in degrees) are optional and in the game's own axes, which may follow a road (then the check of two shots is only roughly right); `eyeEnd` and `aimEnd` for a camera that moves. `blend`: seconds the shot blends in over the one before; without it the shot is a hard cut |
| `lines` | what is said or shown as text. `\n` breaks a row. `audio` is a path from the project folder; its length sets the line's length, never the other way round |
| `cues` | everything else that happens. `clip` and `sound` are names in the project. `from` and `to`: where `who` stands at the start and at the end, when it moves; their form is the game's own, a point or metres along a road, and the check does not read them. `leaves` names what is different in the game from then on, one dotted name per value |
| `finish` | the state the game is in afterwards, however the scene was left. The keys are the game's own; `{"bridge": {"down": true}}` says the same as `"bridge.down": true` |
| `note` | free text, in any shot, line or cue |

A field the format does not have is allowed, and the check says that it does not read it.

## The check

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/scene-check.mjs" cutscenes/drawbridge.json --names cutscenes/names.json
```

`names.json` is a plain list of the names the project really has: characters, objects, animation clips, sounds. Write
it out of the project, never by hand: an invented clip name is a mistake agents make, and by hand it would be invented twice.
Clip names stand in a `.glb` file under `animations[].name` of its JSON part, in Godot in `get_animation_list()`. Add the characters
and sounds that only the code names, or a correct plan is refused. The list is
a throw-away file; what stays is a test in the project that holds the scene's names against its models and sounds.

| Errors, exit code 1 | Notes |
| --- | --- |
| a moment without a camera; shots that overlap further than their `blend` | a row above 40 characters, more than two rows |
| a shot or a line that runs past the end | more than 20 characters a second |
| a name that is not in `cast`; with `--names` also a name, clip or sound the project does not have | a line without a speaker when others have one; two voices at once |
| a voice longer than its line, a missing or empty sound file, one voice in two lines at once | a cue that runs past the end; one that starts after it is an error |
| a cue that `leaves` something `finish` does not set, or sets differently | two cues that end together and leave different values; two shots of one subject with less than 30 degrees and little change of size between them |
| a missing or unreadable field, an id used twice, a name in `leaves` or `finish` that is a value and has parts | a field the format does not have |

The limits for rows are those of [Xbox Accessibility Guideline 104](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-104-subtitles-captions.md).
Viewers followed [20 characters a second](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0199331) without
losing the meaning, in languages they know. The 30 degrees are a
[rule of thumb](https://en.wikipedia.org/wiki/30-degree_rule). The line between two speakers (the 180-degree rule) is not
checked: viewers who were told to look for a break noticed
[42 percent](https://pure.hud.ac.uk/ws/files/16045791/Kachkovski_17_180Rule_OA.pdf) of them.

No source gives an ideal length for a shot, so the script prints the lengths and says nothing about them. It reads
uncompressed WAV files only; for another format it notes that the length was not read.

## The comparison

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/scene-check.mjs" compare watched.json left-first.json left-middle.json left-last.json --plan cutscenes/drawbridge.json --ignore clock
```

Each file is one dump of the game's state as JSON, taken at the same moment: the first step of play, when the player has
control again. The end of the scene is not that moment: after a skip, play can begin a frame later. The first file comes from a scene watched to the end. `--ignore` names paths that may differ, such as a running
clock; each needs a reason in the report. Exit code 1 means that a player who leaves the scene gets another game, or that
a dump is no JSON or holds no state; a file that is not there is exit code 2.

`--plan` holds the first dump against `finish` as well. Without it a `finish()` that sets the wrong thing in every run passes, for
all the states are equally wrong. Name the values in the dump as the plan does; they may stand deeper in it: `bridge.down` is found
as `rules.bridge.down`. A name the dump does not have is reported, since nothing shows then that it was set. Numbers may differ by the
rounding of an engine that keeps 32 bits.

What the dump has to hold, or the comparison proves nothing: the rules' state, who may give input, the time scale, the
active camera, what the scene spawned or hid, sounds that still play, and what a save would write.
