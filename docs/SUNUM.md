# Final sunumu: akış ve hazırlık

12-15 dakika. Demo canlı adresten (https://bedesten.marifetlabs.com) yapılır; internet kesilirse yerel kurulum yedektir.

## Bir gün önce

| # | Hazırlık | Neden |
|---|---|---|
| 1 | Canlıda iki hesap aç ve e-postalarını doğrula: Satıcı (kendi okul adresinle, rozet görünsün) ve Alıcı (Gmail olabilir). | İlan ve teklif için e-posta doğrulaması gerekir; demoda kod beklenmesin. Rozetli ve rozetsiz satıcı farkı da görünür |
| 2 | Satıcı hesabıyla 3-4 gerçek ilan aç (kitap, hesap makinesi…), birine alıcıdan bir teklif ver. | Ana sayfa boş görünmesin; ikinci teklif "otomatik reddedildi"yi gösterir |
| 3 | Yönetim → Buluşma noktaları: Siirt'in gerçek yerleri. | Kabulde gerçek yer adı görünür |
| 4 | Yerelde `npm run pg:baslat && npm run db:reset && npm run build && npm start`. | Yedek ortam hazır; `db:explain` ve pgAdmin sorguları da yerelde |
| 5 | Postman'de koleksiyonu içe aktar, `taban = http://localhost:3000`, bir kez **Run collection**. | 54/54 yeşil ekran hazır olsun |
| 6 | Tarayıcıda sekmeler: canlı site (satıcı), gizli pencere (alıcı), yönetim, GitHub (etiketler, commit'ler, Actions), `docs/er-diyagrami.png`. | Sekme aramakla vakit kaybolmasın |
| 7 | Telefonda canlı adres açık, giriş yapılmış. | "Telefondan HTTPS" gösterimi |

## Akış

| Süre | Bölüm | Ne gösterilir | Söylenecek tek cümle |
|---|---|---|---|
| 0:00 | Problem | Kampüs WhatsApp grubundaki satış mesajı kalabalığı | "Satılık ilanlar sohbetin içinde kayboluyor; kim gerçekten öğrenci, kim ödemeyi yapmadı belli değil." |
| 1:00 | Mimari | README'deki katman listesi, ER diyagramı (17 tablo) | "İş kuralları iki yerde: servis katmanı ve veritabanı. Biri atlansa diğeri yakalar." |
| 3:00 | Satıcı | Telefondan canlı adres → giriş → **İlan ver**, fotoğraf yükle | "Fotoğraf tarayıcıda küçültülür, konum bilgisi silinir; sunucu dosya türünü ilk baytlardan doğrular." |
| 5:00 | Alıcı | Gizli pencere: ara, kampüs ve fiyat filtresi → favori → **teklif ver** → satıcıda bildirim zili | "Teklif saatte 20 ile sınırlı; aynı ilana ikinci bekleyen teklif veritabanında unique index'le engelli." |
| 6:30 | Kabul | Satıcı kabul eder, buluşma noktası ve saat seçer → diğer teklif otomatik **reddedildi** → **Teslim edildi** → değerlendirme → profilde puan | "Kabul tek bir PostgreSQL fonksiyonunda, ilan satırı kilitlenerek yapılıyor. Kabulde diğer teklifler kapanır, ilan rezerve olur; teslimde satıldı. Buluşma olmazsa iptal edilir, ilan satışa döner." |
| 8:00 | Güvenlik | Başlığı `<script>alert(1)</script>` olan ilan (düz metin görünür) · aramaya `' OR 1=1 --` (0 sonuç) · öğrenci `/admin` (404) · 6 yanlış şifre (429) · Ayarlar → **Tüm cihazlardan çık** | "Hiçbir sorguda kullanıcı girdisi SQL metnine eklenmiyor; ESLint bunu kural olarak zorluyor." |
| 9:30 | Yönetim | İlanı şikâyet et → Yönetim → Şikâyetler → **İlanı engelle** → ilan herkese 404. **Trendler** sayfası | "Trendler ekstra madde: görüntülenme 30 dakikada bir kez sayılıyor, GROUP BY ile kampüs bazında." |
| 10:30 | API ve test | Postman koşusu (54 istek, 103 kontrol yeşil) · terminalde `npm test` (159 test) · GitHub Actions yeşil | "Web formu ve API aynı servis fonksiyonunu çağırıyor; yetki tek yerde." |
| 12:00 | Mühendislik | GitHub → Compare `asama-3-ham-sql...asama-5-api-orm` · `docs/orm-gecisi.md` önce/sonra · `npm run db:explain` (index ile 0,3 ms, index kapalı 8 ms) | "Önce ham SQL yazdık, sonra yalnızca depo katmanını Drizzle'a taşıdık; 139 test hiç değişmeden geçti." |
| 13:00 | Yol haritası | Google Play (TWA), ilk kampüs Siirt, Marifet Labs | "Dönem sonunda gerçek kullanıcıyla açılıyor." |
| 13:30 | Soru-cevap | Aşağıdaki hazırlık | |

## Soru-cevap hazırlığı

| Muhtemel soru | Kısa cevap | Gösterilecek yer |
|---|---|---|
| Belgede "kabul edilince satıldı" yazıyor, sizde neden önce rezerve? | Kabulde diğer teklifler yine hemen kapanıyor. Ama alıcı buluşmaya gelmezse ilan kaybolmasın diye satıldı, teslimle oluyor; iptalde ilan satışa döner. Aşama 1-2 raporunda (durum makinesi) yazılı. | `db/migrations/0001_sema.sql` durum geçişleri, Aşama 1-2 raporu |
| Kişisel e-postayla kayıt olan öğrenci değilse? | Açılış kararı: ilan/teklif için e-posta doğrulaması yeter, okul adresi isteğe bağlı rozet verir. Alıcı rozeti görür. Kural tek fonksiyonda, kullanıcı çoğalınca sıkılaştırılabilir. | `PROJE_PLANI.md` Faz 3c, `hesapDogrulanmisGerekli` |
| Ana sayfadaki "Örnek ilan"lar ne? | Açılış dönemi için etiketli örnek içerik: teklif, rezerve ve satış akışını gösterir ama yalnızca örnek hesaplar arasında. Veritabanı gerçek kullanıcıyla örnek arasında teklifi ve örnek hesapla girişi engelliyor; özette gerçek sayı ve "+N örnek" ayrı; yönetim panelinden tek tıkla siliniyor. | `0005_ornek_icerik.sql`, `db/testler/04_ornek_icerik.sql`, PROJE_PLANI Faz 3d |
| Neden 3NF? Üniversite ilanda neden yok? | İlanın üniversitesi satıcının üniversitesidir; ayrıca yazılırsa ikisi çelişebilir. JOIN ile türetiliyor. | `docs/er-diyagrami.png`, `PROJE_PLANI.md` §4 |
| Fiyat neden `NUMERIC`, cevapta neden metin? | Kayan nokta para için yanlış yuvarlar (0,1 + 0,2). JSON'a metin olarak gidiyor ki hassasiyet kaybolmasın. | `docs/api/README.md` |
| Transaction nerede? | İlan + görseller; kabul (teklif, ilan, işlem, bildirim); hesap silme. | `docs/performans.md` §1 |
| Index'ler gerçekten kullanılıyor mu? | 50 bin ilanla ölçtüm: kategori+fiyat 0,3 ms, index kapalıyken 8 ms. Kısmi index'ler yalnızca aktif ilanları tutuyor. | `npm run db:explain` |
| İki kişi aynı anda kabul ederse? | İlan satırı `FOR UPDATE` ile kilitli; ikincisi bekler, ilanı rezerve bulur, 409 alır. Ayrıca "bir ilanda tek kabul" unique index'i. | `tests/entegrasyon/teklif.test.ts` |
| Şifreler nasıl saklanıyor? | bcrypt (maliyet 10). Veritabanında CHECK var: `$2a$10$…` biçiminde olmayan değer yazılamaz. | `db:test` çıktısı, `\d kullanici` |
| Oturum nasıl? JWT mi? | Hayır: rastgele token, tarayıcıda HttpOnly çerez, veritabanında yalnızca SHA-256 özeti. Çıkışta ve askıya almada satır silinir, anında geçersiz olur. | `oturum` tablosu |
| Başkasının e-postasıyla kayıt olunursa? | Kayıt olur ama doğrulanmamış hesap ilan veremez, teklif veremez. Okul adresi ayrıca kodla doğrulanıyor. | `/dogrula` |
| ORM'e geçince ne değişti? | Yalnızca `src/server/depolar`. Servisler ve sayfalar aynı; şema TypeScript'te ama kaynak hâlâ migration'lar, eşliği test ediyor. | `docs/orm-gecisi.md`, `sema.test.ts` |
| XSS nasıl engelleniyor? | React metni kaçışlar, `dangerouslySetInnerHTML` yok, ayrıca CSP başlığı. | `<script>` başlıklı ilan |
| Neden Vercel + Neon? | Ücretsiz katmanda HTTPS, PostgreSQL 18, Frankfurt (KVKK için Avrupa). | `/api/saglik` |

## Yedek planlar

| Sorun | Ne yapılır |
|---|---|
| İnternet yok / canlı site yavaş | Yerel `npm start` + `npm run db:reset` demo verisi (şifre `Demo1234`): satıcı `ayse.yilmaz@ogr.siirt.edu.tr`, alıcı `mehmet.demir@ogr.siirt.edu.tr`, yönetici `admin@siirt.edu.tr` |
| Fotoğraf yüklemesi gecikti | Hazır ilanla devam et; yüklemeyi sonra göster |
| Doğrulama kodu e-postası gecikti | Hesaplar önceden doğrulandı; kod akışını yerelde (konsola düşen kodla) göster |
| Postman açılmadı | `npm run api:postman` aynı koleksiyonu terminalde koşar |
