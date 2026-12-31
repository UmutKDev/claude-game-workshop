# Third-person adventure and souls-like

The player reads what the enemy is about to do, answers with the right move at the right moment and uses the short opening that follows. It stays
good because every loss shows a mistake that can be put right on the next try.

**Ask once:** should a new player lose a few times before winning, or should most people win the first time and enjoy the journey? The first leads to the
upper three kinds, the second to the two adventures. Without an answer: one fair duel that most people lose two or three times, with a retry at the door.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Souls-like | Every action costs stamina and cannot be broken off. Death costs something. Resting heals and brings the enemies back. | Dark Souls, Elden Ring, Lies of P |
| Boss rush | Only bosses, almost no world. The cheapest kind to finish, a good first project (own judgement). | Furi, Shadow of the Colossus (with travel between bosses) |
| Timed-block duel (parry) | Standing close and blocking at the right moment beats rolling away. The enemy has a balance bar to break. | Sekiro, Jedi: Fallen Order on high difficulty |
| Story adventure (cinematic) | Several enemies at once, a close camera, story and puzzles between fights, many checkpoints, little or no stamina. | God of War (2018), Ghost of Tsushima |
| Tool adventure (Zelda-like) | Simple fights. The interest is in places, tools and puzzles. Lock-on mostly makes aiming easy. | Ocarina of Time, Tunic |

## The first version

- **Has:** a flat arena with a door, the start in front of it; a camera that can lock on; one attack and one dodge, both paid from a stamina bar; one enemy
  with three attacks; a healing drink with 3 uses; win, death, retry. Adventures: a weak enemy, no stamina, no drink, one tool that helps in the fight and opens the door.
- **Leaves out:** levels and gear, whose numbers hide whether the fight is fair; a second weapon, magic, a second area, combos, story scenes, final models.
- **Is good when:** testers press retry without being asked. If the duel is dull with plain shapes, more areas and bosses will not repair it.
- **The whole small game:** a way of ten minutes with two kinds of lesser enemies, one shortcut, a resting place that also brings them back, and a
  boss with a second phase. Adventures: five places that join, two tools that open them, a boss, something to find off the path. In both, the boss's
  gate or tower is in sight from the start, the first lesser enemy stands within 20 seconds' walk (own judgement), and about every minute shows something new.
  The start screen names moving, looking, attack and dodge; lock-on is told at the first enemy, the drink, if there is one, at the first wound.

## Order of building

It can be played after step 5; the first version is complete after step 7, in the adventures after step 10. Souls-like: steps 1 to 9. Boss rush: 1 to 7, then
6 again for each boss. Timed-block duel: as souls-like, with the block in place of the dodge. Adventures: 1 to 5 with a weak enemy and little or no stamina,
then 10, 8 and 9.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Move and look (camera-relative movement, orbit camera) | The hero goes where the stick points, and walls never hide them. | Walk along a wall and turn the camera a full circle: the view lies inside the wall, or the wall hides the hero. | Decide now whether code or the animation (root motion) moves the body: a later change touches every attack. Keep the camera as two angles and a distance. Cast a small sphere from hero to camera and pull in where it hits. |
| 2 | One enemy attack that can be read: raise, strike, hold, return (telegraph) | They see the hit coming, and when it is safe to strike back. | Cut a film of the attack just before the strike: someone who has seen it before cannot say what comes. | Build it before the hero's attack, because it sets the pace. Store the times of the four parts as data. The enemy turns towards the hero only during the raise. Each attack gets its own body shape and sound. |
| 3 | Keep looking at the enemy (lock-on) | They circle the enemy and stop fighting the camera. | With one enemy in view it picks another behind a wall, flickers at the edge of its range, or stays on a dead one. | Candidates are in range, on screen and not behind a wall; the one nearest to the middle wins. Break off farther away than it starts, and not on one blocked frame. The nearer the enemy, the further aside the camera, or the hero covers him. A flick of the stick changes the target. Show the enemy in the upper part of the picture. |
| 4 | The answer: a dodge with a moment in which nothing hurts (invincibility frames), or a timed block | A roll through the sword works, a roll at the wrong time does not. | Replay the attack with the answer starting one tick later each time: no start saves the hero, or nearly all do. | Safe from the first tick, then a short part without safety. Timed block: the window opens at the press and shrinks when the button is hammered; good blocks break the enemy's balance: that is the opening. |
| 5 | An attack with a price, and an end (commitment, stamina) | Swinging without thinking leaves them open. One of the two falls, and one press starts again. | One swing takes health twice, or no single press starts again after a death. Except in adventures: attacking without a pause wins the duel. | One bar for attack, dodge, run and block, refilled between costly actions. Allow an action while the bar is above zero, even if it ends below. Each swing remembers whom it hit. Remember one early press (input buffer) for 0.1 to 0.2 s (own judgement). |
| 6 | Make it a boss: three attacks, a rule that chooses, openings | They learn a little each time and want one more try. | A tester cannot say what killed them, two deaths in a row. | Choose by distance first, then by weight, never the same one three times running. The stronger the attack, the longer the pause after it. The start stays outside the door. |
| 7 | Healing as a risk | Drinking at the wrong moment is a mistake they understand. | A drink in the enemy's face is always safe, or no moment of the fight allows one. | A fixed number of drinks. Drinking takes 1 to 2 s (own judgement) and slows the hero. At least one opening in each round of attacks is long enough for it. |
| 8 | A small place around the fight: a path, ordinary enemies, a shortcut | A gate opened from the far side leads back to the start, and the way is suddenly short. | After the shortcut opens, the way from the resting place to the boss is not clearly shorter, or it still takes more than 20 s (own judgement). | One main way with side rooms. Ordinary enemies show the boss's attacks in a weaker form. Souls-like: resting refills the drinks and brings enemies back; death leaves what was carried at the spot. Adventures: many checkpoints can replace the shortcut. |
| 9 | Several enemies at once (attack tokens) | A group is dangerous but no pile-on. | In the same fight more than one death in five comes from an attacker never seen or heard. | Hand out a few permissions to attack; the others circle and wait. Prefer enemies on screen. Announce a blow from outside the picture with a sound and an arrow, at least half a second ahead (own judgement). For more difficulty add permissions before health. |
| 10 | Adventures: one tool for a fight and a puzzle | What opened the door also helps against an enemy. | Take the tool away: all fights, or all closed ways, stay as they were. | Give it one clear action, such as pull or burn, and let several things answer to it. Show a closed way before the tool is found (own judgement). |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Nothing hurts during a roll | 0.43 to 0.47 s; copy seconds and never frames | Elden Ring, wiki of players; Dark Souls 3 has 0.43 s in a designer's analysis |
| From the clear sign to the end of the strike | 0.6 to 1 s in first attacks, never under 0.34 s; the opening pose comes before it | first value own judgement; the limit from the same analysis of Dark Souls 3, for attacks the player knows |
| Hold after the strike | at least 0.17 s; 0.24 s and more to lure the player in | Dark Souls 3, same analysis |
| Stamina | bar 100, swing 15 to 20, roll 20 to 25, refill 45 a second | the refill from Dark Souls 3, wiki of players; the rest own judgement |
| Timed block | 0.2 s; 0.13 s on the hardest setting | Sekiro, wiki of players, and another wiki disagrees; Jedi: Fallen Order, posted by its lead combat designer |
| Lock-on | starts within 60 degrees of where the hero faces, breaks at 1.2 to 1.5 times the starting distance | Ocarina of Time, its code rebuilt by players: 60 degrees and about 1.22; 1.5 is own judgement |
| Enemies that attack at once | 2, more on harder settings | God of War (2018), a talk by its makers, known only through a machine-made summary |
| Length of the duel | boss falls after 20 to 30 light hits, hero after 3 to 5; from death to control 5 s, 10 s at worst | own judgement, and the 10 s are a goal: Bloodborne took 18 to 23 s even after a patch (reported measurements) and was criticised for it |
| Souls-like: lesser enemies and what they pay | fall after 2 to 4 light hits; five of them pay for one improvement at the resting place (one more drink or a tenth more damage), three improvements in all | own judgement; prices from a game of fifty hours are never reached on a way of ten minutes |

## What players take for granted

- A mark on the locked enemy and a quick way to the next one; running on the button of the dodge or close to it.
- The boss's name and health on screen. A beaten boss stays dead, and what was dropped at death can be fetched.
- A pause, or at least a safe place to stop.
- Buttons, camera speed, inverted camera and shake can be changed, and one option makes the timing easier.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "I dodged and it still hit me" | the enemy turns during the strike, the weapon hurts too long, or the safe time starts late | fix the direction before the strike; draw the hurting volumes and step through tick by tick |
| The roll goes the wrong way | the direction is read when the roll starts, and the camera has turned since the press | store the direction with the press, already as a direction in the world |
| The boss fills the screen, or the camera stares at a wall | the lock aims at the middle of the body, or the arena is too small | aim at a chosen point, move back for large enemies, keep a free band along the wall wider than the camera distance |
| "Boring", although the boss has much health | every opening is the same and nothing new has to be read | shorten the fight; make openings fewer or shorter before adding health |
| "The boss reads my buttons" | it reacts at once when the healing button is pressed | react after a short, changing delay, only sometimes and only with some attacks |

## Tests

- **Dodge sweep.** Step 4's test for every attack: a dodge, a block or walking away saves the hero. In a first boss the right moment lasts 0.1 s or more (own judgement).
- **Times from the data.** The clear sign and the strike of each attack together last at least as long as the table above says.
- **Two bots.** One attacks without stopping and loses to the first boss; one dodges, strikes only in openings and wins.
- **Ten retries by script.** Boss state and phase, health, drinks, time scale and running sounds equal the first start each time.

## Not at the beginning

- A second weapon, or animations of one's own: every attack needs four parts that fit, for the hero and for each enemy.
- An open world, climbing, swimming, mounts: each needs its own camera, animations and special cases.
- Playing together online: rolls and blocks live on a few frames, and the delay of the network eats them.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:camera-systems` for the camera behind the hero, `render-pipeline:camera-faults` for its walls, the lock and
large bosses,
`gamedev:input-systems` for early presses and changing buttons, `hit-feel:hit-event-contract` for one swing that hits once, `hit-feel:impact-layers` when hits
feel weak, `gamedev:game-ai` for enemies that chase and find a way, `studio-core:restart-and-state-reset` for the retry.

## Sources

[An attack in Dark Souls 3, measured](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3) for most times. Wikis of players: [Elden Ring's roll](https://eldenring.wiki.gg/wiki/I-frame),
[stamina](https://darksouls3.wiki.fextralife.com/Stamina), [Sekiro's block](https://sekiroshadowsdietwice.wiki.fextralife.com/Deflection). [Jedi's block](https://press-start.com.au/?p=104971),
[lock-on](https://github.com/zeldaret/oot/blob/main/src/code/z_actor.c), [groups](https://videohighlight.com/v/hE5tWF-Ou2k), [camera](https://matellion.blogspot.com/2016/08/50-common-game-camera-mistakes-and-how.html),
[late dodges](https://jmargaris.substack.com/p/dodging-in-the-lies-of-p-demo-kinda), [reactions to healing](https://www.pcgamer.com/elden-ring-dataminer-explains-why-enemies-smack-you-when-you-reach-for-a-potion),
[openings](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs), [ordinary enemies as teachers](https://www.gamedeveloper.com/design/training-day-in-the-souls-series). Order, forks, step 10 and most tests: own judgement.
