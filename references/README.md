# Reference registry

`registry.json` keeps every repository and site that the source document (`docs/source/source-notes.md`) names in one place. The extra sources found during the review are here too. Each entry gives the address of the source, how the marketplace links it, the commit it is pinned to, its licence and its known caveats.

This folder holds no file of another repository. The marketplace links; it does not copy.

## What is in the registry?

| Field | Meaning |
| --- | --- |
| `id`, `name`, `url` | The identifier, name and address of the source |
| `kind` | The kind of source |
| `link` | How the marketplace links the source |
| `used_by` | The plugin of ours that uses the source, or a list of them. The field is absent when no plugin uses it. |
| `marketplace_entry` | The name of the marketplace entry. Only marketplace entries have it. |
| `pin` | The full 40-character id of the commit the entry is pinned to. In most entries it is the commit that was reviewed. In the `unity-agent-plugin` and `unreal-engine-skills-for-claude-code` entries the repository was not read. The id there is the commit that Anthropic's official marketplace listed. Sites do not have this field. |
| `pinned_ref`, `commit_date` | Where the commit was taken from, and its date |
| `license`, `license_parts` | The licence, in the form the source writes it. When parts of a repository carry different terms, `license_parts` lists each part separately. |
| `in_source_document`, `posts` | Whether the source document names the source and, if it does, in which post |
| `caveats` | What must be known before the source is used |

`kind` takes one of these values:

| Value | Meaning |
| --- | --- |
| `claude-plugin-source` | A skill repository that Claude Code can install as a plugin |
| `mcp-server` | An MCP server that connects an editor to Claude |
| `editor-plugin` | A plugin installed inside the game editor |
| `project-template` | A project template that a project starts from by cloning it |
| `gpu-tool` | A standalone generation tool that needs a graphics card |
| `asset-site` | A site that offers models, textures or sounds |
| `extra-not-in-source-document` | A source the document does not name, found during the review |

The `cited_only` list holds the addresses the document only cites: licence texts, the tools the document used for its own measurements, and technical reference pages. The marketplace does not link these.

The facts in the registry were read from primary sources on the date in the `checked` field. None of the sources in the registry was run, except the TypeScript server that `typescript-lsp` starts. The two entries on language servers were added on 2026-12-29; what was read and seen for them is in their `caveats`. Before that, only the two marketplace entries `gamedev` and `threejs-skills` were installed once from this marketplace into an isolated configuration. In both cases the installation brought the pinned commit of the registry. The `claude plugin details` command listed 83 skills for `gamedev` and 18 for `threejs-skills`. None of these skills was run in a session. None of the other sources was installed. The details are in the `caveats` field of those two entries. A fact that could not be read stands in the registry as "Not read".

## Four ways of linking

| `link` value | What it means | Example |
| --- | --- | --- |
| `marketplace-entry` | The repository is an entry with a pinned commit in `.claude-plugin/marketplace.json`. The user installs it from this marketplace, and the content comes from its own repository. | `gamedev`, `threejs-skills`, `gdscript-lsp`, `find-skills` |
| `bundle-dependency` | Our bundles name a plugin of another marketplace as a dependency. The installation follows the version that marketplace offers; the pin in the registry only says which commit was read. | `workshop-web` with `typescript-lsp` of Anthropic's official marketplace |
| `bridge-plugin` | One of our plugins connects to a tool the user installed. No file of the tool is in this repository. | `engine-godot` with Godot MCP |
| `guide-only` | We only describe the source. A skill explains its limits and how it is used. The marketplace installs nothing and connects to nothing. | `gen-media` with ACE-Step 1.5 |

[docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) explains which way was chosen for each source and why.

## Checking the pins again

```bash
node scripts/verify-references.mjs
```

The script asks every repository that has a commit id for its current HEAD with `git ls-remote` and compares it with the `pin` in the registry. It is the only script in the repository that uses the network, and it runs only when you run it. It changes no file.

| Output | Meaning | What should you do? |
| --- | --- | --- |
| `HEAD is the pin` | The repository is still at the commit in the registry. | Nothing. |
| `HEAD has moved` | The repository has new commits. | This is not an error. Follow the steps below if you want to update. |
| `unreachable` | The repository did not answer within 10 seconds, or the address is no longer valid. | Check your connection and the address. |

The script normally exits with code 0. With the `--strict` option it exits with code 1 when a repository cannot be reached.

## Updating a commit

A pin means "we read this version". Two entries are outside this: the `unity-agent-plugin` and `unreal-engine-skills-for-claude-code` repositories were not read, and their ids are the commits the official marketplace listed. Do not change an id before you have read the new commit.

1. Read the difference between the old commit and the new one. Look at whether the licence, the installation steps and the skill names changed.
2. In `registry.json`, update the `pin`, `commit_date` and `checked` fields. Write all 40 characters of the id. If the difference calls for it, correct the `license` and `caveats` fields too.
3. If the source is a marketplace entry, set the `sha` value in `.claude-plugin/marketplace.json` to the same commit. In the `gamedev` entry also correct the list of skill paths to match the new commit.
4. If the `gamedev` repository added a skill or renamed one, update the `TAKEN_SKILL_NAMES` list in `scripts/validate.mjs`.
5. Generate the catalog again with `npm run catalog`, then run `npm run check`.

`npm run check` fails when the `sha` in the marketplace and the `pin` in the registry differ.

## Adding a new source

- Read the facts from a primary source: the repository itself, the licence file, the official documentation. Do not write what a summary or a promotional text says without confirming it.
- Take the commit id from the repository itself and write it without shortening it.
- Write the licence in the form the source writes it. When the repository carries more than one set of terms, enter each of them separately in the `license_parts` field.
- Each `caveats` item is one or two sentences and rests on something you read. Make an item of a fact you could not read as well, and say that it was not read.
- If you need a local clone to read a repository, clone it under `references/vendor/`. That folder is in `.gitignore`, so it does not enter a commit.
