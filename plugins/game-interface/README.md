# game-interface

Menus, settings and what stands on the screen during play. The faults players of small games meet there are seldom ugly buttons: a dialog nobody can leave, a setting that is
forgotten, a pause behind which something goes on, a hint box over the fight. With this plugin Claude plans the screens and options a game of this size needs, gives the
display and its messages rules, finds a look in the game's own world instead of the usual one, and proves the result with checks that need no person.

Install:

```
/plugin install game-interface --marketplace UmutKDev/claude-game-workshop
```

Installing it also installs `studio-core`, which it depends on: the skills start with its version check, the pause follows its page on restart and pause, and changes are recorded as
`studio-core:one-variable-iteration` describes.

## Skills

Claude loads them on its own when the situation fits. None has to be started by you.

| Skill | What it does |
| --- | --- |
| `screens-and-settings` | The screens from the first start to the credits and how they lead into one another; which options are worth having for which kind of game, with the first value of each and the reason; where they are stored; questions before something is lost |
| `play-display` | Health, goals, hints, notices, warnings and shops: what to show in which form, where, for how long and for which sense, and one function through which every message goes |
| `menu-of-this-game` | The way to a look that belongs to one game: four decisions with an origin in its world, the signs of a menu nobody designed, two versions for you to choose from |
| `interface-check` | Finds faults without a person: every screen by keys, window sizes, letters, contrast, settings after a new start, pause, messages. Says what it could not look at |

Their reference files:

| File | Holds |
| --- | --- |
| `screens-and-settings/references/settings.md` | a set of options for each kind of game, first values and traps, what players really do with settings |
| `screens-and-settings/references/stores-and-law.md` | what Steam, consoles, portals and the law of some regions ask for. No legal advice |
| `menu-of-this-game/references/type-and-colour.md` | how large and how strong words have to be on which screen, which typefaces lack letters, longer languages |
| `interface-check/references/faults.md` | the faults, in how many of 40 games they were repaired, cause, cure and what catches each |

## Agents, hooks and settings

None. The `studio-team` plugin has the `ux-designer`, who writes the plan, and `render-pipeline` the `frame-reviewer`, who answers one question about each picture.

## What must be installed

Nothing for the method. For the check in a browser Node 18 and a Chromium or Chrome that is there already.

## With other plugins

| Plugin | What it adds, if installed |
| --- | --- |
| `engine-web` | the check itself, as one command, and a page on what browsers do with Escape, the mouse, fullscreen, storage and controllers |
| `engine-godot`, `engine-unity`, `engine-unreal` | one page each: the first values of the engine that break a menu, what goes on in a pause, where settings lie, checks without a person |
| `asset-pipeline` | sources for key pictures, signs, frames and typefaces, and the licence record |
| `studio-team` | the page `design/ux.md` with the settings and hints of this game |
| `gamedev` (linked) | layout, scaling, focus and the stack of screens; key binding; save files |

## Where the statements come from

570 statements were gathered from engine sources, guidelines, laws, makers and studies on 2026-12-31, and each was read again by a second reader who tried to refute it: 2 were wrong and 129 too broad
or with a wrong number, and only the corrected form is used here. Numbers of large games say so beside them. What is this plugin's own judgement says so too: the sets of options, the order of steps and most
"do this" lines have no study behind them, because none was found.

What it says about Godot and Unity was read and not run. Ten statements about Unreal were tried in 5.9.0 on one Mac; its page says which.

## What a trial showed

First trial: two wishes, each built once with the plugins as they were before and once with this one, played by two agents who were not told which was which. For a small game about a lighthouse they preferred the
interface made with it, for a menu added to a finished little game the one made without it, because of its look. The skill on the look was corrected.

Second trial, with the corrected text and another game: four menus for the same finished game, two with this plugin and two without. Three agents ranked them, again without being told. For the look as for the
interface as a whole the two with the plugin took ranks that add up to 11, the two without 19, where 15 is chance. One of the two was first in five of six rankings, the other between first and third. The faults they
named most often in the two were worked into the texts, which nobody has tried since. No person has played any of these games.

## What it does not do

- It gives no list of recommended typefaces, colours or layouts. Every game would get the same ones.
- It does not say that a menu is beautiful, and does not decide for you.
- It teaches no layout system. The engine's own skills do.
- It does not measure flashing pictures and gives no legal advice.

## Tests

The skills are text. The check they lead to has its tests in `tests/engine-web/interface-check.test.mjs`.
