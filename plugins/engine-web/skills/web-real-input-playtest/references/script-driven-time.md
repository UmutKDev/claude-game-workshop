# Real key events, script-driven time

A fallback for two cases: the tool sends key down and key up at the same instant, so no key can be
held, or the browser holds back the animation frames of a pane that you cannot bring on screen. First try the driver
`${CLAUDE_SKILL_DIR}/kit/browser.mjs`, which has neither limit; this page is for when it finds no browser. The
tool still sends real key events. A script in the page runs the game's own fixed step while the key
is down. This is weaker evidence than a playtest and is never reported as one.

## Try the real thing first

1. Look for separate key-down and key-up actions in the tool. If it has them, hold the key with
   them and wait in real time; no fallback is needed for the holds.
2. Measure what a key press of the tool does. Evaluate this in the page, press one key with the tool,
   and read the console:

   ```js
   for (const type of ['keydown', 'keyup']) {
     addEventListener(type, (e) => console.log(type, e.code, 'real:', e.isTrusted, performance.now().toFixed(1)))
   }
   ```

   Two times in the same millisecond mean the tool cannot hold a key.
3. Count the animation frames the page gets in 3 seconds:

   ```js
   await new Promise((done) => {
     let frames = 0
     let counting = true
     const tick = () => { if (counting) { frames++; requestAnimationFrame(tick) } }
     requestAnimationFrame(tick)
     setTimeout(() => { counting = false; done(frames) }, 3000)
   })
   ```

   Count again after the sequence. One pane gave 0 frames in 3 seconds, later about 1.5 a second and
   later 60, with no call in between, so one count does not hold for the whole run.

## When the fallback is allowed

Only when the game already exposes its fixed step to the page: a function that moves the game on by a
given time, the same one its animation loop calls. A slice made from this plugin's template exposes
none; `window.__game` there is a copy to read. A playtest edits no game file, so without such a step
the timed rows go under "not run". Tell the user that a dev-only function which runs one fixed step
would make them possible.

## How to run it

`advance(seconds)` stands for the function the game exposes, and 1/60 for its step length.

```js
// Evaluate after the game has loaded: this listener then runs after the game's own.
window.__run = (steps) => { for (let i = 0; i < steps; i++) advance(1 / 60) }
window.__holdSteps = 30 // how many steps the next key counts as held
addEventListener('keydown', (e) => { if (e.isTrusted && !e.repeat) window.__run(window.__holdSteps) })
```

1. Set `window.__holdSteps` for the next key (1 for a tap) and press the key with the tool. The
   game's listener sees the key, the steps run while it is down, and then the key up arrives.
2. Between keys call `window.__run(<steps>)` to let time pass.
3. Read the game's own step or time counter before and after each key, and report what it says. The
   game's loop still runs whenever the browser gives it a frame and adds steps of its own.

## What each row can show this way

| Row | With the fallback |
| --- | --- |
| 2, 3, 4 | The key reaches the game and the rules answer over the steps that ran. |
| 5, 6, 7 | ArrowUp must stay down while R and Enter are pressed. A tool that sends key up at once cannot do that: "not run". A plain press of R after a fail can still be compared with "fresh". |
| 8 | The same idea with `pointerdown` in place of `keydown`. This was not tried; say so if you use it. |

It shows that the listeners, the key bindings and the rules work together. It does not show a key
held in real time, the animation loop, the timing or the feel, and it gives no frame time: report
frame times as unmeasured.

## In the report

Give it a group of its own between "Real input, run" and "Synthetic, run". The `Result` line never
says "restart verified with real input" on this evidence.

```
Real key events, script-driven time (fallback, not a playtest):   <row>: <observed>, <n> steps of <length> s
Not run:           a key held in real time, frame times, <rows>: <reason, frames counted in 3 s>
```
