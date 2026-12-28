# Mimari ve tasarım kararları

Bu pazaryeri, kaynak belgedeki çalışma yöntemini Claude Code'un kendiliğinden uyguladığı bir yapıya çevirir. Geniş motor bilgisini yeniden yazmaz, o bilgiyi taşıyan depoları bağlar. Kendi emeğini bağlı depolarda bulunmayan parçalara harcar: yöntemi uygulatan hook'lar, çalıştırılabilir ölçüm ve test araçları, lisans kaydı, isabet sözleşmesi ve editör köprüleri.

Kaynak belge [docs/kaynak/01-Claude-Oyun-Gelistirme.md](kaynak/01-Claude-Oyun-Gelistirme.md) dosyasındadır. Belgenin hangi bölümünün hangi bileşene dönüştüğünü [KAYNAK-ESLEME.md](KAYNAK-ESLEME.md) gösterir. Bileşenlerin tam listesi [KATALOG.md](KATALOG.md) dosyasındadır ve betikle üretilir.

## Üç katman

| Katman | İçerik | Nerede durur? |
| --- | --- | --- |
| Kendi eklentilerimiz | Yöntem, hook'lar, betikler, ajanlar, köprüler | `plugins/` altında, bu depoda |
| Bağlı kataloglar | `gamedev` ve `threejs-skills` | Kendi depolarında. Pazaryeri onları sabit bir commit ile gösterir. |
| Başvuru depoları | Motor köprülerinin dayandığı sunucular, üretim araçları, şablonlar, varlık siteleri | `references/registry.json` kaydında |

## Neden kopyalamak yerine bağlıyoruz?

Belgedeki depolar zaten kapsamlı. `gamedev` eklentisi 12 motor için 83 skill, `threejs-skills` 18 skill taşıyor. Bunları buraya kopyalamak üç soruna yol açardı. İçerik kaynağından koptuğu anda eskimeye başlardı. Aynı konuda iki farklı yönerge Claude'u kararsız bırakırdı. Başkasının emeği bu deponun içeriği gibi görünürdü.

Bağlamanın bedeli de var. Bağlı içerik bizim denetimimizde değil. Bu yüzden her bağlantı tam commit kimliğiyle sabitlenir ve `references/registry.json` dosyasına lisansı, tarihi ve bilinen sakıncalarıyla yazılır.

## Depolar nasıl bağlandı?

| Depo | Yöntem | Gerekçe |
| --- | --- | --- |
| gamedev-skills/awesome-gamedev-agent-skills | Pazaryeri girişi, `github` kaynağı, sabit commit | Depo zaten Claude Code eklentisi biçiminde. Kaynağın kendi oturum başı hook'u girişe alınmadı, çünkü her oturumda, oyun projesi olmasa da çalışıyor. |
| CloudAI-X/threejs-skills | Pazaryeri girişi, `github` kaynağı, sabit commit | Depoda yalnızca `skills/` dizini var. Claude Code bu düzeni kendiliğinden tanıyor. Yalıtılmış bir kurulumda 18 skill yüklendi. |
| Coding-Solo/godot-mcp | `godot-bridge` eklentisi | MCP sunucusu. Yayımlanmış npm sürümü, depoda düzeltilen bir güvenlik açığını hâlâ taşıyor. Köprü bu yüzden `npx` ile başlatmaz, kaynaktan derlenmiş dosyanın yolunu kullanıcıdan ister. |
| Natfii/UnrealClaude | `unreal-bridge` eklentisi | Unreal editör eklentisi ve ona bağlı bir Node köprüsü. Kullanıcının kendi kurulumunu gösterir, hiçbir dosyasını taşımaz. |
| Donchitos/Claude-Code-Game-Studios | Yalnızca başvuru, `studio-core:studio-roles` skill'i | Eklenti değil, klonlanan bir proje şablonu. Skill'leri ve hook'ları proje köküne göre yazılmış, eklenti önbelleğinde çalışmaz. |
| NVlabs/motionbricks, ACE-Music/ACE-Step-1.5 | Yalnızca başvuru, `gen-media` eklentisi | Ekran kartı isteyen bağımsız araçlar. Eklenti hiçbirini kurmaz, sınırlarını ve kullanım akışını anlatır. |
| Blender MCP sunucuları | Yalnızca başvuru, `blender-bridge` eklentisi | Belge depo adı vermiyor. İki ayrı sunucu var ve ikisi aynı adı ve portu kullanıyor. Seçimi kullanıcı yapar. |

Git alt modülü kullanılmadı. Alt modül, pazaryerini kuran herkesin büyük depoları da indirmesine yol açabilirdi. Pazaryeri girişindeki sabit commit aynı izlenebilirliği daha hafif sağlıyor.

## Bir eklentinin içi

```
plugins/<ad>/
  .claude-plugin/plugin.json   ad, sürüm, ayarlar (userConfig), varsa MCP sunucusu
  README.md                    İngilizce anlatım ve sonunda Türkçe özet
  skills/<skill>/SKILL.md      yönerge; uzun ayrıntı references/ altında
  agents/<ajan>.md             ayrı bağlam ya da kısıtlı araç gerektiren işler
  hooks/hooks.json             hangi olayda hangi betik çalışır
  hooks/*.mjs                  hook betikleri
  hooks/lib/hook-io.mjs        shared/hook-io.mjs dosyasının birebir kopyası
  scripts/*.mjs                Claude'un ve kullanıcının çalıştırdığı araçlar
```

Kurulan bir eklenti yalnız kendi dizinini görür. Bu yüzden ortak kod, hook'u olan her eklentiye kopyalanır. `scripts/sync-shared.mjs` kopyaları eşitler ve denetler.

Skill'ler iki türdür. Bilgi skill'lerini Claude konuya göre kendisi yükler. Eylem skill'lerini yalnız kullanıcı `/eklenti:skill` yazarak başlatır, çünkü dosya yazar ya da araç çalıştırırlar.

## Hook'lar ne zaman konuşur?

Hook'ların ortak kuralı şudur: söyleyecek belirli bir şey yoksa hiçbir çıktı vermezler. Hiçbir hook bir hata yüzünden oturumu durdurmaz. Çoğu hook oyun projesi dışında susar. İki istisna vardır: `studio-core` sürüm koruması, sürüm alanı değişen her dosyada konuşur. `perf-budget` hook'u ise yalnız ölçüm kaydı olan projede konuşur.

| Eklenti | Olay | Ne yapar? | Ayar |
| --- | --- | --- | --- |
| studio-core | SessionStart | Motoru ve sürümü proje dosyalarından okur, Claude'a bildirir. | yok |
| studio-core | UserPromptSubmit | "Gerçekçi yap" gibi genel bir isteği adlandırılmış tekniklere çevirmeyi hatırlatır. | `prompt_coach` |
| studio-core | PreToolUse | Motor ya da kitaplık sürümünü değiştiren bir düzenlemeden ya da paket komutundan önce sana sorar. | `version_guard` |
| studio-core | PostToolUse | Düzenlenen oyun dosyalarını ve çalıştırılan kontrolleri oturum boyunca not eder. | yok |
| studio-core | Stop | Oyun dosyaları değiştiyse son cevabın neyin gerçekten doğrulandığını söylemesini ister. | `evidence_gate` |
| render-pipeline | PostToolUse | Oyun projesinde tek düzenleme, değiştirdiği metinde bulunmayan üç ya da daha fazla görsel katmanın motor adını içeriyorsa bunları ayırmayı hatırlatır. Yorum satırlarını ve katmanı kapatan satırları saymaz. | `layer_guard` |
| hit-feel | PostToolUse | Oyun projesinde, zaman ölçeği yazan ya da her karede çalışan bir temas kontrolünde hasar uygulayan bir düzenlemede ilgili kuralı hatırlatır. | `feel_lint` |
| asset-pipeline | PreToolUse | `git commit` öncesi, kaydı olmayan ya da kaydı eksik yeni varlık varsa sana sorar. | `license_gate` |
| asset-pipeline | PostToolUse | Dosya indiren ya da kopyalayan bir komuttan sonra kaydı olmayan varlıkları bildirir. | `license_gate` |
| perf-budget | SessionStart | Ölçüm kaydı varsa son ölçümü, koşullarını ve bütçeyi tutup tutmadığını bildirir. | yok |

Stop hook'u en fazla bir kez devam ettirir. Her düzenleme grubu yalnız bir kez sorgulanır, bu yüzden oturumu döngüye sokamaz.

## Proje kayıtları: `atolye/` dizini

Araçlar kayıtlarını oyun projesinde `atolye/` dizininde tutar. Bu dosyaları projeyle birlikte commit'e ekle. Lisans denetleyicisi bu dizindeki dosyaları varlık saymaz.

| Dosya | İçerik | Yazan |
| --- | --- | --- |
| `atolye/baseline.json` | Sabit test koşulları: başlangıç konumu, kamera, ışık, tohum, rota, çözünürlük, cihaz | `/studio-core:baseline` |
| `atolye/iterations.md` | Her kayıtta tek değişiklik. Biçimi `studio-core:one-variable-iteration` verir: ne değişti, oyuncu ne fark etmeli, kontrol, sonuç, karar | `/studio-core:fix-one-thing`, `/render-pipeline:add-layer`, `/hit-feel:add-juice`, `/game-audio:ab-compare` |
| `atolye/frames/` | Değişiklik öncesi ve sonrası ekran görüntüleri | `/studio-core:fix-one-thing`, `/render-pipeline:add-layer`, `/render-pipeline:grounding-check`, `/hit-feel:add-juice` |
| `atolye/perf-log.jsonl` | Kare süresi ve çizim çağrısı ölçümleri, koşullarıyla | `perf-log.mjs` |
| `atolye/asset-ledger.json` | Her varlığın kaynağı ve lisansı | `/asset-pipeline:record-asset` |

## Çalıştırılabilir araçlar

Hepsi bağımlılıksız Node betikleridir ve testleri vardır.

| Betik | Ne yapar? |
| --- | --- |
| `studio-core/scripts/engine-detect.mjs` | Motoru ve kurulu sürümü proje dosyalarından ve kilit dosyalarından okur. |
| `hit-feel/skills/hit-event-contract/kit/hit-kit.mjs` | İsabet sözleşmesinin başvuru kodu: tek vuruş tek hasar, zaman ölçeği sahipliği, girdi tamponu. |
| `game-audio/scripts/audio-measure.mjs` | Ses yüksekliği, tiz bant enerjisi ve ani seviye sıçramalarını FFmpeg ile ölçer. |
| `asset-pipeline/scripts/asset-ledger.mjs` | Kaydı olmayan varlıkları ve eksik lisans bilgisini bulur, atıf listesini üretir. |
| `perf-budget/scripts/perf-log.mjs` | Ölçüm kaydeder. Cihazı, çözünürlüğü, rotası, tohumu ya da sahne içeriği farklı iki ölçümü karşılaştırmayı reddeder. Bütçeyi %3 payla değerlendirir. |
| `gen-media/scripts/gpu-preflight.mjs` | Ekran kartını ve belleği okur, iki aracın belgelenmiş gereksinimiyle karşılaştırır. |

## Dil kararı

Skill, ajan ve kod metinleri İngilizcedir. Bağlı kataloglar İngilizce ve Claude teknik yönergeyi bu dilde daha tutarlı izliyor. Her skill açıklaması Türkçe tetikleyici ifadeler içerir, böylece Türkçe yazılan bir istek de doğru skill'i bulur. Claude kullanıcıya kendi dilinde cevap verir. Kök README ve `docs/` Türkçedir. Eklenti README'leri İngilizcedir ve Türkçe bir özetle biter.

## Neler sınandı?

Bu bölüm 28 Aralık 2026 tarihindeki durumu anlatır.

| Ne sınandı? | Nasıl? | Sonuç |
| --- | --- | --- |
| Betikler, hook'lar ve depo denetleyicisi | `npm run check`: 261 test, ortak dosya eşitliği, manifest ve skill kuralları, katalog güncelliği | Hepsi geçti |
| Manifestler | `claude plugin validate --strict`, 13 eklenti ve pazaryeri | Hepsi geçti |
| Kurulum | Yalıtılmış bir Claude Code yapılandırmasında 15 eklentinin gerçek kurulumu | 69 skill, 10 ajan, 10 hook ve 2 MCP sunucusu tanındı. `atolye-full` bağımlılıklarını kendisi çözdü. |
| Bağlı kataloglar | Aynı kurulumda `gamedev` ve `threejs-skills` | Sabit commit'ten geldiler. 83 ve 18 skill yüklendi. |
| Three.js şablonu | Gerçek tarayıcıda açıldı | Öz denetimin sekiz adımı geçti. Gerçek tuşla başlatma, hareket ve yeniden başlatma çalıştı. `shadows` ve `capture` parametreleri çalıştı. |
| Çok ajanlı denetim iş akışı | Şablon üzerinde gerçek çalıştırma | Yedi okuyucu ve çürütücü çalıştı, rapor üretti. |
| İçerik | İki inceleme turu. Her bulguyu ikinci bir ajan yeniden doğruladı. | İlk turda 155, ikinci turda 66 bulgu doğrulandı ve düzeltildi. |

## Neler sınanmadı?

- Hiçbir skill, ajan ya da hook gerçek bir Claude Code oturumunda çalıştırılmadı. Hook'lar belgelenmiş girdi biçimiyle birim testlerinden geçti. Skill'lerin açıklamaya göre tetiklenmesi gözlenmedi.
- İkinci turun düzeltmeleri testlerden ve denetleyicilerden geçti ama üçüncü bir incelemeden geçmedi.
- Motor kod parçaları Godot, Unity ya da Unreal içinde çalıştırılmadı. Her biri yazıldığı sürümü belirtir ve kurulu sürüme göre doğrulanmasını ister.
- Godot ve Unreal köprülerinin MCP sunucuları başlatılmadı. Araç adları kaynak koddan okundu.
- Şablonda başarısızlık ve kazanma yolları yalnız öz denetimle, yani sentetik girdiyle sınandı. Dokunmatik girdi hiç sınanmadı.
- Testler yalnız Node 24 ile çalıştı. Node 18 ve 20 için CI tanımı var ama CI hiç çalışmadı.

## Bilinen sınırlar

- Hook'lar ve betikler Node ister. Node yoksa hook çalışmaz ama oturum sürer.
- Hook'lar kayıtları yalnız oturumun başladığı klasördeki `atolye/` dizininden okur. Motor bir alt klasördeyse `atolye/` dizinini oturum klasöründe tut.
- Oyun projesi sınaması dört eklentide ayrı ayrı durur, çünkü eklentiler birbirinden dosya alamaz. `scripts/sync-shared.mjs` bunlardan yalnız `hook-io.mjs` dosyasını eşitler.
- Bağlı kataloglar sabit commit'te durur. Güncellemek için `references/registry.json` ve `.claude-plugin/marketplace.json` birlikte değiştirilir.
- `godot-bridge` ve `unreal-bridge`, kullanıcı gerekli yolu vermeden MCP sunucusunu başlatamaz.
- Lisans denetleyicisi kaydın var ve eksiksiz olduğunu denetler. Kaydın doğru olduğunu denetleyemez.
- Sürüm bilgisi süzgeci, proje dosyasından bağlama girebilecek metni daraltır. Süzgeçten geçen değer yine de güvenilir sayılmaz.
