# Sports with a ball

The player reads where a free ball will be in a second and gets there first. The ball obeys the same rules for all and never does the same thing twice.

**Ask once:** do you stay in one athlete for the whole match, or steer the whole team and jump to whoever is near the ball? Without an answer: one athlete,
one against one, a goal each, walls round the field, so no throw-ins and no partners to program. With tennis there is nothing to ask.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Toy sport | Players and ball are plain bodies that collide. Walls, hardly any rules. The best start for one person | Rocket League, HaxBall |
| Goal sport such as football (soccer), one athlete each | Passing and free space are the game, so it needs other people or good automatic partners | Rematch |
| Goal sport, whole team | The player steers whoever has the ball and switches. Needs positions, partners and help with passing | EA Sports FC, eFootball, Sensible Soccer |
| Basketball | A shot has an arc and a moment of release; guarding and the rebound take the place of the keeper | NBA 2K, NBA Jam |
| Net sport | The ball is hit in turns: no team and no crowd, everything is timing and placement | Mario Tennis, the tennis of Wii Sports |

## The first version

- **Has:** a field with walls and two goals (net sport: a court and a net), a ball that rolls, bounces and slows down, a soft and a hard kick, one player on
  each side, score, a new start after each point, a match of two or three minutes with a winner.
- **Leaves out:** throw-ins, offside, fouls, substitutes, real teams, eleven against eleven, tackling animation, online play, commentary, seasons.
  Also no bar of strength that sprinting empties: it would ration the running while it is still new.
- **Is good when:** two people with boxes for players ask for a rematch by themselves. If not, better pictures will not help.
- **The whole small game:** a small cup whose three opponents stand on the start screen. Each plays differently and a little better, a win opens the next,
  and the third win brings the cup and a second field that changes the game. A lost match is played again; the cup is not lost. Running and plain kicks
  beat the first opponent, the last one asks for more: stealing, placed shots or passes. Also single matches in three strengths or against a second
  person, and a goal that is celebrated by crowd, sound and a slow repeat.

## Order of building

With a second person on the same computer it can be played after step 3, alone after step 5. Goal sports take all ten. Basketball has no keeper in 9. A toy
sport takes 1, 2, 3, 5, 6 and the difficulty of 9. A net sport takes the same, and its serve and swing are step 2.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | The ball alone (ball physics) | It has weight: hard kicks slow down quickly, soft ones roll out | Kick at three strengths and draw the paths: all three lose the same speed per second in the air, or a bounce is as high as the one before | Fixed steps: gravity, drag with the square of speed (toy: a small share of speed), one bounce factor for ground, one for posts, friction only on the ground, a sideways force from spin. The routine can run ahead unseen, for opponents and keepers |
| 2 | One athlete, one shot (charge shot) | Holding longer kicks harder, and the ball goes where the stick points | After some practice you name a corner of the goal, or the basket, and hit it in fewer than half of ten tries from close by | Strength from holding, direction from the stick, the ball leaves on the frame of contact, a press slightly too early still counts. Basketball: an arc and a sign for good release. Net: timing and stick choose place and spin. Toy: collision only |
| 3 | Point, score, clock, again (match loop) | A point is celebrated for a moment, and play goes on without a menu | Ten fast shots, one on the post and one just beside it: a goal is missed, counted twice or given wrongly | The whole ball has passed the line between the posts, tested along the path between two steps. One place owns the score. Then control off, ball and players back, go. Net: a point ends when the ball is out or not returned |
| 4 | Whose ball it is (possession, stealing) | Keeping the ball is a skill, and losing it has a cause one can see | A rival who tackles the carrier never wins the ball, or it is lost with nobody near | Pushed: the player taps it ahead, and a rival can step in between two taps. Held: it follows hand or foot until a tackle or steal takes it. The carrier is slower. Basketball: a guard stays between carrier and basket |
| 5 | Somebody against the player (opponent) | There is a race for every loose ball | Walk straight at the goal from the middle: nobody comes between. Net: easy balls are not returned | Run to the point where the ball will be on arrival, stay between the ball and the goal it defends, shoot when lined up. A hard shot shows itself about half a second before it comes, by a leg or racket drawn back or by a mark (own judgement). Net: return it to a free place, then go back to the middle |
| 6 | Ball and options in sight (camera, markers) | Nobody asks where the ball is | Pause at 20 random moments: in one of them the picture does not tell where the ball, the steered player or the goal is | From above or the side: follow a point between ball and player, wider for long balls. Behind one player: a key that turns to the ball. A shadow under a high ball, a mark on the steered player, an arrow for a ball off screen |
| 7 | Passing and switching (pass assist) | The pass reaches the person the player meant | Name the receiver before each of 20 passes: fewer than 16 arrive there; or control jumps away during a tackle | Look at partners within 30 to 45 degrees of the stick's direction, angle before distance; aim where the partner will be; mark the chosen one first. Whole team: switch by button and to the receiver, never during a tackle |
| 8 | Partners keep their places (formation) | Somebody is always free, and nobody runs in a swarm | Goal sport, a minute of open play: more than a third of a team is nearer to the ball than one fifth of the pitch length | Each has a home place that moves with the ball. The team picks one who goes for the ball and one who offers a pass; they change only when another is clearly earlier. Basketball: one guard for each rival, one for the rebound |
| 9 | Keeper and difficulty (reaction delay) | Good shots go in, poor ones do not | A script fires 100 shots from three distances: the share saved does not fall with better placement and shorter distance. No keeper: easy and hard level win equally often | The keeper stands between ball and middle of the goal and comes out to narrow the angle. Automatic players see the match as it was a moment ago. Difficulty changes that delay, the error of a kick and the speed, never hidden luck or secret help for the side that is behind |
| 10 | Real rules, one at a time | A rule ends something that annoyed people | Testers name the same annoyance in three matches, and no rule answers it | Each rule is a state of the match with a start, positions, an end, a sign on the screen and behaviour for all automatic players. A rule that answers no complaint stays out |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Football in the air | gravity 9.81 m/s2, drag 0.015 times speed squared, a bounce keeps 0.62 of the upward speed less 0.06 m/s, radius 0.11 m, 100 steps per second | Google Research Football, code read |
| Football on grass | loses 0.04 times speed squared plus 1.6 m/s per second, only while it touches | the same |
| Running | 3.5 m/s with the ball, 5 without, 8 sprinting | the same; the unit follows from its pitch |
| Pitch | 110 x 72 m, goal 7.4 x 2.5 m. For a small team: a sprint from end to end takes 4 to 6 s | the same; the small pitch is own judgement |
| Shape of a team | length 40 percent of the pitch in attack and 34 in defence, width 86 and 76 | worked out from the same code |
| How late automatic players see | 40 to 80 ms, up to 100 more on the easiest level; for beginners 150 to 300 ms, in the small cup 300, 200, then 100 | the same; the values for beginners and for the cup are own judgement |
| Arena of a toy sport | 81.9 x 102.4 m, 20.4 m high, goal 17.9 x 6.4 m, radius of the ball 0.91 m | Rocket League, measured by players |
| Toy ball and car | gravity 6.5 m/s2, bounce 0.6, 3 percent of speed lost per second in the air; ball up to 60 m/s, car 23; 120 steps per second | Rocket League, measured and rebuilt by players |
| Moment of a perfect release | 80 to 120 ms at first. The real one is about 15 to 20 ms | own judgement; NBA 2K, measured by a lab of players |
| Match | 2 to 3 min, play goes on within 2 s after a goal; the first shot at a goal within 15 s, and against the first opponent of the cup a goal within the first minute | own judgement |

## What players take for granted

- Different sounds for kick, post, net and whistle.
- Two people on one screen, and a practice mode with only the ball.
- Automatic partners that never take the ball away from the player.
- Football: help with passing that can be turned down, and a replay of goals.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "The ball is a balloon", or a stone | the same loss at every speed, or drag and bounce set by eye one after the other | step 1; lay the drawn path over a video of the real sport |
| It flies through the post or a player | it moves further in one step than it is wide: 60 m/s at 60 steps is a metre | more steps, a test along the whole path, continuous collision for the ball only |
| The opponent shoots all the time or never | the check for a good shot is too loose or too strict | draw it on the screen: distance, free angle, blocked line; aim at 5 to 10 shots in a match (own judgement) |
| The ball sticks to feet or jumps into the keeper's hands | a hidden pull that made control easier has grown too strong | make it smaller; every touch is shown by a foot or a hand |
| Nobody passes, one runs through everybody | the carrier is as fast as the others and cannot be robbed | slower with the ball, a wide reach for tackles from the front, passes that beat a runner |

## Tests

- A script kicks at 5, 15 and 30 m/s and prints distance, time and height of the first three bounces: the table stays the same after changes elsewhere.
- 1,000 random fast shots round the goal frame, against an exact calculation: no difference in goals.
- 100 matches with a winner between two equal automatic sides, at high speed: each side wins 40 to 60.
- The first opponent of the cup, 50 matches for each script: one that kicks without looking where the goal is wins least, one that runs to the
  ball and kicks at the goal wins more than half, one that also places its shots, steals or passes wins most.
- Team sport: a tester only dribbles against automatic players and does not win. If that wins, passing has no value.

## Not at the beginning

- Eleven against eleven: twenty automatic players with roles. Three on each side show the same game.
- Real clubs, players and competitions: licences.
- Tackles and foot placement from recorded motion: the ball follows physics and the legs a recording, and joining them is a job of its own.
- Online matches with one fast ball: the hardest thing for two computers to agree on (`online-with-others.md`).

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:physics-tuning` for steps and a ball that passes through things,
`gamedev:game-ai` for partners and opponents, `gamedev:camera-systems` for following and a split screen, `gamedev:input-systems` for a press that comes too early,
`gamedev:game-feel` when a kick feels flat.

## Sources

Google Research Football: [ball](https://raw.githubusercontent.com/google-research/football/master/third_party/gfootball_engine/src/onthepitch/ball.cpp),
[speeds and pitch](https://raw.githubusercontent.com/google-research/football/master/third_party/gfootball_engine/src/gamedefines.hpp), [team shape](https://raw.githubusercontent.com/google-research/football/master/third_party/gfootball_engine/src/onthepitch/teamAIcontroller.cpp),
[delay](https://raw.githubusercontent.com/google-research/football/master/third_party/gfootball_engine/src/onthepitch/player/controller/playercontroller.cpp). Rocket League: [values](https://rlgym.org/Cheatsheets/game_values), [ball](https://docs.rs/crate/rl_ball_sym/latest/source/src/simulation/game.rs).
[Air drag in FIFA](https://www.scientificamerican.com/article/fifa-physics-how-a-video-game-figured-out-air-resistance/), [ball control in Rematch](https://www.playrematch.com/post/dev-blog-core-gameplay), [release in NBA 2K](https://www.nba2klab.com/green-windows), [positions and shots](https://cwa.mdx.ac.uk/cmt3325/lect8Approx/soccerAI.html). The order, "Missing when", the tests and all numbers without a named game are this plugin's own judgement.
