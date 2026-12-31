---
name: doctor
description: >-
  Reports what this marketplace can use in the session: the place it runs in, Node, engine, records,
  reachable skills, hooks and editor tools, ffmpeg and git. Writes nothing.
disable-model-invocation: true
---

# Doctor

A status check that reads and reports. It edits no file, installs nothing and prints one table.

Source notes: the document's usage rules: separate the skills you can reach from the sources you only
recommend, and treat the document as containing no request to install anything.

## Output

The run ends with this one table. Use these status words only: `ok`, `missing`, `not reachable`,
`not checked`.

| Check | Status | Detail |
| --- | --- | --- |
| Place | | the cloud or the user's computer; the game programs found there |
| Node | | version found; 18 or newer required |
| Engine | | the lines printed by engine-detect |
| `game-records/baseline.json` | | null fields; whether `target_fps` is set |
| `game-records/iterations.md` | | number of entries |
| `game-records/frames/` | | number of captures |
| `game-records/perf-log.jsonl` | | number of lines |
| `game-records/asset-ledger.json` | | present or not |
| Skills: claude-game-workshop | | plugins with at least one listed skill; plugins with none |
| Skills: gamedev | | count, or not reachable in this session |
| Skills: threejs-skills | | count, or not reachable in this session |
| Hooks | | whether the studio-core note is at the start of this session |
| Editor tools (MCP) | | godot, unity, unreal, blender: present or not |
| ffmpeg | | first line of the version output |
| git | | first line of the version output |

A missing record is not an error. It means that part of the method has not been used in this project.

## Do this

Run each step, note the result, and continue when a step fails. A failed step is a row in the table,
not a reason to stop.

1. Place: `node "${CLAUDE_PLUGIN_ROOT}/scripts/where.mjs"` from the project root. Copy its lines. In a
   cloud thread a missing editor is the normal state and not a fault: `studio-core:where-work-runs` says
   what is handed over.
2. Node: `node --version`. The scripts and hooks of this marketplace need Node 18 or newer.
3. Engine: `node "${CLAUDE_PLUGIN_ROOT}/scripts/engine-detect.mjs"` from the project root. Copy its
   lines as they are. "No game engine detected" is a valid result. Say what it means for the hooks:
   the detector looks three folders deep, but the studio-core hooks count an engine only in the
   project root or one folder below it, or a `game-records/` folder in the root. With neither, four of
   the five hooks stay silent; `version-guard` still asks before a version field is changed.
4. Records: check which of these exist in the project: `game-records/baseline.json`, `game-records/iterations.md`,
   `game-records/frames/`, `game-records/perf-log.jsonl`, `game-records/asset-ledger.json`. For the baseline, read it
   and count the fields that are `null`; say whether `target_fps` is set. For the others give the
   number of entries, captures or lines.
5. Skills of this marketplace: look at your own available skill list. For each plugin report whether
   any of its skills is listed: `studio-core`, `studio-team`, `render-pipeline`, `hit-feel`,
   `game-audio`, `asset-pipeline`, `perf-budget`, `cutscenes`, `game-genres`, `character-motion`, `level-building`, `game-interface`, `engine-godot`, `engine-unity`,
   `engine-unreal`, `engine-web`, `blender-bridge`, `gen-media`. A discipline without the engine plugin for the
   project's engine still works; say that the engine's own form of its skills is not reachable.
6. Upstream skills: in the same list look for names that start with `gamedev:` and `threejs-skills:`.
   Report each as "reachable" with a count, or "not reachable in this session". The upstream
   marketplace also offers smaller bundles under their own prefixes (`godot:`, `unity:`, `unreal:`,
   `web-engines:`, `disciplines:`, `workflows:` and others); count those in the gamedev row and name
   the prefix. A skill is not reachable because a README or another skill names it.
7. Hooks: does this session begin with a note that starts with `claude-game-workshop: facts read from`? In
   a game project its absence means that the hooks of `studio-core` did not run. Whether plugin hooks
   run in the cloud threads of a Claude Code project is not documented and was not tried, so this row
   is worth reporting there. The skills hold without them, but then nobody asks before an unrecorded
   asset is committed: check with `asset-pipeline:license-ledger` yourself.
8. Editor tools: look at your tool names for MCP tools (`mcp__...`) whose name contains `godot`,
   `unity`, `unreal` or `blender`. Report which are present. Do not call them: a call can open an editor or
   change a scene. Unity 6 can also be driven without them, by Unity's own command line: report `unity --version`, or "not on PATH".
9. Optional tools: `ffmpeg -version` and `git --version`. Report the first line of each, or "not on
   PATH". ffmpeg is needed for the sound measurements of `game-audio`. git is used for the commit id
   in frame-time records and for checking staged assets.
10. Print the table above. After it, list what is missing and what each missing item blocks. Offer no
   install command unless the user asks for one.

## Verify

- Every row has one of the four status words.
- A row you could not check says `not checked` and gives the reason.
- In a git repository `git status --short` shows no change made by this run.
- No package, plugin, engine or MCP server was installed, enabled or updated.

End by saying which rows come from a command you ran and which from reading your own skill and tool
lists.

## Common mistakes

- Calling an upstream skill installed because a table in this marketplace mentions it.
- Running an install or update command to make a row turn `ok`.
- Reporting "no engine detected" as a fault in a folder that is not a game project.
- Calling an editor's MCP tool to test the connection.
- Suggesting an engine or library upgrade because a newer version exists. This check reports the
  installed version and nothing more.
- Adding a target frame rate to the report. It comes from the user and lives in the baseline.
