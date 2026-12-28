# Katkı rehberi

Bu depoya eklenen her skill, ajan, hook, betik ve eklenti aşağıdaki kurallara uyar. Kuralların çoğunu `npm run check` denetler. Denetleyemediklerini bu belge söyler.

Deponun yapısını ve kararların gerekçesini [docs/MIMARI.md](docs/MIMARI.md) anlatır. Bağlı depoların kaydı [references/README.md](references/README.md) dosyasında açıklanır.

## Kontrolleri çalıştırmak

```bash
npm run check
```

Bu komut dört adımı sırayla çalıştırır ve ilk hatada durur:

| Adım | Komut | Neyi denetler? |
| --- | --- | --- |
| 1 | `npm run sync:check` | Hook'u olan her eklentideki `hooks/lib/hook-io.mjs`, `shared/hook-io.mjs` ile birebir aynı mı? |
| 2 | `npm run validate` | Pazaryeri, manifestler ve bağımlılık adları, README'ler, skill ve ajan frontmatter'ı, skill'lerin ve ajanların gösterdiği dosyalar, eylem skill'lerinin anılış biçimi, hook tanımları ve hook testlerinin varlığı, betiklerin içe aktardığı modüller |
| 3 | `npm run catalog:check` | `docs/KATALOG.md` güncel mi? |
| 4 | `npm test` | `tests/` ve `plugins/` altındaki bütün `*.test.mjs` dosyaları |

Değiştirdiğin her eklenti için şunu da çalıştır:

```bash
claude plugin validate "plugins/<eklenti>" --strict
```

`claude plugin validate` manifesti denetler ama frontmatter'a bakmaz. Frontmatter'daki bir yazım hatasını yalnız `npm run validate` yakalar. İkisini de çalıştır.

Düzeltme komutları:

| Sorun | Komut |
| --- | --- |
| `hook-io.mjs` kopyaları farklı | `npm run sync` |
| Katalog eski | `npm run catalog` |

Node 18 ya da üstü yeterlidir. Deponun bağımlılığı yoktur, `npm install` gerekmez. Ses ölçümü testi FFmpeg ister. FFmpeg yoksa o test atlanır.

Bir değişikliği bitirdiğinde hangi kontrolü çalıştırdığını ve hangisini çalıştıramadığını ayrı ayrı yaz. Çalıştırmadığın bir kontrolü geçmiş gibi gösterme.

## Bağla, kopyalama

Başka bir deponun içeriği bu depoya girmez. `gamedev` eklentisi 83, `threejs-skills` 18 skill taşıyor. Onları yeniden yazmıyoruz.

- Bağlı depolarda bulunan bir konuyu ele alıyorsan skill yöntemi ve kontrolü verir. Motor API'sinin ayrıntısı için bağlı katalogdaki skill'i gösterir.
- Bağlı katalogdaki skill'i koşullu göster: "If the gamedev plugin is installed, also load `gamedev:camera-systems`; if it is not, name it to the user as a suggestion and continue."
- Claude'a hiçbir skill'de eklenti, paket ya da MCP sunucusu kurdurma.
- Yeni bir depo ya da site anıyorsan önce `references/registry.json` dosyasına ekle. Adımlar [references/README.md](references/README.md) dosyasındadır.

## Skill eklemek

Konum `plugins/<eklenti>/skills/<skill-adı>/SKILL.md`. Ad küçük harfle ve tireyle yazılır, dizin adıyla aynıdır ve pazaryerinin tamamında tektir. `gamedev` eklentisinin kullandığı 83 ad ve `threejs-` ile başlayan adlar kullanılamaz.

Frontmatter yalnız şu anahtarları taşır:

| Anahtar | Kural |
| --- | --- |
| `name` | Dizin adı |
| `description` | Katlanmış blok (`>-`). Uzunluğu skill'in türüne bağlıdır, aşağıdaki tabloya bak. |
| `disable-model-invocation` | Yalnız eylem skill'lerinde, `true` |
| `argument-hint` | Yalnız girdi alan eylem skill'lerinde |

`allowed-tools`, `model`, `context`, `hooks` ve `paths` kullanılmaz.

Açıklamayı kısa tut. Claude Code her skill'in açıklamasını her oturuma yükler, bu yüzden uzun açıklama her oturumda yer kaplar. İki tür skill vardır ve kuralları farklıdır:

| Tür | Nasıl anlaşılır? | Açıklamanın uzunluğu | Açıklamanın parçaları |
| --- | --- | --- | --- |
| Bilgi skill'i | `disable-model-invocation` taşımaz. Claude gerektiğinde kendisi yükler. | 200 ile 420 karakter | Aşağıdaki dört parça, bu sırayla |
| Eylem skill'i | `disable-model-invocation: true` taşır. Yalnız kullanıcı başlatır. | 90 ile 240 karakter | Ne yaptığı ve ne yazdığı, sonra `Türkçe: ...` ile tek kısa ifade |

Bilgi skill'inin açıklaması dört parçadan oluşur ve bu sırayla yazılır:

1. Skill'in ne yaptığını söyleyen, fiille başlayan tek cümle
2. `Use when ...` ile başlayan, en ayırt edici belirtiler
3. `Türkçe: ...` ile başlayan, kullanıcının yazacağı iki ya da üç kısa ifade
4. `Not for ...` ile başlayan sınır ve doğru skill'in adı

Eylem skill'inin açıklamasında `Use when` ve `Not for` bulunmaz. İki türde de en önemli tetikleyici ifadeleri koru. Tekrarı, her durumu sayan listeleri ve uzun yönlendirmeleri çıkar.

Denetleyici açıklamada beş şeye bakar: uzunluk, parçaların varlığı, parçaların sırası, açıklamanın katlanmış blok olması ve eylem skill'inin açıklamasında `Use when` ya da `Not for` bulunmaması. Bilgi skill'inde `argument-hint` anahtarını da hata sayar.

Gövde İngilizcedir, emir kipiyle yazılır ve 40 ile 150 satır arasındadır. Bölümlerin sırası:

1. `# Başlık` ve skill'in neyi güvence altına aldığını söyleyen iki ya da üç cümle
2. `Source notes:` satırı. Gönderi numarasını ve zaman kodunu kaynak belgedeki biçimiyle yaz: `post 04 (00:20,6)`. Belgede olmayan bir zaman kodu uydurma.
3. `## Do this` altında numaralı adımlar. İlk adım çoğu zaman motoru ve sürümü projeden okumaktır (`studio-core:engine-version-check`). Oyunun mevcut kontrolleri (tuş ve girdi düzeni) korunur.
4. `## Verify` altında gözlenebilir kontroller ve beklenen sonuçlar. Bölüm, hangi kontrolün çalıştırıldığını ve hangisinin çalıştırılmadığını bildirme talimatıyla biter.
5. `## Common mistakes`

Denetleyici boş gövdeyi ve eksik `## Do this` ya da `## Verify` başlığını hata sayar. Gövde 40 satırdan kısa ya da 150 satırdan uzunsa uyarı verir.

Skill'in öğrettiği her teknik üç şeyi söyler: oyuncu neyi fark eder, nasıl uygulanır, hangi testle değerlendirilir.

Motora özgü ya da uzun içerik skill dizinindeki `references/<konu>.md` dosyasına gider. Bu dosyalar 40 ile 200 satır arasındadır. `SKILL.md` hangi durumda hangi dosyanın okunacağını söyler.

Dosya yollarını şöyle yaz:

- Skill'in kendi dizinindeki dosya: `${CLAUDE_SKILL_DIR}/...`
- Eklentinin betiği: `node "${CLAUDE_PLUGIN_ROOT}/scripts/x.mjs" ...` (tırnaklarla)
- Başka bir skill: `eklenti:skill`, örneğin `perf-budget:benchmark-route`

Gövdede geçen her yol ve her `references/<dosya>.md` var olmalıdır. Denetleyici, var olmayan bir dosyayı hata sayar. `${CLAUDE_SKILL_DIR}/...` ve `${CLAUDE_PLUGIN_ROOT}/...` yollarını skill dizinindeki öteki `.md` dosyalarında ve ajan dosyalarında da arar. İçinde `..` geçen bir yolu da hata sayar, çünkü kurulan bir eklenti yalnız kendi dizinini görür.

Sayılar ve olgular kaynak belgeden gelir. Belgedeki sayılar örnektir: 60 ms, 14 numaralı gönderideki istemin istediği değerdir. 16,7 ms ve 33,3 ms örnek bütçelerdir. Bunları hedef diye sunma. Motor kod parçalarında yalnız uzun süredir değişmeyen API'leri kullan, parçanın hangi sürüme göre yazıldığını belirt ve okurdan kurulu sürüme göre doğrulamasını iste.

### Eylem skill'lerini anmak

Claude, `disable-model-invocation: true` taşıyan bir skill'i yükleyemez. Onu yalnız kullanıcı başlatır. Bu yüzden bilgi skill'leri, ajan gövdeleri ve açıklamalar bir eylem skill'ini yüklenecek skill diye göstermez. Onu Claude'un uygulayacağı bir adım diye de yazmaz. İki doğru yol vardır:

- Eylem skill'ini kullanıcının çalıştıracağı komut olarak, başında eğik çizgiyle yaz: "the user can run `/asset-pipeline:record-asset`".
- Aynı yöntemi taşıyan bilgi skill'ini göster:

| Konu | Gösterilecek bilgi skill'i |
| --- | --- |
| Varlık kaydı | `asset-pipeline:license-ledger` |
| Görsel katman eklemek | `render-pipeline:staged-scene-build` |
| Sabit test koşulları | `studio-core:one-variable-iteration` |
| Bir koşuyu ölçmek | `perf-budget:benchmark-route` |
| Oyunu gerçek girdiyle denemek | `browser-game:real-input-playtest` |
| Vuruş geri bildirimi | `hit-feel:impact-layers` |

Denetleyici, `skills/` ve `agents/` altındaki her `.md` dosyasına bakar. Başında eğik çizgi olmayan eylem skill'i adını hata sayar. Eylem skill'lerinin listesini frontmatter'dan kendisi çıkarır. Eklenti README'leri bu kuralın dışındadır, çünkü onları Claude değil insanlar okur.

## Ajan eklemek

Konum `plugins/<eklenti>/agents/<ad>.md`. Ayrı bir bağlam ya da kısıtlı bir araç kümesi gerekmiyorsa ajan yazma. Ajan sayısı bir yetenek ölçüsü değildir.

Frontmatter anahtarları `name`, `description`, `tools` ve isteğe bağlı `color` ile `model` anahtarlarıdır. `name` dosya adıyla aynıdır. `tools` zorunludur ve virgülle ayrılmış tek satırdır. Bu satır yoksa ajan o listeyle sınırlı kalmaz. Yalnız okuyan bir ajan `Read, Grep, Glob, Bash` alır. Açıklama en çok 300 karakterdir ve iki ya da üç Türkçe tetikleyici ifade içerir. İçinde `Türkçe: ...` geçen bir açıklamayı katlanmış blok (`>-`) olarak yaz. Düz yazılan değerde iki nokta ve boşluk YAML'ı bozar.

Gövde 40 ile 100 satırdır: iki cümleyle rol, beklenen girdiler, izlenecek yol, çıktının tam biçimi ve kesin kurallar. Kesin kurallar her ajanda şunları içerir: her seferinde tek değişiklik yap, oyunun mevcut kontrollerini (tuş ve girdi düzenini) koru, çalıştırdığın ve çalıştırmadığın kontrolleri ayrı bildir, hiçbir şey kurma.

## Hook eklemek

Hook tanımı `plugins/<eklenti>/hooks/hooks.json` dosyasındadır. Dosyanın en üstünde `description` ve `hooks` anahtarları bulunur. `hooks` altında her olay adı bir grup listesi taşır. Her grubun kendi `hooks` listesinde işleyiciler durur:

```json
{
  "description": "...",
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash", "hooks": [
        { "type": "command", "command": "node", "args": ["${CLAUDE_PLUGIN_ROOT}/hooks/<dosya>.mjs"], "timeout": 10 }
      ] }
    ]
  }
}
```

`timeout` zorunludur, tırnaksız bir sayıdır ve 30 saniyeyi geçemez. `args` içindeki yol `${CLAUDE_PLUGIN_ROOT}/` ile başlar, eklentinin kendi dosyasını gösterir ve `..` içermez. Denetleyici bunların hepsine bakar.

`claude plugin validate` tanımadığı bir olay adı için yalnız uyarı verir, Claude Code da o girişi çalıştırmaz. Denetleyici bu yüzden iki durumu hata sayar: `PreTooluse` gibi yanlış yazılmış bir olay adı ve `hooks` listesi boş ya da eksik olan bir grup.

Bir hook şu kurallara uyar:

- Söyleyecek belirli bir şeyi yoksa hiçbir çıktı vermez. Her durumda 0 koduyla çıkar. Boş ya da bozuk girdide de çökmez.
- Oyun projesi dışında susar. İki hook bilerek bu kuralın dışındadır. `studio-core` eklentisinin sürüm koruması, bir sürüm alanının değiştiği her yerde konuşur. `perf-budget` eklentisinin oturum notu, yalnız ölçüm kaydının (`atolye/perf-log.jsonl`) bulunduğu projede konuşur.
- Oyun projesinde olup olmadığına karar veren bir hook, `studio-core` eklentisinin uyguladığı üç kuralı izler (`plugins/studio-core/hooks/lib/project.mjs`). Oturum boyunca yalnız "evet" cevabını hatırlar ve "hayır" cevabından sonra yeniden sorar, çünkü oyunu oluşturan oturum o olabilir. Motoru yalnız proje kökünde ya da bir alt dizinde sayar. Kütüphaneyi bir `.html` dosyasındaki import map ya da CDN adresiyle sabitleyen three.js projesini de tanır. Eklentiler birbirinden içe aktarma yapamaz. Bu yüzden gereken mantığı kendi eklentine kopyala.
- Dosya sistemine dokunmadan önce ucuz bir metin denetimi yapar.
- Aynı konuyu bir oturumda yalnız bir kez hatırlatır (`sessionState`).
- Ağa çıkmaz. `git` dışında alt süreç başlatmaz.
- Yalnız şu çıktıları kullanır: `additionalContext`, PreToolUse için `permissionDecision` (`ask` ya da `deny`), Stop için `decision: block`.
- Kullanıcının değiştirebileceği davranış `plugin.json` içindeki `userConfig` alanına gider. Anahtarlar `snake_case` yazılır, hook değeri `option('anahtar', varsayılan)` ile okur.

Ortak yardımcılar `shared/hook-io.mjs` dosyasındadır. Kurulan bir eklenti yalnız kendi dizinini görür. Bu yüzden hook'u olan her eklenti dosyanın bir kopyasını `hooks/lib/hook-io.mjs` olarak taşır. Yalnız `shared/hook-io.mjs` dosyasını düzenle, sonra `npm run sync` çalıştır. Kopyaları elle değiştirme.

Her hook'un testi olur: `tests/<eklenti>/hooks.test.mjs`. Test `tests/helpers/run-hook.mjs` yardımcısını kullanır ve beş durumu kapsar: hook'un konuşması gereken durum, ilgisiz bir durum, oyun projesi olmayan bir dizin, ayarın kapalı olduğu durum ve boş girdi. `hooks/hooks.json` dosyası olan bir eklentide bu test dosyası yoksa denetleyici hata verir. Dosyanın her hook'u ve beş durumu kapsadığını ise denetleyemez. Buna sen bak.

## Betik eklemek

Betikler `plugins/<eklenti>/scripts/` altında durur. Node 18 ve üstünde çalışır, `.mjs` uzantılıdır, bağımlılığı yoktur ve ağa çıkmaz.

- Mantığı saf fonksiyonlar olarak dışa aktar. Komut satırı bölümünü, mevcut betiklerin sonundaki `startedDirectly()` denetimiyle koru. Bu denetim betiğin kendi dosyasının gerçek yolunu `process.argv[1]` değerinin gerçek yoluyla karşılaştırır (`realpathSync`). `import.meta.url` ile `process.argv[1]` değerini doğrudan karşılaştırma. Betik sembolik bağlantıyla (symlink) açılan bir dizinden başlatıldığında o karşılaştırma tutmaz. Betik de hiçbir şey yazmadan 0 koduyla çıkar.
- Yalnız kendi eklentinin dosyalarını ve `node:` ön ekiyle yazılan yerleşik modülleri içe aktar (`node:fs`). `shared/` dizininden, depo kökündeki `scripts/` dizininden, başka bir eklentiden ya da bir npm paketinden içe aktarma yapma. Kurulan eklenti yalnız kendi dizinini görür ve `node_modules` taşımaz. Denetleyici `plugins/` altındaki her `.mjs` ve `.js` dosyasında buna bakar. Tek istisna tarayıcıda çalışan dosyadır: eklentinin kendi `.html` dosyasındaki import map'in tanımladığı modülü içe aktarabilir. `browser-game` şablonundaki `three` böyledir.
- Hata iletileri tek satırdır. Başarısız bir kontrol ya da bozuk veri 1, yanlış kullanım 2 koduyla çıkar.
- Bilinen bir sınırı `// shortcut: <sınır>, <ne zaman geliştirilmeli>` yorumuyla işaretle.
- Yorum yalnız kodun gösteremediği nedeni söyler.
- Basit olmayan her mantığın `tests/<eklenti>/` altında `node:test` testi olur.
- İşi gören en az kodu yaz. Kimsenin istemediği seçenek, sarmalayıcı ya da soyutlama ekleme.

Depo araçları `scripts/` altındadır ve aynı kurallara uyar. Ağ kullanan tek betik `scripts/verify-references.mjs` betiğidir.

## Proje kayıtları

Skill'ler ve araçlar kayıtlarını oyun projesinde `atolye/` dizininde tutar. Adlar sabittir:

| Yol | İçeriği |
| --- | --- |
| `atolye/baseline.json` | Sabit test koşulları |
| `atolye/iterations.md` | Her değişiklik için bir kayıt |
| `atolye/perf-log.jsonl` | Ölçümler |
| `atolye/asset-ledger.json` | Her varlığın kaynağı ve lisansı |
| `atolye/frames/` | Değişiklik öncesi ve sonrası görüntüler |

Görüntülerin adı `NN-<değişiklik>-before.png` ve `NN-<değişiklik>-after.png` biçimindedir. `NN`, `iterations.md` dosyasındaki kaydın numarasıdır.

`atolye/` altındaki her şey kayıttır. Hiçbiri lisans kaydı isteyen bir varlık değildir.

Bu düzenin tek kaynağı `studio-core:one-variable-iteration` skill'idir. Başka bir skill ona gönderme yapar, kendi düzenini tanımlamaz. `iterations.md` kaydının tek biçimi de oradadır: numara, tarih ve değişikliği taşıyan bir başlık, altında beş satır. Satırlar `Change`, `Player should notice`, `Check`, `Result` ve `Decision` adlarını taşır. `Decision` ya `keep` ya da `revert` olur. Bir eklenti kendi olgularını (ölçülen ses yüksekliği, duyulan fark) `Check` ve `Result` satırlarına yazar. Yeni satır ya da başka bir başlık biçimi eklemez.

## Eklenti eklemek

1. `plugins/<ad>/.claude-plugin/plugin.json` dosyasını yaz. `name` dizin adıyla aynıdır. `claude-`, `anthropic-`, `anthropics-` ve `cc-plugin-` ile başlayan adlar kullanılamaz.
2. Manifestte şunlar bulunur: `"version": "0.1.0"`, iki cümlelik İngilizce `description`, `"author": { "name": "Umut Kızıloğlu" }`, `"license": "MIT"`, `keywords`, `network` ve `dependencies`. Eklenti hiçbir ağ adresine ulaşmıyorsa `"network": { "hosts": [] }` yaz.
3. Manifeste `"dependencies": ["studio-core"]` yaz. Skill'lerin çoğu `studio-core:engine-version-check` ile başlar, kayıtlar da `studio-core` eklentisinin tanımladığı biçimi kullanır. Bu yüzden tek başına kurulan bir eklenti `studio-core` eklentisini de getirmelidir. İki durum bu kuralın dışındadır: `studio-core` eklentisinin kendisi ve paket eklentiler. Paket eklentinin kendi skill'i, ajanı, hook'u ve betiği yoktur, yalnız başka eklentileri kurar (`atolye`, `atolye-full`). `dependencies` listesindeki her ad bu pazaryerinin bir eklentisi olmalıdır: `plugins/` altındaki bir dizin ya da `.claude-plugin/marketplace.json` dosyasındaki bir giriş. Denetleyici tanımadığı bir adı hata sayar, örneğin `render-pipline`. Başka bir pazaryerindeki eklentiyi `ad@pazaryeri` biçiminde yaz. Denetleyici öteki pazaryerini göremez, bu yüzden o adı denetleyemez.
4. Bu pazaryerinin başka bir eklentisine gönderme yapıyorsan koşullu yaz: "If `perf-budget` is installed ...; if it is not, name it as a suggestion and continue."
5. `homepage` ve `repository` ekleme. `skills`, `agents`, `commands` ve `hooks` yollarını bildirme. Claude Code varsayılan dizinleri kendisi bulur.
6. `plugins/<ad>/README.md` dosyasını 60 ile 140 satır arasında yaz. README şunları anlatır:
   - Eklentinin ne işe yaradığı
   - Skill tablosu ve hangi skill'leri kullanıcının başlattığı
   - Ajanlar, hook'lar ve ayarlar
   - Kurulu olması gerekenler ve eklentiyi kurmanın `studio-core` eklentisini de kurduğu
   - Eklentinin bilerek yapmadıkları

   Kurulum satırı tam olarak şudur: `/plugin install <ad> --marketplace UmutKDev/oyun-atolyesi`. README, aynı özeti 10 ile 20 satırda veren bir `## Türkçe` bölümüyle biter.

   Paket eklentiler (`atolye`, `atolye-full`) bu iki satır sınırının dışındadır. README'leri kurdukları eklentileri, kurulum satırını ve kısa bir `## Türkçe` bölümünü içerir.

   Denetleyici README'de en az 40 kelime, kurulum satırı ve `## Türkçe` başlığı arar. Manifest `studio-core` eklentisine bağımlıysa README'de `studio-core` adının geçmesini de ister. Satır sayılarına bakmaz.
7. Eklentiyi `.claude-plugin/marketplace.json` dosyasına `"source": "./plugins/<ad>"` ile ekle. Girişin `name` değeri dizin adıyla aynıdır. `plugins/` altındaki her dizin pazaryerinde listelenmelidir.
8. `npm run catalog` ve ardından `npm run check` çalıştır.

Denetleyici manifestteki değerlerin türüne de bakar: `version` üç sayıdan oluşan bir metin, `network` ise `hosts` listesi taşıyan bir nesne olmalıdır.

## Sabit commit güncellemek

Bağlı bir deponun commit kimliği iki yerde yazar: `references/registry.json` ve, pazaryeri girişiyse, `.claude-plugin/marketplace.json`. İkisini birlikte değiştir. Adımların tamamı [references/README.md](references/README.md) dosyasındadır. Yeni commit'i okumadan kimliği değiştirme.

## Dil ve üslup

- Skill, ajan ve kod metinleri İngilizcedir. Türkçe tetikleyici ifadeler açıklamalarda yer alır. Claude kullanıcıya kendi dilinde cevap verir.
- Eklenti README'leri İngilizcedir ve Türkçe bir özetle biter. Kök README ve `docs/` Türkçedir.
- Yalın ve somut yaz. Abartılı sözcük, emoji ve uzun tireyle zincirlenmiş cümle kullanma. Karşılaştırma için tablo kullan.
- Türkçe metinde yüklemi sona koy ve yerleşik terimleri olduğu gibi bırak: skill, hook, commit, build.
- Tanıtım iddialarını kapsamıyla birlikte aktar. Süre donanıma bağlıdır. Rol sayısı iş gücü değildir. Ekranda bir teknik adının geçmesi, kodun o tekniği kullandığını kanıtlamaz.
