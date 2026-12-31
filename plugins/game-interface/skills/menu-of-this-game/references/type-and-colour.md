# Type and colour that can be read in play

## How large

Unless a line says otherwise, sizes here are the height of the drawn letters, from the top of an h to the bottom of a p, in a picture of the game. The number in the code is larger: 26 px high needs a
font size of about 28 in Arial and 30 in the system face of a Mac. Start with 30 and measure.

| Screen | At least | Source |
| --- | --- | --- |
| Television, 1080p | 26 px | [Xbox guideline 101](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display) |
| Monitor, 1080p | 18 px; 26 px for the store tag Clear Text | the same; [tag criteria](https://docs.xbox.com/build/game-principles/accessibility/accessibility-feature-tags) |
| Steam Deck, 1280x800 | 9 px for the height of the smallest single letter, 12 px advised | [Valve](https://partner.steamgames.com/doc/steamdeck/compat) |
| Phone | font size 11 pt, 17 pt as the usual one on an iPhone | [Apple](https://developer.apple.com/design/human-interface-guidelines/designing-for-games) |
| Frame of a portal, 800x450 | font size 11 px | [CrazyGames](https://docs.crazygames.com/requirements/gameplay/) |
| Offered as large text, 1080p | 38 px | tag criteria |

A display that shrinks with the window needs a floor: 18 px at 1080p is 7.5 px in a frame of 800x450.

## Which face

- **Letters.** Set a line with every letter of the planned languages, for Turkish the pairs with dot, breve and cedilla in both cases. The mark `latin-ext` of Google Fonts does
  not prove them: 17 of 69 families that carry it lack some. Orbitron, Creepster, Rye, Fredoka and Lilita One have no full Turkish set.
- **The small i.** Cinzel, Bangers and a few others draw it without its dot, which is another letter in Turkish. Tag the text with its language or take another face.
- **Digits.** A timer jumps when digits differ in width. In CSS `font-variant-numeric: tabular-nums` cures it if the font carries them.
- **Capitals.** `toUpperCase` turns a Turkish i into the wrong letter; use the call that takes a language.
- **Licence.** Under the SIL Open Font License a font may ship in a game that is sold; its copyright line and the licence text ship with it, and it goes into the licence record.
- A pixel or display face for titles, never for a paragraph.

## Contrast

| What | At least |
| --- | --- |
| Text, icons and bars the player acts by | 4.5:1 against what is behind them at the worst place, not on average |
| The same, from 36 px high on a monitor and 52 px on a television at 1080p | 3:1 |
| Entries that cannot be chosen now | 3:1: they still have to be read |

Values of [Xbox guideline 102](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-102-contrast).

A plate under white words on a white sky has to be black to at least 54 % where colours are mixed as in CSS, and to 82 % where they are mixed in linear light. This is
arithmetic, not a trial: measure it in a picture of the game. A dark edge round the letters may be measured as their ground [from one pixel on](https://www.w3.org/WAI/WCAG22/Techniques/general/G18), but a narrow one
counts as part of the letter: make it broad, and compare the letters with the scene as well.

Dark red on black vanishes for people who see little red.

## Longer words

How long an English text gets in other European languages, by [IBM's table](https://www.w3.org/International/articles/article-text-size):

| Letters in English | Length to try |
| --- | --- |
| up to 10 | 200 to 300 % |
| 11 to 20 | 180 to 200 % |
| 21 to 30 | 160 to 180 % |
| 31 to 50 | 140 to 160 % |
| 51 to 70 | 131 to 140 % |
| more | 130 % |

 Boxes grow with their words, and an entry has room for "Einstellungen". Whole sentences are translated, never parts put together. Chinese and Japanese have no
spaces to break at, and Thai needs a dictionary for it.

On Steam in November 2026 the largest languages among those who took part in its survey were English 39.5 %, Simplified Chinese 21.9 % and Russian 10.2 %. This counts
people, not income.
