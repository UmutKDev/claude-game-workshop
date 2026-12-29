# studio-coordinator

One skill for the project conversation of a [Claude Code project](https://code.claude.com/docs/en/claude-projects)
that makes a game. The conversation becomes the coordinator of a small studio: it splits what you ask into work
orders, sends each one to a thread in the cloud or on your computer, keeps two threads off the same files, and
gathers what you have to see, feel or hear into one list.

It is made for the claude.ai account, because the project conversation never runs an environment's setup script and
sees no plugin of your computer. For the same reason it has no dependency, no hook and no script.

## Turn it on

1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins), choose **Add > Add marketplace** and enter
   `UmutKDev/claude-game-workshop`.
2. Add `studio-coordinator`, and no other plugin of this marketplace. The threads get the others from
   `scripts/cloud/setup.mjs`, which `/studio-core:project-setup` puts into your game's repository. A plugin that arrives
   by both ways hides its own skills.

To read it in a terminal session:

```
/plugin install studio-coordinator --marketplace UmutKDev/claude-game-workshop
```

## Skill

| Skill | Kind | What it does |
| --- | --- | --- |
| `dispatch-game-work` | knowledge | When to answer, forward or open a thread; the five waves of a game; who owns which file and system; the work order; the board; what waits for you |

The other half is `studio-team:thread-work-order`, which a thread loads when its first message is a work order. It picks the
flow, uses the roles and specialists that flow needs, and has another agent check the result.

## What it deliberately does not do

- It does not merge, release, buy or judge a picture, a feel or a sound. Those wait for your own words.
- It does not set how many threads run. It starts with two or three, and you set the limit: every running thread uses
  your plan.
- It does not count threads or roles as progress.

Nobody has run a whole game with it yet. What was tried is in
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md#what-was-tested).
