# Oyun Atölyesi

Claude Code ile oyun yapmak için bir eklenti pazaryeri. Bir oyun fikrini oynanabilir bir prototipe çevirirken ya da mevcut bir oyunda belirli bir sorunu çözerken Claude'un izleyeceği yöntemi verir. Bu yöntemi uygulatan hook'ları ve sonucu ölçen araçları da içerir.

[English](README.en.md) · [Mimari](docs/MIMARI.md) · [Katalog](docs/KATALOG.md) · [Kaynak eşlemesi](docs/KAYNAK-ESLEME.md)

## Ne sağlar?

- **Bir çalışma yöntemi.** Oyuncunun sorunundan başla. İki ya da üç tekniği adıyla seç. Her seferinde tek şeyi değiştir ve sonucu aynı sabit kadrajda karşılaştır. Sınadıklarını ve sınayamadıklarını ayrı ayrı bildir.
- **Yöntemi uygulatan hook'lar.** Motoru ve sürümü proje dosyalarından okur. "Gerçekçi yap" gibi genel bir isteği adlandırılmış tekniklere çevirmeyi Claude'a hatırlatır. Sürüm yükseltmeden ve lisans kaydı olmayan bir varlığı commit'e eklemeden önce sana sorar. Oyun dosyaları değiştiyse ve cevap hiçbir kontrolden söz etmiyorsa bir kez durdurup rapor ister.
- **Çalıştırılabilir araçlar.** Tek vuruşun tek hasar verdiğini sınayan başvuru kodu, kare süresi kaydı, ses ölçümü, lisans denetleyicisi ve tarayıcıda çalışan bir Three.js başlangıç şablonu.
- **Bağlı kataloglar.** Geniş motor bilgisini yeniden yazmaz. 12 motor için 83 skill taşıyan `gamedev` ve 18 Three.js skill'i taşıyan `threejs-skills` eklentilerini sabit bir commit ile bağlar.

## Kurulum

Depo GitHub'da `UmutKDev/oyun-atolyesi` adıyla yayımlandıktan sonra:

```
/plugin marketplace add UmutKDev/oyun-atolyesi
/plugin install atolye@oyun-atolyesi
```

Yerel klasörden denemek için depo dizininde:

```bash
claude plugin marketplace add ./
```

```bash
claude plugin install atolye@oyun-atolyesi
```

`atolye` yedi çekirdek eklentiyi birlikte kurar. `claude plugin details` tahminine göre bu paket her oturuma yaklaşık 5.900 token'lık skill ve ajan açıklaması ekler. Bağlı katalogları da istiyorsan `atolye-full` kur. Editör köprülerini ve `gen-media` eklentisini, kullandığın araca göre tek tek kur.

## Eklentiler

| Eklenti | Ne için? | Hook | Betik |
| --- | --- | --- | --- |
| `studio-core` | Yöntem, belirti tablosu, sürüm doğrulama, doğrulama raporu | 5 | `engine-detect` |
| `render-pipeline` | Görsel katmanları sırayla ekleme: kutular, modeller, malzeme, ışık, hava, son rötuş | 1 | yok |
| `hit-feel` | Tek vuruş tek hasar, darbe katmanları, donma ve yavaş çekim | 1 | `hit-kit` |
| `game-audio` | Darbe sesi katmanları, ses yüksekliği ölçümü, eşit seviyede karşılaştırma | yok | `audio-measure` |
| `asset-pipeline` | Varlık kaynağı, lisans kaydı, içe aktarma denetimi | 2 | `asset-ledger` |
| `perf-budget` | Kare bütçesi, tekrarlanabilir ölçüm, aynı koşulda karşılaştırma | 1 | `perf-log`, `frame-probe` |
| `browser-game` | Three.js başlangıç şablonu, yeniden başlatma, gerçek girdiyle oyun testi | yok | şablon ve öz denetim |
| `godot-bridge` | Godot editörü, godot-mcp üzerinden | yok | yok |
| `unreal-bridge` | Unreal editörü, UnrealClaude üzerinden | yok | yok |
| `blender-bridge` | Blender'dan oyun motoruna aktarım denetimleri | yok | yok |
| `gen-media` | ACE-Step ile müzik, MotionBricks ile hareket, donanım ön denetimi | yok | `gpu-preflight` |
| `atolye` | Paket: yedi çekirdek eklenti | yok | yok |
| `atolye-full` | Paket: çekirdek eklentiler ve iki bağlı katalog | yok | yok |

Her eklentinin skill, ajan ve ayar listesi [docs/KATALOG.md](docs/KATALOG.md) dosyasındadır.

## Bağlı depolar

| Depo | Nasıl bağlı? | Lisans |
| --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Pazaryeri girişi `gamedev`, sabit commit | Apache-2.0 |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Pazaryeri girişi `threejs-skills`, sabit commit | MIT |
| [Coding-Solo/godot-mcp](https://github.com/Coding-Solo/godot-mcp) | `godot-bridge` eklentisi | MIT |
| [Natfii/UnrealClaude](https://github.com/Natfii/UnrealClaude) | `unreal-bridge` eklentisi | MIT, köprüsü atıf koşullu |
| [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | Başvuru. Eklenti değil, proje şablonu. | MIT |
| [NVlabs/motionbricks](https://github.com/NVlabs/motionbricks) | Başvuru, `gen-media` | Kod Apache-2.0, modeller ve örnek klipler ayrı koşullu |
| [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Başvuru, `gen-media` | MIT |

Sabit commit kimlikleri, tarihler ve her deponun bilinen sakıncaları [references/registry.json](references/registry.json) dosyasındadır. Bağlama kararlarının gerekçesi [docs/MIMARI.md](docs/MIMARI.md) dosyasındadır.

Üç şeyi bilmen gerekir. `gamedev` her oturumun skill listesine 83 açıklama ekler. `claude plugin details gamedev` komutu bunun yükünü yaklaşık 8.200 token olarak tahmin ediyor. npm'deki `@coding-solo/godot-mcp` 0.1.1 paketi, depoda düzeltilmiş bir güvenlik açığını hâlâ taşır. `godot-bridge` bu yüzden kaynaktan derlenmiş dosyanın yolunu ister. `godot-bridge` ve `unreal-bridge` kurulurken zorunlu bir yol sorar. Önce eklentinin README dosyasındaki adımlarla sunucuyu hazırla, sonra kur.

## İlk kullanım

Bir oyun projesinin klasöründe Claude Code'u aç. Oturum başında `studio-core` motoru ve sürümü dosyalardan okuyup Claude'a bildirir. Sonra:

| Ne yapmak istiyorsun? | Yaz |
| --- | --- |
| Kurulumun durumunu görmek | `/studio-core:doctor` |
| Sabit test koşullarını kaydetmek | `/studio-core:baseline` |
| Mevcut oyunda en belirgin tek sorunu düzeltmek | `/studio-core:fix-one-thing` |
| Tarayıcıda oynanabilir küçük bir bölüm kurmak | `/browser-game:new-slice` |
| Vuruşların iki kez hasar verip vermediğini denetlemek | `/hit-feel:hit-audit` |
| Tek bir görsel katman eklemek | `/render-pipeline:add-layer` |
| Bir ölçüm kaydetmek ve öncekiyle karşılaştırmak | `/perf-budget:record-run`, `/perf-budget:compare-runs` |
| Varlıkların lisans kaydını denetlemek | `/asset-pipeline:ledger-check` |
| Projeyi bütün sözleşmelere göre denetlemek | `/studio-core:audit-game` |

Tablodaki komutları yalnız sen başlatırsın. Komut yazmadan da çalışabilirsin. "Kılıç bazen iki kez hasar veriyor" ya da "araba zeminde yüzüyor gibi" dediğinde Claude ilgili bilgi skill'ini kendisi yükler.

## Gereksinimler

- Claude Code 2.1.275 ya da üstü
- Hook'lar ve betikler için Node 18 ya da üstü. Betiklerin başka bağımlılığı yoktur.
- Ses ölçümü için FFmpeg
- Köprü eklentileri için ilgili editör ve kullanıcının kurduğu sunucu

## Depoyu geliştirmek

```bash
npm run check
```

Bu komut ortak dosyaların eşitliğini, manifest ve skill kurallarını, kataloğun güncelliğini ve testleri denetler. Yeni bir skill, hook ya da eklenti eklemenin kuralları [CONTRIBUTING.md](CONTRIBUTING.md) dosyasındadır.

## Lisans ve atıf

Bu depodaki özgün içerik [MIT](LICENSE) lisanslıdır. Bağlı depolar kendi lisanslarını korur ve içerikleri bu depoya kopyalanmamıştır. Yöntem, [docs/kaynak/01-Claude-Oyun-Gelistirme.md](docs/kaynak/01-Claude-Oyun-Gelistirme.md) belgesinden damıtılmıştır. Bu belge, oyun geliştirme üzerine on iki sosyal medya gönderisinin incelemesidir ve gönderilerin sahiplerini adlarıyla anar.
