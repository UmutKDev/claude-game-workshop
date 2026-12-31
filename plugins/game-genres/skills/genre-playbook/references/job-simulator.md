# Simulator of a job or a thing

The player does one piece of honest work with their own hands, sees the result at once, is paid, and buys a better tool or takes a bigger job. It
stays good because the movement of the hand itself pleases, and because skill grows together with the tools.

**Ask once:** What should be fun: the work of the hands (washing, cooking, driving), or running the business (buying, prices, growing)? Without an
answer: the hands, with a first job of about three minutes. Business can be laid over good work later, but it rarely rescues dull work.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Clean, repair, restore | before and after is the reward; no clock; the hard parts are fair measuring and the last speck | PowerWash Simulator, House Flipper, Viscera Cleanup Detail |
| Drive or operate a machine | the handling and the journey are the game; distance and time are shrunk | Euro Truck Simulator 2, American Truck Simulator, SnowRunner |
| Run a shop | order goods, fill shelves, set prices, take money, extend; customers bring the rhythm | Supermarket Simulator, TCG Card Shop Simulator |
| Cook to order | steps in the right order while customers wait; calm and exact, or hectic and funny | Cooking Simulator, PlateUp!, Overcooked, Fruitbus |
| A job with a wink | one of the four above, with an absurd or forbidden twist in the orders | Cash Cleaner Simulator, Schedule I |

## The first version

- **Has:** one job of about 3 minutes at one place, in five or six parts of which the first is done, heard and paid within half a minute (shop: one
  short day, one customer at a time, the first within 20 seconds; driving: one load, one road, a small extra pay at each village on the way); one tool
  that feels good; progress that agrees with the eye; a finish with a sound, before and after, and money; one upgrade that is felt at once and can be
  paid after this job; a second job on which it pays off.
- **Leaves out:** staff, a crowd of customers, open world, loans, taxes, a second family of tools, losing by a clock, real brands (need permission).
- **Is good when:** people start the same job a second time although nothing in it is new.
- **The whole small game:** six to eight jobs of 2 to 6 minutes that differ in kind and not only in size, three tools with steps one can feel, a
  run-down yard, van or shop that is in sight from the first screen and is repaired in three steps from the pay, messages from customers with some
  humour, saving; about 40 minutes.

## Order of building

It can be played after step 3, whatever the kind. Everybody takes 1, 3, 5 and 6; steps 2 and 4 depend on the work: **a** for cleaning and
repairing, **b** for driving, **c** for a shop. Cooking takes 2a and 4c.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | The movement of the hand and its answer (core verb, feedback) | the jet has force, the knife resists, the truck has weight | with the sound off, testers miss nothing. Cleaning, repairing, cooking: alone with the tool and one object they stop within a minute | Effect in the same frame as the press, a trace that stays, a sound that follows speed and material, a clear signal when a part is done. Slow only where there is weight. Leave out what is merely laborious in reality. |
| 2a | Measure the work fairly (progress in percent) | the bar rises with every stroke | all that can be seen and reached is done, and the number is still below the finish line; or a dish with every step done is refused | Cleaning: a picture of dirt for each part, wiped by the tool. Count only surface that can be reached, on a coarse grid kept in memory, not by reading the picture back from the graphics card. Cooking: ingredient plus list of steps done. |
| 2b | The controls, the cabin and one road (handling) | one road is a pleasure to drive | after ten minutes on it testers still leave the lane in ordinary bends, or see them too late | A simple vehicle, one trailer, one road, seen from the cabin. Tune weight, steering and braking here before anything else. Help with driving that can be turned down. Gears and tyres come later or never. |
| 2c | Goods as numbers (instancing, simulation without models) | the big shop runs as smoothly as the small one | the largest shop, filled by a script, falls below the frame rate that the small one holds | On a shelf goods are a number and one repeated picture, drawn in one batch. A real object exists only in the hand; physics only for what moves. Save numbers and places. TCG Card Shop Simulator stuttered at first with thousands of items. |
| 3 | Order, work, pay, next order (job loop) | knows what is wanted, what it brings, and that it is done | asked halfway, testers cannot say what is left or what it pays; or after the first job nobody wants a second | Order as data: place, tasks, pay, what it unlocks. Pay for each finished part, so that stopping halfway is no loss. Shop and kitchen: one customer at a time is the order, who may at first simply stand at the till, with the shelf already half full. |
| 4a | A forgiving end (completion threshold, highlight) | the last bit closes by itself; nobody hunts for a speck | the last twentieth of a job takes more than a tenth of its time | Large things in parts, each with a bar and a finish of its own. A finish line below 100%, then the rest vanishes. A key makes what is left glow, a list leads to the unfinished part. |
| 4b | Shrink ways and time (scale of the world, time compression) | a real journey that fits into an evening | the first order takes more than 4 real minutes, or no later one fits into 15 | Before the second road. Real minutes = km / scale / average speed x 60: 600 km at 1:19 and 80 km/h are 24. Cities on a larger scale with a slower clock. Rest and fuel follow the clock of the game. |
| 4c | Whoever waits brings rhythm (customers, queue, patience) | quiet and rush take turns | a day with nobody working: nothing visible happens, or everything is lost | A customer is a chain: come, search, take, queue, pay, leave. Each step has a time limit after which they go. Patience can be seen, and rests while that customer is served. |
| 5 | The first better tool (upgrade) | the job from before takes less time or another grip | the same job with the new tool is neither a quarter faster nor done in a different way | Priced to come after the first job. Wide and weak against narrow and strong is a better choice than 10% more. In a shop it is a second shelf, and from here on the player sets the prices. |
| 6 | Hand over what has become boring (staff, automation) | somebody else does the till, and there is something new to decide | a chore takes twice the minutes on day 15 as on day 3 and asks for no new decision | Each helper takes one chore, visibly, a little worse than the player, who may still do it. Helpers move numbers and not models, so no goods get lost. Without staff: a new kind of job. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Finish line of a part | 95% for flat parts, 90% for small fiddly ones; split large walls first, because 5% of one is a big stain | own judgement; tune it with testers |
| Counting progress | 5 to 10 times a second, not at each stroke | own judgement |
| Share of the dirt picture that lies on visible surface | about 0.3 on one plate. Work it out for each model and divide by it, or a clean plate shows 30% | a developer's dishwashing game, measured by that developer |
| Scale of a world for driving | 1:19 on the road, 1:15 in Great Britain, 1:3 in cities | Euro Truck Simulator 2, a developer in the forum, passed on by a magazine |
| Clock of the game | about 3 real seconds for a minute on the motorway, about 9 in depots | Euro Truck Simulator 2, a magazine that names no origin |
| First loads in "The whole small game" | 2 to 4 real minutes, which are 50 to 100 km by the formula in 4b at 1:19 and 80 km/h. Leave out the driver's rest in the next row: 10 hours of driving are half an hour of play | own judgement |
| Driving before a rest | 10 hours of the game, then 9 of rest; in America 14 and 10; warning 2 hours before; can be switched off | the two truck games, announced by their makers in May 2026 for version 1.60 |
| A day in a grown shop | 40 customers at level 20, 52 at level 37 with 3 cashiers; ordering and filling shelves about 20 real minutes, a rare day of rearranging 45 in all | Supermarket Simulator, reports of single players, all values rough |
| A day in the shop of "The whole small game" | 2 to 3 minutes with 6 to 10 customers; the grown shop above belongs to a game of many hours | own judgement |
| How long people play | more than 8 hours in the middle (median); a demo with about 90 minutes of content was played beyond 5 hours by many | Cash Cleaner Simulator, a newsletter on the market |

## What players take for granted

- Stopping at any time without losing the work.
- No clock in a calm game; hurry at most as a mode of its own.
- Vehicles: wheel and controller, several cameras, own music or radio.
- Kitchen and shop: several goods taken and put down at once, and a wrong move can be taken back or thrown away without ruin.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| Is stuck at 99% and searches for ten minutes | dirt in seams, behind edges, where nobody gets to; PowerWash Simulator has a help page for it | take such surface out of the count when the level is built, and lower the line for that part |
| Curses because things fly about in the kitchen | physics for everything, all the time, as in Fruitbus's first kitchen | physics only while something is moved, then it snaps in and rests; pieces become one dish |
| Is afraid to use a tool | supplies cost so much that care pays more than work; PowerWash Simulator reworked its soap for this | make supplies cheap or free |
| "One city after the other, like a toy" | too small a scale: American Truck Simulator went from 1:35 to 1:20 and had to rebuild its map | work out journeys in minutes first, then the scale |
| Customers block the till for ever | they wait for something that is gone: goods, a way, a place in the queue | reserve goods and places in the queue, count who is where |

## Tests

- A robot washes from every place one can stand on: each part reaches its finish line. Print those that do not.
- 30 shop days without a picture: customers who came equal those who left; goods bought equal sold plus stock plus waste.
- A new tester by the clock: the first part is paid within half a minute, the better tool is bought within 5 minutes (own judgement).
- Two robots, one buys each upgrade early and one never: jobs in an hour differ after each upgrade.
- Drive the shortest, the middle and the longest order by the clock: the minutes agree with the formula in 4b.

## Not at the beginning

- Cutting models freely, or liquids that flow and mix: prepared slices and a level that rises do for a long time.
- Staff who walk through a shop that the player can rearrange: blocked shelves, two helpers after the same box.
- Playing together with thousands of loose things: every box has to be the same for all.
- Hundreds of goods: the pictures for 4,436 cards took TCG Card Shop Simulator about a year.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:game-feel` for a movement that feels flat, `gamedev:physics-tuning`
for things that tremble, `perf-budget:draw-calls-and-instancing` for full shelves, `gamedev:game-ai` for customers and their ways,
`render-pipeline:follow-camera-readability` for bends seen too late, `game-audio:sfx-ambience-music` for the sound of each tool and material.

## Sources

PowerWash Simulator: [help page on 99%](https://futurlab.freshdesk.com/support/solutions/articles/204000077179-stuck-on-99-and-can-t-finish-the-job), [its makers on soap and the clock](https://kotaku.com/powerwash-sim-devs-on-making-cleaning-fun-advanced-cro-1847319502).
[Dirt share on a plate](https://forums.unrealengine.com/t/creating-a-dishwashing-minigame-in-ue5/2237955), [Fruitbus's kitchen](https://gamedeveloper.com/programming/deep-dive-cooking-in-fruitbus), [TCG Card Shop Simulator](https://www.gamespew.com/2026/10/tcg-card-shop-simulator-interview/),
[days in Supermarket Simulator](https://steamcommunity.com/app/2670630/discussions/0/4342103279872937599), [Cash Cleaner Simulator](https://newsletter.gamediscover.co/p/how-cash-cleaner-simulator-hit-100k). Trucks: [scale and clock](https://racinggames.gg/article/euro-truck-simulator-2-is-roughly-119-and-thats-why-it-works),
[the larger map](https://blog.scssoft.com/2016/06/), [rest](https://blog.scssoft.com/2026/05/160-update-expanded-rest-mechanic.html). The order, the steps for handling, the first version and
every limit under "Missing when" are this plugin's own judgement.
