# Small games with others online

Other people are the content: the player tries something in front of them, sees how they react and wants one more round, because the next one goes differently.

**Ask once:** who plays together, friends who arrange it themselves, or strangers whom the game has to bring together? Without an answer: two to four friends,
one of whom starts the match on their own computer (host). Then there are no servers to rent and no empty queues.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Friends against the game (co-op) | Two to four people, one is the host. Cheating hardly matters, small errors are forgiven, voices do much | Lethal Company, PEAK, Content Warning, R.E.P.O. |
| Party | Short rounds, simple controls, points across rounds. Works on one screen first, online later | Gang Beasts, Pummel Party, Fall Guys |
| Hidden roles | Talking and voting carry it, so delay hardly matters. It needs a full group | Among Us, Goose Goose Duck |
| Arena | Two to eight fight in a small place, and hits have to be fair. Fine among friends, difficult in public | Brawlhalla, Splitgate, Knockout City |
| Battle royale | Many people, one life, a shrinking area. For a small team 8 to 16 seats with automatic opponents | Fortnite, PUBG, Totally Accurate Battlegrounds |
| Extraction | Go in, collect, get out; who dies loses what was carried. Alone or in co-op it needs no public servers | Escape from Tarkov, ARC Raiders; alone Zero Sievert |

## The first version

- **Has:** two copies that see each other move, one rule that needs the other person (carry together, push off, find, chase), a host that decides start,
  points and end, a new round without leaving.
- **Leaves out:** search for strangers, ranks, accounts, a shop, rented servers, more than four players, voice (a call does it), protection against cheats.
- **Is good when:** two friends in two homes (hidden roles: four) start another round without being asked.
- **The whole small game:** a match of several rounds (party and arena five of one to three minutes, battle royale and extraction only one); three maps or
  rules that take turns, so that no round is like the one before; the points, and how many are missing to win, always in sight, and a winner who is celebrated
  at the end. Co-op: one goal that is seen from the start and reached in three steps. A room opened with a code, names and colours, and a simple computer player,
  so that one can also try it alone.

## Order of building

It can be played after step 3 in two windows and after step 4 with a friend at home. Hidden roles need at least four people: four windows in step 3, three
friends in step 4. Everybody takes 1 to 7. Co-op, party and hidden roles add 8, battle royale and extraction 9. Only games in which strangers compete
need 10, and the second half of step 5.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Write down who decides what (authority) | Nothing yet; later, that two people never hold the same thing | Take a door, a pick-up, a goal: no written rule names the computer that decides at this moment, or two can win | A table: thing, who decides, who is told how often. Friends: the host decides points, damage, things, enemies; each player only their own movement and aim. Strangers: a neutral server decides movement too. One player alone is a host without guests |
| 2 | Two windows on one computer (local host and guest) | A second person can be tried in a minute | From a saved change to two connected windows takes over a minute, or no switch adds delay and loss | One command starts a host and guests in small windows with names; a switch gives each guest its own delay, variation and loss. Guests can play by script. A browser has no plain UDP: WebSocket or WebRTC and a small relay program |
| 3 | The rule and the round (match states) | It is a game for two already | Play three rounds in a row: somebody has to connect again | Waiting, countdown, playing, result, waiting. Only the host changes the state, all others show it, and the next round begins without leaving. While waiting, everybody can already move and try the rule; the countdown shows it in one sentence, with at most six keys |
| 4 | Friends in other homes (invite code, relay) | One code or click and they are in, and nobody touches the router | Two people with different providers, one on a phone connection, fail at the first try | A service that passes the data on when a direct connection fails; Steam has one for games sold there. Compare game versions on joining and say it if they differ. Then play an evening with real friends, ugly as it is |
| 5 | Smooth movement (interpolation, prediction) | Your own character answers at once, the others glide | At 100 ms of added delay your own character starts later than without, or somebody walking in a circle shows corners and jumps | Friends: each computer moves its own character; the others are drawn a little late, between two known points. Strangers: move at once, send the input, and the server corrects gently. Bodies that collide: never guess ahead along a straight line. Guess only when each computer computes everything that can touch and goes back to correct, as Rocket League does; your car now and the ball in the past is the case that fails |
| 6 | Ask, then get (requests, ownership) | A thing is taken once, damage counts once | Two scripted players grab one thing in the same moment, 100 times: once both have it, or nobody | A guest asks, the host checks and tells all; requests have numbers, so repeats are ignored. Show the grab at once, take it back if refused. The carrier's computer moves the thing. Resting things are sent once |
| 7 | People who come late or leave (join in progress) | The evening goes on when a battery dies | End a guest, then the host, by force in a round: somebody still hangs after ten seconds | Joining: send the complete state, not only later changes. Leaving: drop what was carried, an automatic player takes the seat or the goal shrinks. Host gone: say so, keep the result, back to the start screen |
| 8 | What makes people talk (voice by distance) | The best moments are between people | After a test evening the players cannot tell a story about what one of them did | Tasks that nobody can do alone, voice that fades with distance (from the network service, not self-written), a way to point, a camera on the living for those who are out |
| 9 | Zone or way out (battle royale, extraction) | There is a reason to move, and a plan to make | Battle royale: nobody can tell where the next circle will be. Extraction: after dying one cannot say what was lost or where the way out was | Battle royale: a zone that shrinks to a circle announced about 20 seconds before, on the map and by a sound (own judgement), loot spread out, only nearby things are sent, watching after death. Extraction: what is carried in can be lost, the stash never, and a plain set of tools is always free, so that nobody starts with nothing; a known way out with a countdown; the host or server saves the stash |
| 10 | Strangers (dedicated server, matchmaking) | Fair contests with people one does not know | Strangers compete for rank, things or money, and the computer of one of them decides | The game runs without a picture as a server program: one region, one mode. Automatic players fill seats and are named as such. Work out the monthly cost for ten times the expected players, and what stays when the servers go |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| How late the others are drawn | 350 ms at 10 updates per second, 150 at 30, 85 at 60: three sending intervals and a little. Smooth, but 350 is too old for aiming | Glenn Fiedler, worked example |
| Delay and loss to test with | computer 100 to 150 ms, phone 200 to 300, loss 5 to 10 percent; now and then 500 and 1,000 ms | Boss Room, the sample game of the Unity team, its manual |
| Data, four players, many moving things | under 256 kilobit per second each, about 1 megabit for the host | Glenn Fiedler's sample for physics in virtual reality, published |
| Round of a party game | 1 to 3 min. Whoever is out waits 60 s at most, or comes back after 5 to 10 s and loses points. Battle royale and extraction: a single round of 5 to 8 min is the whole match, shorter than in the famous games | own judgement |
| Time between a sign and the hit it warns of | 0.5 s for a push, 1 s for what puts somebody out of the round, and for guests about 0.3 s more: 150 ms of delay there and back, and 150 ms of late drawing at 30 updates per second | own judgement; the 0.3 s are worked out from the rows above |
| Price of a relay service | 100 people at once free for one game, 200 for 8 dollars a month, 500 for 125, 1,000 for 250; 3 GB of traffic for each | Photon Fusion, price list read in December 2026 |
| Price of own servers | about 70,000 dollars a month; its successor 280,000, and 700,000 in the month of release | Splitgate and Splitgate 2, published by the studio |
| People who feel like a crowd | 60 instead of the planned 100; testers often guessed twice the real number | Fall Guys, its developers in the press |
| People in a queue | 400 online in 3 regions and 4 modes are 33 for each queue | own calculation |

## What players take for granted

- A sign of who is speaking, and a way to mute, block and report.
- Names above heads, and colours that also differ for the colour-blind.
- A failed connection says why.
- Co-op that can be started with fewer people, and a game that still works when its makers have moved on.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "With my friend everything breaks" | without delay all messages arrived in order by chance | the switch of step 2, on from the first week, different for each window |
| Only guests move as if through syrup | the guest waits for the answer of the host | move at once, correct afterwards |
| The others jerk or teleport | the newest position is drawn when it arrives | draw them later (numbers above); if that is too late, send more often |
| Carried crates shake, stacks explode for guests | two computers simulate one body, and that comes out the same only with the same engine build, the same order and the same input in the same step | one computer for each body, fewer bodies |
| Something two people carry shakes itself out of their hands | it is nailed to both hands, and one hand is late | pull it to each hand with a soft force that has an upper limit; one computer decides |
| Good reviews, empty queue | region, mode, hour and skill divide a small number of people | groups who come together, one mode, fixed evenings, hosting by players; or play apart: ghosts, a daily challenge with a table |
| People with bad lines win duels | the judge looks at the past as the attacker saw it | limit how far back it looks, or the same small delay for all (Rematch planned 50 ms for a beta in October 2026, later adjustable; not proven) |

## Tests

- Host and two scripted guests, ten rounds at 150 ms and 5 percent loss: equal score, places and things on all three, under 256 kilobit per second each.
- A guest joins in the middle: after two seconds its complete state equals that of the host.
- Party and arena, three scripted guests, twenty rounds: one stands still, one plays plainly, one also uses the push, the trick or the tool of the rule.
  The points rise in this order, and no help for the last one turns it round.
- An older build tries to join: it gets a message that names the reason.
- Start with one person online: there is something to do within a minute.

## Not at the beginning

- Battle royale and extraction for strangers: dozens of people in the same minute and region, servers, a large map, and every lost bag is a complaint.
- Online play for a finished game: for every rule somebody has to decide again who decides.
- Moving a match to another host, and own servers: updates, attacks and nights cost more than the machines.
- Voice and chat with strangers: they bring duties, from muting and reporting to rules on age and data.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion. Godot: `gamedev:godot-multiplayer`. Unity: `engine-unity:unity-multiplayer-mirror`.
For Unreal and three.js there is none; keep to this page and the engine's documentation. Shots at moving people: `gamedev:fps-shooter`. Automatic players:
`gamedev:game-ai`. Several people on one screen: `gamedev:camera-systems`. A stash or a table of scores: `gamedev:save-systems`. The rest is in the genre's page.

## Sources

Glenn Fiedler on [drawing others late](https://gafferongames.com/post/snapshot_interpolation/) and on [who owns a thing](https://developers.meta.com/horizon/blog/networked-physics-in-virtual-reality-networking-a-stack-of-cubes-with-unity-and-physx/).
[Delay and loss in Boss Room](https://mp-docs.dl.it.unity3d.com/netcode/2.3.2/tutorials/testing/testing_with_artificial_conditions/), [R.E.P.O.](https://blog.photonengine.com/r-e-p-o-multiplayer-success-powered-by-photon/) on physics and voice and
[Roadside Research](https://blog.photonengine.com/roadside-research-photon-fusion-co-op-multiplayer/) on hosting (both written by a network supplier), its [prices](https://ai.photonengine.com/pricing.md), [Steam's relay](https://partner.steamgames.com/doc/features/multiplayer/steamdatagramrelay),
[server costs](https://www.invenglobal.com/articles/30056/splitgate-studio-1047-games-publishes-postmortem-now-down-to-about-25-staff), [Fall Guys](https://www.pcgamesn.com/fall-guys/player-count), [equal delay](https://mixed-news.com/en/rematch-netcode-2-0-server-initiated-hits-50ms-input-delay/). The order, step 9, "Missing when", the tests and all numbers without a named source are this plugin's own judgement.
