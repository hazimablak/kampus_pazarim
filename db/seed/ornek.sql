-- =====================================================================
--  Etiketli ÖRNEK içerik (0005): yeni açılan pazaryeri boş görünmesin diye.
--  Her ilan "Örnek ilan", her hesap "Örnek hesap" etiketiyle görünür; teklif alamaz, giriş yapamaz,
--  gerçek sayılara katılmaz. Görseller çizimdir (/ornek/, köşesinde "Örnek görsel").
--  Canlıya: GitHub Actions → "Veritabanını güncelle" → "ornek" işaretli. Tekrar çalıştırılırsa bir şey yapmaz.
--  Kaldırmak: Yönetim → Özet → "Örnek içeriği kaldır" (fn_ornek_icerigi_kaldir).
--  Şifre özeti rastgele üretildi, karşılığı olan bir şifre yok. Tarihler yükleme anıdır (geriye tarih atılmaz).
-- =====================================================================

DO $$
DECLARE
    siirt INT := (SELECT id FROM universite WHERE eposta_alan_adi = 'siirt.edu.tr');
    k     INT[];
    yeni  INT;
    i     INT;
BEGIN
    IF siirt IS NULL THEN
        RAISE EXCEPTION 'Siirt Üniversitesi yok: önce referans verisini yükle.';
    END IF;
    IF EXISTS (SELECT 1 FROM kullanici WHERE ornek_mi) THEN
        RAISE NOTICE 'Örnek içerik zaten yüklü; atlandı.';
        RETURN;
    END IF;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Elif Kaya', 'ornek-01@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Mehmet Arslan', 'ornek-02@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Zeynep Demir', 'ornek-03@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Yusuf Aydın', 'ornek-04@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Ayşe Çelik', 'ornek-05@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Emre Yıldız', 'ornek-06@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Rabia Şahin', 'ornek-07@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Mustafa Öztürk', 'ornek-08@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Hatice Kılıç', 'ornek-09@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Ömer Aslan', 'ornek-10@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Büşra Doğan', 'ornek-11@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Furkan Kurt', 'ornek-12@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Esra Polat', 'ornek-13@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Burak Koç', 'ornek-14@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Merve Özdemir', 'ornek-15@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Ahmet Erdoğan', 'ornek-16@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Sümeyye Yılmaz', 'ornek-17@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Abdullah Tekin', 'ornek-18@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Kübra Acar', 'ornek-19@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, ornek_mi, olusturma_tarihi)
    VALUES (siirt, 'Enes Güneş', 'ornek-20@ornek.invalid', '$2a$10$NrWehkSfzcj1ZgCj0fnAfWeAdpJZqnLvlwTkgfy90M54SKDvDiK9P', true, now())
    RETURNING id INTO yeni;
    k := k || yeni;
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[1], (SELECT id FROM kategori WHERE ad = 'Hesap Makinesi'), 'Casio fx-991 bilimsel hesap makinesi', 'Mühendislik matematiğinde kullandım, tuşlarında sorun yok. Kılıfıyla birlikte.', 850, 'iyi',
            now() - interval '7 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/hesap-makinesi.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[2], (SELECT id FROM kategori WHERE ad = 'Laptop'), '15,6 inç laptop, 8 GB RAM, 256 GB SSD', 'Ders, ödev ve hafif kodlama için yeterli. Şarj aleti dahil, batarya 3-4 saat gidiyor.', 13500, 'iyi',
            now() - interval '14 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/laptop.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[3], (SELECT id FROM kategori WHERE ad = 'Ders Kitabı'), 'Genel Kimya ders kitabı', 'Birinci sınıf kimya dersinde kullandım. Birkaç sayfada kurşun kalem notu var.', 350, 'az_kullanilmis',
            now() - interval '21 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/kitap-kimya.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[4], (SELECT id FROM kategori WHERE ad = 'Sınav Hazırlık'), 'KPSS ve ÖABT hazırlık seti (3 kitap)', 'Genel yetenek, genel kültür ve ÖABT kitapları. Testlerin çoğu boş.', 600, 'az_kullanilmis',
            now() - interval '28 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/kpss-set.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[5], (SELECT id FROM kategori WHERE ad = 'Roman ve Edebiyat'), '5 romanlık okuma seti', 'Yurtta okuyup bitirdiğim romanlar, temiz durumda. Tek tek de verebilirim.', 250, 'iyi',
            now() - interval '35 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/roman.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[6], (SELECT id FROM kategori WHERE ad = 'Küçük Ev Aletleri'), 'Ayarlanabilir masa lambası', 'Yurt odası için aldım, gece çalışmak için ideal. Ampulü yeni.', 300, 'iyi',
            now() - interval '42 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/lamba.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[7], (SELECT id FROM kategori WHERE ad = 'Kulaklık ve Ses'), 'Kulak üstü kablosuz kulaklık', 'Ses yalıtımı iyi, kütüphanede kullanıyordum. Şarj kablosu var.', 900, 'az_kullanilmis',
            now() - interval '49 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/kulaklik.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[8], (SELECT id FROM kategori WHERE ad = 'Bisiklet'), '26 jant şehir bisikleti', 'Kampüse gidip gelmek için kullandım. Lastikleri yeni değişti.', 4500, 'iyi',
            now() - interval '56 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/bisiklet.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[9], (SELECT id FROM kategori WHERE ad = 'Küçük Ev Aletleri'), 'Mini buzdolabı (yurt tipi)', 'Sessiz çalışıyor, yurt odasına tam sığıyor. Mezun olduğum için satıyorum.', 3500, 'iyi',
            now() - interval '63 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/mini-buzdolabi.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[10], (SELECT id FROM kategori WHERE ad = 'Oyun ve Konsol'), 'Oyun konsolu ve bir kol', 'Az kullanıldı, kutusu duruyor. İki oyunla birlikte veririm.', 7500, 'az_kullanilmis',
            now() - interval '70 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/konsol.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[11], (SELECT id FROM kategori WHERE ad = 'Mutfak'), 'Su ısıtıcısı (1,7 litre)', 'Çay için birebir. Kireci temizlendi, sorunsuz çalışıyor.', 400, 'iyi',
            now() - interval '77 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/kettle.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[12], (SELECT id FROM kategori WHERE ad = 'Mutfak'), 'Tost makinesi', 'Yurtta akşam tostu için aldım, az kullandım.', 650, 'az_kullanilmis',
            now() - interval '84 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/tost-makinesi.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[13], (SELECT id FROM kategori WHERE ad = 'Mobilya'), 'Çekmeceli çalışma masası', 'Ev değiştirdiğim için satıyorum. Kampüse yakın oturanlar elden alabilir.', 1500, 'iyi',
            now() - interval '91 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/calisma-masasi.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[14], (SELECT id FROM kategori WHERE ad = 'Mobilya'), 'Tekerlekli çalışma sandalyesi', 'Yüksekliği ayarlanıyor, uzun ders çalışmada rahat.', 1200, 'iyi',
            now() - interval '98 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/sandalye.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[15], (SELECT id FROM kategori WHERE ad = 'Ev Tekstili'), 'Battaniye ve nevresim takımı', 'Yıkanmış, temiz. Yurda yeni gelenler için uygun.', 400, 'iyi',
            now() - interval '105 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/battaniye.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[16], (SELECT id FROM kategori WHERE ad = 'Erkek Giyim'), 'Kışlık mont (L beden)', 'Siirt kışı için sıcak tutuyor. Bir sezon giyildi.', 1100, 'iyi',
            now() - interval '112 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/mont.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[17], (SELECT id FROM kategori WHERE ad = 'Çanta'), 'Laptop bölmeli sırt çantası', '15,6 inç laptop sığıyor, fermuarları sağlam.', 450, 'az_kullanilmis',
            now() - interval '119 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/sirt-cantasi.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[18], (SELECT id FROM kategori WHERE ad = 'Ayakkabı'), 'Spor ayakkabı (42 numara)', 'Birkaç kez giyildi, numarası küçük geldi.', 900, 'az_kullanilmis',
            now() - interval '126 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/spor-ayakkabi.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[19], (SELECT id FROM kategori WHERE ad = 'Müzik Aleti'), 'Klasik gitar', 'Yeni başlayanlar için uygun. Telleri yeni, kılıfı var.', 2200, 'iyi',
            now() - interval '133 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/gitar.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[20], (SELECT id FROM kategori WHERE ad = 'Spor Ekipmanı'), 'Ayarlanabilir dambıl seti', 'Yurtta spor yapmak için aldım, plakaları tam.', 700, 'iyi',
            now() - interval '140 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/dambil.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[1], (SELECT id FROM kategori WHERE ad = 'Tablet'), '10 inç tablet', 'Not almak ve PDF okumak için kullandım. Ekranında çizik yok.', 5500, 'iyi',
            now() - interval '147 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/tablet.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[3], (SELECT id FROM kategori WHERE ad = 'Telefon'), 'Akıllı telefon (128 GB)', 'Yeni telefon aldığım için satıyorum. Kutusu ve şarj aleti var.', 6500, 'iyi',
            now() - interval '154 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/telefon.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[5], (SELECT id FROM kategori WHERE ad = 'Çizim Malzemesi'), 'Teknik çizim seti (gönye, cetvel)', 'Teknik resim dersinde kullandım, eksiksiz.', 200, 'iyi',
            now() - interval '161 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/cizim-seti.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[7], (SELECT id FROM kategori WHERE ad = 'Laboratuvar Malzemesi'), 'Laboratuvar önlüğü (M beden)', 'Kimya laboratuvarında bir dönem giyildi, yıkanmış.', 250, 'iyi',
            now() - interval '168 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/lab-onlugu.webp', 1);
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (k[10], (SELECT id FROM kategori WHERE ad = 'Bilgisayar Parçaları'), 'Klavye ve mouse seti', 'Kablolu, Türkçe Q klavye. Tüm tuşlar çalışıyor.', 500, 'iyi',
            now() - interval '175 minutes')
    RETURNING id INTO i;
    INSERT INTO ilan_gorseli (ilan_id, url, sira) VALUES (i, '/ornek/klavye-mouse.webp', 1);
END $$;
