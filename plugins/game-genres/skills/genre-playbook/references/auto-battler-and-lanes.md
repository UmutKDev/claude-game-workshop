# Auto battler and lane battle

Auto battler: the player builds a team from what chance offers, watches it fight alone and goes back to improve one thing. Lane battle: troops push
along a path, and the player tips the balance by spending a slowly filling resource, or one hero's attention, at the right moment and place.

**Ask once:** Do you want to prepare a team and then watch it fight, or act yourself while troops march down a lane? Without an answer: prepare,
against stored teams. That needs no quick hands, no live opponents and, in the first version, no server.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Auto battler against stored teams (asynchronous) | opponents are saved teams of other players from the same round; no waiting, a tiny server | Super Auto Pets, Backpack Battles, The Bazaar |
| Auto battler as a run for one player | a fixed list of enemy teams, rewards between fights, no network | Despot's Game |
| Auto battler with eight at once | shared stock of fighters, rounds on a timer, the last one standing wins; needs many players | Teamfight Tactics, Hearthstone Battlegrounds |
| Lane battle with dropped units | a filling resource, a hand of cards, towers, matches of a few minutes | Clash Royale, Minion Masters, Swords and Soldiers |
| Lane battle with one hero (small MOBA) | the player steers a hero among automatic troops and towers | Awesomenauts, the one-lane map of League of Legends |

## The first version

- **Has:** auto battler: a shop with three offers, five places, ten fighters with attack, life and at most one effect, a run that ends with the
  10th won fight or the 5th lost one (so at most 14 rounds, draws aside). Lane: one lane, one tower for each side, four units or one hero, an opponent
  by script. Both: a win, a loss, a restart.
- **Leaves out:** live opponents, ranks, items, team bonuses, more maps or lanes, more heroes.
- **Is good when:** after a lost fight the tester changes one thing without being asked. Lane: the tester holds a unit back for a better moment.
- **The whole small game:** about 25 fighters in four families whose members help each other, a shop that grows, opponents who grow with it, a run of
  15 minutes that goes differently each time. Ten places for wins are on the screen from the start, and a team with a name waits at the last; three
  families are open at first, and a won run opens the fourth. Lane: ten units, three opponents with habits, shown in a row from the start, where each
  win opens the next one and two new units; a second lane or a hero with three abilities.

## Order of building

Take one list and not both: A is the auto battler and can be played after step A3, L is the lane battle and can be played after step L3. A run for one
player keeps its fixed list of teams and skips A7. Eight at once begins the same way, with scripts in the seven other seats. With one hero the order
is L1, the tower and the end of L3, the troops of L2, the opponent of L5, then L4 and L6; it can be played once that opponent is in, because equal waves
alone never end a match.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| A1 | The fight as a calculation (seeded simulation) | two teams fight, one wins, a replay looks the same | the same teams and seed end differently, or a fight cannot run without the screen | In: two teams and a seed. Out: the winner or a draw, and a list of events with times, which the screen plays. Fixed steps, no engine physics. Units take the nearest enemy and keep it until it dies or leaves reach. Ties are settled by the seed and never by the side, and two that die in the same step both die. |
| A2 | Every fight ends (overtime) | long fights speed up and tip over | two teams of defenders and healers fight for more than about 45 s, or for ever | After a set time raise damage and weaken healing a little every second. One large jump ends everything in an instant: Teamfight Tactics went from a jump to a ramp. Say what a draw is. |
| A3 | Shop, board and a run that ends (economy, lives) | always a little too poor: buy, look again, place, sell | over 500 runs a script that buys at random wins as many as one with a simple plan; or a run has no end | The same money each round, none kept, one price for all, a small one for new offers. Board and bench: drag to place, swap, sell. Rounds and lives: 10 won fights win the run, 5 lost ones end it, one key starts a new one. The first opponent buys at random and has one fighter less than the money would buy, so that a beginner mostly wins (own judgement); later ones: a list of stronger teams. |
| A4 | Growing (merging, tiers) | a pair makes every new offer exciting; better fighters appear every few rounds | over 1,000 scripted runs a pair becomes a triple almost never or almost always | Three equal ones become one of about double strength. Open better tiers by round; let the player pay for them only if money can be saved. Show the odds in the shop. |
| A5 | Fighters that help each other, and places that matter (synergy) | two weak ones side by side beat a strong one | shuffle the places of a winning team 100 times: it wins as often as before | Effects hang on a few events: start, a neighbour is hurt, death, every third hit. Range, speed and area make counters. Bonuses for a shared trait come last. |
| A6 | A fight one can read (clarity) | after a defeat it is clear which fighter failed | show the loser the fight and the damage list and ask what they would change: no answer | Large figures, side colours, life bars, one sign for each effect, few summoned extras. Speed 1, 2 and 4, and a pause. Afterwards a list of damage, healing and damage taken. |
| A7 | Opponents without a live match (stored teams) | a real opponent at any hour, and one may leave and come back | be the only player, or offline: the next round has no fitting opponent | After each round store team, round, wins and version of the rules. Choose the same round first, then similar wins. Ship some hundred made by scripts. Check results on the server, never on a player's machine. Drop old teams when rules change. |
| L1 | Something for the hands (filling resource, or a hero) | a bar fills and pays for a unit; or a hero walks and hits | play one minute: everything can be paid for at every moment; or the hero finishes an old order before a new one | A bar fills at a fixed speed, and one unit is dropped where the pointer is. With a hero: move and a basic attack, no special moves yet. |
| L2 | Troops walk the lane and fight (front) | the troops meet in the middle and balance, and one more tips it | both sides get the same units at the same moments for five minutes: the front leaves the middle third; or one unit more does not move it | Troops attack what threatens a friend first, then the nearest. With a hero they come by themselves in waves at a fixed interval. |
| L3 | Towers, an end and a blind opponent | a tower falls, the match is over, a key starts again | a match without input is not lost; or a hero runs past all troops and fells the tower alone | The other side drops at random what it can pay for (with a hero: the opponent of L5). Towers prefer troops to heroes, unless a hero hits a friend. A tower is hard to hurt while no enemy troops are near. |
| L4 | Something to choose (hand of cards, special moves) | the same unit is good or bad depending on when and where | drop one unit at ten moments and places: the result is always the same | Four units, each with one job from range, speed, area and toughness; the hand shows only some. With a hero: two special moves, and purchases that improve them. |
| L5 | An opponent that reacts (bot) | it defends where the push is, and goes home when hurt | in ten matches it never answers a push; or a bot hero dies to the tower alone or never heals | A list of conditions and actions: little life and an enemy near means retreat. A view shows which condition is active. Make it fun first and clever second. |
| L6 | A last phase | the match speeds up and ends | two equal sides play on beyond twice the wanted length | Late in the match fill the bar faster or send waves closer together. Then a rule names the winner, for example the tower with more life. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Length of a fight | 15 to 25 s; overtime from 30 s, over at about 45 s; in overtime every second 10 percent more damage and 10 percent less healing. First fights with two or three a side: 5 to 10 s (own judgement) | Teamfight Tactics: its gameplay director, a wiki of players, and Riot's patch 13.22 |
| Simplest shop | 10 gold a turn, not kept; fighter 3, new offers 1; 5 places; 10 wins, 5 lives; a new tier on turns 3, 5, 7, 9, 11 | Super Auto Pets, wiki of players |
| Shop with growing income | 3 coins, 1 more each round up to 10; buy 3, sell 1, new offers 1; 7 places | Hearthstone Battlegrounds, wiki of players. In a run of 15 minutes begin with 6 coins (own judgement), because with 3 one can buy only one fighter in each of the first three rounds |
| Odds for tiers 1 to 5 | level 3: 75, 25, 0, 0, 0 percent; level 7: 19, 30, 40, 10, 1 | Teamfight Tactics, wiki of players |
| Merged fighter | 1.8 times the life, 1.5 times the damage | the same |
| Waves of troops | every 30 s, from minute 14 every 25 s, from minute 30 every 20 s; 3 close and 3 ranged, a heavy one in every third | League of Legends, wiki of players. The minutes belong to matches of about half an hour; in a shorter one send a wave every 20 s from the start, closer together only in step L6, and let the first two meet within 15 s (own judgement) |
| Tower | 0.833 shots a second; each hit on a hero adds 50 percent, up to 150; 80 percent less damage taken without enemy troops near | the same |
| Filling bar | one point every 2.8 s, twice as fast in minute 3. Begin with 5 points and prices of 2 to 5, so that the first unit is dropped at once (own judgement) | Clash Royale, not read at the source |

## What players take for granted

- Prices, odds and effects can be read before buying, and fighters can be moved and sold freely before the fight.
- An opponent within seconds, and a loss that leaves something: money, a streak, a new choice.
- Lane: the front is visible at a glance, and a tower warns before it hits.
- Lane: life bars, and a sign for who is being aimed at.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "I cannot follow this" | summoned extras, effects without a picture, figures that jump across the board | limit extras, give each effect a visible way through the air |
| Watches a whole team stand frozen until it is dead | stuns that hit many and repeat | one target or a short time, a pause before the next, a way to place against it |
| Everybody plays the same three fighters | a fighter that is too strong removes all others; a weak one is only skipped | lower the few that stand out first, then raise unused ones a little |
| Leaves after an update made the favourite team useless | changes too large | small steps, one value at a time, thousands of scripted fights before release |
| Complains about lucky hits | random extra damage decides close fights | make it countable: every third hit, as in Awesomenauts |

## Tests

- Repeat: same teams and seed twice, also on a second kind of device if players' machines compute results. The lists of events are identical.
- Length: 10,000 fights between random full teams of equal cost. All end, half of them within 15 to 25 s, none after 45 s.
- Balance: each fighter in 1,000 random teams made only of fighters of its own tier. Teams with it win 45 to 55 percent (own judgement).
- Order of play: 500 runs each by a script that buys at random, one that buys the strongest it can pay for, and one that also merges and places. The won
  fights rise clearly in this order. Lane: one drops at random, one always at the front, one the unit that beats the one coming (own judgement).
- Mirror: a team or a lane side against itself, 10,000 fights with different seeds. Draws left out, left and right win equally often, 48 to 52 percent
  (own judgement).

## Not at the beginning

- Live matches: servers, reconnecting and enough players. A developer of Awesomenauts estimated 19,000 at the same time for good matches of six.
- Three lanes, a forest and five heroes for each side: every hero has to be tested against all others.
- Items, team bonuses, a shared stock and interest on savings: combinations grow faster than anybody can test.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:card-game` for effects as data and a hand of cards,
`gamedev:roguelike` for a run for one player, `gamedev:tower-defense` for what towers aim at, `gamedev:ai-behavior-trees-utility-ai` for the bot.

## Sources

Teamfight Tactics: [length](https://www.pcgamesn.com/teamfight-tactics/set-16-paris-open-interview), [overtime](https://teamfighttactics.leagueoflegends.com/en-sg/news/game-updates/teamfight-tactics-patch-13-22-notes), [clarity and stuns](https://teamfighttactics.leagueoflegends.com/en-us/news/dev/dev-tft-rise-of-the-elements-learnings), [odds and merging](https://wiki.leagueoflegends.com/en-us/TFT:Champion).
Shops: [Super Auto Pets](https://superautopets.wiki.gg/wiki/The_Basics), [Hearthstone Battlegrounds](https://hearthstone.wiki.gg/wiki/Battlegrounds/Recruit). League of Legends: [waves](https://wiki.leagueoflegends.com/en-us/Minion_(League_of_Legends)), [towers](https://wiki.leagueoflegends.com/en-us/Turret). Awesomenauts: [balance and lucky hits](https://joostdevblog.blogspot.com/2020/02/five-important-realisations-about-game.html), [bots](https://sunlightf.blogspot.com/2014/06/the-ai-tools-for-awesomenauts.html), [players needed](https://sunlightf.blogspot.com/2014/11/why-good-matchmaking-requires-enormous.html).
The two lists, their order, how stored teams are chosen, the limits in the tests and the cures without a game's name are this plugin's own judgement.
