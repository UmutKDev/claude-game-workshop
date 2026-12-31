---
name: web-version-facts
description: >-
  Reads the three.js revision a project really has, from the lockfile or the import map, keeps it,
  and checks APIs from guidance for another revision. Use when three.js code is about to change, an
  import fails after a copied example, or an upgrade is proposed to match a skill. Not for other
  engines (studio-core:engine-version-check).
---

# Web version facts

The project's three.js revision is read from the project, kept as it is, and every API taken from
guidance for another revision is checked against the installed one before use. The skill pack and
the library are two separate things with two separate versions.

Source notes: the tools table row for Three.js Skills (posts 03, 08 and 11), the paragraph on version mismatch, and post 08 (image 10) with post 11 (card 12).

## Who targets which revision

Read on 2026-12-28. Every row except the first can change; check again before relying on it.

| Source | three.js it targets | Where that is stated |
| --- | --- | --- |
| The project | read it, step 1 | lockfile, or the import map URL |
| threejs-skills (CloudAI-X/threejs-skills) | r188, npm `three@0.188` | its README and the opening of each skill |
| The three.js skills in the gamedev plugin | r188, npm 0.188.0 | upstream `docs/VERSION-SUPPORT.md` |
| Claude Code Game Studios, three.js starter | 0.186.1 | its starter `package.json` at v1.3.0 |
| The Three.js Skills image in post 08 | r186 | the source document |
| The slice template in this plugin | 0.188.0 | the import map in its `index.html` |

npm version `0.N.x` is revision `rN`. Posts 08 and 11 show the same Three.js Skills repository; it
is one tool, not two.

## Do this

1. Read the installed revision (`studio-core:engine-version-check` does this for every engine). By
   hand, use the first of these that exists:
   - the lockfile entry for `three` (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`);
   - `node_modules/three/package.json`, field `version`;
   - the `three@<version>` part of an import map or CDN URL in the HTML;
   - at run time, `THREE.REVISION`.
   The range in `package.json` (for example `^0.186.0`) is a request, not the installed version.
2. Keep that revision. A difference from a version named in a skill, a post or a template is not a
   reason to upgrade. Report the difference to the user and change nothing. If the user asks for an
   upgrade, treat it as its own task with its own before and after check.
3. Note which revision each piece of guidance targets before using it (table above). Same revision:
   use it. Different revision: go to step 4 for every API name you take from it.
4. Check the name against the installed package before writing it into the project:
   - a core class: search `node_modules/three/build/` for its export;
   - an addon: check that the file exists under `node_modules/three/examples/jsm/`;
   - no local package (CDN only): the names cannot be confirmed from the project's files. Say
     which ones, and ask before you fetch the three.js migration guide or, unless the page itself loads it from there, the library file from the
     network. Without a yes, report them as unconfirmed.
5. Load addons from the same version as the core. When an addon is used, the import map needs a
   `three/addons/` entry next to `three`, and both must point at one version.
6. For API detail, hand over. If the threejs-skills plugin is installed, also load the matching
   skill, starting with `threejs-skills:threejs-fundamentals`; if the gamedev plugin is installed,
   `gamedev:threejs-scene-setup`. If neither is installed, name them to the user as suggestions and
   continue. Both target r188, so step 4 applies to a project on any other revision.
7. After an edit, if the `typescript-lsp` plugin of the official marketplace is installed, read the
   errors it returns. It covers `.ts` files, and `.js` files that start with `// @ts-check`. An
   answer that no definition was found for a name from `node_modules` proves nothing, because Claude
   Code leaves git-ignored files out; step 4 is the check for a name. If the plugin is not
   installed, name it to the user as a suggestion and continue. Conditions:
   `references/language-server.md`.

## Differences the linked skills report

These lines come from the linked skills as read on the date above. They show the kind of difference
to look for. They are not a complete list, and each one still needs step 4 in the project.

| Reported by | Statement |
| --- | --- |
| `gamedev:threejs-materials-lighting` | r188 removed `SSAOPass`, `SAOPass`, `GTAOPass`, `SSRPass`, `TAARenderPass`, `Refractor` and `Water2`; `UnrealBloomPass`, `OutputPass`, `Reflector` and `Water` remain |
| `gamedev:threejs-scene-setup` | `THREE.Timer` replaces `THREE.Clock`, which is deprecated from r183 |
| `gamedev:threejs-scene-setup` | the `postprocessing` package 6.39.6 requires three below 0.188. Out of date since 6.39.7 of 2026-12-31, which declares support for 0.188 |

The source document links the `SSRPass` documentation for screen-space reflections, and the r188
guidance reports that class as removed. Reading the revision first is what catches a conflict like
this before code is written.

## Verify

- You can name the installed revision and the file it was read from.
- The version lines in `package.json`, the lockfile and the import map are unchanged after your work
  (`git diff` on those files shows nothing).
- Each API taken from guidance for another revision is listed as confirmed in the installed package,
  or as not confirmed.
- The browser console shows no warning about more than one three.js instance being imported.

Report which of these you ran and which you could not. An API you did not confirm is reported as
unconfirmed, not as working.

## Common mistakes

- Reading the range in `package.json` as the installed version.
- Upgrading three.js because a skill, a post or a template names a newer revision.
- Pasting an r188 snippet into an r186 project, or the other way round, without step 4.
- Mapping `three/addons/` to a different version than `three`.
- Treating an update of the skill pack as an update of the library, or the reverse.
