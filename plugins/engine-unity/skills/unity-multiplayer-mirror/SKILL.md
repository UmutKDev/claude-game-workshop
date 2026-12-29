---
name: unity-multiplayer-mirror
description: >-
  Builds multiplayer in Unity with Mirror in small steps: who owns each piece of state, requests
  instead of results, latency on from the start, a dedicated server test. Use when a Unity game
  gets a second player online, or players see different things. Not for one hit counted twice on
  one machine (engine-unity:unity-hit-triggers).
---

# Unity multiplayer with Mirror

**Runs on (any computer):** Windows, macOS and Linux editors; servers are usually Linux. A browser build can only be a
client. No graphics card is involved. A rented server costs money every month, and so can a relay.

Mirror synchronises objects, variables and calls between copies of the game. It has no matchmaking, accounts,
servers or relay of its own; the package carries transports for one outside provider, Edgegap. This skill decides those first, then builds the smallest shared scene and
keeps every decision that matters on the server.

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `MirrorNetworking/Mirror`
(commit `ff17fbd`, release 96.11.6, MIT). Nothing was installed or run.

## Three questions that decide the rest

| Question | Because |
| --- | --- |
| How many players at once, and are they friends or strangers? | It decides how much must be protected from cheating |
| Who runs the server: a player as host, or a rented machine? | Friends over the internet need a relay, since a home router blocks incoming calls. Epic's services are free, Steam's relay is for games distributed there, Edgegap has paid tiers; the first two are separate community transports |
| Is the game finished as a single-player game? | Then nearly every script that changes state has to be touched. Say so before starting |

## Do this

1. Read `ProjectSettings/ProjectVersion.txt`. Upstream's tests cover 2020.3, 2021.3, 2022.3, 2023.2 and 6000 releases;
   only early builds of 6000.6 (before 6000.6.0b9) and of 6000.7 (before 6000.7.0a5) have a known Unity fault (issue 4117). WebSockets need 2022.3.
2. The user imports one fixed release from GitHub or the Asset Store and restarts Unity. Leave out `Examples`, and
   `Hosting` when Edgegap is not used. Commit the import alone; it also adds define symbols to the player settings.
3. Smallest shared scene: a network manager with the default transport, one player prefab, two processes that see each
   other move. Nothing else until that works.
4. Write a table of the state: who owns it, who may change it, who must see it. Health, score, items, damage and spawns
   belong to the server.
5. Send requests, not results. A `[Command]` says "I swing", and the server checks range, cooldown and owner before it
   changes anything. State goes out as `[SyncVar]`, a one-off effect as `[ClientRpc]`. For a hit, the contract of
   `hit-feel:hit-event-contract` holds on the server, if that plugin is installed.
6. Set the sync direction of every `NetworkTransform` on purpose. A new one trusts the client, so a changed client can
   stand anywhere.
7. Put `LatencySimulation` around the transport now, not at the end. Its defaults are 100 ms in each
   direction and 2 percent loss on unreliable messages only. Commands and RPCs are delayed, not lost.
8. Test a dedicated server with two clients. A host is server and client in one process and hides missing sync.
9. Put Mirror's MIT notice into the credits with those of the transports the build contains; each has a licence file in
   its folder. Before a release take out `LatencySimulation` and the debug HUD, set `maxConnections`, add a limit for how often a
   command may come (none was found in the code read), and write down the monthly cost.

## Verify

| Check | Expected |
| --- | --- |
| Two processes after five minutes of play | the same positions, health and score |
| One hit on another player | health falls once, shown once on every client |
| With `LatencySimulation` on | movement is smooth; say what the player feels, and say that loss was not tested when movement goes over the reliable channel |
| A client that joins late | sees open doors, dead enemies and scores as they are |
| A client that drops out in the middle of an action | leaves no ghost; joining again works |
| A command with an absurd value, and 100 in a second | refused by the server |
| Two different internet connections | tried, not two computers on one network |

Report which checks were run, with how many players and on which connection.

## Common mistakes

- Changing a `[SyncVar]` on a client and wondering why nobody sees it.
- Typing a server password into the basic authenticator. It ships inside every client.
- Building on prediction or lag compensation as if they were finished. Upstream marks them "Researching" and "Beta".
- Trusting the encryption transport to know the server. Checking its key is off by default.
- Believing the folder names in the examples: two assets under "(Public Domain)" are CC BY and need a credit.
