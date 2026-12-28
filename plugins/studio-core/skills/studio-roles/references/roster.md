# Claude Code Game Studios: roster, skills and hooks

An inventory of Donchitos/Claude-Code-Game-Studios at tag v1.3.0, read on 2026-12-28. Use it to
name the few roles a task needs. Only names, tiers, frontmatter and the hook table were read for
this list. The body of each agent and skill file was not, so open the file upstream before relying
on what a role does.

These counts are an inventory. They do not say how many tasks were completed or ran at once.

## Agents (49 files in `.claude/agents/`)

| Tier | Count | Names |
| --- | --- | --- |
| Leadership | 3 | `creative-director`, `technical-director`, `producer` |
| Department leads | 8 | `game-designer`, `lead-programmer`, `art-director`, `audio-director`, `narrative-director`, `qa-lead`, `release-manager`, `localization-lead` |
| Specialists | 23 | `systems-designer`, `level-designer`, `economy-designer`, `gameplay-programmer`, `engine-programmer`, `ai-programmer`, `network-programmer`, `tools-programmer`, `ui-programmer`, `technical-artist`, `sound-designer`, `writer`, `world-builder`, `qa-tester`, `performance-analyst`, `devops-engineer`, `analytics-engineer`, `ux-designer`, `prototyper`, `security-engineer`, `accessibility-specialist`, `live-ops-designer`, `community-manager` |
| Engine leads | 3 | `godot-specialist`, `unity-specialist`, `unreal-specialist` |
| Godot specialists | 4 | `godot-gdscript-specialist`, `godot-csharp-specialist`, `godot-shader-specialist`, `godot-gdextension-specialist` |
| Unity specialists | 4 | `unity-dots-specialist`, `unity-shader-specialist`, `unity-addressables-specialist`, `unity-ui-specialist` |
| Unreal specialists | 4 | `ue-gas-specialist`, `ue-blueprint-specialist`, `ue-replication-specialist`, `ue-umg-specialist` |

Facts from the agent files' frontmatter:

- Models: the three leadership agents ask for `opus`, 16 agents ask for `sonnet`, 30 inherit the
  session's model.
- Five agents preload skills by bare name: `game-designer` (`balance-check`), `lead-programmer`
  (`tech-debt`), `producer` (`scope-check`, `estimate`), `qa-lead` (`bug-report`,
  `release-checklist`), `release-manager` (`release-checklist`, `write-changelog`, `patch-notes`).
  An agent file copied alone, without those skills, points at things that are not there.
- `prototyper` runs in an isolated worktree.
- Two names also exist in this marketplace with a plugin prefix: `render-pipeline:technical-artist`
  and `game-audio:sound-designer`. In a project that holds the template, the unprefixed name is the
  template's agent.

## Skills (75, plus 3 aliases)

Grouped as the upstream README groups them. In the template they are project skills with bare
names (`/prototype`), not plugin skills.

| Group | Skills |
| --- | --- |
| Make a game | `prototype`, `cut` |
| Onboarding and navigation | `start`, `next-step`, `project-stage-detect`, `setup-engine`, `adopt`, `project-settings` |
| Game design | `brainstorm`, `map-systems`, `design-system`, `quick-design`, `review-all-gdds`, `propagate-design-change` |
| Art and assets | `art-bible`, `asset-spec`, `asset-audit` |
| UX and interface design | `ux-design`, `ux-review` |
| Architecture | `create-architecture`, `architecture-decision`, `architecture-review`, `create-control-manifest` |
| Stories and sprints | `create-epics`, `create-stories`, `dev-story`, `sprint-plan`, `sprint-status`, `story-readiness`, `story-done`, `estimate` |
| Reviews and analysis | `design-review`, `code-review`, `balance-check`, `content-audit`, `scope-check`, `perf-profile`, `tech-debt`, `gate-check`, `consistency-check`, `security-audit` |
| QA and testing | `qa-plan`, `smoke-check`, `soak-test`, `regression-suite`, `test-setup`, `test-helpers`, `test-evidence-review`, `test-flakiness`, `skill-test`, `skill-improve` |
| Production | `milestone-review`, `retrospective`, `bug-report`, `bug-triage`, `reverse-document`, `playtest-report` |
| Release | `release-checklist`, `launch-checklist`, `write-changelog`, `patch-notes`, `hotfix`, `day-one-patch` |
| Creative and content | `vertical-slice`, `onboard`, `localize` |
| Team orchestration | `team-combat`, `team-narrative`, `team-ui`, `team-release`, `team-polish`, `team-audio`, `team-level`, `team-live-ops`, `team-qa` |

The three aliases are old names that print one line and run the new skill: `changelog` runs
`write-changelog`, `help` runs `next-step`, `settings` runs `project-settings`. That is why the
folder count is 78 while the card in post 16 reads 75.

Entry points the upstream README names: `/prototype` with an idea, `/start`, `/next-step`,
`/brainstorm`, `/setup-engine`, `/project-stage-detect`. For existing code: `/adopt`,
`/project-stage-detect`, `/prototype --from <path>`.

## Hooks that start running once `.claude/settings.json` is in the project

Fifteen scripts are wired. They are Bash scripts; on Windows they need Git Bash. They run in
addition to the hooks of this marketplace's plugins.

| Script | Event | What it does |
| --- | --- | --- |
| `session-start.sh` | SessionStart | Prints branch, recent commits, sprint and milestone, a preview of the session state file and an update notice |
| `detect-gaps.sh` | SessionStart | Suggests `/start` in a fresh project and `/reverse-document` when code exists without design documents |
| `validate-commit.sh` | PreToolUse, shell | On `git commit`: checks hardcoded values, TODO format, JSON validity and design-document sections |
| `validate-push.sh` | PreToolUse, shell | Warns on a push to a main or release branch, on tags, merges and release commands |
| `validate-registry.sh` | PreToolUse, Write or Edit | Warns when one of its registry files loses or renumbers an entry |
| `validate-write.sh` | PreToolUse, Write or Edit | Warns, never blocks: never-overwrite files, config guard, prototype boundary, localisation freeze |
| `validate-read.sh` | PreToolUse, Read | Blocks a whole-file read of a document over 40 KB under `design/`, `docs/architecture/` or `production/session-state/` and returns its headings |
| `validate-assets.sh` | PostToolUse, Write or Edit | Checks data JSON under the asset folders and asset naming in a Godot `assets/` folder |
| `validate-skill-change.sh` | PostToolUse, Write or Edit | Advises `/skill-test` after a change under `.claude/skills/` |
| `notify.sh` | Notification | Shows a Windows toast; does nothing on macOS and Linux |
| `pre-compact.sh` | PreCompact | Appends a line to a compaction log under `production/session-logs/` |
| `session-stop.sh` | Stop | Writes a session log and archives the session state file |
| `log-agent.sh` | SubagentStart | Appends to an agent audit log |
| `log-agent-stop.sh` | SubagentStop | Completes the audit record |
| `validate-agent-artifact.sh` | SubagentStop | Warns when a subagent did not write the file its brief named |

The same settings file carries 31 allow rules and 130 deny rules for permissions, and a status
line. Tell the user this before they bring the file into an existing project.

## Folders the template expects in the project

`CLAUDE.md`, `project.yaml`, `.claude/`, a code root (`src/`, `Assets/` for Unity, `Source/<Module>/`
for Unreal), `assets/`, `design/`, `docs/`, `tests/`, `tools/`, `prototypes/`, `production/` and
`studio-tests/`. Its skills refer to paths such as `design/gdd`, `production/qa` and
`docs/architecture`. This marketplace keeps its own records under `game-records/`, a folder name the
template does not use.
