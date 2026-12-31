# Idle and incremental

The player spends all they have on something that makes the number grow faster and looks forward to the next thing they can almost afford. It
stays good because each purchase is felt at once and the rules change just before they become dull.

**Ask once:** is it meant to be watched and clicked for a while, or opened for a few minutes several times a day? Without an answer: short visits,
with full or nearly full earnings for at least one night away.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Clicker with helpers | Clicking starts things, bought helpers take over; many upgrades and small surprises | Cookie Clicker |
| Business idle | A few stations in a row, each with a level; managers run them; made for short visits on the phone | AdVenture Capitalist, Idle Miner Tycoon, Egg, Inc. |
| Fighting idle | Damage takes the place of earnings, enemies of rising strength are the price | Clicker Heroes, Tap Titans, Trimps |
| Unfolding story | Has an end; the screen starts nearly empty and new parts of the game appear | A Dark Room, Candy Box, Universal Paperclips |
| Layers of numbers | Several resets inside each other and huge numbers, for players who like to optimise | Antimatter Dimensions, Realm Grinder |

## The first version

- **Has:** one currency and a button that gives some at once; three to five producers; one formula for all prices; a doubling at fixed amounts; saving,
  and earnings for the time away; one reset for a lasting bonus, within reach after about a quarter of an hour (a story: an end); a script that plays
  the game and prints a timetable.
- **Leaves out:** a second kind of reset, hundreds of achievements, shop, ads, daily rewards, events, accounts, rankings.
- **Is good when:** a tester opens it again the next day unasked, and says that the second run went faster.
- **The whole small game:** eight to ten producers, each of which changes the picture, the second within a minute and then a new one or a jump about
  every minute for the first five minutes; two or three upgrades for each; one far goal in the picture from the first screen, such as a rocket in
  three parts, the last at a price that the script reaches on the second day; one reset with a lasting bonus and a reason to do it twice; earnings for
  the time away; a timetable for the first two days without a dead hour, and an end when the rocket flies.

## Order of building

It can be played after step 2; the first version ends with step 7. In a **fighting idle** read damage for earnings and the enemy's strength for the
price. An **unfolding story** lives on step 3 and has an end in place of step 7. **Layers** repeat step 7, each time with a rule of its own.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | One number, one button, one thing to buy (core loop) | The first purchase comes within seconds, and from then on the number moves by itself | The first purchase takes longer than about 20 seconds (own judgement), or nothing visible changes after it | State is a small record: amount, pieces owned, time of the last update. Earnings are rate times elapsed time and never depend on the frame rate |
| 2 | Prices that climb faster than earnings (geometric cost), and saving | Each further piece is dearer than the last; after a reload everything is there | With one kind of producer alone the wait for the next piece never gets longer; or a reload loses something; or "buy max" spends more than one has | Next price = base x growth^owned. For n at once with k owned: base x growth^k x (growth^n - 1) / (growth - 1). For "buy max" take the logarithm, round down, check the price again. Save the record |
| 3 | A ladder of producers, shown bit by bit (tiers) | The next one or two stand there as shadows with a price, a little out of reach; each one bought changes the picture | At some moment no next goal is in sight, or the wait for it is more than ten times the wait before, or in "The whole small game" the third producer comes later than the third minute | Per tier about six times the price and four times the earnings, so the old ones keep some use. Ten times and five to six times, as in Cookie Clicker, suit a game for weeks. A new screen appears only when it becomes useful |
| 4 | Jumps at round amounts (milestones) | At 25 or 50 pieces the earnings double, and an old producer is suddenly good again | Earnings over time, drawn on a logarithmic scale, are a line without steps | Doublings at amounts owned, with a bar that shows how many are left. Place them unevenly, so that they do not all fall together |
| 5 | A script that plays (balance bot) | Nothing directly, but there are no hours without a purchase | Nobody can say how long the first reset or the end takes without playing up to it by hand | The same table of values and the same formulas as the game, without pictures. It buys what pays back soonest and jumps to the moment it can afford it. Print time, purchase and wait |
| 6 | Earnings while away (offline progress) | On return a friendly message says how long and how much, and there is something to buy | Set the saved time back by 8 hours: the sum is not the one the game promises. Or a clock set backwards takes something away | Away time = now minus saved, never below zero. With steady earnings multiply. If producers make producers, run the normal rules in a limited number of larger steps. Use it also after the app was in the background |
| 7 | Starting again for a lasting bonus (prestige) | The button says what is lost, what stays and what is gained; the second run flies past the old wall | The second run is not faster in a way the player notices without a clock | The bonus is a root of all earnings, so it grows much more slowly than money. One list says what is wiped and what stays. Aim at half to two thirds of the old time (own judgement) |
| 8 | Something new when the routine is known (automation) | A chore becomes automatic, and another decision takes its place | The third run takes as many clicks as the first | Unlock automatic buying or saved plans. Add one new rule for each stage. A short event rewards those who watch and does not punish those who do not |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Price growth for each piece | x1.07 for the first business; x1.15 for all buildings | AdVenture Capitalist, article by its mobile producer; Cookie Clicker, code read |
| Step between two producers | price about x11 up to the sixth producer, then x13 to x17; earnings x5.4 to x6.3 | Cookie Clicker, worked out from its code for the first eleven producers. The start differs: price x6.7 to the second, earnings x10 and x8 to the second and third |
| Ladder for "The whole small game" | first price 10, earnings 0.5 a second, 1 for each press; then price x6 and earnings x4 for each producer, x1.15 for each further piece, doublings at 10, 25 and 50. Producers 2 to 8 come after about 0.6, 2, 3, 5, 8, 13 and 20 minutes; with the prices of Cookie Clicker the fourth comes only after about 15 | own judgement; times worked out with the formulas of step 2, two presses a second, no upgrades |
| Amounts that open a jump | 25 and 50; or 1, 5, 25, 50, 100, then every 50 up to 600 | AdVenture Capitalist, the same article; Cookie Clicker, code read |
| Bonus after a reset | 150 x square root of (all earnings / 10^15): twice the bonus needs 3 to 4 times the last run. Or cube root of (all earnings / 10^12): twice needs about 8 times the earnings | AdVenture Capitalist; Cookie Clicker; both from the second article of the same author |
| First reset of "The whole small game" | after 15 to 20 minutes. The 10^15 and 10^12 above belong to games of weeks: choose the divisor so that the first bonus about doubles the earnings | own judgement |
| When a reset is worth it | when it adds 50 to 200 % to the bonus already owned | rule of thumb from a talk at GDC Europe 2016 |
| Earnings away, both too strict for a phone | nothing without an upgrade, with it 5 % for 1 hour, then a tenth of that; or full stop after 2 hours, which drove a player off | Cookie Clicker, code read, meant to stay open; Egg, Inc., told in the same talk by a speaker who did not make it |
| Steps to catch up 8 hours when producers make producers | 1,000 steps are 0.1 % off, 100 steps 1 %; a single step gives nothing | own script with two linked tiers, a model and no shipped game |
| Waits at x1.15 without any upgrade | average 26 s in the first 5 minutes, 65 s up to hour 2, 257 s up to hour 8: jumps are needed after about an hour | own script with the base prices of Cookie Clicker and 3 a second from clicking |

## What players take for granted

- Buying 10, 100 or as many as possible.
- Short forms for large numbers, with a choice: million, or 1.2e9.
- The current earnings per second, the time left until the next purchase, and the gain of a reset before it is confirmed.
- A save that can be taken out and put back in, and little use of the battery.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "I cannot buy anything for hours" (wall) | prices are multiplied, earnings only added to, and the next jump is too far off | put a doubling, a new producer or the reset where the script waits too long, before lowering any price |
| Yesterday too slow, today over in ten minutes | growth works as a power, and values are typed in many places | one table with few values; change one, run the script, compare the timetables |
| Is slow although the curve is right | an important screen was not found or not understood | watch what testers open before changing numbers; point to the screen when it becomes useful |
| Uses a program that clicks | fast clicking stays the best plan for too long | allow holding, let the click matter only at the start, then hand it over to step 8 |
| The game hangs in the morning or pays a wrong sum | the night is replayed in every tiny step, or taken as a single one | step 6; about 1,000 steps with a bar and a way to skip |
| Never presses the reset | the gain is tiny, hidden or comes too early | point to it when it is worth it (numbers above), with before and after side by side |

## Tests

- Timetable: the script plays 8 hours. No wait above 1 minute in the first 20 minutes, none above 10 in the first 2 hours; in "The whole small game"
  a new producer or a jump about every minute in the first five (own judgement).
- Visitor: a script looks in for 5 minutes three times a day, for 2 days in "The whole small game" and for 14 in a game for weeks. Each visit allows a
  purchase, and most days show something new.
- Away and open: the same state, 8 hours open in fast steps and 8 hours by step 6. With full earnings the difference is below 1 %.
- Clock: a saved time in the future, a jump of 10 years, another time zone. Never negative, never above the limit.
- Wrong plan: one script buys only the cheapest, one only the newest. Both end more than 5 % behind the best one (own judgement).

## Not at the beginning

- Several resets inside each other: each one changes the value of everything below it.
- Numbers above about 1.8 x 10^308, where a normal number ends: every formula and every display is touched. Plan to stay below at first.
- Real money, ads, rankings, accounts: a wrong clock or a changed save becomes a matter of fairness and needs a server.
- Content without an end: a game that ends, such as A Dark Room, is far easier to finish (own judgement).

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:save-systems` for safe writing, old versions and saves from two
devices, `studio-core:one-variable-iteration` to change one value at a time and keep a record, `gamedev:game-feel` for a click and a purchase one
can feel, `gamedev:game-ui-ux` for numbers and buttons on phones of all sizes, `gamedev:rpg` for damage and levels in a fighting idle.

## Sources

Two articles: [prices and jumps](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i), [resets compared](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii). Two talks of 2016:
[when to reset, time away](https://www.slideshare.net/slideshow/quest-for-progress-gdc-europe-2016/65405507), [clicking programs, new rules](https://www.slideshare.net/slideshow/idle-chatter-gdc-2016-59734260/59734260).
[Cookie Clicker's code](https://orteil.dashnet.org/cookieclicker/main.js): growth, tiers, reset, time away. [Idle Idol](https://gamedeveloper.com/design/balancing-tips-how-we-managed-math-on-idle-idol): one table, a script, screens players missed.
[Catching up in Antimatter Dimensions](https://raw.githubusercontent.com/IvarK/AntimatterDimensionsSourceCode/master/src/game.js).
The numbers under "The first version", saving at step 2, the shadows in step 3, the limits in the tests and the two scripts
named "own" are this plugin's own judgement and work.
