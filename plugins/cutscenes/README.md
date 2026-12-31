# cutscenes

A cutscene is a piece of software before it is a film. The faults players report are a door that stays
shut after a skip, a boss that never comes after a quit, a character that cannot move. With this plugin
Claude first asks whether the moment needs a scene at all, then plans it in one file that a script can
check, and builds it so that the game is in the same state whether the scene was watched, skipped or cut
off.

Install:

```
/plugin install cutscenes --marketplace UmutKDev/claude-game-workshop
```

Installing it also installs `studio-core`, which it depends on: the skill starts by reading the engine
version with `studio-core:engine-version-check`, and changes are recorded as
`studio-core:one-variable-iteration` describes.

## Skill

Claude loads it on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `cutscene-contract` | The way from the wish to the tested scene: the sentence it has to tell, the cheapest form that carries it, the plan file, a rough cut the user sees before anything is polished, one `finish()` for every way out, the skip trials, and what to look for in stills. |

Its reference files:

| File | Holds |
| --- | --- |
| `references/scene-forms.md` | Eight forms from play itself to video made beforehand, with games that chose them, and how to plan round faces and hands the game cannot animate |
| `references/scene-file.md` | The format of the plan file, what the check calls an error and what a note, and how two states are compared |
| `references/finish-and-skip.md` | The one way out, what the engines' own calls leave half done, nine trials for leaving a scene, and what the player is owed |

## Script

`scripts/scene-check.mjs` runs on Node 18 or later, with no dependencies and no network.

```bash
node scripts/scene-check.mjs cutscenes/opening.json --names cutscenes/names.json
node scripts/scene-check.mjs compare watched.json left-first.json left-middle.json --plan cutscenes/opening.json --ignore clock
node scripts/scene-check.mjs voices cutscenes/opening.json --write
node scripts/scene-check.mjs stills cutscenes/opening.json --fps 60
```

The first form reads the plan file. Errors, with exit code 1, are what breaks: a moment without a camera,
overlapping shots, a name the project does not have, a voice longer than its line, a lasting change that
`finish` does not set. Subtitle length, reading speed and two nearly equal shots in a row are notes. The
second form compares dumps of the game's state after watching and after leaving early, and with `--plan` holds the watched one
against what `finish` promises.

`voices` measures the recorded lines and writes their lengths into the plan, and nothing else. `stills` lists the pictures a review
needs, with the time of each and what it has to show.

It gives no mark. A file without an error can still be a dull scene.

## Agents, hooks and settings

None. An agent that directs scenes was left out on purpose: in the one published test that was found, the
best model reached about half of the points for storytelling and camera
([CutsceneBench](https://arxiv.org/html/2604.25318v1)). The user approves the rough cut and watches the
result.

## What must be installed

Nothing beyond Node. The plan, the check and the comparison run in a cloud thread. Building the scene needs
the engine, and judging it needs a person with sound on.

## With other plugins

| Plugin | What it adds, if installed |
| --- | --- |
| `studio-team` | the narrative page that lists which moments get a scene, and the `cutscene` flow of a work order |
| `engine-godot`, `engine-unity`, `engine-unreal`, `engine-web` | one page each on building, leaving and trying a scene there, with scripts, and the editor loop or the browser playtest |
| `game-audio`, `gen-media` | ambience and music, a spoken line, a missing motion |
| `render-pipeline` | the agent `frame-reviewer`, which holds the stills against the plan |
| `asset-pipeline` | the licence record of every file that is added, and the terms of sources for motion and voices |

## What one trial showed

On 2026-12-31 six agents got the same order for the same game, each in a copy of its own: an opening of 6 to 8 seconds for
[Duskway](https://github.com/UmutKDev/claude-game-workshop/tree/main/examples/duskway). Two worked with this skill, four without
it. Then every opening went through the same 19 trials, with real key presses in a headless browser.

| | Without the skill (4) | With it (2) |
| --- | --- | --- |
| The run after a skip equals the run after watching | 4 | 2 |
| The scene can be paused | 0 | 2 |
| The attack key does not skip, so pressing it quickly sends no blow into the run | 0 | 2 |
| One press by mistake does not lose the scene | 0 | 2 |
| Shots, times and words stand in one file that is checked | 0 | 2 |

The first three rows come from the trials, the last two from reading the code. They are what the skill asks for, so the table
shows that it is followed, not that the scene is better. Five quick presses of Enter stayed out of the run in all six. Two of
the four without the skill were meant to use it and did not find it, because its copy lay in the wrong folder.

The two worked with the text as it was that day. The rule for the skip key, frame shapes, flashes of one frame and the case of
an opening were written from their reports, and the text as it stands has not been tried again.

The game separates its rules from its pictures, so the fault this skill is mainly about, a game left half changed, came up in
none of the six. In a game where it can happen the skill has not been tried. Six openings are a small sample, all six look
finished in stills, and nobody has judged which one tells its moment best.

## What it does not do

- It holds no sequencer and no player for scenes. Unity has Timeline, Unreal has Sequencer, Godot has
  AnimationPlayer, and a browser game plays a scene with a few lines of its own code.
- It makes no video and no voice, and it does not lip-sync.
- It does not check for flashing pictures. The limits are linked in `references/finish-and-skip.md`.
- What it says about Unreal 5.9 and three.js r188 was run on 2026-12-31. Godot and Unity were only read.

## Tests

```bash
node --test tests/cutscenes/scene-check.test.mjs
```
