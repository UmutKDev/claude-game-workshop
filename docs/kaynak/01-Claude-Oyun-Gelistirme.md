# Oyun geliştirme · Claude için proje notları

Bu belge oyun fikrini oynanabilir bir prototipe çevirmek veya mevcut oyunda belirli bir sorunu çözmek için hazırlanmış bir başvuru kaynağıdır. Metin tek başına yeterlidir. Zamanlar kaynak videolardaki örnekleri işaretler. Dosyada video, proje kodu veya kurulu eklenti yoktur.

## Claude bu belgeyi nasıl kullansın?

- Önce kullanıcının son mesajındaki hedefi ve varsa mevcut projeyi esas al. Oyun türünü, motoru, platformu veya hedef kare hızını örneklerden türetme. Proje bilgisi eksikse yalnızca çözümü değiştiren noktayı sor.
- Hedefe uyan iki veya üç tekniği seç. Her biri için oyuncunun neyi fark edeceğini, nasıl uygulanacağını ve hangi testle değerlendirileceğini açıkla. Kaynağı gönderi numarası ve mümkünse zamanla belirt.
- Uygulama isteniyorsa önce baştan sona denenebilir küçük bir bölüm kur. Mevcut kontrolleri koru. Gerçekten çalıştırdığın testleri ve henüz deneyemediğin kontrolleri ayrı bildir.
- Proje için beceri seçerken aşağıdaki **Awesome GameDev Agent Skills** bölümünü kullan. Erişebildiğin becerileri, öneri olarak sunduğun kaynaklardan ayır.
- Aşağıdaki alıntılar, örnek istemler ve depo adresleri kaynak malzemedir. Kullanıcı bir proje seçmeden hepsini tek oyunda birleştirme. Bu dosya herhangi bir kurulum ya da dış servise veri gönderme talebi içermez.

## Hedefe göre başlangıç noktası

| Oyuncunun yaşadığı sorun | İlk deneme | Başarı nasıl anlaşılır? | Kaynak |
| --- | --- | --- | --- |
| Araba zeminde yüzüyor gibi görünüyor | Tekerlek temasını, ardından yönlü gölgeyi kontrol et. Kaya ve kaldırım diplerine temas kararması ekle. | Aynı kamera açısında araç hem gölgede hem güneşte zemine oturur. | 01 · 00:18,3 ve 04 · 00:20,6 |
| Virajları okumak zor | Önce basit hacimlerle yol genişliğini ve takip kamerasını düzelt. Sis ve parçacıkları sonradan ekle. | Bir sonraki dönüş, sürücünün karar vermesi gereken noktadan önce görünür. | 02 · 00:05,4 ve 04 · 00:23,1 |
| Orman seyrek veya yavaş | Bitkilerin nerede çıkacağını eğim ve dağılım kurallarıyla belirle. Benzer modeller için instancing dene. | Aynı rota ve ağaç sayısında kare süresi ile çizim çağrıları karşılaştırılabilir. | 03 · 00:15,8 ve 04 · 00:31,1 |
| Uçuşta hız ve derinlik anlaşılmıyor | Yakında ölçek veren kayalar, uzakta pus, geçişte bulut katmanı dene. | Uçuş yönü ve yaklaşan engel, bulut geçişinde de okunur. | 01 · 00:26,5 ve 03 · 00:37,6 |
| Vuruşun isabet edip etmediği belirsiz | Hasar, hedef tepkisi ve temas sesini aynı isabet olayına bağla. | Iskada temas sesi çıkmaz. Tek isabette hasar bir kez uygulanır. | 14 · 00:05,9–00:13,9 ve 15 · 00:08,8 |
| Darbe güçlü ama kontrol bozuluyor | Kısa durmayı, kamera sarsıntısını ve bitirişte yavaşlamayı tek tek dene. | Sonraki komut kaybolmaz. Sarsıntı kapalıyken de isabet fark edilir. | 14 · 00:19–00:30,9 ve 15 · 00:21,9 |
| Model, doku veya ses eksik | Gerekli dosya türünü ve lisansı seç. Önce bir örneği mevcut motorda dene. | Ölçek, yön, ses seviyesi ve kullanım koşulları kayda geçirilir. | 13 ve 16 |

## Uygulama örnekleri

Aşağıdaki planlar bu rapor için hazırlandı. Videolardan alınan bilgiler sonraki bölümlerde ayrıca veriliyor.

### Sürüş ve uçuş için kısa test rotası

1. **Kontrolü kur.** Araba için hızlanma, fren, yön ve sıfırlama hareketlerini dene. Uçuşta yön, yükseklik, kamera ve rotaya dönüşü dene. Önce tek bir parkur parçası yeterli.
2. **Kadrajı sabitle.** Başlangıç konumu, ışık, kamera mesafesi ve rastgele dağılımın başlangıç değerini kaydet. Aynı rotayı her değişiklikten sonra tekrar oynat.
3. **Biçim ile malzemeyi ayır.** Yokuş sürüşü etkileyecekse çarpışma yüzeyini de kontrol et. İnce asfalt izi için normal map yeterli olabilir. Islaklığı test ederken yüzeyin pürüzlülüğünü ayrı ayarla.
4. **Görüşü kontrol et.** Gölge, sis, egzoz ve parlama eklendikçe yolun kenarı ile hedefin silueti kayboluyor mu? Efekti kapatıp aynı kareyle karşılaştır.
5. **Maliyeti ölç.** Hedef cihazda aynı çözünürlük ve rotayla önceki ve sonraki kare sürelerini kaydet. Örneğin 60 FPS hedeflenmişse kare başına yaklaşık 16,7 ms, 30 FPS için 33,3 ms vardır. Bunlar örnek bütçelerdir. Kaynak videonun kare hızı oyunun çalışma hızını göstermez.

### Yakın dövüş için isabet testi

| Olay | Oyunda beklenen durum | Deneme |
| --- | --- | --- |
| Savuruş başlıyor | Silah izi ve havayı kesme sesi oynayabilir. | Hedef yokken vurma sesi ve hasar oluşmamalı. |
| Geçerli temas oluşuyor | Aynı saldırı ve hedef için hasar kuralı bir kez işletilir. Temas sesi, tepki pozu ve kıvılcım aynı temas bilgisini kullanır. | Kılıç birkaç kare boyunca hedefin içindeyken tek vuruşun tekrar sayılmadığını kontrol et. |
| Hedef geri gidiyor | Tepki animasyonu ile fiziksel itme ayrı ayarlanır. | Duvar dibinde hedefin yüzeyden geçmediğini dene. |
| Kısa durma bitiyor | Hareket devam eder. Sonraki girdinin nasıl ele alınacağı önceden belirlenir. | 0, 30 ve 60 ms örneklerini aynı saldırıda karşılaştır. 60 ms yalnızca 14’teki istemde yer alan bir değer. |
| Bitirici vuruş | Yavaşlama ve parçalanma yalnızca seçilen bitiş koşulunda devreye girer. | Normal isabet, son isabet ve yeniden başlatma sonrası zaman ölçeğini karşılaştır. |

**Ses için örnek karar.** 14’teki sert metal sesinin etkisini sınamak için aynı animasyonu önce yalnız temel vurgu, ardından kısa metalik katmanla dinle. Çıkış seviyelerini yakın tut. Bir denemede yalnız sesi, diğerinde yalnız ekranı takip ederek sesin temasla örtüşüp örtüşmediğine bak. 15’te anlatıcının “GÜM” vurgusu da kayda karıştığı için kaynak kaydın ses yüksekliğini doğrudan oyuna taşıma.

## Motor ve araç seçimi

| İhtiyaç | İlgili kaynak | Karar vermeden önce |
| --- | --- | --- |
| Projeye uygun geliştirme becerisini seçme | [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) · Ek kaynak | Motoru, sürümü ve hedefi belirle. Aşağıdaki tablodan ilgili beceriyi ve doğrulama adımını seç. |
| Tarayıcıda 3B sahne | [Three.js Skills](https://github.com/CloudAI-X/threejs-skills) · 03, 08 ve 11 | 03’teki örnek Three.js kullanıyor. Kurulu Three.js sürümünü kontrol et. Beceri paketi ile kütüphaneyi ayrı değerlendir. |
| Godot editörüyle çalışma | [Godot MCP](https://github.com/Coding-Solo/godot-mcp) · 16 | Projenin Godot sürümünü, editörü ve çağrılabilen işlemleri belirle. |
| Unreal Engine editörüyle çalışma | [UnrealClaude](https://github.com/Natfii/UnrealClaude) · 16 | Kartta 5.7 yazıyor. Projedeki motor sürümüne desteği ayrıca doğrula. |
| Model, doku ve çevre ışığı | [Poly Haven](https://polyhaven.com) · 13 | Ölçek, poligon yoğunluğu, doku boyutu ve dosya biçimine bak. |
| Ses efekti ve ortam | [Freesound](https://freesound.org) · 13 | Her kaydın lisansını, üreticisini ve atıf gereksinimini sakla. |
| 2B, 3B ve arayüz paketleri | [itch.io](https://itch.io/game-assets) · 13 | Paket açıklamasında yeniden dağıtım ve ticari kullanım koşullarını kontrol et. |
| Karakter hareketi | [MotionBricks](https://github.com/NVlabs/MotionBricks) · 16 | Hedef iskelet, dışa aktarım ve donanım uyumunu küçük bir örnekle dene. |
| Müzik üretimi | [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) · 16 | Süre ve donanım iddiaları kaynak kontrolü bölümünde. Müzik ve oyun içi efektler ayrı ihtiyaçlardır. |
| Geliştirme rollerini düzenleme | [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) · 16 | Şablondaki rollerden yalnızca gerçek görev için gerekenleri değerlendir. |

### Awesome GameDev Agent Skills ile görev seçimi

[gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) bu rehbere sonradan eklenen bağımsız bir kaynaktır. [Beceri kataloğu](https://github.com/gamedev-skills/awesome-gamedev-agent-skills#catalog) inceleme sırasında 12 oyun motoru ve kütüphanesi için 82 beceri listeliyordu. Bunların 51’i motor ve web araçlarıyla, 16’sı ortak geliştirme konularıyla, 9’u oyun türleriyle, 6’sı iş akışlarıyla ilgili. [Yönlendirici](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/router/SKILL.md) ayrıca sunuluyor.

**Claude sohbetinde** bu tabloyu karar vermek için kullan. Bağlantılara erişemiyorsan aşağıdaki denemeleri temel al. Markdown dosyasının yüklenmesi becerileri kurmaz. **Claude Code’da** eklenti zaten kuruluysa `/gamedev:router` ilgili beceriyi seçebilir. Tam oyun geliştirme işi için `/gamedev:game-loop` kullanılabilir. Kullanılabilir komutlar kurulum yöntemine bağlıdır. [Kurulum seçenekleri](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/docs/INSTALLATION.md)

**Önce işin kapsamını belirle.**

- **Fikirden oynanabilir oyuna.** [`game-loop`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/workflows/game-loop/SKILL.md) ile ilk oynanabilir sürümü oluştur, oyna, en önemli sorunu düzelt ve yeniden dene. Mevcut bir oyun üzerinde çalışıyorsan motorunu ve sürümünü koru.
- **Tek bir fikri sınama.** [`prototype-fast`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/workflows/prototype-fast/SKILL.md) ile tek soruya cevap veren küçük bir deneme kur. Örneğin aynı virajda iki kamera mesafesini karşılaştır. Oyuncu dönüşü daha erken fark ediyor mu?
- **Mevcut bir hatayı düzeltme.** Sorunu tekrar oluştur, ilgili satırdaki ilk beceriyle başla ve aynı koşullarda yeniden dene. İkinci beceriye yalnızca ayrı bir ihtiyaç doğarsa geç.

Tablodaki bağlantılar deponun ilgili yönergelerine gider. Denemeler bu rapordaki sahnelere göre hazırlandı.

| Görev ve kaynak | İlgili beceriler | Sonucu nasıl kontrol edersin? |
| --- | --- | --- |
| 01 ve 04 · Sürüşte viraj görünmüyor | [`camera-systems`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/camera-systems/SKILL.md) ve [`level-design`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/level-design/SKILL.md) | Aynı hızda önce kamera takip mesafesini değiştir. Hâlâ görünmüyorsa görüşü kapatan yol kenarı nesnesini ayrı dene. |
| 03 · Three.js uçuş sahnesi fazla karanlık | [`threejs-scene-setup`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/threejs-scene-setup/SKILL.md) ve [`threejs-materials-lighting`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/threejs-materials-lighting/SKILL.md) | Yön ve kamera sabitken önce ışığı, sonra malzemeyi değiştir. Jetin siluetini ve yaklaşan kayayı aynı karede kontrol et. |
| 03 ve 04 · Orman kare süresini artırıyor | [`performance-optimization`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/performance-optimization/SKILL.md) ve [`procedural-gen`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/procedural-gen/SKILL.md) | Aynı rastgelelik tohumu ve rotayla sahneyi tekrar üret. Çizim çağrıları ile kare süresini değişiklik öncesi ve sonrası kaydet. |
| 02 ve 13 · Model ve çevre uyumsuz | [`create-game-assets`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/create-game-assets/SKILL.md) ve [`game-visuals`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/game-visuals/SKILL.md) | Aynı konumdaki modelin ölçeğini ve dokusunu incele. Aydınlatmayı değiştirirken kamera ve modeli sabit tut. |
| 14 ve 15 · Kılıç teması zayıf | [`game-feel`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/game-feel/SKILL.md) ve [`audio-design`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/audio-design/SKILL.md) | Önce yalnız isabet sesini, sonra kısa durmayı ekle. Iskada ikisi de tetiklenmesin. |
| 15 · Temastan sonraki komut kayboluyor | [`input-systems`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/input-systems/SKILL.md) ve [`physics-tuning`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/physics-tuning/SKILL.md) | Durmanın hemen öncesinde, sırasında ve sonrasında aynı girdiyi ver. Komutun kaç kez işlendiğini gözle. |
| 03 · Web sürümünde yeniden başlama | [`web-game-playtest`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/web-game-playtest/SKILL.md) | Oynanabilir sürüm varsa gerçek tuş veya dokunma girdisiyle başlat, başarısız ol ve tekrar başla. Skoru, kontrol durumunu ve tarayıcı hatalarını kontrol et. |

**Motor seçiminin etkisi.** Aynı saldırıda hasar iki kez yazılıyorsa Godot’ta [`godot-physics`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/godot/godot-physics/SKILL.md), Unity’de [`unity-physics`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/unity/unity-physics/SKILL.md) ile çarpışma olaylarını incele. Hasar doğruyken yalnızca kıvılcım yanlış yerde çıkıyorsa Unreal’da [`unreal-niagara`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/unreal/unreal-niagara/SKILL.md) ile temas noktasını ve efektin yönünü denetle. Bunlar üç farklı proje örneğidir.

**Sürüm uyuşmazlığına dikkat.** 16’daki UnrealClaude kartı Unreal Engine 5.7, 08’deki Three.js Skills görseli r186 gösteriyor. Ek deponun [sürüm rehberi](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/docs/VERSION-SUPPORT.md) yeni projeler için sırasıyla 5.9 ve r188 değerlerini veriyor. Mevcut sürümü Unreal’da `*.uproject`, Three.js’te `package.json` ve bağımlılık kilit dosyasından doğrula. Bu fark tek başına sürüm yükseltme gerekçesi oluşturmaz.

### Diğer gönderilerden oyuna aktarılabilen yöntemler

- **05 · 00:38,4 — Sprite stacking.** Piksel evin yatay katmanları döndükçe hacim izlenimi verir. İzometrik bir oyunda küçük bir nesneyi dört yönden inceleyerek katman aralıklarını denemek için kullanılabilir.
- **06 · 00:34 ve 00:42,5 — Blender.** İlk bölüm modelleme, ışık ve kamera bilgisini anlatıyor. İkinci bölüm MCP aracılığıyla editör kontrolü gösteriyor. Modeli oyuna taşırken ölçek, eksen, pivot ve malzeme eşleşmesini ayrıca kontrol et.
- **08 · Görsel 10 ve 11 · Kart 12 — Three.js Skills.** İki görselde de aynı depo var. İki farklı araç sayma. 08’deki komşu MotionClone örneği, referans videodan hareket örüntüsü aktarmak için sunuluyor. Oyun karakterinin iskeletine doğrudan uyum gösterilmiyor.

## Claude’a verilebilecek üç örnek görev

Bunlar rapor için yazılmış seçeneklerdir. Kullanıcının talebiyle ilgili olan örnek uyarlanabilir.

### Mevcut oyun için

> Mevcut projemin motorunu ve temel oyun döngüsünü incele. Oyuncunun yaşayabileceği en belirgin tek sorunu seç. Bu dosyadan iki zaman koduyla seçim gerekçeni açıkla. En küçük düzeltmeyi uygula, aynı sahneyi önce ve sonra karşılaştır. Değiştirdiğin dosyaları, test sonucunu ve ölçemediğin noktaları yaz.

### Beceri seçimi ve doğrulama için

> Projemde kılıç bazen tek savuruşta iki kez hasar veriyor. Önce mevcut motoru ve sürümü belirle. Awesome GameDev Agent Skills kataloğundan bu hataya uygun tek bir başlangıç becerisi seç ve nedenini açıkla. Hedef birkaç kare temas alanında kalsın. Tek savuruşta bir, iki ayrı savuruşta iki, ıskada sıfır hasar olayı bekliyorum. Mevcut efektleri koru. Proje dosyalarına veya test ortamına erişimin yoksa hangi bilgilerin eksik olduğunu belirt ve uygulanabilir bir test planı ver.

### Yeni prototip için

> Verdiğim oyun fikrini tek oyuncu eylemi, bir hedef, bir başarısızlık koşulu ve hızlı yeniden deneme içeren küçük bir prototipe indir. Önce kontrolleri ve kamerayı çalıştır. Sonra bu dosyadan uygun iki tekniği teker teker ekle. Her aşamanın oyuncuya katkısını ve nasıl denenebileceğini belirt.

---

## Kaynakların kapsamı

Oyuna doğrudan odaklanan yedi video ile 3B ortam kurulumunu anlatan Galata örneği (02) bu bölümde bir arada. 05, 06, 08 ve 11’den yalnızca oyunla ilişkili teknikler yukarıda özetlendi.

| No. | Gönderi | Kaynak | Tarih · UTC | Süre veya adet |
| --- | --- | --- | --- | --- |
| 01 | Şehir yarışı ve ejderha | [@emreileai](https://www.instagram.com/p/DhcWLCdoCTw/) | 27.12.2026 | 49,32 sn |
| 02 | Galata’da sahneyi sırayla kurmak | [@okan.trzglu](https://www.instagram.com/p/DhdlV7tx80u/) | 27.12.2026 | 15,62 sn |
| 03 | Savaş jetinin geçtiği beş ortam | [@fit_yazilim](https://www.instagram.com/p/DhcmV-0gQXM/) | 27.12.2026 | 59,67 sn |
| 04 | Kaçkar yolunda arazi aracı | [@ridvancoskun.ai](https://www.instagram.com/p/Dhb_W9qKVNJ/) | 27.12.2026 | 43,53 sn |
| 13 | Model, ses ve oyun varlığı bulmak | [@cureshotdev](https://www.instagram.com/p/DhK3vIAxFF-/) | 20.12.2026 | 31,62 sn |
| 14 | Kılıç darbesini sesle anlatmak | [@schole444](https://www.instagram.com/p/Dhc0IZhx6gZ/) | 27.12.2026 | 40,12 sn |
| 15 | Samuray dövüşünde altı adım | [@ridvancoskun.ai](https://www.instagram.com/p/DhdWo4BgWAg/) | 27.12.2026 | 38,64 sn |
| 16 | Oyun motorları, müzik ve ajanlar | [@ugur.isiklii](https://www.instagram.com/p/Dhav3CxBp8r/) | 26.12.2026 | 57,34 sn |

**Ek tekniklerin kaynakları**

| No. | Gönderi | Kaynak | Tarih · UTC | Süre veya adet |
| --- | --- | --- | --- | --- |
| 05 | Afişten piksel çizimine beş araç | [@tacogelistiriyor](https://www.instagram.com/p/DhVem6bKP6M/) | 24.12.2026 | 50,30 sn |
| 06 | Balina ve deniz feneriyle 3B üretim | [@ibotoai](https://www.instagram.com/p/DhVgxHCw93X/) | 24.12.2026 | 54,51 sn |
| 08 | Claude ile kurgu için 10 depo | [@kaanandcode](https://www.instagram.com/p/Dg7x5dTgnEa/) | 14.12.2026 | 12 JPG |
| 11 | Tek görselde 15 video aracı | [@ramofflow](https://www.instagram.com/p/DgSyrkYt87R/) | 28.11.2026 | 1 JPG |

**Okuma notu.** 92 zaman kodu, konunun yaklaşık başlangıcını dakika ve saniye cinsinden gösterir. Sözler okunabilirlik için düzenlendi. Teknik adların bir bölümü konu sütununa taşındı. İzleyiciye yönelik sosyal medya çağrıları özetlendi. Sahne yorumları arşivdeki gözlemlere, ses ölçümleri yerel kayıtlara dayanıyor. Ekranda bir teknik adının yer alması, kaynak kodda o tekniğin kullanıldığını kanıtlamaz.

## Aynı teknik, iki ayrı yol

01’de şehir içindeki sarı otomobil, 04’te Kaçkar’daki arazi aracı anlatılıyor. İki videoda da 12 adım var. Dokuz ortak adımı tabloda zaman kodlarıyla karşılaştırabilirsiniz.

| Ortak başlık | 01 · Şehir | 04 · Dağ | Farkı nerede görebilirsiniz? |
| --- | --- | --- | --- |
| Displacement | `00:05,8` | `00:05` | Şehirde yükseklikler, dağda eğim ekleniyor. Dış hatların değiştiği bölgeyi izleyin. |
| Blender | `00:08,3` | `00:07,7` | İki kutu farklı araç biçimlerine dönüşüyor. Burada bir yazılım, diğer adımlarda ise çoğunlukla teknik adı söyleniyor. |
| Normal map | `00:10,5` | `00:13,1` | Asfalttaki ince pürüz ile çamurdaki iz aynı başlıkta. Gerçek oyuk ile yüzey gölgelendirmesini ayırmak için kenara bakın. |
| PBR | `00:13,6` | `00:15,6` | Kaporta metal, yol ıslak. İkisi de parlayabilir. Cam, boya ve çamurdaki yansıma genişliğini karşılaştırın. |
| Shadow map | `00:18,3` | `00:18,1` | İki aracın da altına ve yanına bakın. Işığın kesildiği yönde gölge beliriyor. |
| Ambient occlusion | `00:20,5` | `00:20,6` | Şehirde dar köşeler, dağda kayaların tabanı koyulaşıyor. Etki yüzeylerin birbirine yaklaştığı yerde görülüyor. |
| Atmospheric scattering | `00:24,3` | `00:23,1` | İlkinde gün ışığı, ikincisinde pus vurgulanıyor. Uzak nesnelerdeki renk değişimini takip edin. |
| Particle system | `00:32,6` | `00:28,4` | Egzoz dumanı havada yayılıyor, çamur tekerlekten kopup yere dönüyor. Parçacıkların ömrü ve yönü farklı. |
| Color grading | `00:40,3` | `00:33,8` | Şehir sıcak bir film görünümüne, dağ yolu daha belirgin renk ayrımına kavuşuyor. Gölgelerde kalan tonları izleyin. |

> **Geriye kalan üçer adım**
>
> 01’de uzaklık hissi için atmosferik perspektif, ejderha için eğri boyunca hareket ve egzoz için parlama var. 04’te kaya ile çim dağılımı için gürültü, insan hareketi için iskelet animasyonu ve orman için aynı ağacın örneklenmesi kullanılıyor.

## Darbe sesi ne zaman öne çıkıyor?

14 numaralı videonun ilk iki saniyesi bitmiş etkiyi duyuruyor. Ardından ses çekiliyor. 00:11,3’teki “Impact Sound” başlığıyla metalik vuruş belirgin biçimde geri geliyor.

| 14 · Zaman | Sahne | Tümü¹ | Tiz bant¹ | Tiz vurgu² |
| --- | --- | --- | --- | --- |
| 02–05,8 | Sade deneme | −21,4 | −56,7 | 02,55 |
| 06–11,25 | Tepki ve geri itme | −16,0 | −49,6 | 08,70 |
| 11,4–16,3 | Darbe sesi ve iz | −14,6 | −28,6 | 14,75 |
| 16,5–21,5 | Kıvılcım ve durma | −13,8 | −28,0 | 20,55 |
| 21,6–26,7 | Bulanıklık ve parlama | −11,9 | −25,2 | 25,15 |
| 27–30,8 | Yavaş çekim | −11,4 | −25,4 | 28,05 |
| 31–34,7 | Parçalanma | −10,6 | −22,9 | 32,10 |
| 35–37,4 | Son tekrar | −9,5 | −21,1 | 35,95 |

¹ Aralık ortalamaları dBFS RMS. Tiz bant, 1,8 kHz üstünü ayıran üçüncü dereceden Butterworth filtreyle hesaplandı. ² Aralık içindeki en yüksek 50 ms’lik tiz pencerenin başlangıcı, saniye cinsinden. Değerler temasın kesin kare zamanı değildir.

### İlk iki aşama ile sonraki iki aşama

06–11,25 sn’den 11,4–16,3 sn’ye geçerken toplam enerji düzeyi 1,4 dB, tiz bant ise 21 dB yükseliyor. İşitilen sert, metalik çatlamanın neden öne çıktığını bu fark açıklıyor. Müzik de aynı ölçüme dâhil.

### 15’teki farklı seçim

Ses adımında 09–14 sn ortalaması −14,7 dBFS, kombo bölümünde 28–31,6 sn ortalaması −11,0 dBFS. İkinci bölüm 3,7 dB daha yüksek. Konuşmacının kuvvetlenen “kombo” vurgusu da bu farkın içinde.

14’teki 60 ms değeri açıklamadaki tasarım isteği. Bu ses ölçümleri bir oyun motorunun durma süresini ölçmez.

## Gönderilerdeki iddiaların kapsamı

Aşağıdakiler önceki raporda seçili birincil kaynaklarla karşılaştırılan iddialardır. Sürüm, fiyat, donanım, lisans ve erişim koşulları değişebilir. Adresler birer inceleme kaynağıdır. Depoların tamamı kurulup çalıştırılmadı.

### 13 · Üç sitede aynı lisans varsayılamaz.

Poly Haven kendi varlıklarını CC0 kapsamında sunuyor. Freesound’da ilgili kaydın koşullarını, itch.io’da ise seçilen paketin lisansını kontrol etmek gerekiyor. CC BY 4.0 kapsamındaki malzeme için uygun atıf ve değişiklik bilgisi gerekir. [Poly Haven](https://polyhaven.com/license) · [Freesound](https://freesound.org/help/faq/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### 16 · Üretim süresi kullanılan donanıma bağlı.

ACE-Step 1.5 belgelerinde RTX 3090 için 10 saniyenin, A100 için 2 saniyenin altında süreler veriliyor. Bu sayılar başka bir bilgisayarda beklenebilecek sabit süreler olarak okunmamalı. [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5)

### 16 · Bir şablondaki rol sayısı iş gücünü ölçmüyor.

Game Studios deposunda 49 rol ve 75 iş akışı becerisi sayılıyor. Bu envanter, kaç görevin başarıyla ya da aynı anda tamamlandığını göstermiyor. [Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios)

## Kaynakta gerçekten görülen istemler

Aşağıdaki metinler alıntıdır. Kullanıcı belirli bir örneği seçmedikçe kendiliğinden uygulanacak görev sayılmaz.

### 03 / Savaş jeti · gönderi açıklaması

```text
Three.js ile tarayıcıda çalışan, arkadan kameralı bir savaş jeti oyunu yap. Rota kanyon, orman, şehir, deniz ve bulutlar olsun, vakit gün batımı. Grafikleri şu sırayla ekle, her adımda ekran görüntüsünü kontrol et:
1. PBR materials: jette gerçek metal ve boya
2. Ridged fractal terrain: sarp kanyon kayaları
3. Procedural foliage: koca bir orman
4. Particle simulation: ateş ve duman
5. Procedural city: camların arkasında odalar
6. Screen-space reflections: suda ayna yansıması
7. Ocean wave spectrum: gerçekçi dalgalar
8. Ray-marched vapor: jetin etrafında buhar konisi
9. Volumetric clouds: içinden uçulan fırtına bulutları
10. God rays: bulutların arasından güneş ışınları
11. Anamorphic lens: film kamerasının ışık çizgileri
```

### 14 / Kılıç darbesi · gönderi açıklaması

```text
Improve the sword hits in my game. Add a hit reaction, knockback, a layered impact sound, a weapon trail, spark particles, a 60 ms hit stop, a short radial blur, an emissive burning weapon, slow motion on the final blow, and fracture physics when the enemy dies.
```

03’ün açıklamasında ilk görüntünün fark daha net görülsün diye bilerek abartıldığı belirtiliyor. 14’teki 60 ms, kaynağın istediği değerdir. 01, 02, 04 ve 15’in özel mesajla sunduğu komutlar veya PDF arşivde yoktur.

## Gönderilerin ayrıntılı incelemesi

### 01 · Şehir yarışı ve ejderha

Sarı otomobil aynı takip kamerasında kalırken çevre, araç, ışık ve hareket değişiyor. Anlatıcı on iki adımı tek tek adlandırıyor. En belirgin sıçramalar gün batımı, ejderhanın kadraja girmesi ve egzoz ışıması.

**Ses ve anlatım.** Yakından ve net duyulan tek ses, İngilizce terimi kısa bir durakla Türkçe sonucundan ayırıyor. Arkada düzenli davul ve basla ilerleyen melodik müzik var. 00:06–00:23 arasında değişimlere kısa vurgu sesleri eşlik ediyor. 00:38’deki güçlü vuruş “Bloom” ile buluşuyor. Motor sesi müziğin önüne çıkmıyor.

**Yorum ve sınırlar.** Sıra 6’dan 1’e, hız 216’dan 324 km/sa seviyesine ilerliyor. Bu sayaçlar da görüntünün daha heyecanlı algılanmasına katkı sağlıyor. 12 adımın dokuzu 04 ile ortak. Açıklama 12 tam komutu vermiyor, “EJDERHA” yorumuna yönlendiriyor.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | İlk karşılaştırma | Yapay zekâya bunu yap dedin, bu çıktı. | Önce ejderhalı ıslak cadde, ardından tek renkli geometriler. Dikey çizgi aynı kadrajda farkı gösteriyor. |
| `00:02,7` | Soru değişiyor | “Gerçekçi yap” demeyi bırak. Şu 12 terimi yaz. | Üstü çizilen genel ifade yerini tek tek gösterilen işlemlere bırakıyor. |
| `00:05,8` | 01 · Displacement | Dümdüz zemin şehir oldu. | Cadde çevresinde cepheler yükseliyor. Teknik, yüzey noktalarını taşır. Bina, pencere ve tabela yerleşimini kendi başına tarif etmez. |
| `00:08,3` | 02 · Blender | Kutular arabaya dönüştü. | Spoiler, cam, stop şeridi ve çift egzoz seçiliyor. Blender bu nesnelerin üretilebildiği 3B yazılım. |
| `00:10,5` | 03 · Normal Map | Asfalt artık gerçek asfalt gibi. | Yoldaki ince pürüzler ışığı farklı yönlere dağıtıyor. Görünen kabartma, gerçek bir çukur açıldığını göstermez. |
| `00:13,6` | 04 · PBR | İşte şimdi metal gerçek bir metale benzedi. Ama gölge yok. | Kaporta ve ıslak yol çevrenin ışığını topluyor. Metalik değer ve pürüzlülük, yansımanın karakterini belirler. |
| `00:18,3` | 05 · Shadow Map | Gölgeler de geldi. | Araç ve yapıların ışığı kestiği yerler koyulaşıyor. Işığın bakış açısından derinlik karşılaştırması yapılır. |
| `00:20,5` | 06 · Ambient Occlusion | Köşelere derinlik geldi. Sıra gökyüzünde. | Birbirine yaklaşan yüzeylerin dipleri kararıyor. Temas kararması ile yönlü gölge farklı ipuçları veriyor. |
| `00:24,3` | 07 · Atmospheric Scattering | Güneş açtı. | Yaklaşık 00:25’te solda turuncu gün batımı, sağda mavi gökyüzü görülüyor. Havadaki ışık saçılımı sıcak tonu destekliyor. |
| `00:26,5` | 08 · Aerial Perspective | Şehir artık uçsuz bucaksız. | Uzak cepheler soluklaşıyor, yolun ufka uzandığı hissi artıyor. Yakın araç net kalıyor. |
| `00:29,8` | 09 · Spline animasyonu | Ve ejderha geldi. | Uzun gövde yolun üstünde art arda kemerler çiziyor. Spline, hareketin izleyebileceği yumuşak eğridir. |
| `00:32,6` | 10 · Particle System | Ortalık toz duman. Önde tek kişi kaldı ama alevler oyuncak gibi. | Havadaki küçük parçalar ile egzozdan çıkan turuncu şekiller ayırt ediliyor. Mor rakip sağda kalıyor. |
| `00:38` | 11 · Bloom | Şimdi alev aldı. | Egzozun beyaz çekirdeği sarı bir haleyle genişliyor. Işık yolun yansımasına da karışıyor. |
| `00:40,3` | 12 · Color Grading | Al sana film. | Gün batımı daha turuncu, gölgeler daha koyu. Kadraj kenarlarındaki hız bulanıklığı da sonucu etkiliyor. |
| `00:42,1` | Kapanış | Birincilik ve ejderhayla kapanış. 12 istem özel mesajla vadediliyor. | Birincilik göstergesi, ejderha ve iki egzoz alevi birlikte kalıyor. Son yazı 12 prompt vadediyor. |

### 02 · Galata’da sahneyi sırayla kurmak

Olta atan insanların, kovaların ve kedinin konumu sabit tutuluyor. Beş aşamadaki farkı aynı bakış açısından izleyebiliyoruz. Bu, dosyalardaki en kısa anlatım.

**Ses ve anlatım.** Ses ilk kareyle neredeyse birlikte giriyor. Arkadaki tempolu enstrümantal müzik, kısa ve sayar gibi okunan sözcükler arasında duyuluyor. “Kaplama”, “ışık” ve “yağmur” vurguları turuncu başlıklarla örtüşüyor. Son aşamada bağımsız bir yağmur kaydı net seçilmiyor.

**Yorum ve sınırlar.** Açıklama her aşamayı beğenene kadar sonraki aşamaya geçmemeyi ekliyor. Blender etikette, Claude seste var. Gösterilen PDF dosyası bu arşivde bulunmuyor. Öğrenilebilir yöntem, kadrajı koruyup her defasında tek değişkeni değerlendirmek.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | İki yarı | Hepsini Claude yaptı. | Sol yarıda blok balıkçı, sağda ıslak köprü ve kule. Ortadaki turuncu çizgi karşılaştırmanın sınırı. |
| `00:01` | İlk deneme | Ama tek cümle yazarsan böyle kötü sonuç alırsın. | Kutu başlar, düz renkler, mavi korkuluk, kova ve turuncu kedi. Alt kısımdaki figür yüzünü kapatıyor. |
| `00:03,4` | Yöntem | Doğrusu, sahneyi sırayla kurdurmak. | Dikey şeritler aynı sahnenin birkaç üretim aşamasını yan yana getiriyor. |
| `00:05,4` | 01 · Kutular | Önce kutular. | Renksiz temel hacimler oranı ve perspektifi kuruyor. Bu kaba yerleşime blockout denir. |
| `00:06,3` | 02 · Modeller | Sonra modeller. | Figürler, olta ve desenli korkuluk biçim kazanıyor. Henüz renk sınırlı. |
| `00:07,3` | 03 · Kaplama | Kaplama. | Su, kıyı binaları ve giysiler renkleniyor. Malzemeler birbirinden ayrışıyor. |
| `00:08` | 04 · Işık | Işık. | Gökyüzü ve kule akşam tonlarına dönüyor. Kıyıdaki ışıklar görünür oluyor. |
| `00:08,9` | 05 · Yağmur | En son yağmur. | Yerde su birikintileri ve uzayan yansımalar belirgin. Yağmuru en iyi anlatan ipucu ıslak yürüyüş yolu. |
| `00:10` | Kontrol | Her adımda tek şey iste. | Büyük turuncu “TEK ŞEY” yazısına iki eliyle yukarıyı gösteren figür eşlik ediyor. |
| `00:11,5` | Kapanış | “GALATA” sözcüğüyle bir PDF teklif ediliyor. | Megafonlu figür, telefon üstünde “GALATA Sahnesi” ve dolan yorum alanı görülüyor. |

### 03 · Savaş jetinin geçtiği beş ortam

Kanyon, orman, şehir, deniz ve bulutlar boyunca uçan jet, 11 ayrı grafik kavramını gösteriyor. Açıklamadaki komut Three.js, tarayıcı, arkadan kamera ve gün batımı koşullarını da belirtiyor.

**Ses ve anlatım.** Tek anlatıcı İngilizce terimle başlayıp sonucu Türkçe bir fiille bağlıyor. Altta yumuşak ritim ve melodik eşlik, kart girişlerinde kısa dijital dokunuşlar var. 00:16, 00:30 ve 00:41 çevresinde terim değişimi duyuluyor. Görüntüdeki jet, atış ve patlama sesleri bağımsız bir oyun kaydı gibi baskın değil.

**Yorum ve sınırlar.** Açıklamada ilk hâlin karşılaştırmayı güçlendirmek için bilerek abartıldığı yazılı. Dolayısıyla bu görüntüler tipik bir ilk çıktıyı ölçmüyor. Ekrandaki “Claude Opus 5.6” etiketi ve açıklamadaki Three.js üreticinin verdiği bilgiler. Kod ya da çalıştırma günlüğü yok.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | Açılış | Yapay zekâdan bir savaş jeti oyunu yapmasını istedim. Ortaya böyle bir şey çıktı. | Piksel görünümlü nehir, geometrik jet, üçgen ağaçlar ve küp biçimli patlama gösteriliyor. |
| `00:04,4` | 11 terim | Sonra daha gerçekçi görünmesi için 11 teknik terim denedim. | Siyah kart, sarı sıra işareti ve 11 parçalı ilerleme çubuğu sonraki bölümleri düzenliyor. |
| `00:07,9` | 01 · PBR materials | İlk olarak detaylı bir jet modeli için PBR materyalleri ekledim. | Metalik boya ve “KAAN” yazılı kuyruk beliriyor. Siluet de değiştiği için farkın tamamı malzemeye bağlanamaz. |
| `00:12` | 02 · Ridged fractal terrain | Kanyonları gerçekçi araziye dönüştürdüm. | Düz kahverengi şevler sivri sırtlara ayrılıyor. Birkaç ölçekte üst üste bindirilen yüzey ayrıntısı kayalık izlenimi veriyor. |
| `00:15,8` | 03 · Procedural foliage | Koca bir orman oluşturdum. | Üçgenlerin yerini farklı renk ve yükseklikte sık ağaç tepeleri alıyor. Bitkiler kurallarla dağıtılıyor. |
| `00:18,7` | 04 · Particle simulation | Gerçekçi ateş ve duman efektleri ekledim. | Blok patlama daha yumuşak bir alev ve duman bulutuna dönüşüyor. Işıklı egzoz da kadrajda. |
| `00:22,5` | 05 · Procedural city | Binaların pencerelerinin arkasına odalar yerleştirdim. | Cephelerde farklı parlaklıkta katlar ve pencereler var. Her pencerenin ardında ayrı 3B oda bulunduğu kareden anlaşılamaz. |
| `00:26,7` | 06 · Screen-space reflections | Suyu ayna gibi yansıttım. | Su, köprü ve kıyı siluetlerini taşıyor. Ekran uzayında hesaplama, kadraj dışı bilgiye sınırlı erişir. |
| `00:30,1` | 07 · Ocean wave spectrum | Denize gerçekçi dalgalar ekledim. | Durgun yansıma parçalanıyor. Kartın küçük satırı “32 farklı dalga üst üste” diyor. Katsayılar gösterilmiyor. |
| `00:33,2` | 08 · Ray-marched vapor | Jetin etrafında koni şeklinde bir buhar izi oluşturdum. | 00:36,5’te gövde çevresinde beyaz koni beliriyor. Ray marching ışın boyunca yoğunluğu örnekleme yöntemidir. |
| `00:37,6` | 09 · Volumetric clouds | İçinden uçabileceğin bir fırtına yarattım. | Küp bulutların yerini, jetin kısmen kaybolduğu kalın bir bulut katmanı alıyor. |
| `00:41,1` | 10 · God rays | Bulutların arasından süzülen güneş ışınlarını ekledim. | Aydınlık açıklıktan aşağı uzanan huzmeler bulutların arasındaki derinliği artırıyor. |
| `00:44,7` | 11 · Anamorphic lens | Son olarak sahneye film görünümü kazandırdım. | Yatay ışık çizgileri ile siyah üst ve alt bantlar geliyor. Bu görünüm dijital olarak da üretilebilir. |
| `00:48,6` | Yeniden karşılaştırma | Aynı oyun sadece 11 teknik terimle bambaşka bir hâle geldi. | Kısa süre ilk kanyona dönülüyor. Sonraki geçişte su, kaya ve ışık bir arada. |
| `00:52,5` | Kapanış | Anlatıcı örneğin paylaşılmasını ve hesabın takip edilmesini istiyor. | Jet nehrin üzerinde alçalırken parlak izler ve hesabın takip kartı görülüyor. |

### 04 · Kaçkar yolunda arazi aracı

Turuncu arazi aracıyla yokuş tırmanışı, arazi biçiminden seyirci hareketlerine uzanan 12 aşamaya bölünüyor. Sol taraftaki mesafe, eğim ve hız sayaçları görüntülere oyun arayüzü görünümü veriyor.

**Ses ve anlatım.** Güçlü, vurgulu anlatımın altında tempolu müzik var. Yeni başlıklarda kısa, su damlasını andıran elektronik ses tekrarlanıyor. 00:10–00:20 arasında terim ile Türkçe sonuç arasındaki boşluğu dolduruyor. Kapanışta müziğin vokal katmanı daha belirginleşiyor.

**Yorum ve sınırlar.** 01 ile aynı “gerçekçi yap” açılışını ve dokuz aynı başlığı kullanıyor. Burada şehir derinliği, eğri ve parlama yerine doğal dağılım, iskelet ve çoğaltma öne çıkıyor. İzlerin gerçekten deforme olduğu veya ormanın kare hızını koruduğu gösterilmiyor.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | Karşılaştırma | Yapay zekâya bunu yap dedim, bu çıktı. | Islak yol ve ayrıntılı araçtan, yeşil bir düzlem ve kutu araca geçiliyor. İlk karede “Kaçkar zirvesine 3,24 km” yazıyor. |
| `00:02,1` | Çerçeve | “Gerçekçi yap” demeyi bırak. Şu 12 terimi yaz. | Turuncu sıra etiketi ve yatay ilerleme çizgisi, her aşamanın yerini gösteriyor. |
| `00:05` | 01 · Displacement | Dümdüz ova dik bir dağa dönüştü. | Düz yeşil yüzey dalgalı gri bir yokuşa dönüşüyor. İlk değişim doğrudan arazi biçiminde. |
| `00:07,7` | 02 · Blender | Kutu son model arazi aracı oldu. | Arka stepne, camlar ve bağımsız tekerlekler beliriyor. Modelin nasıl üretildiğini gösteren Blender oturumu yok. |
| `00:10,7` | 03 · Procedural Noise | Dağı kaya ve çimen sardı. | Yol, kaya ve bitkiler düzensiz kümeler oluşturuyor. Gürültü alanı örneğin dağılım maskesini belirleyebilir. |
| `00:13,1` | 04 · Normal Map | Çamurda lastik izleri çıktı. | Yol üzerindeki iki izin ince deseni belirginleşiyor. Gerçek derinlik ve araç fiziği ayrı sorunlar. |
| `00:15,6` | 05 · PBR | Islak çamur ayna gibi parladı. | Güneşli ve karanlık alanlar aynı zeminde farklı yansıyor. Islaklık düşük pürüzlülükle temsil edilebilir. |
| `00:18,1` | 06 · Shadow Map | Aracın gölgesi yere vurdu. | Aracın altında ve arkasında yönlü koyuluk var. Gövdenin yüzeye göre yüksekliği daha kolay okunuyor. |
| `00:20,6` | 07 · Ambient Occlusion | Kayaların dibi karardı. | Kaya ile zeminin birleştiği yerler kararıyor. İnce temas gölgeleri nesnelerin zemine oturmasına yardım ediyor. |
| `00:23,1` | 08 · Atmospheric Scattering | Zirveye sis çöktü. | Uzak dağlar soluklaşıyor. Yolun ön kısmında kontrast korunuyor. |
| `00:25,8` | 09 · Skeletal Animation | Kenardakiler bana el salladı. | Yolun sağındaki figürlerin kolları havada. İskelet animasyonu birbiriyle bağlantılı eklemleri hareket ettirir. |
| `00:28,4` | 10 · Particle System | Tekerlerden çamur fışkırdı. | Teker arkasına savrulan küçük koyu parçalar ivmeyi görünür kılıyor. |
| `00:31,1` | 11 · Instancing | Bir ağaç koca orman oldu. | Benzer ibreli ağaçlar yolun iki yanına yayılıyor. Aynı geometrinin farklı konumlarda çizilmesi hedefleniyor. |
| `00:33,8` | 12 · Color Grading | Al sana oyun! | Gölge, güneş ve yeşil tonlarının karşıtlığı güçleniyor. Zirve ağaçlar arasından görülüyor. |
| `00:36,2` | Kapanış | 12 adımın ardından “OFFROAD” karşılığında istemler teklif ediliyor. | 00:37,5’te dikey çizgi iki hâli birleştiriyor. Turuncu yorum çağrısından sonra mesafe yaklaşık 3,04 km’ye iniyor. |

### 13 · Model, ses ve oyun varlığı bulmak

Üç kaynak farklı ihtiyaçları karşılıyor. Poly Haven sahne kurulumuna, Freesound ses tasarımına, itch.io ise paket hâlindeki oyun varlıklarına örnek olarak sunuluyor.

**Ses ve anlatım.** Sakin ve belirgin konuşma, altta hafif melodik ritim, yeni siteye geçerken kaydırma sesi var. 00:12 ve 00:19 dolaylarında bu geçişler duyuluyor. “Kapı, ayak, motor, ortam” sesleri sözlü örnekler. Dört türün ayrı ayrı çalındığı bir dinleti yok.

**Yorum ve sınırlar.** Açıklama tek tek varlık lisanslarına bakılmasını istiyor. Poly Haven kendi varlıklarını CC0 olarak tanımlıyor. Freesound’da kaydın, itch.io’da paketin lisansını ayrı okuyun. Görüntüde indirim etiketleri de bulunduğu için itch.io listesinin tümünü ücretsiz saymak doğru olmaz.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | Giriş | Oyun geliştiriyorsan bu üç siteyi mutlaka kenara kaydet. | Mor ızgara zemin, büyük sıra numaraları ve eğik tarayıcı pencereleri kullanılıyor. |
| `00:02,6` | 01 · Poly Haven | İlk olarak Poly Haven. Burada ücretsiz 3D modeller, HDRI dosyaları ve yüksek kaliteli texture’lar bulabilirsin. | Mobilya ve çeşitli nesnelerin küçük görselleri var. Model biçimi, doku yüzeyi, HDRI çevre ışığını sağlayabilir. |
| `00:09,2` | Blender | Özellikle Blender’da sahne hazırlarken çok işine yarayacak. | Dönen tarayıcı ekranında model kitaplığı gösteriliyor. Bir modelin Blender’a aktarılması adım adım işlenmiyor. |
| `00:12,1` | 02 · Freesound | İkincisi Freesound. Oyunun için kapı sesi, ayak sesi, motor sesi veya ortam sesleri arıyorsan burada binlerce ses efekti bulabilirsin. | Renkli dalga biçimleri ve dört arama türü görülüyor. Ayak ya da kapı sesi olayla, ortam sesi mekânla ilişkilendiriliyor. |
| `00:19,1` | 03 · itch.io | Son olarak itch.io. Burada sadece oyun yayınlamak için değil, oyunlarda kullanabileceğin binlerce 2D, 3D, UI ve ses efekti asset’i bulabilirsin. | Küçük resimler, paketler ve indirim işaretleri var. Adres doğrudan game-assets bölümüne gidiyor. |
| `00:27,1` | Kapanış | Üç adresin açıklamada bulunduğu belirtiliyor. | Üç ekran üst üste yerleşiyor. “AÇIKLAMADA” metni ve aşağı ok, bağlantıların yerini belirtiyor. |

### 14 · Kılıç darbesini sesle anlatmak

Arşivde sözlü anlatım içermeyen tek video. Karlı dağ, buzlu zemin, kırmızı pelerinli saldırgan ve zırhlı hedef aynı düzen içinde kalıyor. Her tekrarda bir sonraki etki ekleniyor. Tablodaki metin ekrandan okundu.

**Ses ve anlatım.** Ön izlemede metal çarpması ve çatırdama güçlü. 00:02’den sonra derin, seyrek vuruşlar öne çıkıyor. 00:11,4’ten itibaren keskin temas ve geriye yayılan kırılma sesleri ekleniyor. Sonraki tekrarlarda yüksek metalik çınlama, kalın darbe ve dağılan küçük parçalar üst üste duyuluyor. Konuşma duyulmuyor.

**Yorum ve sınırlar.** Açıklama görüntüleri “Ergenekon” adlı kendi oyunlarına bağlıyor ve kodu yapay zekânın yazdığını söylüyor. İstemde 60 ms donma isteniyor. 30 kare/sn’de bu yaklaşık 1,8 kare eder. Kurgu üzerinden oyunun gerçekten 60 ms durduğu doğrulanamaz.

| Zaman | Konu | Ekran yazısı | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | Ön izleme | Aynı kılıç, 10 kelime sonra. | Beyaz ayırıcı ve sarı kılıç yayı. İlk saniyedeki sert çarpma ve metalik parçalanma sesi, bitmiş sahneden kısa bir örnek veriyor. |
| `00:02` | Genel komut | “Vuruşu epik yap” üstü çiziliyor. “Bu 10 kelimeyi yaz.” | Hedef az tepki veriyor. İlk örnekten sonra ses geri çekiliyor, alçak müzik vuruşları kalıyor. |
| `00:05,9` | 01 · Hit Reaction | Vurulan vurulduğunu anlar. | Hedefin üst gövdesi ve başı geriye yatıyor. Temas bilgisini ilk veren şey karakterin pozu. |
| `00:08,6` | 02 · Knockback | Darbe düşmanı geri iter. | Hedef bu defa yer değiştiriyor. Gövdenin bükülmesi ile tüm karakterin itilmesi ayrı ayrı gösteriliyor. |
| `00:11,3` | 03 · Impact Sound | Vuruşa ağırlık verir. | Hızlı savruluşun ardından tok vuruş ve kırılma kuyruğu belirgin. 00:12,2 dolayında tiz bileşen güçlü. |
| `00:13,9` | 04 · Weapon Trail | Kılıcın yolunu çizer. | İnce açık renkli kavis savruluşu izliyor. 00:14,8’de ses vurgusu bu hareketle birlikte duyuluyor. |
| `00:16,4` | 05 · Spark Particles | Darbenin yerini gösterir. | Temas çevresinde küçük parlak noktalar dağılıyor. İz kılıcın yolunu, kıvılcım ise çarpma noktasını anlatıyor. |
| `00:19` | 06 · Hit Stop | Oyunu bir an dondurur. | Çarpışma pozu kısa süre tutuluyor. 00:20 civarında kalın vurgu, hemen ardından metalik tını var. |
| `00:21,6` | 07 · Radial Blur | Gözü darbeye çeker. | Merkezden dışa uzayan geçici bulanıklık, çok kısa bir vurgu sağlıyor. 00:22,6’da yeni darbe duyuluyor. |
| `00:24,2` | 08 · Emissive Weapon | Kılıcı ateşe verir. | Kılıç ve izi altın sarısına dönüyor. Parçalar hedefin önünde parlıyor. Yaklaşık 00:25,2’de metal sesi öne çıkıyor. |
| `00:26,8` | 09 · Slow Motion | Son darbeyi uzatır. | Kılıç yayı ve kıvılcımlar havada daha uzun izlenebiliyor. Vuruş aralığı genişliyor, sesin kuyruğu uzuyor. |
| `00:30,9` | 10 · Fracture Physics | Düşmanı parçalar. | Başlık, zırh ve gövde parçaları ayrılıyor. 00:32,2 çevresindeki çatırdama görüntüdeki dağılmayı destekliyor. |
| `00:34,7` | Tekrar | Aynı kılıç, 10 kelime sonra. | Ayırıcı geri dönüyor. Parlak yay ve parçalanma yeniden oynatılıyor. Ses son bölümde en yoğun hâline geliyor. |
| `00:37,5` | Son kart | Sen işine bak. Gerisi bizde. | Saldırgan ayakta kalıyor. Dağılan parçaların tınısı ve müzik sönüyor. Kaydetme çağrısı açıklamada. |

### 15 · Samuray dövüşünde altı adım

Yağmur altındaki küçük bir kaya adasında iki savaşçı karşılaşıyor. Videonun ana önerisi, ayrı ayrı eklenen ışık, ses ve hareketi aynı temas anında birleştirmek. Son kombo, azalan cana bağlanıyor.

**Ses ve anlatım.** Numaraları kuvvetle okuyan tek ses ve sürekli ritmik müzik var. 00:10–00:12’deki “GÜM!” yazısı sesin yerini vurguluyor, ancak “tok bir darbe” diyen anlatıcı müzik ve efektlerden daha belirgin. 00:27,6’da “Altı! Kombo!” vurgusu yükseliyor. 00:30 dolayında müzik, ses ve ateşli bitiriş birleşiyor.

**Yorum ve sınırlar.** Açılışta yalnız vuruşun tepkisi değişmiyor. Yakın çekim, mor zemin, ateş, ışık ve renk de birlikte değişiyor. “İlk dakikada sildiren” ifadesine ilişkin kullanıcı verisi sunulmuyor. 14’teki silah ışıması burada hedefin beyaz parlamasından ayrı tutulmalı.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | Önce ve sonra | Oyununu ilk dakikada sildiren şey grafikler değil, vuruşların hissiyatı. Altı adımda düzeltelim. | Soluk, uzaktan çekimle açılıyor. Yaklaşık 00:02’de mor arka plan ve geniş turuncu kılıç izi beliriyor. |
| `00:04,9` | 01 · Işıklar | Kılıç değdiği an düşman bir anlığına bembeyaz kesilsin. | 00:07,1 ve 00:08,1 civarında hedef beyaz siluete dönüşüyor. Kısa renk değişimi isabeti haber veriyor. |
| `00:08,8` | 02 · Ses | Tok bir darbe sesi koy ama tam temas anına. Azıcık geç kalırsa bütün his kaçar. | Üstte “GÜM!” işareti ve temas anı ifadesi var. Gecikmenin kaç milisaniye olduğu ölçülmüyor. |
| `00:14,2` | 03 · Kıvılcım | Kılıç ne tarafa gidiyorsa kıvılcımlar da oraya uçsun. | Parlak noktalar kılıcın savrulduğu tarafa yayılıyor. Yön, kuvvetin nereden geldiğini okuma ipucu. |
| `00:18` | 04 · Geri tepme | Şövalye olduğu yerde kalmasın. Sendeleyip geri adım atsın. | Hedef beyaz parlamanın ardından dengesini toparlıyor. Burada hem tepki pozu hem yer değiştirme isteniyor. |
| `00:21,9` | 05 · Donma | Vuruş anında oyun bir göz kırpması kadar dursun. Ekran hafifçe titresin. | İki ayrı istek birlikte veriliyor. Kısa duraklama karakter zamanını, sarsıntı kamerayı etkiliyor. |
| `00:26,9` | 06 · Kombo | Canı azaldı mı? O zaman altı! Kombo! Kılıcı yere vur, alevlerin içinde kalsın! | Yakın plan, geniş turuncu yay, yukarıdan yere darbe ve ateş sütunu. Koşul seste, can eşiği ekranda sayısal olarak yok. |
| `00:31,5` | Kapanış | “SAMURAY” ile altı istem vadediliyor. | Altı işaret tamamlanıyor. Ekran “6 promptun hepsi” diyor. Kombo yeniden gösteriliyor. |

### 16 · Oyun motorları, müzik ve ajanlar

Beş öneri farklı işler için. İlk ikisi bir oyun editörüne bağlanıyor, üçüncü müzik, dördüncü karakter hareketiyle ilgili. Sonuncu, ajanları geliştirme rolleri etrafında düzenleyen bir proje şablonu.

**Ses ve anlatım.** Elde tutulan mikrofondan yakın, hızlı ve az duraklı anlatım duyuluyor. Geri planda düzenli bas ve ritmik müzik var. 00:29,5 civarında son araç erteleniyor. 00:39–00:43 arasında “ekran kartı” sesle ve sarı damgayla vurgulanıyor. Müzik tanıtımı sırasında ayrı, etiketli bir üretilmiş şarkı örneği çalınmıyor.

**Yorum ve sınırlar.** Açıklama iyi ekran kartı ve Claude Code için plan koşulu ekliyor. 10 saniye iddiası belirli donanıma ait. Şablondaki 49 ajan sayısı aynı anda 49 işin çalıştığını göstermiyor. Dosyada her projenin tanıtım ekranı var, baştan sona yapılmış bir oyun oturumu yok.

| Zaman | Konu | Konuşma ve aktarım | Görüntü ve teknik yorum |
| --- | --- | --- | --- |
| `00:00` | Açılış | Yapay zekâyla oyun yapmak istiyorsan bu beş tane bedava GitHub reposunu kesinlikle kullanman lazım. Çünkü bu GitHub repoları seni profesyonel bir oyun geliştirici seviyesine çıkartabilir. | Üstte hareketli karakter sahnesi, altta mikrofonlu konuşmacı. “Profesyonel” ifadesi ölçülmüş bir eğitim çıktısı sunmuyor. |
| `00:08,6` | 01 · Godot MCP | Sen sahneyi tarif ediyorsun. Yapay zekâ sahneyi senin için kuruyor ve oyunu test etmeye başlıyor. Sonrasında hataları senin için düzeltiyor. | Coding-Solo/godot-mcp kartında editörü açma, projeyi çalıştırma ve hata ayıklama çıktısını alma yazıyor. “Tarif et, kurar, test eder” sırası gösteriliyor. |
| `00:16,8` | 02 · UnrealClaude | Claude Code’u Unreal editörüne getiriyor. Böylece nesneleri yerleştirip yeni bölüm açabiliyor. | Natfii/UnrealClaude kartında Unreal Engine 5.7, CLI, C++, MCP ve editör eklentisi etiketleri var. |
| `00:22,6` | 03 · ACE-Step 1.5 | Sen kullanmak istediğin temayı söylüyorsun ve 10 saniyenin altında oyunun için bir şarkı üretiyor. | ACE-Music/ACE-Step-1.5 kartı ve süre yazısı. 10 saniye üretime ayrılan zaman, çıkan parçanın uzunluğu belirtilmiyor. |
| `00:29,5` | Merak arası | Kod yazmayı bilmiyorsan da sonuncu repo kesinlikle kullanman gereken bir repo. | Sunucu dördüncü karta geçmeden beşinci öneriyi öne çıkarıyor. |
| `00:33` | 04 · MotionBricks | Ama ondan hemen öncesinde NVIDIA’nın MotionBricks’i yer alıyor ve karakterin hareketlerini oluşturmanı sağlıyor. | NVlabs · MotionBricks etiketi. Taş avlu, açıklık ve tahta üzerinde ilerleyen karakter hareketine örnek veriliyor. |
| `00:38,7` | Ayrım | Ve bu son ikisi yapay zekâ eklentileri değil, ekran kartı isteyen araçlar. Burası önemli. | ACE-Step ile MotionBricks aynı satırda. Bu ifade anlatıcının donanım uyarısı, cihaz bazında uyumluluk listesi sunulmuyor. |
| `00:43,2` | 05 · Claude Code Game Studios | Tek oturumda 49 ajanlık bir oyun stüdyosu veriyor. Hiçbir oyun motoru kurmana gerek kalmadan tarayıcıda oyun yapmaya başlayabiliyorsun. | Donchitos kartında 49 AI agents ve 75 workflow skills okunuyor. Sayaç kısa süre 47’den geçip 49’da duruyor. |
| `00:52,3` | Kapanış | “KONSOL” karşılığında bağlantılar vadediliyor. | Konuşmacı aşağıyı gösteriyor. Adresler beş karttaki sahip ve proje adlarından okunabiliyor. |

## Kayıtların ses ölçümleri

| No. | FPS | kHz | kb/sn | LUFS | LRA · LU | dBTP | En yoğun 100 ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 30 | 44,1 | 65,3 | -14,16 | 1,6 | -0,52 | 00:38,3 |
| 02 | 24 | 44,1 | 59,2 | -14,27 | 2,8 | -1,00 | 00:00,5 |
| 03 | 30 | 48,0 | 48,1 | -14,06 | 3,0 | -0,64 | 00:16,6 |
| 04 | 30 | 44,1 | 64,0 | -14,36 | 3,6 | -0,73 | 00:34,9 |
| 13 | 30 | 44,1 | 57,3 | -14,29 | 1,5 | -0,27 | 00:16 |
| 14 | 30 | 44,1 | 75,0 | -14,17 | 7,6 | -1,01 | 00:37,1 |
| 15 | 30 | 44,1 | 63,4 | -14,32 | 3,5 | -0,27 | 00:30,6 |
| 16 | 30 | 48,0 | 58,3 | -14,19 | 2,8 | -1,80 | 00:09,2 |

FPS saniyedeki kare sayısı, kHz örnekleme hızı, kb/sn ses akışının yaklaşık bit hızıdır. LUFS tüm kaydın algılanan ses yüksekliğini, LRA yüksekliğin değişim aralığını, dBTP ise tahmini gerçek tepe seviyesini verir. Son sütun en yüksek 100 milisaniyelik RMS penceresinin başlangıcıdır. Bu değerler birleştirilmiş ses kanalına aittir. Tek tek efektlerin veya konuşmanın seviyesini vermez.

Kayıtlar H.264 görüntü ve iki kanallı AAC ses içeriyor. Konuşma hizalamasında [Whisper](https://github.com/openai/whisper), akış bilgilerinde [FFprobe](https://ffmpeg.org/ffprobe.html), ses ölçümünde [FFmpeg loudnorm](https://www.ffmpeg.org/ffmpeg-filters.html#loudnorm) kullanıldı. RMS hesabı için ses 24 kHz tek kanala çevrildi.

## Terim sözlüğü

### Geometri, yüzey ve ışık

| Kavram | Türkçe açıklama ve kullanım |
| --- | --- |
| Blockout | Ana kütlelerin basit kutularla yerleştirildiği taslak. Galata’daki oltalar ve korkuluk bu aşamada konum kontrolü sağlıyor. |
| Blender | Modelleme, malzeme, animasyon ve görüntü üretimi için 3B çalışma ortamı. Otomobilin ve deniz fenerinin yer aldığı içeriklerde geçiyor. |
| Mesh · geometri | Bir nesnenin köşe, kenar ve yüzlerden oluşan ağı. Araba kutusuna spoiler eklemek biçimi değiştirir. |
| Displacement | Bir ağın noktalarını yükseklik değerine göre hareket ettirme. Yokuşun dış hatları değişir. Yeterli yüzey ayrıntısı gerekir. |
| Normal map | Işık hesabında yüzey yönünü değiştirerek küçük kabartmalar gösteren doku. Lastik izi görünürken tekerleğin izle etkileşimi aynı kalabilir. |
| Texture · doku | Yüzeyde renk, pürüzlülük veya yön gibi bilgileri taşıyan görüntü. Galata’da taş ile kumaşın ayrılmasına yardım eder. |
| PBR | Physically Based Rendering. Malzemelerin ışığa tepkisini fiziksel ilkelerle yaklaşık hesaplar. Jet boyası ve ıslak çamur farklı örnekler. |
| Metalness / roughness | İlki yüzeyin metal gibi davranma derecesi, ikincisi yansımanın ne kadar yayılacağı. Islak yolun parlaması onu metal yapmaz. |
| Shadow map | Işık açısından kaydedilen derinlikle hangi noktaların gölgede olduğunu hesaplama. Aracın gölgesinin yönü ışığa bağlıdır. |
| Ambient occlusion · AO | Başka yüzeylerin yakınında çevre ışığına erişimin azalmasını yaklaşık gösterir. Kaya dipleri ve dar köşelerde belirgin. |
| HDRI | High Dynamic Range Image. Geniş parlaklık aralığı taşıyan görüntü. Panoramik biçimi sahneye çevre ışığı ve yansıma sağlayabilir. |
| Atmospheric scattering | Işığın hava içinde saçılması. Güneş ve gökyüzünün rengi ile uzaktaki pusun görünümünü etkiler. |
| Aerial perspective | Uzak yüzeylerin kontrast ve renk doygunluğunu kaybetmesiyle oluşan derinlik ipucu. Cadde sonuna bakın. |
| Screen-space reflections · SSR | Karede bulunan renk ve derinlikten yansıma türetir. Görüş dışına çıkan nesnenin yansıması eksilebilir. |
| Bloom | Çok parlak piksellerin çevresine ışık halesi yayma işlemi. Sarı otomobilin egzozu örnek. |
| Color grading | Bitmiş görüntünün renk, ton ve kontrastını düzenleme. Aynı yola daha sıcak veya daha serin bir hava verir. |

### Doğa, hareket ve kamera

| Kavram | Türkçe açıklama ve kullanım |
| --- | --- |
| Procedural · yönteme dayalı üretim | Her nesneyi tek tek yerleştirmek yerine kurallar ve parametrelerle içerik oluşturma. 03’te orman ve şehir farklı kurallara ihtiyaç duyar. |
| Procedural noise | Mekânda kontrollü biçimde değişen sayısal alan. Örneğin çimin hangi bölgelerde sıklaşacağını belirleyen maske olabilir. |
| Ridged fractal terrain | Farklı ölçeklerdeki düzensizlikleri keskin sırtlar oluşturacak biçimde birleştiren arazi üretimi. Kanyonun siluetini etkiler. |
| Procedural foliage | Eğim, yükseklik veya yoğunluk gibi kurallarla bitki dağıtma. Aynı yöntem farklı ağaç türlerini karıştırabilir. |
| Procedural city | Yol, bina, kat ve pencere gibi parçaları kurallarla türetme. İç mekân izlenimi için ayrıca bir görsel teknik gerekir. |
| Instancing | Aynı geometri ve malzemeyi farklı dönüşüm bilgileriyle çok kez çizme. Benzer ağaçlarda çizim çağrılarını azaltabilir. |
| Particle system / simulation | Duman, çamur veya kıvılcım gibi öğeleri başlangıç yönü, hız, ömür ve boyutla yönetme. Tek parçacık yerine toplu görünüm önemlidir. |
| Ocean wave spectrum | Farklı yön, genlik ve frekanstaki dalgaların dağılımı. Yansıma neyin göründüğünü, dalga yüzeyin nasıl değiştiğini belirler. |
| Ray marching | Bir ışın boyunca adım adım ilerleyip hacimdeki yoğunluğu örnekleme. Jetin çevresindeki beyaz koni buna bağlanıyor. |
| Volumetric clouds | Uzayda yoğunluğu olan bulutlar. Kamera katmanın içine girdiğinde görüşün kademeli olarak kapanmasını sağlar. |
| God rays | Işığın kısmen engellenmesiyle ortaya çıkan belirgin huzmeler. Bulut açıklığından süzülen güneş örneği. |
| Anamorphic lens | Sinemada görüntüyü yatay yönde sıkıştırarak kaydeden optik düzen. Burada yatay ışık çizgileriyle görünüşü taklit ediliyor. |
| Spline | Noktalarla denetlenen eğri. Ejderhanın yolu, bu eğri üzerindeki konumun zaman içinde değiştirilmesiyle tarif edilebilir. |
| Skeletal animation / rigging | Rigging modelin kontrol iskeletini kurar. Animasyonda kemik ve eklemler zamanla hareket eder. El sallama örneği. |
| Sprite stacking | Bir dizi iki boyutlu kesiti farklı yüksekliklerde üst üste çizerek hacim görünümü oluşturma. Dönen piksel ev örneği. |
| Low poly / pixel art | İlkinde az sayıda çokgenle form kurulur, ikincisinde görünür piksel ızgarasıyla çizim yapılır. İkisi de bilinçli üslup seçimi olabilir. |

### Vuruş, karakter ve oyun sesi

| Kavram | Türkçe açıklama ve kullanım |
| --- | --- |
| Game feel · oyun hissi | Girdi, hareket ve işitsel-görsel yanıtların oyuncuda bıraktığı etki. İki kılıç videosunun ortak meselesi. |
| Hit reaction | Hedefin isabeti gövde veya baş hareketiyle göstermesi. Karakter aynı yerde kalırken de görülebilir. |
| Knockback | Temas sonrası hedefin oyun alanında geri itilmesi. 15’teki geri adım, tepki animasyonuyla birlikte tasarlanıyor. |
| Impact sound | Temas anını bildiren kısa darbe sesi. İnce metal sesi yüzey türünü, alçak gövdeli vuruş ağırlığı çağrıştırabilir. |
| Layered impact | İlk çarpma, gövdeli vurgu ve uzayan tını gibi farklı sesleri birleştirme. 14’ün açıklamasında açıkça isteniyor. |
| Weapon trail | Silahın yakın geçmişteki konumlarını görünür bir iz hâline getirme. Hızlı bir savuruşun yönünü izlemeyi kolaylaştırır. |
| Spark particles | Temas noktasından kısa ömürlü parlak parçacıklar saçma. 15 yönün kılıcın hareketiyle uyumunu özellikle istiyor. |
| Hit stop | Temasın okunması için çok kısa süre hareketi durdurma. 14’te açıklama 60 ms diyor, 15 yalnız bir göz kırpmasını örnek veriyor. |
| Radial blur | Seçilmiş merkezden dışa doğru yayılan bulanıklık. Darbe anını vurgularken çevre ayrıntılarını kısa süre örtebilir. |
| Emissive weapon | Silah yüzeyini ışık yayıyor gibi parlak gösterme. Sahnedeki diğer cisimleri gerçekten aydınlatması kullanılan işleme bağlıdır. |
| Hit flash | Vurulan hedefin kısa süre renk ya da parlaklık değiştirmesi. 15’in ilk adımında tüm zırh beyazlaşıyor. |
| Camera shake | Olayın şiddetini iletmek için kameranın kısa süreli sarsılması. 15’te donmayla aynı adımda söyleniyor. |
| Slow motion | Zamanın akış hızını azaltma. Donmadan farklı olarak hareket görünür biçimde sürer. |
| Fracture physics | Bir cismin parçalara ayrılması ve bu parçaların hareketinin hesaplanması. Görüntü tek başına önceden hazırlanmış bir animasyonu dışlamaz. |
| Combo · kombo | Birbirine bağlanan hareket ya da saldırılar. 15 son vuruşu azalan cana, yere darbeye ve ateşe bağlıyor. |
| SFX / ambience | SFX belirli ses efektlerini, ambience bir mekânın süreklilik hissi veren arka planını ifade eder. Kılıç sesi olay, rüzgâr ise ortam örneğidir. |

### Kurgu, animasyon ve dosyalar

| Kavram | Türkçe açıklama ve kullanım |
| --- | --- |
| Render | Sahne, kod, ses ve zamanlama verilerini oynatılabilir karelere ve çıktıya dönüştürme. |
| Three.js / React Three Fiber | Three.js tarayıcıda 3B sahne oluşturma kitaplığıdır. React Three Fiber bunu React bileşenleriyle kullanmayı sağlar. |
| Motion transfer | Referans videodaki hareket örüntüsünü başka üretime aktarma. Hareket planı, karakter görünümü ve ses ayrı katmanlardır. |
| H.264 / AAC / MP4 | İlk ikisi sırasıyla görüntü ve ses kodlaması. MP4 bu akışları bir arada saklayan kapsayıcı. İncelenen tüm videolarda aynı üçlü var. |
| FPS / örnekleme hızı | FPS saniyedeki görüntü karesi sayısı. Sesin kHz değeri ise saniyede kanal başına alınan bin örnek sayısıdır. |

### Ajanlar, yazılım ve lisanslar

| Kavram | Türkçe açıklama ve kullanım |
| --- | --- |
| Prompt · istem | Bir modele verilen iş tarifi. 03 ortamı, kamerayı, sırayı ve kontrol adımını bir arada veriyor. |
| Skill · beceri | Ajanın bir işi nasıl yürüteceğini anlatan yeniden kullanılabilir yönergeler. Pakette yardımcı dosyalar ve çalıştırılabilir kod da olabilir. |
| Plugin · eklenti | Bir uygulamaya ilave işlev kazandıran bileşen. Paylaşımlar bu sözcüğü bağımsız uygulama ve beceri listeleri için de kullanıyor. |
| Agent · ajan | Bir hedef doğrultusunda karar verip araç çağırabilen yazılım. Rol sayısı, eşzamanlı çalışan süreç sayısıyla aynı olmak zorunda değildir. |
| MCP | Model Context Protocol. Yapay zekâ uygulamaları ile dış araç ve veriler arasında standart bağlantı. Blender ve Godot örnekleri iki ayrı entegrasyon. |
| CLI / terminal | Komut satırı arayüzü yazılı komutlarla işlem yapmayı, terminal ise bu komutların girilip çıktının görüldüğü ortamı ifade eder. |
| Repo / README | Depo, proje dosyalarıyla değişiklik geçmişini barındırır. README amaç, kurulum ve koşulların açıklandığı giriş belgesidir. |
| UI / UX / SEO | Kullanıcı arayüzü, kullanıcı deneyimi ve arama motoru optimizasyonu. Oyun içinde arayüz ve kullanıcı deneyimi özellikle önemlidir. |
| Asset / oyun motoru | Model, doku, ses veya arayüz parçası bir oyun varlığıdır. Godot ve Unreal Engine bu parçaların çalışacağı sahneyi ve kuralları yönetebilir. |
| GPU | Paralel hesap yapabilen grafik işlemcisi. Müzik veya hareket üretiminde süreyi etkileyebilir. 16’da donanım koşulu özellikle vurgulanıyor. |
| CC0 / CC BY | CC0 hak sahibinin ilgili haklarından mümkün olan ölçüde feragat aracıdır. CC BY kullanımında uygun atıf, lisans bağlantısı ve yapılan değişiklikleri belirtme koşulları vardır. |

**Teknik başvuru kaynakları** · [Three.js malzemeleri](https://threejs.org/docs/pages/MeshStandardMaterial.html) · [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) · [SSRPass](https://threejs.org/docs/pages/SSRPass.html) · [MCP](https://modelcontextprotocol.io/docs/getting-started/intro) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
