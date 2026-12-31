---
name: interface-check
description: >-
  Finds faults in a game's menus, settings and display without a person: walks every screen by keys,
  sweeps window sizes, measures letters and contrast, reads settings again after a new start, tries
  the pause. Use when a menu is called done, was changed, or a release is near. Not for
  whether a menu looks good (menu-of-this-game).
---

# Interface check

Claude can find most faults that players of small games report about menus, and cannot find them by looking at a screenshot and asking itself
what is wrong. A script finds the places; the eye answers one question about each.

In an engine the check needs the game to run, and what a person has to judge stays open (`studio-core:where-work-runs`).

Source notes: none; added at the owner's request. The faults, how often they were repaired and how each is caught stand in
`${CLAUDE_SKILL_DIR}/references/faults.md`.

## Why not just look

| Observation | Where it holds |
| --- | --- |
| Asked to find faults, Claude Opus 5.5 called [62 % of 120 clean screens faulty](https://arxiv.org/html/2611.10234) | screens of phone apps, November 2026, no game among them |
| Claude Sonnet 5.5 still reads half of the capitals [about 4 px high](https://arxiv.org/html/2611.22709); that a player cannot is this page's judgement | printed codes, pictures up to 2048 px wide |
| axe-core answers "incomplete" for the contrast of words over a canvas, and Lighthouse shows that as passed | HTML over a three.js scene |
| Ten screens of one game, six with a coarse fault, were judged without a mistake | one trial of this plugin; the pictures were alike, so they could be compared |

So: measure size, contrast, overlap and what a press does. Look at crops, with one named question each: "is the last word of this line cut off?"
Show the approved picture of the same screen beside it when there is one.

## Do this

1. Read the engine (`studio-core:engine-version-check`) and start the game muted. Change nothing in it while checking.
2. In a browser with menus made of HTML: if `engine-web` is installed, load `engine-web:web-interface-check`. Its script does steps 3 to 10, step 9 for some seconds only; the five quick presses of step 8 stay with you. In another engine take the calls from its page
   `references/interface.md` in `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop` or `engine-unreal:unreal-editor-loop`; if the plugin is not installed, name it
   as a suggestion and use the engine's own list of controls with their rectangles.
3. **Walk.** From the first screen by keys alone: note what is selected when a screen opens, press down until it comes round, open every entry, go
   back. Write the graph. Faults: nothing selected, an entry no key reaches, an entry that does nothing, a screen Back does not leave, a
   selection that returns to the wrong place or stands out of sight.
4. **Sizes.** Each screen at 1920x1080, 1280x720, 1280x800, 2560x1080, 800x450 for a portal, and a phone both ways if it runs on one. From the rectangles of the texts: outside the
   window, cut by their frame, over one another. Once more with the text at its largest. Look at the picture of each page in the smallest frame: a page that is too high pushes the scene away, and no rectangle of a text shows it. What overlaps at [some sizes only](https://eprints.whiterose.ac.uk/id/eprint/116989/10/c50-3.pdf) is a fault; what overlaps at all of them is probably meant.
5. **Letters.** Height from the top of an h to the bottom of a p, in the picture. The floors stand in `game-interface:menu-of-this-game` (`references/type-and-colour.md`).
6. **Contrast.** Hide the words, take three pictures, compare the colour of the words with the worst twentieth of the pixels that lay behind them.
7. **Settings.** Change each by keys, leave the game, start it, read the value and what it does. Two different answers are two different faults.
8. **Pause and first press.** The clock of the game before and after a wait in the pause; the player's actions right after the press that starts a run; five quick presses on that entry.
9. **In play.** The rectangles of all messages every 150 ms for a minute: over each other, over the middle, how long.
10. **Longer words.** Every text made longer by the table under "Longer words" in `type-and-colour.md`, or the engine's own pseudo-language, and step 4 again.
11. A check that saw nothing says so: no text found, no clock, no message shown. It is listed as not checked and never as passed.
12. Report faults first, each with the screen, the size and the way to see it. Then what needs a person. Mend one at a time (`studio-core:one-variable-iteration`) and
    run the same check again.

## Verify

- Plant a fault before trusting a check that is new or was changed: a text of 8 px, a setting that is not stored. It has to be found.
- Every screen of the graph appears in the report, or the reason why not.
- The number of texts, messages and settings that were looked at stands beside "no fault".
- The list "not checked" is not empty in a report about a real game: a real controller, a television across the room, a screen reader and taste always stand in it unless a person did them.

## What stays for a person

Whether a word is read from the sofa, whether a warning is noticed in a fight, whether the menu suits the game, whether the thumb hides the button. Give these to the
user as four short tasks with the place to look at, and not as a request to "test the interface".

## Common mistakes

- "The screenshots look fine." At which sizes, with which language, with which entry selected?
- Reading the switch and not what it does.
- Trying the settings in the running game only. They are lost at the next start.
- A picture taken while the screen still fades in: nothing is there to be judged, and nothing is found.
- Calling ten findings of a glance faults. Measure each, or drop it.
