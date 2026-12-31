# Twelve techniques, one switch each

`twelve-switches.jpg` shows the test room of `engine-web:web-layer-switches`: at the top the room with all twelve techniques off and on, below it one pair for each
technique, off on the left and on on the right, with the other eleven on. The pictures come from `plugins/engine-web/skills/web-layer-switches/kit/lab.html`, drawn
live by three.js 0.188.0 in a headless Chromium on an Apple M5 Max. Nothing was retouched.

To make it again: serve the `kit/` folder, open `lab.html?panel=0` at 1280x720 and save the picture as `all.png`, open `lab.html?panel=0&bare=1` for `bare.png` and
`lab.html?panel=0&off=<name>` for each `no-<name>.png` (the names are in `lab.js`). Put them beside `sheet.html`, open that page 1500 pixels wide and save it. The driver in
`plugins/engine-web/skills/web-real-input-playtest/kit/browser.mjs` can take all of these pictures.
