# blender-bridge

Keeps a model usable on its way from Blender into a game engine. It checks scale, axes, origin,
material mapping, density, texture size and naming before export and after import, and it gives
Claude a staged way to build a scene through the Blender MCP server you already have.

It ships no MCP server. Two different Blender MCP servers exist, both default to the same port and
both name their server `blender`, and many people already have one connected. You choose and
install one; this plugin works with whichever is there.

```
/plugin install blender-bridge --marketplace UmutKDev/oyun-atolyesi
```

Installing this plugin installs `studio-core` too. Every skill here starts from
`studio-core:engine-version-check` and uses the fixed frame and the entry format that plugin gives.

## What is not installed

| Not installed by this plugin | What you do yourself |
| --- | --- |
| Blender | Install it. The official MCP add-on needs 5.1.0 or later, the community one 3.0 or later |
| A Blender MCP server and its add-on | Choose one, install it from its upstream, and connect it to Claude Code |
| Python and `uv` | Both servers need Python 3.10 or later and `uv` |
| A game engine | The "after import" half of the export check needs your project open in its engine |

Without a connected Blender server the skills still work as checklists: Claude tells you which
values to read in Blender and what to compare them with.

## Skills

All four are loaded by Claude when the situation fits, and you can call any of them by name.
None is a user-only action.

| Skill | What it does |
| --- | --- |
| `blender-mcp-options` | Compares the official Blender Lab MCP and the community mcp-for-blender, and tells from the tool names in the session which one is connected. |
| `blender-export-check` | Seven checks before export and after import: applied scale and real size, up and forward axis, origin, material mapping, polygon density, texture size, naming. One sample asset goes first. |
| `blockout-to-model` | Builds a Blender scene in stages: primitive volumes, models, materials, light, effects last. One change per step, one viewport capture from the same camera after each. |
| `polyhaven-in-blender` | Imports one Poly Haven asset through the connected server's asset tools, after your yes to the search and to the download, checks it, and records source and licence in the asset ledger. Stops if the server has no such tool. |

Agents: none. Hooks: none. Settings: none. MCP servers: none.

## The two Blender MCP servers

Read from upstream on 2026-12-28; nothing was installed or run. `blender-mcp-options` holds the
full comparison.

| | Official Blender Lab MCP | Community mcp-for-blender |
| --- | --- | --- |
| Source | projects.blender.org/lab/blender_mcp | github.com/ahujasid/mcp-for-blender |
| Licence | GPL-3.0-or-later | GPL-3.0-or-later since 2.4.0 (MIT before) |
| Minimum Blender | 5.1.0 | 3.0 |
| Asset and generation services | none | Poly Haven, Sketchfab and others |
| Telemetry | none found in the files read | on by default; off with `DISABLE_TELEMETRY=true` |

Three things hold for both:

- Each has a tool, `execute_blender_code`, that runs Python inside your Blender. Save your file
  before Claude uses it.
- The community upstream states that its add-on socket has no authentication. Keep either add-on
  on `localhost`.
- Connect only one. The two servers share the add-on port and the server name, and both expose a
  tool named `execute_blender_code`.

## Works with

| Plugin | Used for |
| --- | --- |
| `studio-core` (installed with this plugin) | reading the project's engine and version; the fixed frame and one change per step |
| `asset-pipeline` | the import record (`import-checklist`) and the licence ledger (`license-ledger`; you can run `/asset-pipeline:record-asset`) |
| `render-pipeline` | the same staged method for a scene built in the engine |
| `perf-budget` | measuring what an asset costs on a fixed route |
| `gamedev`, `threejs-skills` (linked upstream plugins) | engine API detail |

Apart from `studio-core`, each of these is used only when it is installed; otherwise the skill
names it as a suggestion and continues.

## What it deliberately does not do

- It does not install, configure or start a Blender MCP server, and Claude is told not to do it
  for you. The choice carries licence, telemetry and code-execution consequences that are yours.
- It does not bundle a server under a second name. If you already have that server connected, you
  would see its tools twice.
- It does not call the Poly Haven API itself. A search or an import goes through your own Blender
  add-on, and only after you have said yes to that step.
- It sets no polygon or texture target. Those come from your project's budget.
- It does not rewrite engine import documentation. It points to the upstream skills for that.

## Not verified

- No server was started, so both tool lists come from upstream source files, not from a live
  session.
- The official end-user page for the Blender Lab server could not be fetched. Whether its add-on
  socket has any authentication is unknown.
- What the community server's `look` tool returns was not read.
- The engine conventions in `blender-export-check` are long-standing ones and were not run in any
  engine. The Python snippet there was checked against the Blender API reference but not executed.

## Basis

Source document: post 06 (modelling, light and camera in Blender; editor control through MCP;
check scale, axis, pivot and material mapping when moving a model into a game), post 02 (build the
scene in order, one thing per step), post 13 (Poly Haven for Blender scenes; licences differ per
site).

## Türkçe

Bu eklenti, Blender'da hazırlanan bir model oyun motoruna geçerken yapılacak kontrolleri verir.
Dışa aktarmadan önce ve içe aktardıktan sonra yedi şeye bakılır: uygulanmış ölçek ve gerçek boyut,
yukarı ve ileri eksen, pivot, malzeme eşleşmesi, poligon yoğunluğu, doku boyutu ve adlandırma.
Bu eklentiyi kurduğunuzda `studio-core` da kurulur.

Eklenti bir MCP sunucusu getirmez. Blender için iki ayrı MCP sunucusu vardır: Blender Lab'in resmî
sunucusu ve topluluğun geliştirdiği mcp-for-blender. İkisi de varsayılan olarak aynı portu ve aynı
sunucu adını kullanır, bu yüzden yalnızca birini bağlayın. Hangisini kuracağınıza siz karar
verirsiniz, kurulumu da siz yaparsınız. Claude sizin yerinize kurmaz.

Dört skill vardır. `blender-mcp-options` iki sunucuyu lisans, en düşük Blender sürümü, araçlar ve
telemetri açısından karşılaştırır; hangisinin bağlı olduğunu araç adlarından anlar.
`blender-export-check` yedi kontrolü önce tek bir örnek modelde uygular. `blockout-to-model`
sahneyi sırayla kurar: önce kutular, sonra modeller, kaplama ve ışık. Her adımda tek şey değişir ve
aynı kameradan görüntü alınır. `polyhaven-in-blender`, arama ve indirme için onayınızı aldıktan
sonra tek bir Poly Haven varlığını içe aktarır ve kaynağını lisans kaydına yazar.

İki sunucuda da Blender içinde Python çalıştıran bir araç vardır. Claude bu aracı kullanmadan önce
dosyanızı kaydedin. Topluluk sunucusu varsayılan olarak anonim kullanım verisi gönderir. Bunu
`DISABLE_TELEMETRY=true` ile kapatabilirsiniz. Bağlı bir sunucu yoksa skill'ler kontrol listesi
olarak çalışır: Claude hangi değeri okumanız gerektiğini söyler, siz Blender'dan okursunuz.
