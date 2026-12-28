---
name: studio-roles
description: >-
  Weighs whether a task needs roles from the upstream Claude Code Game Studios template and, if it
  does, gives the user the setup commands to run, with what each overwrites. Use when the user
  mentions a 49-agent studio or asks to adopt that template. Not for this marketplace's own roster
  of roles and design documents (studio-team:team-roster).
---

# Studio roles

Roles are considered one task at a time, and only the ones that task needs. Nothing is cloned,
checked out or copied by Claude: the user runs the commands after hearing what they change. A role
count is never presented as a capability.

Source notes: post 16 (00:43.2), the "Choosing an engine and tools" row for Claude Code Game Studios, and the claim check "16 · The number of roles in a template does not measure workforce".

## What the template is

Facts read from the repository on 2026-12-28, at tag v1.3.0. They can change; say when they were
read.

| Fact | Detail |
| --- | --- |
| Kind | A project template that is cloned to start a project. It is not an installable plugin: it has no `.claude-plugin` folder and no plugin manifest. |
| Agents | 49 agent files in `.claude/agents/` |
| Skills | 78 skill folders in `.claude/skills/`: 75 skills and 3 deprecated aliases |
| Hooks | Bash scripts wired in `.claude/settings.json`, which also sets permission rules and a status line |
| Layout it assumes | `CLAUDE.md`, `project.yaml` and `.claude/` at the project root, with Claude Code started in that folder |
| Default path in v1.3.0 | `/prototype` with minimal rigor. The agent hierarchy is an opt-in studio mode. |
| Engines | Web (the default for a new project), Godot 4, Unity, Unreal Engine 5 |
| Versions it pins | three.js starter `three` 0.186.1; engine reference Godot 4.7, Unity 6.3 LTS, Unreal Engine 5.8 |
| Needs | Git, Claude Code, Python 3, Bash (Git Bash on Windows); a Chromium-family browser for `/prototype` |
| Licence | MIT |

The roster, the skill groups and what each wired hook does are in `references/roster.md`.

## The two cautions from the source document

1. **A role count does not measure work done.** The card in post 16 reads 49 agents and 75
   workflow skills. That inventory does not show how many tasks were completed, or completed at
   the same time. Never tell the user that 49 agents means 49 jobs running.
2. **Consider only the roles a real task needs.** Start from the task, not from the roster.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. Note whether the project root already has `CLAUDE.md`, `project.yaml` or a
   `.claude/` folder.
2. Name the task in one sentence. List the roles it needs and give a reason for each. Zero is a
   valid answer: a hit that lands twice needs `hit-feel:hit-event-contract`, not a studio. If the
   answer is zero, say so and stop here. Answer in the user's language.
3. Check whether an agent of this marketplace already covers the need before reaching for the
   template: triage (`studio-core:triage-lead`), checking a report (`studio-core:evidence-auditor`),
   one visual layer (`render-pipeline:technical-artist`, `render-pipeline:frame-reviewer`), hit code
   (`hit-feel:combat-feel-engineer`, `hit-feel:hit-contract-auditor`), impact sound
   (`game-audio:sound-designer`), measurement (`perf-budget:perf-analyst`), asset search
   (`asset-pipeline:asset-librarian`), browser playtest (`engine-web:web-playtester`). For studio
   roles (direction, production, design, art, audio, QA) and the design document each owns: if the
   `studio-team` plugin is installed, load `studio-team:team-roster`. An agent is available only
   when its plugin is installed; name the others as suggestions.
4. If roles from the template are still wanted, choose the least invasive way to use it:

   | Way | What happens | Risk |
   | --- | --- | --- |
   | Read one role upstream | The user opens the agent file in the repository and borrows its structure, with credit under MIT | None for the project |
   | New project from the template | The user clones it into a new folder | None for an existing project |
   | Existing repository | The user checks out the template's `.claude` folder into the repository | Overwrites files; see below |

5. Show the command, say what it changes, and wait for the user to run it. Do not run it.
6. Compare versions before any code is written. The template's three.js starter pins 0.186.1,
   while threejs-skills and the gamedev catalog write for r188. The installed version is the
   baseline; pick one revision and stay on it.

## Commands the user runs

Both are quoted from the upstream README and upgrade guide. They follow `main`, which was the same
commit as tag v1.3.0 when read.

New project:

```bash
git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git my-game
cd my-game
```

This creates a new folder holding the whole template. Nothing outside it changes. The hooks, deny
rules and permission mode load only when Claude Code starts in that folder; starting in a subfolder
such as `src/` skips them. Then the user runs `/prototype` with an idea, or `/start`.

Existing repository (upstream calls it selective checkout):

```bash
git remote add template https://github.com/Donchitos/Claude-Code-Game-Studios.git
git fetch template main
git checkout template/main -- .claude UPGRADING.md CHANGELOG.md docs/migration-guide-v1.1.md
```

Tell the user, before they run it:

- The third line replaces every file of the same path in the working tree and the index with the
  template's version, without asking: an existing `.claude/settings.json`, agents, skills and
  hooks of the same name, and a root `CHANGELOG.md` or `UPGRADING.md`. Uncommitted changes to
  those files are lost. Commit first, or work on a branch.
- The incoming `.claude/settings.json` brings 15 wired hooks, allow and deny permission rules and a
  status line. They take effect for the whole project.
- `CLAUDE.md` and `project.yaml` are not in the command. Upstream says to merge them by hand.
- It adds a git remote named `template`.
- Several template skills have generic names (`code-review`, `help`, `start`, `prototype`) and can
  shadow skills the project already has. This is a judgement from the names; it was not tested.

## Why it is linked by reference

This marketplace lists the gamedev and threejs-skills catalogs as plugin entries. It does not list
this template. Judging from its files, a plugin mount would load skills whose scripts, documents
and hooks are missing. This was concluded from reading the files, not from installing it:

- Its hooks live in `.claude/settings.json` and call scripts by project path. A plugin copy sits in
  the plugin cache, where those paths do not exist.
- 73 of its 78 skills read files under the project's own `.claude/` folder.
- Rules, `CLAUDE.md`, permission settings, the status line and `project.yaml` have no plugin
  equivalent.
- Its author presents it as a template to edit, which a versioned cache copy does not allow.

## Verify

- The reply names the task and each chosen role with its reason, or says no role is needed.
- No clone, checkout or copy was run by Claude. `git status --short` is unchanged by this skill.
- Before a selective checkout, the user was told which paths are overwritten and that uncommitted
  changes are lost.
- Counts are quoted as an inventory with the date they were read.
- Report which of these you checked and which you could not.

## Common mistakes

- Presenting 49 agents as 49 workers, or as throughput.
- Adopting a whole template to fix one bug.
- Trying `/plugin install` on it. It has no manifest.
- Running the selective checkout over uncommitted `.claude/` changes.
- Starting Claude Code in a subfolder of the template, where its hooks and deny rules do not load.
- Mixing the template's three.js 0.186.1 starter code with guidance written for r188.
