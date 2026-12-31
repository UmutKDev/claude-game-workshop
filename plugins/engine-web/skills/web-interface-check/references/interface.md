# Menus, settings and display in the browser

What a browser does with a game's interface, for HTML over a three.js canvas. **Tried** means: on 2026-12-31 in headless Chromium 156 and WebKit 27.2 on one Mac. Everything else was
**read** in the standards, in compatibility data of 2026-12-17, in the source of the browsers or on the pages of the portals. Phones, Firefox and real controllers were not tried.

## HTML or the canvas

HTML over the canvas for everything one reads or presses: sharp letters, boxes that grow, a screen reader, the browser's zoom. In the scene only what belongs to a place there: a name over a head, a sign.
`CSS2DRenderer` writes the style of every label in every frame, so keep them to a handful; it is right at 100 % zoom only. For words in the scene [troika-three-text](https://github.com/protectwise/troika) draws them sharp; give every text a font file of the game, or it asks a public server. `three-mesh-ui` has had no release since 2023. HTML drawn into the canvas works in Chrome from 157 and nowhere else.

## Escape, the mouse and fullscreen

| Trap | The player meets | Do |
| --- | --- | --- |
| A `<dialog>` opened in the game's `keydown` for Escape is closed by the same press (tried) | the pause does not seem to open | `event.preventDefault()` in that handler; let the dialog's `close` event go on with the game |
| With the mouse locked, or in fullscreen, the browser takes Escape for itself | the mouse is free and the game runs on | open the pause on `pointerlockchange` and `fullscreenchange` when they report the end |
| Chromium refuses the lock for 1.25 seconds after Escape | "Resume" and then no aiming | catch the refusal, leave the menu open and ask for one more click. Go on when the lock has come. A wait of your own does not help in Safari, which wants the request inside the click |
| Fullscreen asked for the canvas (tried) | all menus are gone | ask for the element that holds canvas and interface |
| iPhone | no fullscreen for a page at all | leave the button out there; a page on the home screen has none of the browser round it |
| Portals differ about Escape: one asks for it as pause, another warns of it | | offer P and a visible button as well |

## Keys and selection

- Arrows and pad move nothing by themselves. Move the focus in code (a list needs three lines; for a grid [LRUD Spatial](https://github.com/bbc/lrud-spatial) answers which element comes next); `:focus-visible` shows the ring only after a key. After a click with the mouse a focus set by code has none (tried): `focus({ focusVisible: true })`, or a class of your own.
- A button of the display keeps the focus after a click, and Space presses it again in Chromium (tried). Give the focus back to the canvas, and call `preventDefault()` for the keys of the game.
- A `<select>` takes the arrows for itself: in a menu for keys and pad take a button that goes through the values.
- `event.code` for play, because it stays in place on other keyboards; never show it: `KeyQ` carries an A on a French one. Only Chromium can tell the letter (`navigator.keyboard.getLayoutMap`). Elsewhere show arrows and Space, or what the player pressed when binding.
- When the window loses the focus the keys that are down never come up: drop them all on `blur`.

## Controllers

`navigator.getGamepads()` is empty until a button was pressed. It has no events for buttons: ask it in every frame, also while the menu is open, and act on the change. A held direction repeats after half a second and then ten times in a second.
In the standard mapping 0 is the bottom button, 1 the right one, 12 to 15 the cross, 9 is Start. Ignore the stick under a third of its way (a starting value; Microsoft's header takes about a quarter). A press on the pad is a gesture that may start sound in Chrome, not surely in Safari.

## Pause

- `visibilitychange` comes when the tab is hidden, `blur` when another window or the portal's page is used beside it: a fast game stops on both. `requestAnimationFrame` stops in a hidden tab, sound on a desktop does not: suspend the audio context.
- After a hidden tab the first step is long: limit it. In r188 `THREE.Timer` does so after `timer.connect(document)`; `THREE.Clock` is deprecated.
- Vibration has to be stopped by hand.

## First press and sound

A page has to be silent until the first press. Make that press the Play button and call `resume()` in its handler (`engine-web:web-audio`). On an iPhone sound that was interrupted needs another touch, coming back is not enough.

## Settings and saves

| Where the game lies | What lasts |
| --- | --- |
| On its own address | `localStorage`, until the player clears it. Safari removes what scripts wrote when a site was not used for a while: its pages say 7 days of use, its present source says 30 for an ordinary site |
| In the frame of a portal, Safari | written without an error and gone when the browser is closed |
| In the frame of a portal, elsewhere | kept, and apart for each portal |
| Private window, or storage refused | the first access may throw: `try` round reading and writing, and go on with first values |

Offer a copy of the save as text when it is worth hours. Write when something changes, or on `visibilitychange`: `beforeunload` does not come on phones.

`prefers-reduced-motion` gives the first value of "less motion", not the last word. `prefers-contrast` works everywhere too.

## Sizes

- Letters that follow the window only do not grow with the browser's zoom. `clamp(1rem, 0.6rem + 1vw, 2rem)` has a floor and follows a little; a setting for the size of the interface does it fully.
- Portals show 800x450 and less. Set a floor: 18 px at 1080p would be 7.5 there.
- Phones: `100dvh` in place of `100vh`; `viewport-fit=cover` with `env(safe-area-inset-*)`, which is 0 inside a frame on Android unless the frame is fullscreen; `touch-action: manipulation` on buttons takes away the double tap; targets of 44 px and more.
- A laptop with a touch screen has a mouse as well: show touch buttons after the first touch, not because touch exists.
- Letters on a canvas or a texture are painted in the fallback face if the font is not there yet, and stay so (tried): `await document.fonts.load("16px Name", text)` with the real text.
- Glass panels (`backdrop-filter`) over a running scene cost much on small graphics chips: one developer measured 50 % and 65 % load for one small bar. Measure, or take a plain dark ground.

## Portals

Before the game goes to a portal, read what it asks: small frames, few clicks before play, no request to other servers. If `game-interface` is installed, the list stands in
`game-interface:screens-and-settings` (`references/stores-and-law.md`); if it is not, name it as a suggestion and read the portal's own page, linked below.

## Sources

[HTML standard on Escape and dialogs](https://html.spec.whatwg.org/multipage/interaction.html), [pointer lock in Chromium](https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/ui/exclusive_access/pointer_lock_controller.cc),
[storage in Safari](https://webkit.org/tracking-prevention/), [page visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), [CrazyGames](https://docs.crazygames.com/requirements/gameplay/), [Poki](https://developers.poki.com/guide/easy-access),
[text and zoom in WCAG](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html).
