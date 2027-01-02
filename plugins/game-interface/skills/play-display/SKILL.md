---
name: play-display
description: >-
  Decides what stands on the screen during play (HUD): health, goals, hints, notices, warnings,
  shops; where, how long and for which sense. Use when hints cover the action, messages overlap, a
  warning is missed, nobody reads the text, or a new game needs a display. Not for menus and
  settings (screens-and-settings).
---

# The display in play

The player learns what the next decision needs, at the moment and the place where it is needed, and the rest of the picture belongs to the game.
In blind trials of small browser games the agents who played them named these faults: a hint box over the fight for seven seconds, messages printed over each
other, and warnings that existed only as a sound.

Whether a warning is noticed in the heat of play is judged by a person or by watching one play. A cloud thread can build and
measure, and hands that question over (`studio-core:where-work-runs`).

Source notes: none; added at the owner's request. The studies are linked at the statements, each with its size.

## What to show, and in which form

| The player needs | Form | Leave out |
| --- | --- | --- |
| A value with a limit that kills | a number; hearts on the figure do as well. Where 24 players had to flee at 20 % health, [70 to 76 % got away with a number, 70 % with hearts on the figure, 49 to 59 % with hearts at the edge, 46 to 47 % with a bar](https://www.yorku.ca/mack/ec2018.pdf) | a bar alone; red edges alone, which did worse than the number |
| A trend | a bar | the number beside it |
| What changes with each press: shots left, dash ready | on the figure or the weapon, readable without counting. Shots written on the gun were noticed [about 26 % sooner](https://www.yorku.ca/mack/ec2018.pdf) than signs in the corner (20 players) | |
| Where to go | the way itself: light, a line on the ground. In a hurry, in a place the player knows already, an arrow at the goal is enough, also through walls: in a [maze learnt before](https://arxiv.org/html/2603.17238v1) 42 people in VR were about 1 s of 14 faster with it than with a map fixed to north | an arrow through walls as the only help in a building the player does not know yet (judgement) |
| Where the blow came from | a mark near the middle, on the side it came from, for a second or two | |
| The goal | one line when it changes, and on the pause screen | a permanent text |
| What ends the run when it is used up: lives, time, the things to hand out | from the first second, small and countable | hiding it until the first loss: then nobody knew that it could run out |
| What else is full, unchanged or not in use | nothing, until it changes | |
| A danger that lasts | a sign that stays as long as the danger | a sign that fades while the wound is still open |

A strategy or management game may keep a rich panel: its players look at it often. For an action game look at the middle of the
picture, where the eye is, and ask of each sign what decision it changes.

## Hints and notices

1. **Beside the place of action, or the game waits** (the second is judgement). In a test with 64 players [73 to 87 % of the lines at the bottom edge got no direct
   look](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC12452717/fullTextXML) while they played. They did as well with the voice alone.
2. **One at a time, through one function.** It keeps a queue, starts the next when the last has gone, joins equal ones and drops
   those that have become untrue. A warning goes before a hint, and a hint that waits for its key does not hold it back. Nothing else writes on the screen.
3. **Closed by doing it.** A hint goes when the player does what it says. Keep two counts for each hint, done and shown, and stop at
   two or three of the first or a handful of the second. Somebody who does it already never sees it.
4. **Time by the number of words.** For a first try about 2 seconds and 0.375 seconds for each word: five seconds for eight words. This is a
   starting value and not a measured limit. A talk or a page of rules waits for a press.
5. **Never over the middle, never over the figure.** Near the action and off the centre; a sign at a fixed place is tried with the figure at every edge it can reach; the edge only for what may be missed. Solid enough to be read, small, and not half transparent to be modest.
6. **Findable later.** What a hint said stands under "How to play" as well.

A simple game may need no teaching at all: with more than 45,000 players in three free games, hints at the right moment changed nothing
measurable in the [two simple ones and kept people 29 % longer in the complex one](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf); a help button cost 15 % of the time played in one of the simple ones. Build a first minute in which nothing can go wrong instead.

## Warnings

- Two senses. What is heard is shown too, at the thing that threatens; what is only seen gets a sound. A word and a picture are both for
  the eye and [count once](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-103-additional-cues). Many play a browser game without sound.
- At the edge let it move. In a desk test with 12 people [signs that only changed colour were missed in up to 24 %](https://www.interruptions.net/literature/Bartram-IJHCS03-BW.pdf) of the cases far from the eye, moving ones hardly ever.
- Never by colour alone.
- Early enough to act: the time between the sign and the blow, measured in the game, is longer than the way out takes.

## Shops and lists

Buttons for one, five and as many as possible stand beside the price; a held key goes on. What cannot be paid stays readable and says what is missing.
What is bought shows its effect before the purchase, beside what the player has now.

## Do this

1. Read the engine (`studio-core:engine-version-check`). Keep the keys and what players know already.
2. Play for two minutes or watch a recording. List every sign and message, and for each the decision it serves. No decision: out.
3. List the questions the player had and the display did not answer: why did I lose, where to, can I do it again yet?
4. Give each entry a form from the table, a place, and a condition for coming and going.
5. Build the one function for messages before the second message exists.
6. Load the engine's page for its traps: `references/interface.md` in `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`,
   `engine-unreal:unreal-editor-loop` or `engine-web:web-interface-check`, if installed; if not, name the plugin as a suggestion. If `gamedev` is installed, `gamedev:game-ui-ux` has
   anchors, scaling and the display that listens to events.
7. Change one thing at a time (`studio-core:one-variable-iteration`). A genre has habits of its own: if `game-genres` is installed, read its page.

## Verify

| Check | Expected |
| --- | --- |
| Look at the rectangles of all messages every 150 ms through a minute of play | never two over each other, none over the middle |
| Sound off, one run; then a grey picture, one run | every danger and every state is still told |
| A new player for the first minute, without a word from you | does the one action, knows the goal. Without a person: not checked |
| Do what a hint asks two or three times before it comes | it does not come, also after a new start |
| Lose once and ask what each danger costs | the game said so before, or at the first hit |
| Each entry removed in turn | something is missed, or it stays out |

Report what was measured, what was seen in stills and what nobody has judged.

## Common mistakes

- All keys in one box on the first screen. Give the one that is needed now.
- A display that shows what the programmer can read out, and not what the player decides by.
- Signs in all four corners with equal weight. One group, at most a second small one.
- A longer time for a box that hides the fight. Move it.
