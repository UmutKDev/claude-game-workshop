# What stores ask for, and what the law asks for

Read on 2026-12-31. This is no legal advice. Where a line says "open", nobody has settled it; the user asks a lawyer, not Claude.

## Stores and portals

| Where | What |
| --- | --- |
| Steam | A form with [20 accessibility features](https://partner.steamgames.com/doc/accessibility_features?language=english) that the store page shows and players search by. Voluntary. Names changed in January 2026, so older lists are out of date. A game that never shakes the camera may tick Camera Comfort |
| Accessible Games Initiative | [24 tags with published criteria](https://accessiblegames.com/accessibility-tags/), used by Xbox, Nintendo of America, EA, Ubisoft, Riot and YouTube Playables. Steam is not among them |
| Xbox | Requirement: options changed in play still hold after a new start, and a player who lost the controller can go on. Pausing at that moment is only [advised](https://docs.xbox.com/publishing/certification/xbox-requirements.md) |
| Steam Deck | For Verified nothing has to be set by hand before the controller works, and the smallest letter is at least [9 px high at 1280x800](https://partner.steamgames.com/doc/steamdeck/compat) |
| [CrazyGames](https://docs.crazygames.com/requirements/gameplay/) | One click at most before play for the full launch; text of at least 11 px in a frame of 800x450; no fullscreen button of the game's own |
| [Poki](https://developers.poki.com/guide/easy-access) | No splash screens; frames of 640x360, 836x470 and 1031x580 and the full screen of a phone; playable when storage is refused; no request to other servers, so fonts and libraries lie in the build |
| itch.io | Can put its own fullscreen button over the lower right corner |
| App Store | Accessibility labels are voluntary today; Apple has announced that they will be required, without a date |

A tag may only be claimed when the game meets it. The criteria are a good list to build the settings by, also for a game that shows none.

Useful ones for a small game, in the words of the criteria: text at least 26 px high at 1080p, on PC too, from the top of an h to the bottom of a p (Clear Text); a way to 38 px (Large Text);
a volume for each kind of sound and one for all (Multiple Volume Controls); shake, bob and blur absent or able to reach zero (Camera Comfort); nothing told by colour alone, and
a filter over the whole picture does not count (Color Alternatives).

## Law

| Region | State |
| --- | --- |
| European Union | The accessibility act that applies since 28 June 2025 [does not list games](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0882). A web page or a mobile app through which consumers buy one is a shop and is covered. A service firm with fewer than 10 people and a yearly turnover or a balance sheet of at most 2 million euros is exempt. A shop inside a game: open |
| European Union, product safety | The Commission counts software as a product; lawyers dispute it. A game that can set off seizures is therefore a question of safety: open |
| USA | Only talk between players: text, voice or video chat in games first sold from 1 January 2019 has to be [accessible unless that is not achievable](https://docs.fcc.gov/public/attachments/DA-17-1243A1.pdf). Without chat this rule does not apply. Whether the disability act (ADA) reaches games is open: courts disagree. A game for children falls under the rules on children's data |
| France | A decree of 1996 asks for an [epilepsy warning](https://www.entreprises.gouv.fr/espace-entreprises/s-informer-sur-la-reglementation/jeux-video) in the box and on it. Whether it reaches downloads: open |
| Turkey | A circular of June 2025 asks e-commerce sites and apps for WCAG 2.2 by June 2027. Games are not named: open |

## Flashing pictures

Removing the cause is better than a warning: many people learn of their epilepsy through the first seizure. Under WCAG nothing flashes more than
[three times in a second](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html), unless the flashing parts stay under about 21,800 CSS pixels, a square of 148, within every field of 341x256 pixels.
Saturated red counts sooner. PEAT, the free tool that many pages name, [may not be used](https://trace.umd.edu/peat/) for games that are sold. EA's IRIS reads a video file under
the BSD licence; its release has no build for macOS, and it does not certify anything.

## In practice for a small game

1. Build the settings by the criteria above. It covers most of what stores ask for. One developer put the options for his texts at 4 to 5 hours; repairing tiny letters after the release took another studio three months.
2. Fill in the store's form at the end, with the game running beside it. Tick only what was tried.
3. If the game has chat, a shop of its own, or is meant for children, say to the user that a rule applies and that a lawyer should look at it.
4. Record the brightest minute of the game before the release and look at it with the limits for flashing in hand.
