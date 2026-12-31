# Farming, life and cozy

Every morning the player sees what yesterday's small jobs turned into, does a few more and goes to bed curious about tomorrow. It stays good because
the result always comes a little later than the work, and because the place visibly becomes their own.

**Ask once:** Should the day end by itself while you play, so that you have to choose what to do, or only when you go to bed, so that you can take
as long as you like? Without an answer: only in bed. That is calmer and quicker to build, and a clock can come later because everything grows per night.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Farm with a calendar | limited time or energy in a day, seasons, crops that need different times: the player plans | Stardew Valley, Harvest Moon |
| Village on the real clock | a day in the game is a real day; little to do in one sitting; furnishing and collecting, not profit | Animal Crossing: New Horizons |
| Farm plus another genre | the farm feeds fighting, monsters or a shop: two games to build | Stardew Valley with its mines, Ooblets, Fae Farm |
| Decorate or tidy | no clock, no money, no way to lose; the feel of the hand and the finished place carry it | Unpacking, Townscaper |

## The first version

- **Has:** a yard with a field of 6 by 6 squares, a bed and a box to sell from; dig, plant, water, pick; seeds for the first field in hand; one crop that is ripe after a single
  night and a slower, dearer one; a night that fades out and a morning that shows what changed; saving in the night; three wishes of neighbours on a board; the ruin in sight, with
  its repairs for sale.
- **Decorating instead:** one room and ten things to pick up, turn, put down and take back, saved after every move. **Village instead:** a yard, five
  things to put down, three finds that change with the date. Neither has a field, a bed or a box to sell from.
- **Leaves out:** neighbours in person, seasons, weather, animals, fishing, fighting, cooking, furniture (on a farm), a running clock.
- **Is good when:** a tester who has harvested once goes to bed again without being told to, only to see the morning. Decorating: goes on moving
  things after everything has a place. Village: looks in again the next day unasked.
- **The whole small game:** three wishes of neighbours always open, with picture and count; six crops, unlocked one after another; fields bought in parts; two or three kinds of
  animal once step 8 stands; something to find on each walk; a ruin in sight from the first screen that is repaired in three steps, with a feast at the end after about half an
  hour. Something is always nearly finished, and the work of a day stays under a minute, because relief comes before the next field. If time is short, cut seasons, friendship, the
  inside of the house and decorations, never the early harvest, the wishes or the ruin. Decorating: ten rooms that tell a life. Village: a month, each day with something else.

## Order of building

It can be played after step 3; a farm goes through all ten. A village on the real clock takes 1 with picking up instead of a tool, then 2, 6, 7, 9, 10 and a small 3, can be played
after 6 and has its first version after 7; its night runs when the date changes, once for each day away. Decorating takes 1 with a thing in the hand instead of a tool, then 6 and
7, saves after every move and can be played after 6. A farm plus another genre pauses after 5, builds the first version of the other game by its own page and then goes on with 6.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Walk, face a square, use a tool on it (tile state machine) | the ground looks different after each action | a seed used on undug ground is gone and no plant stands there, or a square watered twice grows by two nights | Keep the field as plain data: place, state, crop, nights grown, watered today. The picture is drawn from the data. One function answers "what does this tool do on this square" for all tools. |
| 2 | Sleep: work out the night and save (day rollover) | wakes up and the plants have grown | a script waters and calls 30 nights, and nothing ripens; or the program is killed after waking, and yesterday is back | One function in a fixed order: grow what was watered, dry the ground, pay for what was sold, refill energy, next date, save. Nothing grows by a timer. A dry crop waits a night and does not die. |
| 3 | Sell, buy, two crops for two plans (economy) | the quick cheap crop or the slow dear one: a decision | play 28 days by script with one crop each, once from the first purse and once with money for the whole field: the same crop earns most both times | A table with price of the seed, price of sale, nights to ripen, nights to grow again. Print profit per square and night after every change. The slow crop earns more per night but locks the money away. Beside the box, three wishes on a board pay on the spot and say what to plant next. A plant gives double if at least two squares next to it hold another crop than its own, so the place matters too. The morning names the crop that sells for double today and the one that will tomorrow. The three repairs of the ruin are the dearest things in the shop. |
| 4 | Aim and work without fuss (target highlight, input buffering) | the square to be worked is outlined; holding the button does a whole row | somebody told to water 20 squares hits more than one wrong one | One function picks the square, for the outline and for the action, and fixes it at the press. Remember a press that comes while the action before it still runs. Each action gets its own sound and a small visible result. |
| 5 | One limit on a day (energy or clock) | not everything fits into today, so tomorrow has a plan | on day 5 a tester has done every job there is, and nothing had to wait for tomorrow; or the limit ends the work on the first field | If the user wants the day to end by itself: a clock. Otherwise energy, which limits without hurry, because standing still costs nothing. Both together press people who came to rest. Until a second field is bought, one day's energy digs, plants and waters all of the first: 110 for 36 squares (own judgement), if digging takes 2, watering 1 and the rest nothing, together 108. Warn early, and let the day end mildly. |
| 6 | Put things down and move them (placement with undo) | the place looks like theirs | a chair put down wrongly cannot be taken back at once, or taking it back costs something | Farm: on the squares of the field. Decorating: free, with turning. Show the thing in its place before the press, in another colour where it does not fit. Never let it block the only way. |
| 7 | Something to find, and a collection that fills | goes for a walk to see what is there today | given ten minutes with nothing to earn, testers neither arrange nor look for anything | The night lays out a few finds in changing places. A page with empty places shows what is still missing, and a find can also be put up at home. |
| 8 | The first thing that takes work off the player (automation) | a machine does the watering of the first days | the morning round on day 12 has grown as much as the field since day 3 | One relief for each repeated chore: wider can, sprinkler, feeder. Offer it when the chore begins to bore. Judge it by the time it saves in a day. |
| 9 | Two or three neighbours with habits and a memory (schedules, friendship points) | people are somewhere for a reason and warm up over weeks | talk to one of them on five days: a line comes back within the five | A place for each part of the day, points for talking and gifts, a limit on gifts, a small scene at chosen levels. At least 10 everyday lines for one person before the next person comes, and a rule that first drops whatever was heard in the last five days. In a simulation with one talk a day and 12 lines no line then came back within five days for a month in 94 of 100 runs when the person was met in changing places, and in 17 when always in the same one. |
| 10 | Seasons that change rules and look (calendar) | the same yard feels new | a player who lost a crop to the change cannot say why, or lost more than one day's earnings | Only when 10 to 14 days of play hold up. Each season: other colours, other crops, one event. A comfort: the shop shows whether a seed can still ripen. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| First harvest, first wish fulfilled, first purchase | all within the first minute of a script that follows the hints; a person takes a few minutes | a trial game of 2026-12-31 (12, 13 and 21 s); both blind players preferred it to one whose first harvest came on day 4 |
| Nights to ripen in the small game | 1 for the first crop, 2 for the second, up to 4 for the dearest | own judgement; the rows from Stardew Valley below belong to a game of many hours |
| Morning round of duties | at most a third of the day's time or energy | own judgement |
| Full day with a clock in a long game | about 14 real minutes for 6:00 to 2:00, 7 s for 10 game minutes; a season has 28 days, in the small game about 7 (own judgement) | Stardew Valley, a magazine's guide |
| First crop of a long game | seed 20, sells for 35, 4 nights: 15 profit, so 3.75 per square and night | Stardew Valley's parsnip, a guide by players |
| Crops of its first season | 4 to 13 nights, seeds from 20 to 100 | Stardew Valley, the same guide; it warns that some prices are old, so take the spread |
| One step of friendship | 250 points; a talk gives 20, so 13 days of talk alone; in the small game a new scene at every third meeting (own judgement) | Stardew Valley, a magazine's guide; the days are calculated |
| Gifts | loved 80, liked 45, neutral 20, disliked -20, hated -40; 8 times on a birthday | Stardew Valley, the same guide |
| Limit on gifts | 1 a day, 2 a week for each person: with a talk a day about 230 points a week, nearly one step | Stardew Valley, the same guide; the sum, with liked gifts, is calculated |

## What players take for granted

- No farm is lost in a crash: write the new save beside the old one, then swap.
- A clock stands still in menus and in talks.
- A chest, equal things in one stack, and a whole stack moved at once.
- Everything works with a controller, because many play on a sofa or a handheld.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "It feels like a job" | duties grow with the farm, and skipping them is punished | step 8 before the next crop or animal comes, and nothing that needs care every single day |
| Closes it on the second or third day | nights and energy were taken from a game of many hours: little to do, and no harvest yet | a harvest on day 2, energy for the whole field, wishes to fulfil |
| Calculates and has no eye for the place | money is the only thing that is counted and praised | show the numbers less plainly; give furnishing, collecting and friendship a progress of their own |
| "My crops grew twice after loading", or not at all | the night is worked out on sleeping and on loading, or half of it after saving | work it out completely, then save; loading only reads |
| Stops talking to the neighbours after a week | many people with few lines, always in the same spot | fewer people; lines that know the weather, the season, the last gift and the friendship |
| Real clock: nothing to do after 20 minutes, or feels blamed for being away | everything hangs on waiting, and absence is punished | something small and new at each visit; absence costs nothing but time |

## Tests

- Days with 0, 1 and all squares watered: exactly the watered squares gain exactly one night.
- Save, load, compare all squares, things, date and friendship: identical. Sleep once from each copy: still identical.
- Over 28 days a robot farmer sells and buys the dearest seed it can afford: never without money and crop at once, and always something left to buy.
- Skip all duties for three days: nothing is lost for good.
- Start anew and follow the hints: the times in the first row of the numbers hold, and the ruin can be seen before the first key is pressed. Follow them to the feast: they never
  point at something that cannot be reached, such as an egg inside the henhouse.

## Not at the beginning

- A village of many people: each needs ways, lines for season and friendship, and scenes.
- Animals that walk about, have moods and need stables, again for each kind. Those of the small game stay in one pen, are fed and give something; a second crop comes first.
- Fishing, or mines with fighting: each is a second game with a feel of its own.
- Playing together: who sleeps, who owns what, whose clock. Decide it before the first line of code or leave it out.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:save-systems` for saves that survive a crash and a new version,
`gamedev:input-systems` for controllers and remembered presses, `gamedev:game-ui-ux` for chest and shop menus, `gamedev:dialogue-systems` for lines with
conditions, `gamedev:game-ai` for neighbours who find their way, `game-audio:sfx-ambience-music` for the sounds of ground, tools and rest.

## Sources

Stardew Valley, all from guides and not from its maker: [day and season](https://www.escapistmagazine.com/stardew-valley-day-length-real-time-explainedn/),
[crops and prices](https://carlsguides.com/stardewvalley/farming/crops.php), [friendship](https://gamerant.com/stardew-valley-friendship-point-system-guide/).
On upkeep, nagging and pressure that end a cozy mood: [a Project Horseshoe report](https://www.projecthorseshoe.com/reports/featured/ph17r3.htm). Two farms were built by
this page and lost against one built without it, the second time only by a little; the text was changed after each. The order, the ways of the other kinds, all of decorating, the counts and every limit under "Missing when" are this plugin's own judgement.
