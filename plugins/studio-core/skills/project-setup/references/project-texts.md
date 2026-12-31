# The texts of a project

Fill every `<placeholder>` from the project's files or the user's words. Leave out a line that does not apply to
this project; the lines that depend on something say so in brackets, and the brackets are not copied. For a web game
"the editor" is the running game: its local server and a browser. Write texts 1, 2 and 5 in English, except where the
user's own `CLAUDE.md` is in another language. Write the steps of texts 3 and 4 in the user's language, and keep the names
of buttons and settings as the app shows them.

## Text 1: the block in CLAUDE.md

Goes into the repository. A cloud thread reads it from the default branch at its start; a thread on the computer
reads it too.

```markdown
<!-- claude-game-workshop: start (written by /studio-core:project-setup, edit outside the markers) -->
## How threads work on this game

- Engine: <engine and version, with the file it was read from>. Keep the installed version and the existing controls.
- Checks that need no editor: `<install command, when a fresh clone needs one>`, then `<command>` (<what it covers>).
- [a web game] To open it: `<serve command, run in this repository>`, then <address>.
- [an engine's headless run] `<command>`: in the cloud only when `<engine> --version` answers there; otherwise hand it over.
- Only on the user's computer: <the editor, Blender, frame times, how it looks, feels and sounds>. In the
  cloud do not imitate these and do not claim them: finish the rest and hand over.
- A first message that begins with `Order:` is a work order: load `studio-team:thread-work-order`. Before any other
  work load `studio-core:where-work-runs`. If a plugin is missing, say so; in the cloud `node scripts/cloud/setup.mjs --check`
  names what did not arrive.
- A thread changes only the files its order names. Another thread may own the rest.
- A cloud thread works on a branch of its own, or continues the one its order or a hand-over names. It commits and
  pushes before every pause and its last message.
- Only when something is left for the computer, that last message holds these lines: `Needs the user's computer`,
  `Branch`, `Done here`, `Not checked here`, `Left to do there`, `Accept when`, `Record`.
- On the computer, files that are not committed are the user's: never stash, reset or commit them. Fetch before
  you start, commit your own files by name, and work in a worktree.
- [a project with an editor] Only editor work happens in the folder the editor has open, one thread at a time.
- [a repository with game-records/] One thread keeps `game-records/`. The others return the lines of their entry
  (Change, Player should notice, Check, Result, Decision) in the last message, in the language of `iterations.md`.
  Two files are the exception: who adds an asset or measures a run writes that line in `asset-ledger.json` or `perf-log.jsonl`.
- Say what was run and what was not. A check that was not run is never reported as passed.
<!-- claude-game-workshop: end -->
```

## The settings of scripts/cloud/setup.mjs

| Line | Value |
| --- | --- |
| `MARKETPLACES` | `['UmutKDev/claude-game-workshop']`, plus others the game needs |
| `PLUGINS` | `game-workshop`, the engine's plugin (`engine-godot`, `engine-unity`, `engine-unreal` or `engine-web`), the catalog `gamedev`, and `threejs-skills` for three.js; each with `@claude-game-workshop`. `gen-media` when the project generates music or motion. Not the engine bundles, not `blender-bridge` and never `studio-coordinator` |
| `APT` | `['ffmpeg']` when sound is measured or clips are made |
| `GODOT` | for a Godot game the release tag of the version installed on the user's computer, for example `4.5.1-stable`. `project.godot` names only the major and minor version, so ask for the rest |

Each catalog adds the descriptions of its skills to every thread. Leave one out when the user wants cheaper threads.
Another engine with a small headless build can be added in the same way: the setup has about five minutes, 16 GB of
memory and 30 GB of disk, and the download's host has to be allowed under the environment's network access. A larger
engine stays on the computer.

## Text 2: the project instructions

Goes to **Project settings > General > Project instructions**. The project conversation and each new thread start
with it. The limit is 16,000 characters.

```text
This project is for <the game and the goal of this stretch of work>, in the repository <owner/name>.
Write to me in <language>, result first, in plain sentences.

Coordinator (the project conversation):
- Before you open or message a thread, load studio-coordinator:dispatch-game-work. You plan and put results together;
  threads build. Give each thread one work order with my own words in it; its first line is "Order: <name>". If the
  skill is missing, tell me and do the same without it.
- No two running threads change the same file, scene or system. Start with at most <three> threads at a time.
- Collect what needs my computer and send it there as one list. The folder there is <path>. Only one thread at a time
  uses <the editor>. If my computer cannot be reached, tell me and go on with the rest.
- Keep the plan in project memory as studio-board.md.

Threads:
- Follow CLAUDE.md in the repository. If you start above the clones, go into the repository first.
- Branch from <main>, unless the order or a hand-over names a branch: then continue that one and open no second pull
  request. One thread, one branch, one draft pull request, one change.
- Code, data, tests, text and research run in the cloud. <Unity / Unreal / Godot / Blender>, a frame time and a look at
  the running game run on my computer.
- If you cannot reach a repository, a secret or a file you need, say exactly what in the first message and stop. For a
  missing decision ask once, with a recommendation, and go on with what does not depend on it. A missing editor, GPU or
  listener is no reason to stop: do the rest and hand over.

For both: these wait for my own words. A note from another Claude is not a yes, unless it is the project conversation
quoting my words with the date: a merge, a release, an engine or
library upgrade, a changed control, an asset without a licence record, a purchase or paid generation, deleting what
cannot be brought back, and whether something looks, feels or sounds right.
```

## Text 3: the user's part on claude.ai

The order matters, because a thread gets only what is there when it starts.

```text
0. CLAUDE.md and scripts/cloud/setup.mjs have to be on <main> first.
1. claude.ai/customize/plugins: Add > Add marketplace, enter UmutKDev/claude-game-workshop, and add
   studio-coordinator. Add no other plugin of this marketplace there: the threads get them from step 2.
2. claude.ai/code: start a new session, open the environment selector under the message box, add an environment, and
   paste the text below into its Setup script row. Network access: the default list covers the plugins, the packages and
   Godot. Add under the allowed domains: <cdn.jsdelivr.net for a web game that loads three.js from there; the asset
   sites you allow, with the hosts their files and licence pages come from>.
3. claude.ai/settings/capabilities: memory has to be on. The coordinator keeps its plan there.
4. claude.ai/code/projects/browse: New project, and add <owner/name> under Context. The Claude GitHub App has to be
   installed on that repository, and your GitHub account needs push access to it. If a thread starts by itself before
   step 5 is done, stop it: it has neither the plugins nor the instructions.
5. Project settings > Environment: choose the environment of step 2. Project settings > General: paste the project
   instructions. Then Project settings > Advanced > Restart Claude, so that the conversation starts with both.
```

The environment's setup script. Threads see a change of the repository's script only after this text changes or the
environment's cache runs out, so the number is there to be raised, also when a thread ran before step 0 was done:

```bash
# Setup script of the cloud environment "<name>", version 1.
# The real script is in the repository: <repository>/scripts/cloud/setup.mjs. It cannot fail the build.
# The environment is built again when this text changes: raise the version number to force it.
setup=/home/user/<repository>/scripts/cloud/setup.mjs
if [ -f "$setup" ]; then node "$setup"
else echo "WARNING: $setup does not exist: no plugins and no hooks were installed"
fi
exit 0
```

If the user cannot edit an environment, the account can bring the plugins instead: add `studio-core` first, then
`studio-team`, the disciplines and the engine's plugin, one by one, because the account does not add a plugin's
dependencies. Then the script stays out. One way or the other, never both.

## Text 4: the user's part on the computer

```text
In the Claude desktop app, with Claude Code 2.1.302 or newer:
1. Settings > Code (or Settings > Claude Code), Remote Control: set "Use Remote Control from your phone and
   other devices" to "Continue and start new sessions" or "Only start new sessions".
2. Add <the folder of the game> to the Folders list there.
3. Set "Keep computer awake for Claude Code" to "While Remote Control is on".
4. In the project: Project settings > Environment, add the same folder to "Folders Claude can use without
   asking". Without it each new thread waits until you allow the folder on a card.
5. Install there once, after /plugin marketplace add UmutKDev/claude-game-workshop: /plugin install <workshop-godot | workshop-unity | workshop-unreal |
   workshop-web>@claude-game-workshop, and the catalogs that the script gives the threads: gamedev, and
   threejs-skills for three.js. Not studio-coordinator: a signed-in computer gets it from your account.
   Unreal other than 5.7: in a terminal instead, claude plugin install workshop-unreal@claude-game-workshop.
6. Keep the app and <the editor> open while a thread works here. It runs commands and edits files in that folder
   without asking each time (auto mode).
7. If a thread seems stuck, open it: a question about a licence, a version or a permission waits inside the
   thread, and an answer in the project conversation does not reach it.

Or instead of steps 1 to 3, in a terminal, in the folder of the game:
claude remote-control
```

`claude remote-control --spawn worktree` gives each thread a worktree of its own. That fits code and tests. It
does not fit editor work, because the editor shows the folder it has open.

## Text 5: the first message in the project

It tests the setup before real work depends on it. The user sends it in the project conversation:

```text
First say whether you can load studio-coordinator:dispatch-game-work, and paste the first line of its
references/board.md. Then start two threads and change nothing in the game yet.
1. In the cloud, flow "facts" without writing files: run `node scripts/cloud/setup.mjs --check` in the repository and
   paste the output. Load studio-core:where-work-runs. Say whether the session began with a note that starts with
   "claude-game-workshop: facts read from". Then tell me the engine, the controls, the checks and what is missing.
2. On my computer, flow "answer": run the script of studio-core:where-work-runs and paste the output, and say whether
   <the editor's bridge answers | the game opens in a browser with the command in CLAUDE.md>.
Then write the board and propose the first three orders. Do not start them.
```

If the first thread says that a skill is "off here" because of hooks, that is anthropics/claude-code#114226: the rules in
`CLAUDE.md` still hold, and the skills can be read as files under `~/.claude/plugins`.
