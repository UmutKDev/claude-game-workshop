---
name: web-talk
description: >-
  Gives conversations in a browser game a key that fast presses cannot misuse, and letters that
  appear without words jumping, and measures it with real keys. Use when a web game gets
  conversations or a shop, a talk reopens, an answer is taken unread, gold is spent by accident, or
  closing one swings a weapon. Not for dialogue files (gamedev:dialogue-systems).
---

# Web talk

In all five browser games that were made and looked at for this, somebody who pressed the talk key quickly answered questions they never saw: money was paid, a seal broken, a game ended. This skill
mends that, and the letters that jump while a line is written.

It runs on any computer with Node 18, also in a cloud thread; the measurement needs a Chromium that is installed. How it feels to press needs a person (`studio-core:where-work-runs`). What people say and whether a quest
can be finished is another matter: `studio-core:make-it-better`, "Quests and people who talk".

Source notes: none; added at the owner's request. Tried on 2027-01-02 in three trial games that had been made without it; the README of this plugin tells how.

## Do this

1. Read how the game handles keys today and keep them (`studio-core:engine-version-check` first). Find every place that reads the talk key: the talk, the shop, the sword, the pause.
2. Copy `${CLAUDE_SKILL_DIR}/kit/press-gate.mjs` into the game. It has no imports; in a page with one classic script paste the function. Its head shows the handler. In short:
   - `gate.press(now)` comes first, for every fresh press that can confirm, also one that leads to nothing: the key, Enter, the pad's button, a click, a tap. Skip `event.repeat`. An input that asks the gate and has never called it is refused for ever.
   - `gate.asked(now)` when the answers appear, `gate.closed(now, person)` when the talk ends.
   - `mayChoose()` before the preselected answer is taken, `mayTalk(person)` before a talk is opened, `mayAct(now)` before anything else the same key or a click does: strike, jump, pick up, open.
   - Use one clock, `performance.now()`, and not the game's own, which stands still in a pause.
3. A refused press must be seen: let the answers, or the sign over the person, move a little. Without that the key seems broken; two readers of a trial game called it that game's worst fault. Do not make the waits longer than they are: with 0.6 s before the
   same person can be spoken to again, readers still complained, and since then it is 0.4 s. A number key, an arrow with Enter after it and a click on an answer are aimed and need not
   ask the gate.
4. Hold back as little as this. `mayTalk` is for opening a talk and nothing else: herbs, chests and lanterns ask `mayAct`. In one trial the gate had been put before every action, and a player who tapped the key could pick up nothing until they paused.
5. An answer that costs money, gives something away or cannot be taken back: nothing is selected when the answers appear. An arrow, a number or the mouse selects, then the key confirms. Say so on the screen in two or three words. The same goes for the
   first line of a shop: in one game the key that opened it bought buns until the purse was empty.
6. Letters one by one: break the whole text into lines first, then show more and more of it. In HTML the rest stands there unseen, so nothing moves and the box has its final size from the start:

   ```js
   const shown = document.createElement('span'), rest = document.createElement('span')
   rest.style.visibility = 'hidden'
   shown.textContent = text.slice(0, n); rest.textContent = text.slice(n)
   ```

   On a canvas, measure the full text once, keep the lines, and draw the first `n` letters of them. Reserve the room for the answers too, or the question jumps up when they come. One press shows the whole line, the next goes on.
7. For a screen reader the full text goes once into an element with `role="status"`, not letter by letter.
8. A talk ends properly in every case: when the window loses the focus, forget held keys; when the player is hit or the scene changes, call the same function that closes it, so that flags and the gate are right.
9. Save right after each reward and each answer that counts, also while the talk is still open, and when the player leaves through the pause menu or closes the page. Four of the five games lost something there.
10. Measure the key as below. Change one thing at a time (`studio-core:one-variable-iteration`).

## Measure the key

With `kit/browser.mjs` of `engine-web:web-real-input-playtest`, unseen and muted. Serving the folder on this machine needs the user's yes, as told there. Two small things are yours to write for this game: `prepare()` loads the page anew and puts the figure
beside somebody with a question, and `window.__count` is set up there by wrapping the functions that open a talk, take an answer and strike. Each speed begins fresh, or the talk left open by the last one spoils the count:

```js
for (const rate of [6, 3, 2, 0.8]) {
  await prepare()
  const start = Date.now(), seconds = rate < 1 ? 14 : 7
  for (let i = 0; i < seconds * rate; i++) {
    await sleep(Math.max(0, start + i * 1000 / rate - Date.now()))
    await page.down('KeyE'); await sleep(50); await page.up('KeyE')
  }
  console.log(rate, await page.evaluate('window.__count'))  // talks opened, answers taken, blows, money
}
```

| Presses a second | Talks opened | Answers taken | Costly answers |
| --- | --- | --- | --- |
| 6 and 3 | 1 | 0 | 0 |
| 2 | as the player wants | may happen: nothing can tell this from fast reading | 0 |
| 0.8 | as the player wants | each one the player gets to | only after an arrow or a number |

Without the gate three trial games opened a talk up to eleven times in seven seconds and took answers at six presses a second in each; two of them already had a lock of 250 ms. With it none of them took an answer at six or three presses a second, each
opened one talk at these two, and the game with prices lost no gold at any speed. At 0.8 a second only one of the six talks tried got as far as an ordinary answer, and it was taken.

## Verify

- The table above, measured in this game, with the count of blows or jumps at 0 while a talk closes.
- Pressed three times a second: the answers show that a press was refused, and herbs, chests and other people can be used right after the talk.
- Every line with its letters appearing, at 1280x720 and 375x812: no word changes its line, the box does not grow.
- A reload right after a reward and right after an answer, the talk still open: both are still there, once.
- Keys held while a talk opens and let go in it: the figure stands afterwards.
- Not run is said as not run, with the reason.

## Common mistakes

- A longer lock instead of the question how long it was quiet. It holds up those who read and lets those through who hammer.
- `gate.press` only inside the talk. Then the gate does not know that the key was hammered before.
- A costly answer standing first and already selected, because the list is the same for all questions.
- `stopPropagation` in the talk, while the sword asks a table of held keys.
