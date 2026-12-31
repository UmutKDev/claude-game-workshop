# City builder, management, tycoon

The player places something that costs money, watches the town or business react, reads what is missing now and places the next thing. It stays
good as long as every solved shortage uncovers a different one.

**Ask once:** can the player lose, by running out of money or food, or is it a relaxed game about making something nice? Without an answer: money
can run out, but debt brings a warning and a way back before the game ends.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Town by zones | The player draws roads and zones, buildings appear by themselves when they are wanted; traffic is the main puzzle | SimCity, Cities: Skylines |
| Town by goods | Every building is placed by hand; residents ask for goods that are made in chains | Anno, 1849, Banished, Timberborn |
| Survival town | Cold, hunger or storms push back; losing is normal | Frostpunk, Against the Storm |
| Business (tycoon) | The player builds rooms or rides, sets prices, hires staff; visitors with moods and wallets are the judges | RollerCoaster Tycoon, Theme Hospital, Two Point Hospital, Planet Coaster |
| Placement puzzle | No money; each piece scores by its neighbours, a run is short. The cheapest kind to finish (own judgement) | Islanders, Dorfromantik |

## The first version

- **Has:** one flat map of cells; a road or path; a home, a workplace, a shop, a source of power or food (business: two attractions, a shop, one kind
  of staff); a plus or minus of money for each month of 5 seconds; pause and two speeds; one saved game; a goal with a number, such as 200 residents and no
  debt, on the screen from the start with what is missing for it in words ("60 more people would come if they could shop here"); one way to lose; one key for a new town.
- **Leaves out:** curved roads, shaping of the ground, disasters, research, loans, a second map, several players; in a town also figures that walk.
- **Is good when:** a tester who is told nothing says what the town lacks, fixes it, and then names the next shortage.
- **The whole small game:** land on which water and hills matter; about 15 kinds of building (five at the start, then a new one about every minute in
  the first five minutes); houses that grow when they are content; streets on which people and cars are seen; three goals, each of which builds a third
  of one station or harbour whose empty site is seen from the start; one event that tests the town; saving by itself; half an hour until everything was seen.

## Order of building

It can be played after step 4 (business: once 4 and 3 stand); the first version ends with step 5. A **town** counts in numbers and gets its figures
last. A **business** takes step 4 before step 3, because its visitors are the simulation, and skips 10. A **town by goods** builds its first chain, two
buildings long, in step 4. A **survival town** sends its first winter or storm right after step 5. A **placement puzzle** takes only 1 and 6, a score
and an end of the run.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Placing and removing on cells (grid, preview) | A see-through building follows the pointer, shows its price and turns red where it cannot stand | Click on an occupied cell, on forbidden ground and with too little money: one of them gives no reason in words, or takes money for nothing | Keep the map as plain data, cell to building, apart from the pictures. One function answers "may this stand here" with a reason; preview, click and removal all go through the same data |
| 2 | A clock apart from the picture (fixed step) | Pause works while building; a faster speed changes only how soon things happen | The same script of placements, run for 10 game years at the normal and at the faster speed, ends with different money or residents | Advance in equal steps; speed changes only how many run per second. Keep the random numbers in the state, with a seed. Spread heavy work over several steps |
| 3 | Money, its list, and saving (upkeep, ledger) | A plus or minus per month, and a list of what earns and what costs | The rows of one year do not add up to the change in the account; or save, load and one more year end differently than without saving | Every change of money goes through one function with a reason. Upkeep on buildings and roads, booked once per period, never per frame. Save plain data with a version number and the random state |
| 4 | Somebody wants something, and the game can end (demand; visitors; win and loss) | Town: after more homes the wish for jobs, food or goods grows. Business: visitors arrive, want one thing, walk, pay, leave with an opinion | Town: 20 homes and nothing else, and no other wish rises within a game year. Business: one price times ten, and sales do not fall. Either: the goal is met, or debt lasts longer than 12 months, and the game just runs on | Town: a wish follows a ratio such as workers to jobs; let it drift there, with limits. Business: each visitor has money, a need and a mood. Store the reason of every refusal and every bad mood. Once money stands too, build the end: the goal is reached, or the money has been below zero for 12 months in a row, with a warning from the first (own judgement; survival town: nobody is left; relaxed game: only the goal). Both say so, and one key starts a new town |
| 5 | Being connected; staff (road, power, reach) | Town: off the road or without power a building shows a sign and stays empty. Business: without a path or staff a place stays shut | Take one cell out of the only road or path, or dismiss the only staff member: everything goes on as before | Fill outward from the source over road cells (flood fill). Count reach in steps along the road, not in a straight line. Recalculate only when the network changes. Staff cost a wage |
| 6 | Where it stands matters (effects that spread) | While placing, colours show what the spot gains and suffers from its neighbours | The same 20 buildings, once at random and once with thought, do equally well | One good and one bad effect, such as a park and smoke, that fade with distance and change what homes earn or how visitors feel. Puzzle: points for each neighbour |
| 7 | It says what is wrong (map colours, thoughts) | One click colours the map by a problem; a resident or visitor says in a sentence why they are unhappy | Plant one fault, such as too few jobs, and ask somebody new what is wrong: the answer takes longer than a minute | Group the reasons stored since step 4, show the most frequent first and details only on demand. The visitors of RollerCoaster Tycoon 2 store such thoughts |
| 8 | Something to look forward to (milestones) | At a certain size a new building appears, together with a new need | After two minutes, or again after ten, a player cannot name what they want to build next and why they cannot yet | Tie new buildings to residents or income, or let the price hold them back. Each brings a new need or decision. When all is stable, a season or an event disturbs it, or the run ends |
| 9 | Way back from a crisis (soft failure) | Debt brings a warning and a choice, not a sudden end. A survival town may fall, but says why | Set the money to minus one month of upkeep: a script that tries every allowed action finds none that leads back to a plus before the 12 months of step 4 are over | One emergency action: a single loan, a cheaper level of service or a partial refund. Save at each goal that is reached: a town that falls all the same can go on from there, not only from an empty map |
| 10 | Life on the streets (agents) | The town looks inhabited, and a crowd shows where the road is too small | No note in the project says whether the figures carry the rules or only show them; or they should only show, and hiding them changes the totals | Begin with figures that show what the numbers say. They carry the rules only if traffic is the puzzle: then limit how many move at once, without a penalty for those not shown |

## Numbers to begin with

Sizes and lengths from 1849, SimCity and Against the Storm are too large for "The whole small game"; there the values marked own judgement count.

| Value | Start | From |
| --- | --- | --- |
| Size of a finished small game | about 50 kinds of building and 20 resources; about 15 kinds of building for "The whole small game" | 1849, published by its developer; 15 is own judgement |
| Map | 120 x 100 cells; 40 x 30 for "The whole small game" | the first SimCity, its released code read (Micropolis); 40 x 30 is own judgement |
| Tax that neither draws nor repels | 7 % on the easiest level; 0 % adds 200 to the wish per update, 20 % takes 600; the wish for homes stays within 2,000 either way | the same code |
| Reach | a job or shop at most 30 steps along the road, about 10 on a map of 40 x 30; one coal plant carries 700 cells | the same code; 10 is own judgement |
| Price a visitor refuses | above twice the value of the ride, and the mood falls by 16 on a scale to about 255; at half the value they are pleased | RollerCoaster Tycoon 2 as rebuilt in OpenRCT2, code read |
| Length of a run that ends | around 2 hours; half an hour for "The whole small game" | Against the Storm, published by its developer; half an hour is own judgement |
| A month at normal speed | 5 seconds. A home or shop that has all it needs earns its first money within 10 seconds, and 12 months of debt are one minute, during which one can pause and act | own judgement |
| A building pays itself back | the first ten, taken together, in 1 to 2 minutes, later ones in 4 to 8; start money for about 10 buildings, so that money does not stop the first minute | own judgement; correct it with the scripts under Tests |
| A set that fits together | start 650; road 3, home 20 (4, 8, 15, 26, 42 residents by level), field 50 (feeds 45), shop 60, workshop 90 (14 jobs, earns 6 a month), wind turbine 120, school 170 (costs 14 a month), factory 380 (48 jobs, earns 24); half of the residents want a job; every resident pays 0.42 a month, and above 250 residents each further one costs the town 0.30 a month; goals at 100, 400 and 1,200 residents | a trial game of 2026-12-31 that two blind players clearly preferred. A script that acts every 8 s reached the goals after 2, 6 and 23 minutes; from about 600 residents on, money had no use. The factory pays itself back in 80 s and not in the 4 to 8 minutes of the row above: make later buildings dearer until the tests hold |

## What players take for granted

- Building while paused; roads and rows laid by dragging.
- The full price back shortly after a mistake, and moving or upgrading without tearing down.
- Several save slots, and saving by itself.
- A camera with zoom, turning, and movement by keys or the edge of the screen.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "People leave, income falls, nothing helps" (death spiral) | values are too harsh, and every loss also lowers the strength to repair | work out the balance per month for typical town sizes in a table and keep it a little above zero; step 9 |
| "After an hour it runs by itself" | every problem has the same answer | step 8: a new need with each building, a disturbance, something dear to spend on after the last goal, or an end and a new town |
| Follows the hint and decides nothing | the adviser picks the building and the place: in the trial game two keys were enough to win | the hint names the shortage; what is built, or at least where, stays with the player |
| Hundreds of residents die in one week (death wave) | all who moved in together have the same age | mixed ages for newcomers, a slightly different lifespan for each; spread everything that repeats |
| One small jam stops the whole city | cars change into full lanes and block the next one too | choose the lane early, plan by crowding as well as distance, take out cars that stand too long |
| Nobody builds police or parks | the effect is too small to notice, for example 15 % less crime | cut the system, or make its effect big enough to change a decision |

## Tests

- Place nothing for 10 game years: the money does not grow, and the game says what to do.
- A script builds in a sensible order for 30 game years: never in debt for 12 months in a row, which would lose the game, and money never piles up
  unused for more than 5 years.
- A greedy script always builds what pays back fastest: no type is more than 60 % of its buildings (own judgement).
- Fill the map by script: the slowest 5 % of the steps, not the average, still fit between two steps at the highest speed.
- Note the first ten minutes of a tester: the first income within half a minute, then no wait without something to decide above 20 seconds in the
  first five minutes, or above 60 after them (own judgement).

## Not at the beginning

- Residents and cars that really travel in a town: route search, jams and stuck cars become most of the project.
- Curved roads and free junctions: roundabouts in the first Cities: Skylines would have meant a big rewrite; its sequel planned them from the start.
- Long chains of goods: each new good touches the balance everywhere.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:save-systems` for slots, saving by itself and old versions,
`gamedev:game-ai` for routes of visitors and cars, `gamedev:game-ui-ux` for bars and lists, `perf-budget:draw-calls-and-instancing` for equal houses.

## Sources

[1849's developer on balance](https://gamedeveloper.com/design/how-to-tune-a-simulation-game): size, death spiral.
[SimCity's code](https://raw.githubusercontent.com/SimHacker/micropolis/master/MicropolisCore/src/MicropolisEngine/src/simulate.cpp): clock, tax, wishes; reach, map in `micropolis.h`, `power.cpp`, `map_type.h` beside it.
[OpenRCT2's code](https://raw.githubusercontent.com/OpenRCT2/OpenRCT2/develop/src/openrct2/entity/Guest.cpp): visitors. Cities: Skylines: [cars and jams](https://www.gamedeveloper.com/design/game-design-deep-dive-traffic-systems-in-i-cities-skylines-i-),
[roads](https://gamedeveloper.com/design/how-colossal-order-turned-roads-into-the-backbone-of-cities-skylines-ii), [death wave](https://www.gamepressure.com/newsroom/cities-skylines-2-will-remove-the-hated-anomaly-from-first-part/z15b7c).
[Against the Storm](https://gamedeveloper.com/business/how-against-the-storm-managed-to-mix-city-building-and-roguelite-play): runs. [Shallow systems](https://www.gamedeveloper.com/design/what-should-we-do-with-mediocre-gameplay-depth-in-management-games-): police, parks.
The order, the numbers under "The first version", the split into town and business, step 6 and the limits in the tests are this plugin's own judgement.
