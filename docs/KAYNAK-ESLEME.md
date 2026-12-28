# Kaynak belgeden bileşenlere

Bu tablo, kaynak belgedeki her bölümün pazaryerinde neye dönüştüğünü gösterir. Bir bölüm yalnız bilgi olarak kalmadıysa, onu uygulatan hook ya da sınayan betik de yazılıdır. Kaynak belge [kaynak/01-Claude-Oyun-Gelistirme.md](kaynak/01-Claude-Oyun-Gelistirme.md) dosyasındadır.

Skill adları `eklenti:skill` biçimindedir. Eğik yazılanlar kullanıcının `/` ile başlattığı eylemlerdir.

## Kullanım kuralları

| Belgedeki kural | Skill | Uygulatan ya da sınayan |
| --- | --- | --- |
| Önce kullanıcının hedefi ve mevcut proje. Motoru, türü, platformu, kare hızını örnekten türetme. | `studio-core:gamedev-method` | SessionStart hook'u motoru ve sürümü dosyalardan okuyup bildirir. |
| Proje bilgisi eksikse yalnız çözümü değiştiren noktayı sor. | `studio-core:gamedev-method` | yok |
| Hedefe uyan iki ya da üç teknik seç. Her biri için oyuncunun fark edeceği, uygulama, test. | `studio-core:technique-vocabulary` | UserPromptSubmit hook'u genel bir istekte bunu hatırlatır. |
| Önce baştan sona denenebilir küçük bir bölüm kur. Mevcut kontrolleri koru. | `studio-core:playable-slice`, *`browser-game:new-slice`* | Şablonun kendi testi ve `?selftest=1` denetimi |
| Çalıştırdığın testleri ve deneyemediğin kontrolleri ayrı bildir. | `studio-core:verification-report` | Stop hook'u, `studio-core` ajanı `evidence-auditor` |
| Beceri seçerken kataloğu kullan. Erişebildiklerini önerdiklerinden ayır. | `studio-core:skill-routing` | *`studio-core:doctor`* erişilebilenleri listeler. |
| Kullanıcı seçmeden örnekleri tek oyunda birleştirme. | `studio-core:technique-vocabulary`, `studio-core:one-variable-iteration` | `render-pipeline` hook'u, tek düzenlemede efektler yığılınca Claude'u uyarır. |
| Bu dosya kurulum ya da dış servise veri gönderme talebi içermez. | Tüm skill'ler: Claude kullanıcı adına hiçbir şey kurmaz. | Köprü eklentileri sunucuyu kendisi indirmez. `asset-pipeline` ajanı ve `asset-sourcing` skill'i, kullanıcı o aramaya onay vermeden çevrimiçi arama yapmaz. |

## Hedefe göre başlangıç noktası

| Oyuncunun sorunu | Skill | Araç |
| --- | --- | --- |
| Araba zeminde yüzüyor gibi | `render-pipeline:light-and-grounding`, *`render-pipeline:grounding-check`* | yok |
| Virajları okumak zor | `browser-game:follow-camera-readability`, `render-pipeline:atmosphere-depth` | yok |
| Orman seyrek ya da yavaş | `render-pipeline:procedural-worlds`, `perf-budget:draw-calls-and-instancing` | `perf-log.mjs`, `frame-probe.mjs` |
| Uçuşta hız ve derinlik anlaşılmıyor | `render-pipeline:atmosphere-depth` | yok |
| Vuruşun isabet edip etmediği belirsiz | `hit-feel:hit-event-contract` | `hit-kit.mjs` ve testi, `hit-feel` hook'u |
| Darbe güçlü ama kontrol bozuluyor | `hit-feel:hitstop-and-time`, `hit-feel:input-through-freeze` | `hit-kit.mjs` içindeki `TimeScale` ve `InputBuffer` |
| Model, doku ya da ses eksik | `asset-pipeline:asset-sourcing`, `asset-pipeline:import-checklist` | `asset-ledger.mjs`, commit kapısı |

Tablonun tamamı `studio-core:symptom-triage` skill'indedir.

## Uygulama örnekleri

| Belgedeki örnek | Skill | Araç |
| --- | --- | --- |
| Sürüş ve uçuş test rotası, 1. adım: kontrolü kur | `studio-core:playable-slice` | `browser-game` şablonu |
| 2. adım: kadrajı sabitle | `studio-core:one-variable-iteration`, *`studio-core:baseline`* | `atolye/baseline.json` |
| 3. adım: biçim ile malzemeyi ayır | `render-pipeline:surface-detail` | yok |
| 4. adım: görüşü kontrol et | `render-pipeline:finishing-pass` | `render-pipeline` ajanı `frame-reviewer` |
| 5. adım: maliyeti ölç | `perf-budget:frame-budget`, `perf-budget:benchmark-route` | `perf-log.mjs` |
| Yakın dövüş isabet testi tablosu | `hit-feel:melee-hit-test` | `hit-kit.test.mjs`, tablonun dört satırının mantığını sınar. Duvar satırı motorda sınanır. |
| Ses için örnek karar | `game-audio:ab-listening` | `audio-measure.mjs match` |

## Motor ve araç seçimi

| Belgedeki kaynak | Bağlanma biçimi | Skill |
| --- | --- | --- |
| Awesome GameDev Agent Skills | Pazaryeri girişi `gamedev` | `studio-core:skill-routing` |
| Three.js Skills | Pazaryeri girişi `threejs-skills` | `browser-game:web-version-facts` |
| Godot MCP | `godot-bridge` eklentisi | *`godot-bridge:godot-mcp-setup`*, `godot-bridge:godot-run-fix-loop` |
| UnrealClaude | `unreal-bridge` eklentisi | *`unreal-bridge:unrealclaude-setup`*, `unreal-bridge:unreal-editor-loop` |
| Poly Haven, Freesound, itch.io | Başvuru | `asset-pipeline:asset-sourcing`, `asset-pipeline:license-ledger` |
| MotionBricks | Başvuru | `gen-media:motion-with-motionbricks` |
| ACE-Step 1.5 | Başvuru | `gen-media:music-with-ace-step` |
| Claude Code Game Studios | Başvuru | `studio-core:studio-roles` |
| Sürüm uyuşmazlığına dikkat | yok | `studio-core:engine-version-check`, `engine-detect.mjs`, sürüm koruma hook'u |

## Diğer bölümler

| Belgedeki bölüm | Skill | Araç |
| --- | --- | --- |
| Sprite stacking (05) | `render-pipeline:sprite-stacking` | yok |
| Blender ve MCP (06) | `blender-bridge:blender-mcp-options`, `blender-bridge:blender-export-check` | yok |
| Claude'a verilebilecek üç örnek görev | *`studio-core:fix-one-thing`*, `studio-core:skill-routing`, `studio-core:playable-slice` | yok |
| Aynı teknik, iki ayrı yol | `render-pipeline:staged-scene-build`, `studio-core:technique-vocabulary` kaynak dizini | yok |
| Darbe sesi ne zaman öne çıkıyor? | `game-audio:impact-sound-layers`, `game-audio:loudness-measurement` | `audio-measure.mjs measure --segments` |
| Kayıtların ses ölçümleri | `game-audio:loudness-measurement` | `audio-measure.mjs` |
| Gönderilerdeki iddiaların kapsamı | `studio-core:claim-check` | `gen-media` betiği `gpu-preflight.mjs` |
| Kaynakta gerçekten görülen istemler | `studio-core:technique-vocabulary` başvurusu `prompt-patterns.md` | yok |
| Gönderilerin ayrıntılı incelemesi | `studio-core:technique-vocabulary` başvurusu `source-index.md` | yok |
| Terim sözlüğü | `studio-core:technique-vocabulary` başvurusu, dört sözlük dosyası | yok |

## Belgede olmayıp eklenenler

Araştırma sırasında belgede adı geçmeyen ama aynı işi gören kaynaklar bulundu. Bunlar `references/registry.json` dosyasında `"in_source_document": false` değeriyle durur ve hiçbiri pazaryeri girişi değildir.

- Blender Lab'in resmî MCP sunucusu ve topluluğun geliştirdiği mcp-for-blender
- UnrealClaude'un MCP köprüsü Natfii/ue5-mcp-bridge
- Epic Games'in ve Unity Technologies'in resmî Claude Code eklentileri
- CoplayDev/unity-mcp
