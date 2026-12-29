# The board

The conversation works from recent messages, recent threads and project memory, not from its full history. The board is
the part of the plan that must survive: one file in project memory, `studio-board.md`, with a line in `MEMORY.md` that
points to it. Cloud threads can read it. A thread on the computer does not load project memory, so what it needs goes
into its order. When memory is off for the account there is no board: say so, and keep it in your messages.

```markdown
# Studio board, <date>

Goal of this stretch: <one sentence, from the user>
Milestone: <what a person can play when it is reached>. Wave: <1 to 5>

## The user's words
- <date>: <the message, whole>

## Threads
| Order | Flow | Place | Owns | State | Next |
| --- | --- | --- | --- | --- | --- |
| heavier-sword-hit | feel | cloud | src/combat/, hit event | working | - |

## Waiting orders
| Order | Item of the user | Flow | Will own | Starts when | If that does not come |
| --- | --- | --- | --- | --- | --- |

## Computer queue
| From | Branch at commit | Open there | Do and judge | Accept when |
| --- | --- | --- | --- | --- |

## Waiting for the user
- <question or decision>, since <date>, in <thread or here>

## Decided
- <date>: <decision>, in the user's words

## Merge order
1. <branch or pull request>: <why first>

## Records
Kept by: <thread>. Lines still to be written: <order: its five lines>
```

Rules:

- Change the board when a thread starts, reports, is merged or is closed. Not for progress in between.
- `Owns` is what makes parallel work safe: read the whole column before a new order.
- A waiting order names the result it needs, not the report: "the free frame time in the graveyard", not "the
  performance thread has reported".
- One thread at a time keeps `game-records/`. Put the lines that others returned into its order, or they are never
  written. Two files are the exception: the thread that adds an asset writes its entry in `asset-ledger.json`, and the
  thread that measures appends its run to `perf-log.jsonl`.
- A decision keeps the user's words and the date. Leave out what the repository records already.
- Take a row out when its branch is merged or given up. The board is the present, not a history.
- If a thread's report and the board disagree, ask the thread; do not guess from memory.
