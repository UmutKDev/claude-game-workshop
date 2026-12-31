---
name: web-interface-check
description: >-
  Checks the menus, settings and in-play display of a browser game with one script: real keys, seven
  window sizes, letter height, contrast over the scene, settings after a new start, the pause. Use
  when a web game's interface was built or changed, or its menu, Escape or saved settings
  misbehave. Not for the restart sequence (web-real-input-playtest).
---

# Web interface check

One command walks every screen of a browser game with real key events in an unseen, muted Chromium and says what a player would stumble over. It
changes nothing in the game, gives no mark, and names what it could not look at.

It needs Node 18 and a Chromium or Chrome that is installed, also in a cloud thread. Taste, a real controller and a real phone stay for a person (`studio-core:where-work-runs`).

Source notes: none; added at the owner's request. The method is that of `game-interface:interface-check`; if the `game-interface` plugin is installed, load it for what each fault means and what a person has to judge; if it is not,
name it to the user as a suggestion and continue.

What breaks in browsers alone, such as Escape, the lock of the mouse, fullscreen, storage in frames, fonts, controllers, stands in `${CLAUDE_SKILL_DIR}/references/interface.md`. Read it before a menu is written or mended.

## What the script does

| Part | It reports |
| --- | --- |
| Menus | a screen that opens with nothing selected, an entry no key reaches or that does nothing, a selection out of sight, a page Escape does not leave, a selection that comes back to the wrong place |
| Reading | letters under 9 px from the top of an h to the bottom of a p, words that are cut, words over words or over a slider, contrast under 4.5:1 at the worst place, under 3:1 from a font size of 24 px (WCAG's line; Xbox draws it higher); at seven sizes, and in three once more with longer words |
| Settings | an option keys cannot change, one that is forgotten after a new start, one that shows a value and changes nothing |
| Controller | whether the page reads one at all; with a made-up pad: down, choose, back |
| Play | a press that starts the run and also acts in it, a clock that goes on in the pause, a pause without a way back, messages over each other or over the middle |

## Do this

1. Read what the game is built with (`studio-core:engine-version-check`) and keep its keys. Serving the folder on this machine needs the user's yes, as in `engine-web:web-real-input-playtest`; for a game that is served already take `--url`.
2. Write a plan beside the game's tests, for example `tests/interface-plan.json`. The first lines of `${CLAUDE_SKILL_DIR}/kit/interface-check.mjs` list every entry, also `menu` for a game that begins without one and `tools` for a panel no
   player sees. Read them out of the game's code:

   ```json
   {
     "path": "?seed=1",
     "ready": "window.__game?.phase === 'title'",
     "ignore": "#touch",
     "effects": { "Screen shake": "window.__game.settings.shake" },
     "start": ["Enter"],
     "playing": "window.__game.phase === 'playing'",
     "clock": "window.__game.time",
     "actions": "window.__game.shots",
     "messages": ".hint, .toast"
   }
   ```

   An expression only reads. If the game has no window into its state, add one object that is a copy, as the slice template does; it also serves the playtest.
3. Run it. It takes about a minute, longer in a game that loads slowly:

   ```bash
   node "${CLAUDE_SKILL_DIR}/kit/interface-check.mjs" --folder <game> --plan <game>/tests/interface-plan.json --out <a folder outside the project>
   ```

   Pictures of every screen at every size and `report.json` lie in the folder of `--out`. Exit code 1 means faults, 2 a wrong plan or a part that stopped early. Every walk begins with empty
   storage, as at a first visit; a link to another site is not followed, and of a long list, such as sixty levels, the first ten and the last two entries are opened.
4. If the game has a setting for the size of the text, run it a second time with the largest: `"kept": { "<key of the storage>": "{\"size\":200}" }` in a copy of the plan. The first values show no broken box.
5. Read NOT CHECKED first. Each line there is a hole in the plan or in the game. Fill what can be filled and run again: a report with a hole in "settings" says nothing about settings.
6. Look at the pictures of the first screen and the settings at 1920x1080, 800x450 and as a phone, one question each: is the chosen entry clear, does anything stand where it should not? Do not hunt for faults by eye beyond that;
   it finds many that are none.
7. Mend one fault at a time (`studio-core:one-variable-iteration`) and run again. A NOTE is a choice: say to the user what it is and what you would do.
8. Report in the form below.

## Menus drawn in the canvas

The script sees HTML. Words and buttons painted on the canvas or in the scene are invisible to it, to a screen reader and to the browser's zoom. If the game does not need them there, build menus in
HTML over the canvas: letters stay sharp and boxes grow with their words. If it does, hand in `selected` as an expression that names the chosen entry; sizes, contrast and overlap then stay on the list
of what was not checked.

## Verify

- The plan has `playing`, `clock` and `messages`, and the list NOT CHECKED holds only what this game does not have.
- The number of looks at the messages in `report.json` is above 10, and the screens listed there are all screens of the game.
- No part "stopped early", and no screen is "not tried" without a reason you know.
- After a change to the script or for a game built in another way: plant one fault in a copy and see it found.

```
Interface check: <game>, <date>, plan <file>
Faults:        <n>, each with screen and size
Mended:        <which, and that the second run no longer shows them>
Notes:         <which were taken up, which left and why>
Not checked:   <from the script>; a real controller, a phone in the hand, a screen reader, taste
```

## Common mistakes

- Calling "0 faults" a good menu. It is a menu without the faults on the list.
- Leaving out `effects`. Then a switch that does nothing passes.
- An expression in the plan that starts or changes the game.
- Running it in the folder where another check writes its pictures.
