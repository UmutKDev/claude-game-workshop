---
name: screens-and-settings
description: >-
  Plans a game's screens and its settings: first start, pause, loss, save slots, questions before
  something is lost, which options are worth having and what they start with. Use when a game has no
  pause or settings, forgets them, or needs its first menus. Not for layout, scaling and focus code
  (gamedev:game-ui-ux).
---

# Screens and settings

The player is in play quickly, can stop at any moment, finds every setting as they left it, and never sits in a screen without a way out.
Players of small games meet the opposite often: in the patch notes of 40 well-selling games by small and middle-sized makers, 24 repaired a
menu or dialog somebody got stuck in, 17 repaired settings that were lost or did nothing, and 9 a pause behind which something went on.

Source notes: none; added at the owner's request. The research of 2026-12-31 is linked at the statements.

## The screens

| Screen | It has to | Leave out |
| --- | --- | --- |
| First start ever | lead into play with one press. The first level explains the game | the full menu, a choice of level, a list of keys, a settings page |
| Later starts | offer Continue first and selected, then New game, Settings, Quit where a game can quit | a screen that says "press any key" before it. In a browser the first press is needed for sound; let it be the Play button |
| Pause | open in every state, also in a cutscene, a talk and a tutorial; offer Resume, Settings, Leave; keep the place where the player stopped in sight and say in words what is left: time, goal, stock | anything of the game that goes on behind it; a sheet over the player's figure or the clock, after which one goes on blind |
| Settings | be the same screen from title and pause, and show what holds now | a second copy with its own values |
| Loss | say why, offer one press to try again, wait as long as the player likes; take that press only half a second after the screen stands (a starting value), because the key of the action is still being hammered | a countdown, a tip nobody has time to read |
| Win, results | let one press skip the show, lead on | |
| Loading | under 1 second show nothing; from 2 seconds something that moves; from 10 seconds how far it is | a still picture with the word Loading: it looks like a crash |
| How to play | name every danger, what it costs and how many of them end the run; list only keys that work where the page was opened from | a rule the player learns only from the card that says why he lost |
| Credits | be reachable from title or settings without finishing the game | |

For a new player, portals of browser games ask for a short way into play ([CrazyGames](https://docs.crazygames.com/requirements/gameplay/)
allows one click, [Poki](https://developers.poki.com/guide/easy-access) advises to skip title and level select). That Continue comes first
later on is the advice of designers. Nobody has published a measurement of either. For waiting between two rounds there is one: in a phone game with 84,325 players
[1 second did little harm and 10 seconds clear harm](https://www.kyushu-u.ac.jp/en/researches/view/379). Where between them it begins is not known, so keep a retry under a second.

## Do this

1. Read the engine and its version (`studio-core:engine-version-check`) and what is there: screens, settings, where they are stored, which inputs
   the game takes. Existing keys stay. If `gamedev` is installed, load `gamedev:game-ui-ux` for layout, scaling, focus and the stack
   of screens, and `gamedev:save-systems` for save files; if it is not, name it as a suggestion and continue.
2. Draw the graph: every screen, and for each what leads in, what leads out, and what Back does. A screen without a way back, and a
   state without a screen, is the first thing to mend.
3. Give each screen one selected entry when it opens, and give the selection back to the entry it was opened from.
4. Write down the settings with `${CLAUDE_SKILL_DIR}/references/settings.md`: a set for each kind of game, the first value of every option
   and the reason for it. An option without a reason goes. Choose each first value as if
   nobody will open the menu: subtitles on, shake moderate, the system's wish for less motion obeyed.
5. Keep one list of settings in the code: name, first value, how it is applied. Menu, storage and start all read that list. A setting that one of the
   three does not know is the usual reason why it is forgotten or shows a value that does not hold.
6. Apply at once, without an Apply button, and write when the value changes, not when the game is left. One exception: a new screen
   resolution or exclusive fullscreen asks "Keep this?" and goes back by itself after 15 seconds.
7. Keep settings in a file of their own, apart from progress. Reading takes each value alone, with its first value as a fallback, and
   limits it: a damaged file costs the settings and never the start of the game.
8. Build the pause as the table in `studio-core:restart-and-state-reset` says ("The pause"), and stop as well when the window loses the
   focus or the controller is gone, unless the game has all the time in the world.
9. Look at every screen and every message in play with the text at its largest: a box that held one line breaks there first and then lies over the action. A page longer than the window shows
   that it goes on, by a line cut at its edge or by a mark. Both faults were found in a game built with this skill.
10. Ask before something is lost for good and only then: overwriting or deleting a save, leaving with progress that is not saved. The two buttons
   name what happens ("Delete the save", "Keep it"), the harmless one is selected. Holding a button may not be the
   [only way](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-115-error-messages.md) to confirm.
11. For a game that will be sold, or shown on a store, read `${CLAUDE_SKILL_DIR}/references/stores-and-law.md`.
12. Load the engine's page, if its plugin is installed: `references/interface.md` in `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`,
    `engine-unreal:unreal-editor-loop` or `engine-web:web-interface-check`. Each engine has first values that break a menu. If it is not
    installed, name it as a suggestion.
13. Record each change as `studio-core:one-variable-iteration` describes. Check the result with `game-interface:interface-check`.

## Verify

| Check | Expected |
| --- | --- |
| Storage empty, count the presses until the figure moves | 0 or 1, or a reason in the design |
| Walk the graph with one input, there and back | every screen is reached and left, the selection returns |
| Change every setting, end the game, start it, look at the menu and at the effect | both are as they were left. Try the lowest value of each slider too: two of the 40 games lost a setting only there |
| Pause in play, in a cutscene, in a talk, during an attack; wait ten seconds | nothing moved, counted or sounded; the first press after it does not act twice |
| Empty the settings file, cut it in half, write a letter into a number | the game starts with first values |
| Lose, and take the hands off the keys for a minute | nothing happens |
| Press the entry that starts the game five times quickly | one game starts and answers |

Report which of these were run, in which engine, and which were not.

## Common mistakes

- A settings page built as a picture of settings: the switch turns and the game does not change.
- A pause that sets one flag. Timers, sounds, shaders and other people's code do not read it.
- The settings of a large game copied into a small one. Ten switches for shadows help nobody whose game has one light.
- Asking "Are you sure?" for everything. After the third time nobody reads it.
- Escape that closes the page of settings and the pause behind it with one press.
