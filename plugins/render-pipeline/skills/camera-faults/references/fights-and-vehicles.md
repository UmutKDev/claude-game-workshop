# Lock-on, aiming, bosses, crowds, vehicles, flight

Values marked "read" stand in published or reconstructed game code and belong to that game's speed and size. The ratios carry over, the lengths do not. The rest is
own judgement unless a link stands beside it. Nothing here was play-tested.

## Lock-on

Does it fit? For duels and a few enemies yes. With five or ten attackers at once one team [left it out on purpose](https://www.gamedeveloper.com/design/21-bytes-to-lock-or-not-to-lock);
there aim the blow by the stick and offer the lock as an option.

- **Pick:** on the screen, nothing in between, near, and in front of the hero. Nearest wins, with a bonus for straight ahead.
- **Hold:** harder to lose than to get. Break at 1.2 to 1.5 times the distance at which it starts, and only after a moment behind a wall, never on one blocked frame.
- **The hero must not cover the enemy.** The nearer the enemy, the further the camera swings to the side. Read in a classic: 17 degrees when far, 87 when touching.
- **Look at** a point between the two: about 15 percent of the way when the enemy is far, up to 75 when close (read in the same classic). Not at his feet: give each enemy a point at chest or head.
- **End:** the enemy falls, the view keeps its direction. It does not leap to the next one unless the player chose that. God of War Ragnarok offers
  [four behaviours](https://www.playstation.com/en-us/games/god-of-war-ragnarok/accessibility/), which says that no single one suits everybody.
- The numbers live in a table: one row for normal enemies, one for narrow rooms, one for each large boss.

## Aiming over the shoulder

- To the side and closer in 0.2 to 0.5 s. Godot's [own demo](https://github.com/godotengine/tps-demo) goes 0.6 m aside and 1.1 m closer in half a second and halves the turning speed; the lens stays.
- **Two lines.** From the camera through the crosshair to the point the player means; then from the muzzle to that point. The second hit counts, and if it differs, show it.
- The first line starts at the hero's depth, or it hits what stands between camera and hero.
- Shake moves the picture and not the line. Whether recoil moves it is a rule of the game: decide it and write it down.
- Behind a low wall the crosshair is free and the muzzle is not: test exactly this.

## Bosses larger than the picture

- Look at the middle between hero and boss, stand about 1.5 times their distance away, with a least and a greatest value and at a fixed height above the floor (read in Super Mario 64). That is a whole boss camera for a small game.
- Decide who may leave the picture. In God of War only [the most important target](https://sambuz.com/doc/iterating-on-a-dynamic-camera-system-ppt-presentation-854970) is guaranteed; the others are fitted as far as it goes.
- An arena without pillars on the camera's way and with a free band along the wall wider than the camera's distance.
- Fight the largest and the fastest enemy next to a wall and in a corridor, with and without the lock.

## Crowds

- The hero has the highest weight, others fade in when they come and out when they fall, so that a death does not jerk the picture.
- Attackers outside the picture wait, or strike rarely, or are announced by a mark near the hero and a sound. In God of War (2018) a flashing edge of the screen
  [was taken for damage](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf), arrows round the hero were not.
- Farther back in a fight than in a walk. Judgements about "off-screen enemies never attack" in famous games are mostly guesses.

## Vehicles

| Situation | Start | From |
| --- | --- | --- |
| Speed | back with speed: 2.0 m up to a third of the top speed, 3.8 m at the top; height 0.85 to 1.25 m; the lens stays | SuperTuxKart, read; a kart about 1 m high |
| A wider lens with speed instead | a few degrees, slowly, switchable | most studies find that a wider angle looks faster; none says how much |
| Slide | the camera takes half of the angle | SuperTuxKart, read |
| Looking back | a cut, with its own values, no swing | two kart games, read |
| Crash, blow, finish | the camera stays and only keeps looking | an explosion in SuperTuxKart, finish and death in Ring Racers, read |
| Bumps | the camera follows the road, not the body: no pitch or roll from the wheels | Unreal's vehicle template, read |

- **A rival close behind** can cover half the picture; testers of a race built with this marketplace complained about it, and no maker's cure was found. Give cars and signs the mark "hides", let them
  dissolve under the camera's distance, or raise the camera. The log's largest near thing shows it.
- Speed is sold first by things that pass close by in an even rhythm, then by distance, last by the lens.

## Flight

- Seen from outside, the picture leans with 20 to 30 percent of the roll that comes from steering; in the cockpit with all of it. Read in a classic.
- For the mouse: the pointer says where to fly and turns at once, the camera comes after it and stays level with the world. Test: fly straight up.
- On small planets the camera's "up" follows the ground, and the stick needs a rule for walking upside down. Nintendo set
  [several hundred cameras by hand](https://iwataasks.nintendo.com/interviews/wii/supermariogalaxy2/1/3) for it. Not a beginning.

## Tests

- In a fight: share of frames with the hero and the locked enemy both in the picture; changes of target a second.
- Ten kills in a crowd: no jump in the log.
- One lap with a rival who stays close: the largest near thing stays under a third of the picture.
