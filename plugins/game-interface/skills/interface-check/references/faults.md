# Faults of game interfaces

How often: in how many of 40 games the patch notes repair it. The games are well-selling ones of small and middle-sized makers on Steam, picked by hand; up to 200 of the newest notes
of each were searched by words and read on 2026-12-31. The numbers are lower bounds. They say how many games ever had the fault, not how many players met it.

| The player sees | How often | Usual cause | Cure | Caught by |
| --- | --- | --- | --- | --- |
| A menu, shop or dialog that cannot be left | 24 | no way back, or Back belongs to another screen; an entry vanished while it was selected | one stack of screens, the top one owns Back; a selection that falls back to a neighbour | walk with keys, there and back, also after buying the last item |
| Cut words, words over words | 21 | another size, a longer language, a large number, a long player name | frames that grow with their content, a limit with a rule for what happens beyond it | rectangles at every size, longer words, 9999999 in every counter |
| A setting forgotten, reset or without effect | 17 | the menu knows an option that the storage or the start does not | one list for menu, storage and start | change, new start, read value and effect; the lowest value too |
| Keys or controller lose the selection | 17 | nothing selected on opening, a hidden or disabled entry, a click beside the menu | select on opening, on closing and after each change of the list | "is something selected?" after every press |
| Parts outside the picture | 15 | tried at 16:9 only | anchored to the edges, inside the safe area | 16:10, 21:9, 4:3 and a phone |
| A lock after quick presses | 9 | the same action starts twice while a page is still changing | the first press closes the entry until the page stands | two presses within 50 ms on every entry |
| Something goes on behind the pause | 9 | a timer, a sound or a cooldown on another clock | `studio-core:restart-and-state-reset`, "The pause" | compare the state before and after ten seconds of pause; listen |
| Button pictures of the wrong device, or of the key before it was changed | 9 | the device in use is not followed, or a tremble of the stick counts | change on a press or a click, not on a movement of the mouse; read the binding when drawing | press a key, then a pad button, look at the picture |
| A press in the menu also acts in the game | 6 | both read the same key | the menu takes the press and hands nothing on; play begins with keys released | the count of the player's actions right after the start |

Not counted there, and met in this plugin's own trials or described by the engines:

| The player sees | Usual cause | Caught by |
| --- | --- | --- |
| "Off", and it goes on | the value is stored and never applied | read the effect, not the word |
| The chosen entry is out of sight | the list does not scroll with the selection | the rectangle of the selection against the window |
| Letters too small | drawn on the maker's large monitor | height in pixels at 1080p and in the smallest frame |
| Words lost over a bright place | no ground behind them | contrast at the worst place |
| A hint over the fight | one fixed place and time for every hint | rectangles against the middle of the picture |
| Messages over each other | every system writes for itself | the same, message against message |
| The result is gone before it was read | the key of the action, still hammered, chooses "Again" | five quick presses of that key at the moment of the loss |
| The first press after the pause strikes | the key that closed the menu is still down | actions counted after resuming with the attack key |

## Where the numbers come from

Steam's public news interface, 3,790 notes of 40 games. A second reader and then a third one compared 28 and 16 single entries with the notes; one of the 44 did not fit.

## Faults to plant when a check is tried

One at a time, in a copy of the game. A check that misses one of these gives no comfort:

1. letters of 8 px in the settings, and a line that may not break
2. grey words on the dark ground
3. nothing selected when a screen opens; the selection on the first entry after coming back
4. Back without effect on one page, an entry without effect
5. a setting that is not stored, and one that is stored and not applied
6. a clock that runs on in the pause, a press that starts the run and also strikes
7. two messages at one place, a hint over the middle
