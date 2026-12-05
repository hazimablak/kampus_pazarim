# Aşama 1-2 teslimi (5 Kasım 2026): arşiv

[`Proje_Raporu_1.pdf`](Proje_Raporu_1.pdf): hocaya teslim edilen rapor, **olduğu gibi** saklanır ve değiştirilmez.
İçinde: proje bilgileri, amaç ve problem, özgünlük (§3), 12 maddelik kapsam (§4), ER diyagramı, ilişkiler, 15 tablo,
durum makinesi, 3NF (§5.5), veritabanında korunan kurallar (§5.6), tasarım kararları (§5.7) ve şemanın çalışan hâlinden
örnek sorgular (§6). Raporun anlattığı şema `db/migrations/0001_sema.sql`'dir.

Güncel tasarım: [`../veritabani-tasarimi.md`](../veritabani-tasarimi.md) · ER: [`../er-diyagrami.png`](../er-diyagrami.png)

## Rapordan bu yana değişenler

| Konu | Raporda (5 Kasım) | Şimdi (v1.0) | Neden |
|---|---|---|---|
| Tablo sayısı | 15 | 17: + `kullanici_engel`, `dogrulama_kodu` | Engelleme Google Play'in kullanıcı içerikli uygulama şartı; e-posta doğrulaması |
| Kayıt | Yalnızca okul e-postası (`@siirt.edu.tr`) | Her e-posta; okul adresi ayrıca kodla doğrulanır, "Doğrulanmış öğrenci" rozeti. İlan ve teklif için e-posta doğrulaması yeter (5 Aralık kararı; okul adresi rozet verir) | Öğrencilerin çoğu okul e-postasını kullanmıyor; kod, başkasının adresiyle kaydı da engelliyor |
| Hesap silme | Yok | Kişisel veri anonimleşir, alım-satım geçmişi karşı taraf için kalır | KVKK ve Google Play şartı |
| Şema dosyaları | `0001_sema.sql` | + `0002_engel_hesap_silme.sql`, `0003_eposta_dogrulama.sql` | Uygulanmış migration değiştirilmez, değişiklik yeni dosyayla yapılır |
| Veri erişimi | Parametreli ham SQL | Drizzle ORM (Aşama 5); ham SQL hâli `asama-3-ham-sql` etiketinde | Ders planı |
| ER diyagramı | Elle yazılmış | Veritabanından üretilir (`npm run docs:er:png`) | Şemayla çizim birbirinden kopmasın |

Değişmeyenler: durum makinesi (aktif → rezerve → satıldı), 3NF kararları (ilanda üniversite yok; işlemde alıcı, satıcı
ve fiyat yok; değerlendirilen kişi ve ortalama puan türetilir), veritabanındaki trigger ve kısıtlar, teklif kabulünün tek
fonksiyonda kilitli yapılması.
