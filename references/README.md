# Başvuru kaydı

`registry.json`, kaynak belgenin adını verdiği her depoyu ve siteyi tek yerde tutar. İnceleme sırasında bulunan ek kaynaklar da buradadır. Her kayıt kaynağın adresini, pazaryerine nasıl bağlandığını, sabitlendiği commit'i, lisansını ve bilinen sakıncalarını söyler.

Bu dizinde başka bir deponun dosyası yoktur. Pazaryeri bağlar, kopyalamaz.

## Kayıtta ne var?

| Alan | Anlamı |
| --- | --- |
| `id`, `name`, `url` | Kaynağın kimliği, adı ve adresi |
| `kind` | Kaynağın türü |
| `link` | Pazaryerinin kaynağı nasıl bağladığı |
| `used_by` | Kaynağı kullanan eklentimiz. Hiçbir eklenti kullanmıyorsa bu alan yoktur. |
| `marketplace_entry` | Pazaryeri girişinin adı. Yalnız pazaryeri girişlerinde bulunur. |
| `pin` | Kaydın sabitlendiği commit'in 40 karakterlik tam kimliği. Çoğu kayıtta incelenen commit'tir. `unity-agent-plugin` ve `unreal-engine-skills-for-claude-code` kayıtlarında depo okunmadı. Oradaki kimlik, Anthropic'in resmî pazaryerinin listelediği commit'tir. Sitelerde bu alan yoktur. |
| `pinned_ref`, `commit_date` | Commit'in nereden alındığı ve tarihi |
| `license`, `license_parts` | Lisans, kaynağın yazdığı biçimde. Deponun bölümleri farklı koşul taşıyorsa `license_parts` her bölümü ayrı yazar. |
| `in_source_document`, `posts` | Kaynak belgede adı geçiyor mu, geçiyorsa hangi gönderide |
| `caveats` | Kaynağı kullanmadan önce bilinmesi gerekenler |

`kind` şu değerlerden birini alır:

| Değer | Anlamı |
| --- | --- |
| `claude-plugin-source` | Claude Code'un eklenti olarak kurabildiği skill deposu |
| `mcp-server` | Bir editörü Claude'a bağlayan MCP sunucusu |
| `editor-plugin` | Oyun editörünün içine kurulan eklenti |
| `project-template` | Klonlanarak başlanan proje şablonu |
| `gpu-tool` | Ekran kartı isteyen bağımsız üretim aracı |
| `asset-site` | Model, doku ya da ses sunan site |
| `extra-not-in-source-document` | Belgede adı geçmeyen, inceleme sırasında bulunan kaynak |

`cited_only` listesi, belgenin yalnız kaynak gösterdiği adresleri tutar: lisans metinleri, belgenin kendi ölçümlerinde kullandığı araçlar ve teknik başvuru sayfaları. Pazaryeri bunları bağlamaz.

Kayıttaki bilgiler `checked` alanındaki tarihte birincil kaynaklardan okundu. Kayıttaki kaynakların hiçbiri çalıştırılmadı. Yalnız iki pazaryeri girişi, `gamedev` ve `threejs-skills`, bu pazaryerinden yalıtılmış bir yapılandırmaya bir kez kuruldu. Kurulum ikisinde de kayıttaki sabit commit'i getirdi. `claude plugin details` komutu `gamedev` için 83, `threejs-skills` için 18 skill listeledi. Bu skill'lerin hiçbiri bir oturumda çalıştırılmadı. Öteki kaynakların hiçbiri kurulmadı. Ayrıntı bu iki kaydın `caveats` alanındadır. Okunamayan bir bilgi kayıtta "Not read" diye durur.

## Üç bağlanma biçimi

| `link` değeri | Ne demek? | Örnek |
| --- | --- | --- |
| `marketplace-entry` | Depo, `.claude-plugin/marketplace.json` dosyasında sabit commit'li bir giriştir. Kullanıcı onu bu pazaryerinden kurar, içerik kendi deposundan gelir. | `gamedev`, `threejs-skills` |
| `bridge-plugin` | Eklentilerimizden biri, kullanıcının kendi kurduğu araca bağlanır. Aracın hiçbir dosyası bu depoda yoktur. | `godot-bridge` ile Godot MCP |
| `guide-only` | Kaynağı yalnız anlatırız. Bir skill sınırlarını ve kullanım akışını açıklar. Pazaryeri hiçbir şey kurmaz ve hiçbir şeye bağlanmaz. | `gen-media` ile ACE-Step 1.5 |

Her kaynak için hangi biçimin neden seçildiğini [docs/MIMARI.md](../docs/MIMARI.md) anlatır.

## Sabit commit'leri yeniden denetlemek

```bash
node scripts/verify-references.mjs
```

Betik, commit kimliği olan her depoya `git ls-remote` ile güncel HEAD'i sorar ve kayıttaki `pin` ile karşılaştırır. Depoda ağ kullanan tek betik budur ve yalnız sen çalıştırdığında çalışır. Hiçbir dosyayı değiştirmez.

| Çıktı | Anlamı | Ne yapmalısın? |
| --- | --- | --- |
| `HEAD is the pin` | Depo, kayıttaki commit'te duruyor. | Bir şey yapman gerekmez. |
| `HEAD has moved` | Depoya yeni commit gelmiş. | Bu bir hata değildir. Güncellemek istersen aşağıdaki adımları izle. |
| `unreachable` | Depo 10 saniye içinde cevap vermedi ya da adres artık geçerli değil. | Bağlantını ve adresi kontrol et. |

Betik olağan durumda 0 koduyla çıkar. `--strict` seçeneğiyle, ulaşılamayan bir depo varsa 1 koduyla çıkar.

## Bir commit'i güncellemek

Sabit commit, "bu sürümü okuduk" demektir. İki kayıt bunun dışındadır: `unity-agent-plugin` ve `unreal-engine-skills-for-claude-code` depoları okunmadı, kimlikleri resmî pazaryerinin listelediği commit'tir. Yeni commit'i okumadan kimliği değiştirme.

1. Eski ve yeni commit arasındaki farkı oku. Lisansın, kurulum adımlarının ve skill adlarının değişip değişmediğine bak.
2. `registry.json` dosyasında `pin`, `commit_date` ve `checked` alanlarını güncelle. Kimliği 40 karakterin tamamıyla yaz. Fark gerektiriyorsa `license` ve `caveats` alanlarını da düzelt.
3. Kaynak bir pazaryeri girişiyse `.claude-plugin/marketplace.json` dosyasındaki `sha` değerini aynı commit'e getir. `gamedev` girişinde skill yollarının listesini de yeni commit'e göre düzelt.
4. `gamedev` deposunda skill eklendiyse ya da bir skill'in adı değiştiyse `scripts/validate.mjs` içindeki `TAKEN_SKILL_NAMES` listesini güncelle.
5. `npm run catalog` ile kataloğu yeniden üret, sonra `npm run check` çalıştır.

Pazaryerindeki `sha` ile kayıttaki `pin` farklıysa `npm run check` hata verir.

## Yeni bir kaynak eklemek

- Bilgiyi birincil kaynaktan oku: deponun kendisi, lisans dosyası, resmî belge. Bir özetin ya da tanıtım yazısının söylediğini doğrulamadan yazma.
- Commit kimliğini deponun kendisinden al ve kısaltmadan yaz.
- Lisansı kaynağın yazdığı biçimde yaz. Depo birden fazla koşul taşıyorsa hepsini `license_parts` alanına ayrı ayrı gir.
- Her `caveats` maddesi bir ya da iki cümle olsun ve okuduğun bir şeye dayansın. Okuyamadığın bilgiyi de bir madde yap ve okunmadığını söyle.
- Bir depoyu okumak için yerelde klonlaman gerekirse `references/vendor/` altına klonla. Bu dizin `.gitignore` dosyasındadır, bu yüzden commit'e girmez.
