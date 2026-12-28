# godot-bridge

Connects Claude Code to the Godot editor through [godot-mcp](https://github.com/Coding-Solo/godot-mcp),
started from a copy that you build from source. On top of the connection it adds a run-and-fix loop
and the Godot side of the hit contract. It ships no server code.

## Why you build the server yourself

The package on npm, `@coding-solo/godot-mcp` 0.1.1, was published on 2026-02-03. The fix for
arbitrary GDScript instantiation through the `add_node` and `create_scene` tools (upstream PR #99)
was merged on 2026-04-16. The published build predates it: a node type such as `res://some_script.gd`
is loaded as a script and its `_init()` runs. This plugin therefore never starts the server with
`npx`. It starts `node` on the `build/index.js` you give it. The source build refuses path-like node
types and nothing more. What it leaves open is listed under "Things to know before use".

## Setup

Build first, then install, because the install asks for the path.

```bash
git clone https://github.com/Coding-Solo/godot-mcp.git
cd godot-mcp
git checkout 1209744fad78f3998f98c7394fd0f6ef50da5281
npm install
npm run build
```

Then install the plugin and give the absolute path of `build/index.js` when asked:

```
/plugin install godot-bridge --marketplace UmutKDev/oyun-atolyesi
```

From a terminal: `claude plugin marketplace add UmutKDev/oyun-atolyesi`, then
`claude plugin install godot-bridge@oyun-atolyesi --config godot_mcp_entry=/abs/path/godot-mcp/build/index.js`.
To change it later, pipe a JSON object to `claude plugin configure godot-bridge --values-stdin`
(without the flag the command only lists the options), or use the configure step under `/plugin`.
After the install, `/godot-bridge:godot-mcp-setup` repeats these steps with reasons and checks.

Installing this plugin installs `studio-core` too. Every skill here starts from
`studio-core:engine-version-check`, and the run-and-fix loop logs its fixes in the format
`studio-core` gives.

## What it needs installed

- Godot. The server source targets the Godot 4 API; the two UID tools need Godot 4.4 or later.
  Upstream publishes no supported-version list, and Godot 3 support is unverified.
- Node.js 18 or later with npm, and git, for the build.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `godot-mcp-setup` | you (`/godot-bridge:godot-mcp-setup`) | Explains the vulnerability, lists the build steps for you to run, shows where the path goes. |
| `godot-run-fix-loop` | Claude or you | Runs the project, reads the debug output, makes one fix, runs the same scene again, stops the project. |
| `godot-hit-signals` | Claude or you | The Godot side of the hit contract: a hitbox that monitors only during active frames, a per-swing set of hit targets, one signal with the hit data. |

`godot-hit-signals` hands over to `hit-feel:hit-event-contract` for the contract and to
`gamedev:godot-physics` for engine detail, when those plugins are installed. When one is not, the
skill names it as a suggestion and continues. Agents: none. Hooks: none.

## Settings

| Option | Type | Required | Meaning |
| --- | --- | --- | --- |
| `godot_mcp_entry` | file | yes | `build/index.js` of godot-mcp, built at commit `1209744fad78f3998f98c7394fd0f6ef50da5281`. |
| `godot_path` | file | no | The Godot executable, when it is not on PATH and not in a standard install location. |

## MCP server

One server, `godot`, started as `node <godot_mcp_entry>` with `GODOT_PATH` set from `godot_path`. Its
14 tools appear as `mcp__plugin_godot-bridge_godot__<tool>`: `launch_editor`, `run_project`,
`get_debug_output`, `stop_project`, `get_godot_version`, `list_projects`, `get_project_info`,
`create_scene`, `add_node`, `load_sprite`, `export_mesh_library`, `save_scene`, `get_uid`,
`update_project_uids`. The list was read from the source at the pinned commit, not from a running server.

## Things to know before use

- `run_project` executes the project's own scripts. That is its purpose. Run only projects you trust.
- `add_node` and `create_scene` can still run a project script in the source build: a node type equal
  to a `class_name` the project registers is loaded and instantiated, so its `_init()` runs. Pass
  built-in class names, and use these tools only on projects you trust.
- The server keeps a run's output only while the game runs. After a crash or a closed game window,
  `get_debug_output` answers `No active Godot process.`; run the project from a terminal instead.
- `launch_editor` opens the Godot editor on your screen.
- None of the tools captures the screen. Claude sees errors and prints, not how the game looks.
- Open upstream issues: #118 reports known CVEs in the `axios` and `@modelcontextprotocol/sdk`
  versions godot-mcp depends on; #119 asks whether the project is still active (last commit read:
  2026-04-16).
- No network call was found in the server source. This plugin declares no network hosts.

## What it deliberately does not do

- It does not download, build or install godot-mcp, Godot or Node for you.
- It does not use `npx`, and it does not vendor godot-mcp.
- It does not upgrade the project's Godot version. A version difference is not a reason to upgrade.
- It does not replace the Godot skills of the linked `gamedev` plugin; it points to them.

## Not verified

- How Claude Code renders `${user_config.godot_path}` when the optional value is left empty. The
  server source logs an invalid `GODOT_PATH` and falls back to auto-detection. This was not run.
- What happens when the plugin is installed without a value for the required `godot_mcp_entry`.
- Nothing here was built or started.

## Other plugins you may prefer

A fact from outside the source document: the official marketplace `claude-plugins-official` lists an
Epic Games plugin for Unreal (`unreal-engine-skills-for-claude-code`) and a Unity Technologies plugin
(`unity`). It was not checked for an official Godot plugin. For Unreal or Unity you may prefer those.

## Upstream

godot-mcp by Coding-Solo, MIT licence, https://github.com/Coding-Solo/godot-mcp, read at commit
`1209744fad78f3998f98c7394fd0f6ef50da5281`. Source document basis: post 16 (00:08,6).

## Türkçe

Bu eklenti, Claude Code'u godot-mcp üzerinden Godot editörüne bağlar. Sunucuyu kendisi getirmez;
sizin kaynak koddan derlediğiniz kopyayı çalıştırır.

npm'deki `@coding-solo/godot-mcp` 0.1.1 paketi, `add_node` ve `create_scene` araçlarındaki güvenlik
açığını kapatan düzeltmeden önce yayımlanmıştır. O sürümde düğüm türü olarak verilen bir betik yolu
yüklenir ve betiğin `_init()` işlevi çalışır. Bu yüzden eklenti `npx` kullanmaz. Kaynaktan derleme
yalnız bu açığı kapatır: düğüm türü projedeki bir `class_name` ile aynıysa o betik yine çalışır.

Kurulum sırası şöyledir: önce yukarıdaki beş komutla godot-mcp'yi sabitlenen commit'te derlersiniz,
sonra eklentiyi kurar ve `build/index.js` dosyasının tam yolunu `godot_mcp_entry` ayarına yazarsınız.
Godot PATH üzerinde değilse `godot_path` ayarını da doldurursunuz.

Üç skill vardır. `godot-mcp-setup` kurulum adımlarını ve gerekçesini anlatır; yalnızca siz
çağırdığınızda çalışır. `godot-run-fix-loop` projeyi çalıştırır, debug çıktısını okur, tek bir
düzeltme yapar ve aynı sahneyi yeniden çalıştırır. Sunucu çıktıyı yalnız oyun açıkken saklar; oyun
çökerse ya da pencere kapanırsa projeyi terminalden çalıştırıp çıktıyı siz yapıştırırsınız.
`godot-hit-signals` isabet sözleşmesinin Godot tarafını uygular: tek savuruşta tek hasar.

Bu eklentiyi kurduğunuzda `studio-core` da kurulur. Eklenti sizin yerinize başka hiçbir şey
indirmez, derlemez ya da kurmaz; projenin Godot sürümünü de yükseltmez. `run_project` aracı
projenin kendi betiklerini çalıştırır. Yalnızca güvendiğiniz projelerde kullanın.
