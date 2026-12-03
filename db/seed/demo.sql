-- =====================================================================
--  Demo verisi — YALNIZCA yerel geliştirme ve demo ortamı. Canlıya girmez.
--  Tüm demo kullanıcıların şifresi: Demo1234
--
--  Senaryo (her durum makinesi dalı en az bir kez görünür):
--    İlan 1  hesap makinesi    aktif      → 2 bekleyen teklif
--    İlan 2  laptop            rezerve    → teklif kabul edildi, diğer teklif otomatik reddedildi
--    İlan 3  kalkülüs kitabı   satildi    → işlem tamamlandı, iki taraf birbirini değerlendirdi
--    İlan 4  masa lambası      aktif
--    İlan 5  mini buzdolabı    aktif      → 2 favori
--    İlan 6  bisiklet          kaldirildi → sahibi yayından kaldırdı
--    İlan 7  PS4               aktif      (Batman) → açık şikâyet
--    İlan 8  YDS seti          aktif      (Dicle)
--    İlan 9  AirPods           aktif      → kabul edilen işlem iptal oldu, ilan tekrar satışta
-- =====================================================================

-- Kullanıcılar (bcrypt, 10 tur — uygulamadaki bcryptjs ile aynı biçim)
INSERT INTO kullanici (universite_id, ad_soyad, eposta, sifre_hash, rol, olusturma_tarihi)
SELECT u.id, k.ad_soyad, k.eposta, crypt('Demo1234', gen_salt('bf', 10)), k.rol, now() - k.yas
  FROM (VALUES
        (1, 'siirt.edu.tr',  'Sistem Yöneticisi', 'admin@siirt.edu.tr',            'admin',   interval '60 days'),
        (2, 'siirt.edu.tr',  'Ayşe Yılmaz',       'ayse.yilmaz@ogr.siirt.edu.tr',  'ogrenci', interval '40 days'),
        (3, 'siirt.edu.tr',  'Mehmet Demir',      'mehmet.demir@ogr.siirt.edu.tr', 'ogrenci', interval '35 days'),
        (4, 'siirt.edu.tr',  'Zeynep Kaya',       'zeynep.kaya@siirt.edu.tr',      'ogrenci', interval '30 days'),
        (5, 'batman.edu.tr', 'Emre Şahin',        'emre.sahin@ogr.batman.edu.tr',  'ogrenci', interval '20 days'),
        (6, 'dicle.edu.tr',  'Elif Arslan',       'elif.arslan@dicle.edu.tr',      'ogrenci', interval '10 days')
       ) AS k(sira, alan, ad_soyad, eposta, rol, yas)
  JOIN universite u ON u.eposta_alan_adi = k.alan
 ORDER BY k.sira;   -- JOIN sırası garanti değil; demo id'leri (1 admin, 2 Ayşe, ...) sabit kalsın

-- Demo hesapları doğrulanmış sayılır (giriş adresi = okul adresi)
UPDATE kullanici SET eposta_dogrulama_tarihi = olusturma_tarihi,
                     ogrenci_eposta = eposta,
                     ogrenci_dogrulama_tarihi = olusturma_tarihi;

DO $$
DECLARE
    -- kullanıcılar
    ayse   INT := (SELECT id FROM kullanici WHERE eposta = 'ayse.yilmaz@ogr.siirt.edu.tr');
    mehmet INT := (SELECT id FROM kullanici WHERE eposta = 'mehmet.demir@ogr.siirt.edu.tr');
    zeynep INT := (SELECT id FROM kullanici WHERE eposta = 'zeynep.kaya@siirt.edu.tr');
    emre   INT := (SELECT id FROM kullanici WHERE eposta = 'emre.sahin@ogr.batman.edu.tr');
    elif   INT := (SELECT id FROM kullanici WHERE eposta = 'elif.arslan@dicle.edu.tr');
    -- Siirt buluşma noktası
    kutuphane INT := (SELECT bn.id FROM bulusma_noktasi bn JOIN universite u ON u.id = bn.universite_id
                       WHERE u.eposta_alan_adi = 'siirt.edu.tr' AND bn.ad = 'İhsan Süreyya Sırma Kütüphanesi önü');
    yemekhane INT := (SELECT bn.id FROM bulusma_noktasi bn JOIN universite u ON u.id = bn.universite_id
                       WHERE u.eposta_alan_adi = 'siirt.edu.tr' AND bn.ad = 'Lavia Kafe');
    i1 INT; i2 INT; i3 INT; i4 INT; i5 INT; i6 INT; i7 INT; i8 INT; i9 INT;
    t INT; t_red INT; t_ayse9 INT; islem_id INT;
BEGIN
    -- ---------------- İlanlar ----------------
    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (ayse, (SELECT id FROM kategori WHERE ad = 'Hesap Makinesi'), 'Casio FX-991EX bilimsel hesap makinesi',
            'Mühendislik matematiğinde kullandım, kutusu ve kılıfı duruyor. Pil yeni.', 450, 'az_kullanilmis', now() - interval '6 days')
    RETURNING id INTO i1;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (ayse, (SELECT id FROM kategori WHERE ad = 'Laptop'), 'Lenovo IdeaPad 3 — 8 GB RAM, 256 GB SSD',
            'Ders ve kodlama için yeterli. Bataryası 4 saat gidiyor, şarj aleti dahil.', 9500, 'iyi', now() - interval '5 days')
    RETURNING id INTO i2;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (mehmet, (SELECT id FROM kategori WHERE ad = 'Ders Kitabı'), 'Thomas Kalkülüs Cilt 1 (Türkçe)',
            'Birkaç sayfada kurşun kalem notu var, onun dışında temiz.', 250, 'iyi', now() - interval '9 days')
    RETURNING id INTO i3;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (mehmet, (SELECT id FROM kategori WHERE ad = 'Küçük Ev Aletleri'), 'LED çalışma masası lambası',
            'Üç ışık seviyesi var, USB ile çalışıyor.', 150, 'az_kullanilmis', now() - interval '2 days')
    RETURNING id INTO i4;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (zeynep, (SELECT id FROM kategori WHERE ad = 'Küçük Ev Aletleri'), 'Mini buzdolabı (yurt tipi, 45 L)',
            'Mezun oluyorum, yurt odasında bir yıl kullanıldı. Sessiz çalışıyor.', 2200, 'iyi', now() - interval '3 days')
    RETURNING id INTO i5;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (zeynep, (SELECT id FROM kategori WHERE ad = 'Bisiklet'), '26 jant dağ bisikleti',
            'Vites ayarı gerekiyor, lastikler iyi.', 3000, 'yipranmis', now() - interval '12 days')
    RETURNING id INTO i6;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (emre, (SELECT id FROM kategori WHERE ad = 'Oyun ve Konsol'), 'PlayStation 4 Slim + 2 kol',
            '500 GB, iki oyunla birlikte. Kutusu yok.', 6500, 'iyi', now() - interval '4 days')
    RETURNING id INTO i7;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (elif, (SELECT id FROM kategori WHERE ad = 'Sınav Hazırlık'), 'YDS hazırlık seti (3 kitap)',
            'Hiç açılmadı, jelatini üzerinde.', 300, 'sifir', now() - interval '1 day')
    RETURNING id INTO i8;

    INSERT INTO ilan (satici_id, kategori_id, baslik, aciklama, fiyat, urun_durumu, olusturma_tarihi)
    VALUES (mehmet, (SELECT id FROM kategori WHERE ad = 'Kulaklık ve Ses'), 'Apple AirPods 2. nesil',
            'Faturası var, kutusuyla.', 1800, 'az_kullanilmis', now() - interval '7 days')
    RETURNING id INTO i9;

    -- Görseller: public/demo/ altındaki örnek çizimler (gerçek yüklemeler dosya deposuna gider)
    INSERT INTO ilan_gorseli (ilan_id, url, sira)
    SELECT g.ilan_id, '/demo/' || g.ad || '-' || s || '.webp', s
      FROM (VALUES (i1, 'hesap-makinesi', 2), (i2, 'laptop', 3), (i3, 'kitap', 1), (i4, 'lamba', 1),
                   (i5, 'buzdolabi', 2), (i6, 'bisiklet', 1), (i7, 'konsol', 3), (i8, 'yds', 1),
                   (i9, 'kulaklik', 2)) AS g(ilan_id, ad, adet)
     CROSS JOIN LATERAL generate_series(1, g.adet) AS s;

    -- ---------------- İlan 1: iki bekleyen teklif ----------------
    INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj) VALUES (i1, mehmet, 400, 'Yarın öğlen alabilirim.') RETURNING id INTO t;
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, teklif_id) VALUES (ayse, 'yeni_teklif', i1, t);
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (i1, zeynep, 380) RETURNING id INTO t;
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, teklif_id) VALUES (ayse, 'yeni_teklif', i1, t);

    -- ---------------- İlan 2: kabul → rezerve; diğer teklif otomatik reddedilir ----------------
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (i2, mehmet, 8500) RETURNING id INTO t_red;
    INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj) VALUES (i2, zeynep, 9000, 'Nakit, bu hafta.') RETURNING id INTO t;
    islem_id := teklif_kabul_et(t, ayse, kutuphane, date_trunc('hour', now()) + interval '2 days 14 hours');
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, teklif_id, islem_id) VALUES (zeynep, 'teklif_kabul', i2, t, islem_id);
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, teklif_id) VALUES (mehmet, 'teklif_red', i2, t_red);

    -- ---------------- İlan 3: kabul → teslim → karşılıklı değerlendirme ----------------
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (i3, ayse, 220) RETURNING id INTO t;
    islem_id := teklif_kabul_et(t, mehmet, yemekhane, now() + interval '1 hour');
    PERFORM islem_tamamla(islem_id, ayse);
    INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum)
    VALUES (islem_id, ayse,   5, 'Kitap anlatıldığı gibiydi, tam saatinde geldi.'),
           (islem_id, mehmet, 5, 'Hızlı ve sorunsuz alışveriş.');
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, islem_id, okundu_tarihi)
    VALUES (mehmet, 'islem_tamamlandi', i3, islem_id, now());

    -- ---------------- İlan 5: favoriler ----------------
    INSERT INTO favori (kullanici_id, ilan_id) VALUES (ayse, i5), (mehmet, i5), (elif, i7), (ayse, i2);

    -- ---------------- İlan 6: sahibi yayından kaldırdı ----------------
    UPDATE ilan SET durum = 'kaldirildi' WHERE id = i6;

    -- ---------------- İlan 7: açık şikâyet ----------------
    INSERT INTO sikayet (sikayet_eden_id, ilan_id, sebep, aciklama)
    VALUES (elif, i7, 'yaniltici', 'Fotoğraflar başka bir ilandan alınmış gibi görünüyor.');

    -- ---------------- İlan 9: kabul → iptal → tekrar satışta ----------------
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (i9, ayse, 1500) RETURNING id INTO t_ayse9;
    INSERT INTO teklif (ilan_id, alici_id, tutar) VALUES (i9, emre, 1700) RETURNING id INTO t;
    islem_id := teklif_kabul_et(t, mehmet, kutuphane, now() + interval '1 day');
    PERFORM islem_iptal(islem_id, emre);
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, islem_id) VALUES (mehmet, 'islem_iptal', i9, islem_id);
    INSERT INTO bildirim (kullanici_id, tur, ilan_id, teklif_id) VALUES (ayse, 'ilan_tekrar_satista', i9, t_ayse9);

    -- ---------------- Görüntülenmeler (trend istatistikleri için, son 7 gün) ----------------
    INSERT INTO ilan_goruntulenme (ilan_id, ziyaretci_id, zaman)
    SELECT g.ilan_id, gen_random_uuid(), now() - ((n * 37 + g.ilan_id * 101) % (7 * 24 * 60)) * interval '1 minute'
      FROM (VALUES (i1, 25), (i2, 60), (i4, 8), (i5, 45), (i7, 30), (i8, 12), (i9, 18)) AS g(ilan_id, adet)
     CROSS JOIN LATERAL generate_series(1, g.adet) AS n;

    INSERT INTO ilan_goruntulenme (ilan_id, kullanici_id, zaman)
    VALUES (i5, ayse, now() - interval '2 hours'), (i5, mehmet, now() - interval '1 day'),
           (i2, zeynep, now() - interval '3 days'), (i1, mehmet, now() - interval '5 hours');
END $$;
