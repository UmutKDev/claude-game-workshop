# One against many: brawler, hack and slash

The player keeps choosing whom to hit next and where to stand so that nobody gets behind them. It stays good because every blow that lands also moves,
stops or throws a part of the crowd.

**Ask once:** do you see the hero from the side, walking along a street, or does the camera follow behind the hero in 3D? Without an answer: from the side
with a little depth, because that shows all enemies at once. Behind the hero, those one cannot see are the hardest problem.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| From the side, with depth (belt scroller) | the hero also walks into the picture; standing on the enemy's line is the main skill | Final Fight, Streets of Rage 4, TMNT: Shredder's Revenge |
| From the side, on one line | enemies come only from left and right. The smallest one to build | Kung-Fu Master, One Finger Death Punch |
| Behind the hero, with style (character action) | enemies are launched upwards; many weapons; needs strong enemies that give time to show off | Devil May Cry 5, Bayonetta, Hi-Fi Rush |
| Behind the hero, with rhythm (free flow) | the hero jumps to the chosen enemy by himself; a warning sign asks for the counter button | Batman: Arkham series, Marvel's Spider-Man |
| Behind the hero, near and heavy | fewer enemies, more weight; attackers outside the picture need warnings | God of War (2018), Sifu |
| Hundreds of weak enemies | wide blows and the speed of the computer. Steps 1 to 4 and 7 fit; in step 4 a few stronger enemies in the crowd warn and strike, so that the hero can lose. Then `perf-budget:draw-calls-and-instancing` | Dynasty Warriors |

## The first version

- **Has:** a street two screens long, a hero with a chain of blows, a dodge and one move that hits all round, one kind of enemy from both sides, a restart.
- **Leaves out:** weapons on the ground, throws with many outcomes, a second hero, a boss, air combos, marks for style, levels, shops.
- **Is good when:** a tester who stands still and only presses attack loses, and one who moves so that the enemies stand in a row wins with the same buttons.
- **The whole small game:** five places that look different, with a short walk between them and 40 to 60 seconds of fight in each; crowds that grow to 15
  or 18 at once, about 170 in all; each place brings one new question, said in one sentence before the fight: plain, shield, thrower, giant, then a
  leader with moves of his own; a roll with a short safe moment; blows that freeze, throw bodies into others and leave them lying.

## Order of building

It can be played after step 4 against one enemy, and the first version is complete after step 8. On one line, leave out the depth. With the camera behind
the hero, build camera and choice of target in steps 1 and 2 and not at the end, or everything after them is done twice.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | A view, and a hero who obeys at once (movement, camera) | the hero does what I press, also in the middle of a crowd | the pose changes later than the second step of the game after the press was read | Side view with depth: three numbers for a place (along the street, into the picture, height), a shadow on the ground, drawing sorted by depth. Camera behind the hero: farther back during a fight, little shaking |
| 2 | A blow that is kinder than it looks (generous hit area, targeting) | I aim roughly and it hits, sometimes two or three at once | the hero stands half a body beside the enemy's line, the blow looks like a hit, and it misses | Test a volume and not the picture: a little larger than the drawing for the hero, never for enemies. Everyone in it is hit once for each swing. Camera behind: turn the blow to the enemy the stick points at, or else to the nearest |
| 3 | Weight, and a chain of blows (hitstun, hitstop, knock-down) | three blows belong together, and the last one clears space | a normal enemy who was hit strikes back before the next blow of the chain, or stands where he was after the last one; or in a picture of the freeze the weapon is not on the body yet | The stagger outlasts the hero's way to the next blow. On contact a short freeze, once for each swing, a sound, another pose of the victim. The last blow throws him down and away, and the longer pause after it is what a player who only hammers the key pays with |
| 4 | An enemy that warns, strikes and can win (telegraph) | when I am hit I know why, and I try again at once | of ten clips that stop before the blow a stranger names what comes in fewer than eight, or the hero cannot lose | A pose that reads as an outline, a flash and a sound, a second short pull back, then the blow. Normal enemies lose their attack when hit during it, and a sign shows which attack cannot be broken. The enemy begins his warning just outside the hero's reach and steps in with the blow; if he began it inside, the hero would break every warning by simply striking. A loss restarts in under 3 seconds (own judgement). Rhythm kind: add the counter button here |
| 5 | Turns for the crowd (attack slots, tokens) | I am surrounded and always get a chance | in a fight more enemies strike at once than the limit says, or none does although several stand near | The hero owns a few places. An enemy in reach asks for one, strikes and gives it back, also when he is thrown, dead or far away. If he is hit, he gives it back a moment later, so that the player can rest. Two who strike as a pair take two places, but count as one attack for the pause. The others walk sideways and ask again. Heavy attacks cost more places |
| 6 | Enemies spread round the hero (ring of places) | they come from both sides and not in one heap | in pictures taken every second on open ground, most enemies stand on one side of the hero or inside each other | A near group of a few, a far group with the rest. Everyone waiting has his own place on a ring and keeps a distance to the others. The hero shows through as an outline when somebody covers him. Side view: at least one goes to the other side. Camera behind: nobody walks between camera and hero |
| 7 | A dodge, and a way out that costs something (roll, crowd-clearing special) | surrounded, I can save myself, but not for free | between four enemies no button helps, or this one button alone wins every fight | A quick roll or step with a short moment in which nothing hits; a narrow escape may be rewarded with a blink of slow motion. And one move that hits all round and cannot be interrupted. Its price is a part of the life that landed blows win back, or a bar that landed blows fill |
| 8 | Stop, fight, go on (locked arena, waves) | fight and breath take turns, and a sign says when to go on | after the last enemy the way stays shut, or nothing shows where to go | Places along the way hold the camera or close the arena, and list who comes, when and from where. Count only enemies needed to go on, cap those alive, end every lock after a time limit, as Final Fight does: one may be stuck somewhere |
| 9 | Grab and throw: a body as a weapon | I throw one, and others fall | a thrown body passes through the others, and none of them falls | Close to an enemy the hero can hold him, then strike or throw. The body knocks down whom it meets. Its flight has a fixed distance and height and is not left to the physics engine. The style kind launches enemies upwards instead |
| 10 | More enemies, each with another question (roles) | the same blows are no longer the answer to everything | a mixed group can be beaten with the attack button alone | For the whole small game: a shield that stops light blows, a thrower who strikes from afar, a giant whom light blows do not interrupt, last the leader. Others: one presses steadily, one waits until the hero turns his back, one knocks jumpers out of the air if the hero can jump. Change what they do first, their life last. Then weapons on the ground: more reach, few hits, enemies may take them too |

## Numbers to begin with

| Value | Start (a step is 1/60 s) | From (Final Fight: the arcade game of 1989, measured by players) |
| --- | --- | --- |
| Pause between two attacks on the hero | 2 to 3 s on average, for the whole group; about 1.5 s in a crowd of 15 to 18, or three never strike at once | nine games compared by a combat designer, among them God of War 3, Bayonetta and Batman: Arkham City; the crowd: worked out from the settings of a trial game of 2026-12-31 |
| Enemies striking at once | 2 with up to eight alive, 1 for fights as in a film; 3 from nine on; 3 or 4 in a crowd of 15 to 18, or most of them only stand about. From nine on sometimes let two begin 0.25 s apart, because single blows are too short to overlap | from nine on: trial games of 2026-12-31; below: a tutorial with source code; players count at most 2 in Sifu; a summary of a talk on God of War (2018) says 2 |
| Warning before a blow | 0.4 to 0.7 s | own judgement. Beside it: 0.29 and 0.46 s in the code of Doom, 0.5 and 0.67 s counted in Hollow Knight |
| Stagger after a blow; freeze | enemy 36 steps, hero 26; freeze 6 steps, the same for one or several enemies hit | Final Fight |
| Chain | 3 blows for the heavy hero, 4 middle, 5 fast; the last knocks down; the chain begins again after 45 steps without a blow, or after a miss | Final Fight |
| Damage | 10, 10, 10, 16; the hero has 144 life; a throw takes half of what the enemy has left, at least 10 and at most 40. As a set that fits together: chain 10, 10, 20, hero 100 life; normal enemy 40 life and 11 damage, giant 170 and 22 | Final Fight, middle hero, weakest enemy defence; the set: a trial game of 2026-12-31 |
| Reach, walking, grab | a blow reaches about 1.5 body widths and a bit more than one body depth; 2 widths a second; grab closer than one width | Final Fight (88 by 21 pixels, body 60 by 18, 1.94 a step, 43), proportions own arithmetic |
| Enemies alive | 3 to 5 at first (own judgement), 15 or 18 in the last places of the whole small game; Final Fight has at most 13; the way opens 30 steps after the last one | Final Fight for the 13 and the 30, a trial game for the 15 and 18 |

## What players take for granted

- One swing hits several enemies, and enemies fall over each other.
- Hero, enemies and dangers stand out at a glance: a paler background, an outline round what is alive or dangerous, as in Deadbeat Heroes.
- Food or another way to get life back, and weapons to pick up.
- Playing together on one screen, at least in the side view; built later, see "Not at the beginning".

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| The crowd stands around and nobody strikes | an enemy took a place, was thrown or killed, and never gave it back | give it back in one function that every change of state passes, with a time limit for each place |
| "I get hit again and again and cannot do anything" | several enemies strike one after another, and each hit begins a new stagger | a short time without damage after a fall, a small pause for all enemies after a hit or a good dodge. The hero flickers meanwhile and never vanishes |
| "Where am I?" | giants and a crowd cover the hero, and the fallen lie there as bright as the living | an outline through everybody; the fallen flatter and darker; a wide enough picture |
| "Hits come out of nowhere" | an enemy outside the picture strikes like the others | outside the picture a longer wind-up, a higher price or no attack; a mark at the edge and a sound |
| The blow goes through an enemy (side view) | the two stand on slightly different lines, and the area is as thin as the drawing | a blow deeper than one body; the hero's own body thinner while walking up or down, as in Streets of Rage 4 |
| "I am hit in the middle of every combo" | the hero's blow cannot be broken off, and an enemy's attack cannot be interrupted | dodge or block may end a blow early; a clear colour for the few enemies that do not lose their attack when hit |

## Tests

- **Attack log,** 120 seconds, the hero stands still and cannot die: attackers never above the limit, the pause of the table on average (a pair counts
  once), no gap over about 4 s.
- **Lost places:** a script hits, throws and kills at random for 10 minutes: no place stays taken by an enemy who no longer attacks.
- **One button:** in the first version a script that stands still and holds the attack key loses most of 100 runs. In the whole small game this one, and one that walks to the nearest enemy and presses attack, may beat
  the first place and lose most of 100 runs from the second place on. If one wins: a held key must not run the chain by itself, and light blows must not stop heavy enemies.
- **Unseen hits** (camera behind), 10 minutes: under 5 % come from an attacker who was not in the picture half a second before and gave no warning.

## Not at the beginning

- Playing together on one screen: scrolling, reviving, balance and bosses all change. If the wish names it, plan for it before step 1, build it later, and then let more enemies strike at once.
- Air combos and marks for style: they need enemies that live long enough and many more stagger animations.
- Finishing moves for two bodies: places, heights and others nearby break them, as Spider-Man's team found with several enemies.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `hit-feel:hit-event-contract` so that a swing counts once for each enemy,
`hit-feel:impact-layers` for the weight of a blow, `gamedev:game-ai` for how enemies walk, `gamedev:camera-systems` for a camera behind the hero,
`render-pipeline:camera-faults` when a crowd or a wall hides him.

## Sources

[Final Fight, measured](https://tasvideos.org/5276S). [Nine games compared](https://www.gamedeveloper.com/design/enemy-design-and-enemy-ai-for-melee-combat-systems).
[Turns, with code](https://code.tutsplus.com/battle-circle-ai-let-your-player-feel-like-theyre-fighting-lots-of-enemies--gamedev-13535t), [their price](https://signalsandlight.substack.com/p/what-is-an-enemy-attack),
[attacks and the camera](https://signalsandlight.substack.com/p/how-do-enemy-attacks-work-with-the). [Sifu, seen by a player](https://steventus.substack.com/p/deep-design-dive-sifu).
Makers: [Streets of Rage 4](https://blog.playstation.com/2020/04/30/streets-of-rage-4-how-three-studios-revived-a-legendary-series/),
[Deadbeat Heroes](https://www.gamedeveloper.com/design/crafting-a-fun-varied-combo-system-for-brawler-i-deadbeat-heroes-i-) on flying bodies and outlines,
[Spider-Man](https://www.gamedeveloper.com/programming/designing-ai-to-do-anything-a-spider-can-in-i-marvel-s-spider-man-i-). The talk on God of War itself was not read.
What stands without a source, the order, step 9, "Missing when" and the limits in the tests are this plugin's own judgement.
