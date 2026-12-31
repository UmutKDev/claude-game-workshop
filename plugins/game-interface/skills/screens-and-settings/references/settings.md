# Settings: which, with what first value, stored where

No study says how many options a small game needs. The sets below are this plugin's own judgement, made from what stores and players' databases
ask for and from the usage numbers at the end.

## Sets

| Kind of game | Options |
| --- | --- |
| Browser game or small 2D game | master, music and effects volume; window or fullscreen; screen shake from 0 to 100 %; language, if there is more than one; reset. Key bindings as soon as play uses more than a few keys |
| Much to read | the above, text size, a plain typeface, text speed |
| 3D seen through the figure's eyes | the above, field of view, sensitivity for mouse and stick apart, inverted axes, head bob, one picture quality with three steps |
| Can stop a player for good | the above and help that can be switched on in the middle of a level: no damage, slower, aim or timing help |
| Speech | the above, a volume for speech, subtitles and their size |

Noise in a small 2D game: a list of resolutions, separate steps for shadows, textures and smoothing, brightness, a colour filter over the whole
picture, dead zones, surround sound.

## First values and the traps

| Option | First value | Trap |
| --- | --- | --- |
| Volumes | full, or where the mix was made | A slider used as gain is not half as loud in the middle: 0.5 is -6 dB, about [two thirds as loud](https://www.animations.physics.unsw.edu.au/jw/dB.htm). Square the value (0.5 becomes -12 dB, a little under half). 0 is silence, not a very low number |
| How many volumes | master, music, effects | One slider alone fails the [store tag](https://docs.xbox.com/build/game-principles/accessibility/accessibility-feature-tags). If effects warn the player, ambience gets its own |
| Screen shake, bob, motion blur | moderate; off when the system asks for less motion | A slider that ends at 10 % does not count: 0 means the camera does not move |
| Subtitles | on, if anyone speaks | where they were off, four in ten never saw them (one very large game, below) |
| Window mode | what the platform does by itself: a window or borderless fullscreen | A change of the screen's resolution needs the question that goes back by itself |
| Language | the one the store or the system reports, with English behind it | Write each language in its own name: Deutsch, not German. Offer it on the first page of the settings |
| Bindings | shown for the device in use | Keep one way back to the menu that cannot be given away. A key used twice is offered as a swap |
| Quality | what holds the frame rate on the weakest machine that is meant | The player should not have to look for it |

## Stored where

| Platform | Place |
| --- | --- |
| Any | a file or a key of its own, never inside the save |
| Steam | Valve advises to keep video settings [out of Steam Cloud](https://partner.steamgames.com/doc/features/cloud): they belong to one machine. Point the cloud at the saves, not at the folder |
| Browser | `localStorage`, read and written inside `try`. Inside the frame of a portal it may not last; the page of `engine-web` says when |
| An engine's own store for settings | the page of the engine's plugin says where it lies and what it cannot hold |

## What players do with settings

| Observation | Where it holds |
| --- | --- |
| [60 % switched subtitles on](https://news.ubisoft.com/en-us/article/1etr8zW1Vo6XCeh0UM5KJO/how-ubisoft-is-putting-the-spotlight-on-accessibility) where they were off; about 95 % left them on where they were on | two very large story games of Ubisoft, 2017 and 2018 |
| [22 % on consoles and 12 % on PC](https://legacy.controlgame.com/game-help-on-playstation-5-and-assist-mode-in-control-a-deep-dive/) switched the assist mode on at least once | Control, after August 2020 |
| "Nobody changes settings" | comes from settings files of [Microsoft Word](https://archive.uie.com/brainsparks/2011/09/14/do-users-change-their-settings/), not from games |

Large games show the direction. A percentage from them is no forecast for a small one.
