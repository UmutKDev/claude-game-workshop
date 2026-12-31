# Racing and driving

The player takes the same corner a little faster each time. It stays good because every corner answers at once: time gained, a slide held, a boost earned.

**Ask once:** a toy kart that anybody can throw round a corner, or a real car that punishes mistakes? Without an answer: the toy, with the numbers of the car in the table and not those of the kart. Whoever says "race" expects rivals one can touch and
overtake; alone against the clock is for whoever wants to drive alone.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Time attack | No rivals: a clock, medals, a see-through copy of the best run. The cheapest kind that is a complete game | Trackmania, Absolute Drift, art of rally |
| Arcade circuit | Much grip, little braking, speed stays in a narrow band. A slide is a state that the game switches on | Daytona USA, Ridge Racer, OutRun |
| Kart racing | Slides charge a boost, items keep the field together, several people play on one screen | Mario Kart, SuperTuxKart, Crash Team Racing |
| Simulation | Tyres are computed from slip, weight moves between the wheels. Most of the time goes into measuring and tuning | Assetto Corsa Competizione, iRacing, DiRT Rally |
| Open road | No laps: a destination or none, traffic, land loaded in pieces. It has to be pleasant at cruising speed | Forza Horizon, Slow Roads, Euro Truck Simulator |
| Crash and combat | Hitting others pays, so cars take damage, are back within seconds after a wreck, and roads are wide | Burnout 3, Wreckfest, Twisted Metal |

## The first version

- **Has:** a box as the car, a camera behind it, one closed track of 40 to 60 seconds with walls or slow ground beside it, a lap clock with the
  best time, one key that restarts and one that puts a stuck car back on the road.
- **Leaves out, for now:** rivals, items, damage, a choice of cars, upgrades, gears, tyre wear, a second track, weather, online play.
- **Is good when:** a tester who has finished a lap starts the next one unasked, and the fifth lap is faster than the first.
- **The whole small game:** three laps, about three minutes, against five rivals one can touch, starting behind them; a track with a hill, corners
  that need the brake or a slide, and something to see; the sound of engine, tyres and wind; a table at the end and a best time. A win opens the next race, three in all,
  with rivals who drive better, another light and, better still, another road. A clean drive without a slide can win the first race; the later ones need the slide. Alone against the clock:
  five tracks with medals and ghosts.

## Order of building

It can be played after step 3. Time attack is complete with 1 to 6 and 10. Arcade and kart games take all ten, crash games do 9 before 8. A simulation
tunes its tyres in step 4 and can leave out 8 and 9. Open road: step 3 is a start and a destination, 6 to 8 fall away. Trucks, hovercraft
and pure grip racers skip 4.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | One car on an empty plane (vehicle model) | It answers the first touch and is neither a sliding crate nor a train on rails | In a figure of eight it tips over; parked it shivers or creeps; full steering comes later than the number set for it | Choose one and stay: a ball or box that carries a drawn car (karts); one ray per wheel as spring and damper (arcade, bumps); tyre forces from slip (simulation only). Low centre of mass, wider turning circle at speed, fixed time step |
| 2 | A rough course and a low camera (blockout, chase camera) | Fast looks fast, and the car never hides the next corner | With the speedometer covered a tester cannot tell a recording at full speed from one at half speed | A straight, a wide, a medium and a tight corner of known radius, a marker every 10 m. Camera close behind, aimed ahead of the car, farther back with speed or the view a little wider. In a slide it stays behind the direction of travel |
| 3 | Laps, edges, restart (checkpoints) | A lap counts once, cutting across the grass does not pay, one key starts again | Backwards over the line and forwards again adds a lap; a wall at 30 degrees, or the wheel held into it for two seconds, stops the car (damage off); a restart shows a loading screen | Numbered gates across the road: only the next one counts, a lap needs all. Cars slide along walls: the loss is taken once for a contact and not in each step, and the nose is turned along the wall. Ground beside the road is slow. Back to the last gate by key and after a fall. A wrong-way sign |
| 4 | The tail slides and comes back (grip, drift) | A corner taken too fast becomes a slide that can be held | Enter a corner 20 percent too fast ten times: there is only perfect grip or a full spin. Or, except in a simulation, the same driver is as fast without the slide, or a good slide leaves the corner much slower than it entered | Grip is the share of sideways speed removed per second. A slide is less grip and more steering. Karts and arcade cars: a state with a start, a side, an end and a clock that fits the time spent in the corners of this track. It has to pay: it keeps nearly all the speed, and at its end the time on the clock buys a boost that goes well above the usual top speed instead of only giving back what was lost. Simulation: sideways force rises with the slip angle, peaks, then falls |
| 5 | The real track (circuit layout) | Each corner can be read before it arrives | On their second lap new drivers hit a wall in more than half of the corners (not for a simulation), or steering is never released for a whole lap, or the gas key alone gets round | One centre line with a width at each point; road, walls and the rivals' line come from it. Choose corner radii together with top speed: a corner wider than the turning circle at full speed is no corner. An easier one before a hard one, arcade corners tilted inward, short straights and landmarks between them |
| 6 | A time to beat (medals, ghost) | It is clear how far the next medal is and where time was lost | After a run the tester cannot say where time was lost | Store place and turn of the best lap about ten times a second and play it back smoothly. Medals are fixed ratios of your own best time, then corrected by hand |
| 7 | Rivals (AI drivers) | They brake for corners and can be overtaken | Twenty laps without a player: one is stuck or drives the wrong way; push one off its line, and the order still never changes | Each steers to a point ahead on the centre line, further ahead at speed, with a sideways offset of its own. A target speed for each stretch from how tight it bends. Same car and inputs as the player. Avoiding others comes last. A touch pushes both apart and costs a tenth of the speed at most (own judgement) |
| 8 | A close race (balancing) | There is nearly always somebody to chase or hold off | An average driver on normal difficulty has no rival within 50 m for more than half of the race, or for more than half of the time in which he leads. Or a clean driver who slides does not finish sooner than a clean one who does not, or that one not sooner than a sloppy one. Or all cars arrive within 3 s whatever one does | Groups of rivals get a wished distance to the player that changes over the race. How well they drive (braking point, mistakes) follows how far they are from that wish; beyond a limit (Pure: 150 m) the help grows no more. Never a higher top speed than the player's |
| 9 | What makes the kind | There is a reason to play beside driving well | Three testers play with and without it, and none prefers it with | Karts: three items (a shot ahead, speed, a trap behind); which one a driver gets is chance that depends on his place in the race. Open road: cars that follow a lane and stop, made ahead, removed behind. Arcade: slipstream, or boost earned by risk. Crash: damage, a quick return |
| 10 | Voice of the car, surfaces | The player hears a slide or the grass before seeing it | With eyes closed a tester cannot tell full throttle, slide, grass and wall apart | Engine pitch follows engine speed, or road speed for toys; tyre sound follows the real sideways slide; wind above half speed. One table gives each surface its grip, drag, sound and dust |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Physics steps | 120 per second | SuperTuxKart, read in its files |
| Top speed of a car | 55 m/s (200 km/h), 77 with a boost, 100 km/h after 1.4 s; a track of 3 km, tightest corner 18 m, lap 55 to 60 s | a trial game of 2026-12-31 that two blind players preferred to one with 28 m/s, which both called slow |
| Slide of a car at 55 m/s | keeps 97 percent of the top speed; held for 0.5, 1.1 and 1.9 s it gives 0.8, 1.4 and 2.2 s of boost, which gains 60 m/s in each second up to 77 m/s | the same trial game; both players found its boost the faster one |
| Kind to a beginner | a wall takes 14 percent of the speed, once; grass lets one go on at 32 m/s; with no steering key pressed the car turns gently along the road, too little for a tight corner | the same; one that was stricter left a clumsy driver alone at the back |
| Help for the rivals | how well they drive changes by at most 13 percent with the gap, and not at all at the end | another trial game, in which the place followed the driving |
| Top speed of a kart | 25 m/s (90 km/h), only with small tracks and a low, near camera. Difficulty takes 0.6 (easy), 0.8, 0.92 or 1.0 (hardest) of it, for the player too | SuperTuxKart, base kart, read in its files |
| Camera behind a kart | 2.0 m back up to a third of the top speed, 3.8 m at the top, 0.85 to 1.25 m high; the angle of the lens stays | SuperTuxKart, read in its code |
| Turning circle, radius | kart: 2 m standing, 7.5 m at 10 m/s, 15 m at 25 m/s, 30 m at 45 m/s (over 25 only with a boost). Car: 19 m at 28 m/s, 71 m at 55 m/s, in a slide at that speed 30 to 56 m | kart: the same, its medium and heavy karts turn 15 and 30 percent wider; car: worked out from the rule of the trial game with 55 m/s |
| Keys, from straight to full steering | about 0.09 s to half, another 0.14 s to full (0.23 s in all), 0.1 s back | SuperTuxKart, worked out from its rule |
| Slide of a kart that pays a boost | 1.0 s of slide gives +4.5 m/s for 3 s; 3.0 s gives +6.5 m/s for 4 s. With three stages the boosts themselves last about 0.6, 1.7 and 2.6 s | SuperTuxKart; the three lengths from Mario Kart 8 Deluxe, a wiki of players after a Nintendo tutorial. How long one must slide for each was not found |
| Spring and damper of a wheel | 35,000 N/m and 4,500 N s/m for a car of 1,500 kg; scale both with the mass. Rapier, cannon-es, Bullet and Godot (4.8) multiply by the mass themselves: there enter about 23 and 3, whatever the car weighs | defaults published by the maker of Unity; the second pair is the first divided by 1,500 kg |
| Track | 14 m wide for six cars that touch (own judgement); for one line a lane 1.6 cars wide, shoulder 0.5 to 0.75 cars; a lap of 40 to 70 s, a side path less than 1 s faster or slower | widths: a designer's analysis of Maximum Tune, Initial D, Daytona USA and Gran Turismo; laps: SuperTuxKart's guide for track makers |
| Wished distance of rivals | in a race of three minutes: the first from 95 m ahead to 14 ahead, the last from 10 ahead to 45 behind, the others between them, over 80 percent of the race. Then help fades to zero. Pure's are too wide for so short a race: front group 500 m ahead to 0, middle 250 ahead to 250 behind, back 0 to 500 behind | the trial game with the help of 13 percent; Pure, published by its developer |
| Medals | gold 106, silver 120, bronze 150 percent of the time driven by the maker of the track | Trackmania's editor, a wiki of players |

## What players take for granted

- A countdown; in arcade and kart games a small reward for a well-timed start.
- Steering and throttle by degrees on a controller, and keys that do not jump to full lock.
- Speed, position, lap and time always on the screen; more than one camera distance, for a simulation a view from the bonnet.
- Karts: two people on one screen. Simulation: driving aids that switch off one by one, and support for a steering wheel.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "It tips over in every corner" | centre of mass too high | lower it to the height of the wheel centres, press the car down more with speed |
| Bumps throw the car into the air | springs too stiff for the mass, or the mass was left at 1 | a real mass, the springs from the table above, then more damping until one bounce is left |
| The parked car trembles | slip is a division by speed, so near zero small noise becomes a large force | below 1 to 3 m/s (own judgement) blend to a plain rule that removes sideways speed |
| The parked car creeps down a slope, or ignores the reverse key | a car on springs that is never allowed to sleep slides on; one that sleeps does not hear the wheels (seen in Rapier) | with all wheels on the ground, no key held and below walking pace: speed to zero and let it sleep. In the step in which a key is pressed: speed to zero again, then wake it, or it hops |
| "On my computer it drives differently" | force or grip is applied for each drawn frame | all driving in the fixed step, grip as a loss per second, smoothing only in the picture |
| Everybody hits the wall in the same corner | the straight before it is too fast, or a rise hides it | an easier bend in front, a wider exit. Then a road that differs clearly from the ground beside it and an inner edge with nothing on it; signs on the outside come last |

## Tests

- Play one recorded list of inputs at 30 and at 144 drawn frames per second: lap times differ by less than 0.01 s. Record each input with the number of the
  fixed step; recorded by the second, the same list moved a crate half a metre differently and gave a false alarm.
- Hold full steering at 40, 70 and 100 percent of the top speed, without a slide: the radius grows with speed and is within 10 percent of the table in
  the project.
- Drive the gates in order, backwards, with one left out, and stand still across the line: only the first gives a lap.
- Let the rivals drive 20 laps alone, computed faster than real time: no car is stuck for more than 5 s.
- A script that never brakes and steers 150 ms late: more than four fifths of the time on the road, and never turned the wrong way.
- In pictures of a whole lap, no sign and no rival hides the car.

## Not at the beginning

- Tyres and gears of a simulation: each repair changes three other things. Move up from the toy only if the feel demands it.
- Online races: cars touch at speed, and two computers never agree on where. Ghosts and a split screen come first.
- A large open world: roads, traffic, loading and enough to do. Begin with one road of a few kilometres.
- Many cars, and real brands or circuits: each car needs its own tuning, and names need licences.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `render-pipeline:follow-camera-readability` when corners are read late, `render-pipeline:camera-faults` when a rival or a sign
covers the picture,
`render-pipeline:atmosphere-depth` when speed cannot be felt, `gamedev:physics-tuning` for the fixed step and cars that pass through walls,
`gamedev:camera-systems` for a split screen, `gamedev:input-systems` for sticks, `render-pipeline:particles-and-water` for tyre smoke and mud.

## Sources

SuperTuxKart: [karts](https://raw.githubusercontent.com/supertuxkart/stk-code/master/data/kart_characteristics.xml), [steps](https://raw.githubusercontent.com/supertuxkart/stk-code/master/data/stk_config.xml),
[laps](https://supertuxkart.net/Making_Tracks:_Gameplay_Fundamentals). [Pure](https://gamedeveloper.com/design/the-pure-advantage-advanced-racing-game-ai) on close races, [widths and corners](https://gamedeveloper.com/design/a-rational-approach-to-racing-game-track-design),
[slides in Mario Kart](https://www.mariowiki.com/Mini_Turbo), [medals](https://www.trackmania.wiki/wiki/Medals), [springs](https://docs.unity.com/en-us/engine/current/manual/physics-section/physics-overview/collision-section/collider-shapes/wheel-colliders/suspension).
The order, "Missing when", the tests, all numbers without a named game or trial and the advice on open roads are this plugin's own judgement.
