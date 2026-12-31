# Horde survival

The player only steers; the weapons fire by themselves. Each second is a choice between a safe spot and the reward lying in the crowd. It stays good
because every short while an upgrade is picked and clears a bigger hole in a bigger crowd.

**Ask once:** Should the hero attack by itself so that the player only walks, or should the player also aim? Without an answer: it attacks by itself,
steered with one stick or four keys.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Endless field, one long run | few or no walls, one run of 15 to 30 minutes, upgrades picked in the middle of the fight | Vampire Survivors, Halls of Torment, Magic Survival |
| Small closed arena | waves of 20 to 90 seconds with a shop between them, far fewer enemies at once | Brotato |
| The player aims | second stick or mouse; reloading and accuracy count; fewer and tougher enemies | 20 Minutes Till Dawn |

## The first version

- **Has:** an open field, a hero who walks, one weapon, one type of enemy, gems, three cards out of six upgrades (more shots, faster, wider, more damage,
  quicker feet, longer reach for gems), a clock with 5 minutes as the goal, death, a result, restart with one press.
- **Small arena instead:** a closed floor and six waves of 20 to 45 seconds, the six upgrades as goods in a shop between them, the last wave as the goal.
  The gems of the first wave buy at least one upgrade.
- **Leaves out:** upgrades that stay between runs, more heroes and maps, merged weapons, bosses, enemies that shoot, story.
- **Is good when:** a tester steps into danger for a gem unasked, dies when standing still, and clears a visibly bigger hole after five upgrades than
  after one. If not, more content will not help.
- **The whole small game:** a run of ten minutes with hundreds of enemies on the screen, six weapons and six other upgrades of which some pairs become
  something new, five kinds of enemy, a boss at half time and at the end, and a few upgrades that last between runs, the cheapest of which can be paid for after the first lost run. Nearly
  every minute brings a new kind, a chest or a boss, and a line at the top of the screen shows how far off the next boss and the end are. The minutes
  of Vampire Survivors below belong to a run of 30: take the rows for ten.

## Order of building

It can be played after step 3, and judged as this genre after step 4. **Small arena:** new enemies are marked on the visible floor first (step 2),
gems are money and the cards are goods in a shop between waves (step 4). **The player aims:** in step 3 the player points and keeps the fire button down.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | The hero walks, the camera follows, the ground has a pattern | he goes at the press and stands at the release | after 2 seconds of walking the picture looks the same, or he slides on after the release | Speed straight from the input, no inertia, diagonals no faster. Tiles or grass on the floor: an endless field has no other landmark. |
| 2 | Enemies come from outside the picture, and touching hurts (off-screen spawn, chase) | pressure from all sides; a mistake costs life | an enemy appears in view without a mark half a second before, touching costs nothing, or a restart takes over 2 seconds | In the first 30 s one enemy comes every 1.5 s, after that keep 15 alive for now: with 15 at once, a hero who stands still is dead within 10 s (own judgement, calculated). They start on a ring just outside the view and walk straight at the hero. Those left far behind go, new ones come near him. Touch hurts at a fixed rate for each enemy, up to a limit. Life bar, clock, death, restart. |
| 3 | A weapon that fires by itself at the nearest enemy (auto-attack), and a hit that shows | kills happen while I think about walking | next to enemies, hands off (aiming kind: fire button down), nothing is attacked for 3 seconds, or a hit enemy gives no sign | One timer for each weapon. Shots that stay or pass through hit the same enemy again only after a wait (hit delay). Each such wait begins a new attack on that enemy, so the rule of `hit-feel:hit-event-contract` (one attack, one target, one hit) still holds. A hit enemy flashes, is pushed back a little and makes a sound; limit how many sound at once. |
| 4 | Gems, a bar that fills with experience, three cards when it is full (level-up) | a reason to walk into danger, and a choice every short while | one run only evades, one fetches gems: at minute 3 both have the same level or money | Gems drop where the enemy died and fly to the hero inside a small reach. Everything stands still while cards are open. Each card shows the value before and after. Offer only what can still be taken; when nothing is left, healing or money. |
| 5 | A table by the minute with a least number alive (quota spawner) | calm and flood take turns; killing faster brings more enemies, never an empty field | a graph of the number of living enemies, second by second, only climbs, or lies at zero for over 3 seconds inside a wave | One row for each minute or wave: types, least number, time between checks. Below the number, fill up to it. Above it, still add one of each type, so that standing still fills the field. One hard cap over everything. |
| 6 | Enemies push each other apart, and the crowd stays cheap (separation, grid) | a crowd with gaps to slip through, and no stutter | after 30 seconds of circling, 100 enemies share the space of 5; or, at the cap plus 200 shots, over one frame in 20 takes longer than 16.6 ms | Push away from the nearest few, with a limit for each frame. Not one object for each enemy: plain lists of place, speed and health, sorted into a grid each frame. Everybody asks only neighbouring cells. Draw each type in one call. |
| 7 | Weapons that differ in shape and not in numbers | each run is walked differently | with the damage numbers hidden, a watcher counts fewer than four ways of hitting among all weapons | Four to six in all, not forty: a ring round the hero, a line where he walks, a seeking shot, one thrown up that falls. About eight small levels each; in a run of ten minutes five, the fifth as strong as level 8 in the numbers below (own judgement). Every level changes something one can see. |
| 8 | Peaks and an end (boss, chest, merged weapon) | something to look forward to | after five minutes of play a tester can name neither what comes next nor when the run ends | A strong single enemy with a chest every 1 to 3 minutes. The big merge only late (in Vampire Survivors mostly from minute 10 on, in a run of ten minutes from about minute 4, own judgement), under a condition that can be read in the game. The run ends at a set time, or when the last boss, who comes at that time, is beaten. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Speed and strength of the first enemy | 60 to 80 percent of the hero's speed; dies in 1 hit during the first minute, afterwards in 1 to 2; if it takes 2 hits from the start, the first level comes only after 15 s | own judgement; no walking speed of a known game was found: choose the hero's by feel, then the enemy's |
| What a touch costs | one enemy that stays on the hero: a tenth of the full life a second; however many touch, at least 2 s from full life to death | own judgement |
| Time between level-ups | the first within 15 s, then one every 15 to 30 s for 5 minutes | own judgement |
| Experience for the next level | 5, then 10 more each time up to level 20, 13 more up to 40, then 16 more; levels 20 and 40 cost far more than that, which a run of ten minutes leaves out: 80 in all to level 5, 405 to level 10 | Vampire Survivors, wiki of players; sums are ours, leaving that out is own judgement |
| Strength over a run of ten minutes | the first enemy has 8 health; the health of all but the bosses grows to x1.7 at minute 2, x4.6 at 5, x14 at 10; the boss at half time has 5,500, the last 42,000 or more; from level 8 on each level needs 3.4 x (level - 7)² more experience than above | a trial game of 2026-12-31 that two blind players preferred by a little; its first boss took 41 s, its last only 23 |
| Least number alive | minute 0: 15, looked at every 1 s; minute 1: 30; 2: 50 every 0.5 s; 5: 10; 8: 100; 11: 300 every 0.1 s; 12: 20 | first map of Vampire Survivors, wiki of players |
| The same for a run of ten minutes | looked at every 1 s, from minute 2 on every 0.5 s; minutes 0 to 4: 15 (the first 30 s as in step 2), 30, 50, 80, 120; minute 5: a boss and 20; minutes 6 to 9: 150, 200, 250, 300; at 10:00 the last boss | own judgement |
| Cap | endless field: at 300 alive only bosses and events may add, up to 500. Small arena: 100 | Vampire Survivors, wiki of players; Brotato, wiki of players, not read at the source |
| Gems on the floor | at most 400; what comes after goes into one big gem | Vampire Survivors, wiki of players |
| First weapons | a shot: 10 damage every 1.2 s; at level 8: 30 every 1.0 s, 4 shots. A ring round the hero: 5 damage, the same enemy again after 1.3 s; at level 8: 15, 1.0 s, twice the area | Magic Wand and Garlic in Vampire Survivors, wiki of players |
| Length | endless field: a new row every 60 s, the end at 30:00. Arena: 20 waves, 20 s, 5 s longer each time up to 60 s, the last one 90 s with a boss | Vampire Survivors; Brotato; wikis of players |

## What players take for granted

- A clock that is always visible; pause shows the weapons held and what they merge into; at the end a list: damage of each weapon, level, kills.
- One item that pulls in all gems at once, and damage numbers that can be turned off.
- The part of the hero that can be hit is smaller than his picture.
- Something new is unlocked after nearly every run, once the single run is fun.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "It stutters after minute 8" | each enemy is a full object, or everybody is compared with everybody | step 6. If lists in a script language are still slow, measure and move only the hottest loops to compiled code, as the team of Halls of Torment did |
| "The ring kills a boss in a second" | it deals damage in every frame | the hit delay of step 3: keep the time of the last hit for each pair of weapon and enemy |
| Stands in a corner and wins | all enemies only walk and touch, and nothing forces a move | a group that crosses the screen or closes a ring, now and then an enemy that shoots, gems that must be fetched |
| "I cannot see what hurts me" | ground, enemies, gems and own shots are equally bright | dull ground, middling enemies, the brightest only for what hurts; own effects half transparent |
| "I do not get stronger" | a careful beginner leaves the gems lying and is still on level 3 after four minutes | after 45 s without a new level say so, and drop one item that draws all gems. Do not let all of them come by themselves, or walking has no use |
| "These cards are useless" late in the run | the pool still holds what is full | the filter of step 4, and a button to draw again or skip |

## Tests

- By script: a hero who stands still with only the first weapon is dead before minute 3 and not before 30 s; one who walks in circles and fetches nothing lives longer; one who also
  fetches gems and takes any card lives longest.
- By script, 100 fast runs with different random numbers and a hero who fetches gems: the level rises every minute, the living never pass the cap.
- Experience dropped equals collected plus lying on the floor, also after the limit for gems is reached.
- Cards that open in the moment of a hit: health, clocks and shots stand still. Two level-ups in one frame give two choices.
- A picture with all weapons merged: hero, danger marks and enemy shots are found at once, because the hero is drawn above the effects.
- Ask a player after minute 3 why they walked there: the answer names a gem, a gap or a boss.

## Not at the beginning

- Enemies as 3D models with moving bones: hundreds need special techniques. Begin with flat pictures, or stiff models that move as a whole.
- Playing together online: hundreds of enemies have to agree on every machine.
- Upgrades that stay between runs, before the single run is fun: they hide whether one run is fun, and double the balancing.
- Walls: the crowd then needs path finding, and some get stuck.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `perf-budget:draw-calls-and-instancing` for drawing the crowd,
`gamedev:game-ai` for pushing apart on a grid, and for walls later, `hit-feel:impact-layers` for the flash, push and sound of a hit,
`gamedev:game-ui-ux` for cards, bars and the shop, `gamedev:roguelike` for what stays between runs.

## Sources

Vampire Survivors, by players and not by its maker: [enemies and the cap](https://vampire.survivors.wiki/w/Enemies), [the first map by the minute](https://vampire.survivors.wiki/w/Mad_Forest),
[levels](https://vampire.survivors.wiki/w/Level_up), [gems](https://vampire.survivors.wiki/w/Experience_Gem), [Magic Wand](https://vampire.survivors.wiki/w/Magic_Wand), [Garlic](https://vampire.survivors.wiki/w/Garlic),
[chests and merges](https://vampire.survivors.wiki/w/Treasure_Chest). [Waves of Brotato](https://brotato.wiki.spellsandguns.com/Waves), wiki of players. [Halls of Torment, interview](https://fullcleared.com/?p=16901) on slow
scripts. [Lists against objects](https://forum.godotengine.org/t/thousands-of-2d-enemies-in-plain-gdscript-flat-arrays-a-counting-sort-grid-and-multimesh/146378): 4,000 enemies took 12.5 against 91.3 ms a frame without
drawing, measured in one engine by a developer who advertises the faster way. [Enemies in one blob](https://avskum.itch.io/knightmare/devlog/845920/solving-enemy-blob-performance-issues-distance-based-optimizations), a
developer's diary. This plugin's own judgement: the order, the first version, touch damage and restart, the "Missing when" column, the thresholds in the tests, and 20 Minutes Till Dawn as a kind (no page read).
