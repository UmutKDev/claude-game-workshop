# Menus and the display in play

Go down the table and mark every row whose "Missing when" is true. Colours, fonts and movement do not mend a menu in which nothing stands out or
nothing leads back. But "cheap" and "ugly" are said about row 7: mend the rows before it in the same round, and do not stop there.

**Often the cause is elsewhere.** "The menu is messy" is said when it lists everything the programmer needed: keys, stages, debug
switches. "Ugly" is often text that is too small on a picture that is too lively. "I do not know what to do" is a missing goal,
not a missing screen.

**Look like this.** Draw the screens as a graph: start, play, pause, settings, lost, won, and what leads from one to the next. Mark screens
without a way back and states that cannot be reached. Then take a still of each at the sizes the game runs in, an upright phone
too if it runs on one, and use the menu once with each input the game takes: mouse, keys, controller, touch.

| # | Step | The player sees | Missing when | Do |
| --- | --- | --- | --- | --- |
| 1 | Every state has its screen | how to start, stop and try again | the graph has a dead end: no pause, no retry, no way out of the settings | the missing screen, plain |
| 2 | Only what is needed here | three things instead of twelve | keys for the developer, all controls at once, buttons for another device | move the rest behind one entry, or out |
| 3 | One thing first (visual hierarchy) | the eye goes to "Play" | in a blurred grey copy the main button cannot be told from the others | size, place and contrast, before any colour |
| 4 | Every input works (focus, navigation) | keys and controller move a clear mark, Back goes back | an input reaches nothing; after opening a screen nothing is selected; the mark jumps against what is seen | a first selection for each screen, neighbours in the order of the picture, the same place for the same thing |
| 5 | Text that can be read | words from the sofa | smaller than about 26 pixels high at 1080p on a television, 18 on a monitor; text on a moving picture without a calm ground | size, a dark plate, shorter words |
| 6 | An answer to each press | the button gives way, a small sound | a press changes nothing for more than a moment | a state for pressed and one short sound |
| 7 | One style, and movement | it belongs to this game | system fonts, browser or engine default buttons, bare words such as "On" and "Off", a title that could stand over any game | a title and a font that fit the world, buttons and switches drawn in its shapes and colours, a picture or the scene itself behind, short transitions |

## In play

- Show what changes a decision now. Health that is full, a score nobody chases and a permanent list of keys can go, or come only when they
  matter.
- What belongs together stands together, and what is urgent stands near the place the eye is at.
- Say why the run ended and what to press. That one screen is seen more often than the title.
- Nothing by colour alone: a shape or a word as well.

## What to say to the user

- "Now" is easy to show here: name the entries of the present menu and which of them the player needs.
- Quiet and plain, or part of the world, such as signs, paper, a carved board? Show the two on one screen before the others are built.
- A menu is quick to change and visible at once. It makes a good first round for a user who wants to see something today.

## Goes on in

If the plugin is installed, load it, else name it as a suggestion: `gamedev:game-ui-ux` for layout, sizes and focus;
`gamedev:godot-ui-control` in Godot. For a document that settles controls, screens and feedback: the `studio-team:ux-designer`
agent. Sounds: `game-audio:sfx-ambience-music`. Pausing that stops too much or too little:
`hit-feel:hitstop-and-time`. In a browser, real presses: `engine-web:web-real-input-playtest`.

## How to check a row

| Row | Check |
| --- | --- |
| 1 | walk the whole graph once with one input, and back |
| 3 | blur and grey copy: write down what is seen first, before and after |
| 4 | the same walk without a mouse; the mark is never lost |
| 5 | the smallest screen and the longest language |
| 6 | press quickly several times: one action for each press |

## Sources

[A ten-minute test with a blurred and a grey copy](https://gamedeveloper.com/design/a-simple-10-minute-ui-litmus-test) by Theresa Chien;
Xbox accessibility guidelines on [navigation](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) and on
[text size](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display). Nobody was found who ranks all
seven rows; the order is this plugin's.
