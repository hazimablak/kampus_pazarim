-- =====================================================================
--  Örnek içerikte hareket (0006): örnek hesaplar BİRBİRLERİNİN örnek ilanlarına teklif verir;
--  bir kısmı kabul edilir (rezerve), bir kısmı teslim edilip değerlendirilir (satıldı).
--  Hepsi etiketli ve yalnızca örnek hesaplar arasında; gerçek kullanıcı katılamaz, gerçek sayılara karışmaz.
--  seed/ornek.sql'den sonra çalışır (db.mjs "seed ornek" ikisini birlikte uygular); tekrar çalıştırılırsa atlar.
--  Durum geçişleri gerçek akıştaki veritabanı fonksiyonlarıyla yapılır (teklif_kabul_et, islem_tamamla).
-- =====================================================================

DO $$
DECLARE
    siirt INT := (SELECT id FROM universite WHERE eposta_alan_adi = 'siirt.edu.tr');
    il    INT;
    sat   INT;
    t     INT;
    ilk   INT;
    isl   INT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM kullanici WHERE ornek_mi) THEN
        RAISE NOTICE 'Örnek hesap yok; önce seed/ornek.sql.';
        RETURN;
    END IF;
    IF EXISTS (SELECT 1 FROM teklif tk JOIN kullanici k ON k.id = tk.alici_id WHERE k.ornek_mi) THEN
        RAISE NOTICE 'Örnek teklifler zaten yüklü; atlandı.';
        RETURN;
    END IF;

    -- Casio fx-991 bilimsel hesap makinesi
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Casio fx-991 bilimsel hesap makinesi' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-05@ornek.invalid'), 800, 'Vizeden önce lazım, yarın alabilir miyim?')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Lavia Kafe'),
                               date_trunc('hour', now()) + interval '2 days 13 hours');
        PERFORM islem_tamamla(isl, sat);
        INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum)
        VALUES (isl, (SELECT alici_id FROM teklif WHERE id = ilk), 5, 'Hesap makinesi tertemiz çıktı, teşekkürler.'),
               (isl, sat, 5, 'Hızlı ve sorunsuz alışveriş.');
    END IF;

    -- Battaniye ve nevresim takımı
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Battaniye ve nevresim takımı' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-12@ornek.invalid'), 350, 'Yurda yeni geldim, kütüphane önünde alabilirim.')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Mühendislik Fakültesi önü (A-B-C blok)'),
                               date_trunc('hour', now()) + interval '1 days 13 hours');
        PERFORM islem_tamamla(isl, sat);
        INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum)
        VALUES (isl, (SELECT alici_id FROM teklif WHERE id = ilk), 5, 'Söylendiği gibi temizdi.'),
               (isl, sat, 5, 'Zamanında geldi, teşekkürler.');
    END IF;

    -- Teknik çizim seti (gönye, cetvel)
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Teknik çizim seti (gönye, cetvel)' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-17@ornek.invalid'), 180, 'Teknik resim dersi için lazım.')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Şok Market önü'),
                               date_trunc('hour', now()) + interval '2 days 13 hours');
        PERFORM islem_tamamla(isl, sat);
        INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum)
        VALUES (isl, (SELECT alici_id FROM teklif WHERE id = ilk), 5, 'Eksiksiz, teşekkürler.'),
               (isl, sat, 5, 'Sorunsuz.');
    END IF;

    -- Su ısıtıcısı (1,7 litre)
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Su ısıtıcısı (1,7 litre)' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-19@ornek.invalid'), 380, 'Bugün akşam Şok önünde olur mu?')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'SİÜ Genç Ofis'),
                               date_trunc('hour', now()) + interval '1 days 13 hours');
        PERFORM islem_tamamla(isl, sat);
        INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum)
        VALUES (isl, (SELECT alici_id FROM teklif WHERE id = ilk), 5, 'Çalışıyor, sorun yok.'),
               (isl, sat, 5, 'Kibar alıcı, teşekkürler.');
    END IF;

    -- 5 romanlık okuma seti
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = '5 romanlık okuma seti' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-10@ornek.invalid'), 220, 'Hepsini alırım, 220 olur mu?')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Eğitim Fakültesi önü'),
                               date_trunc('hour', now()) + interval '2 days 13 hours');
        PERFORM islem_tamamla(isl, sat);
        INSERT INTO degerlendirme (islem_id, degerlendiren_id, puan, yorum)
        VALUES (isl, (SELECT alici_id FROM teklif WHERE id = ilk), 5, 'Kitaplar çok temiz.'),
               (isl, sat, 5, 'Hızlı iletişim, teşekkürler.');
    END IF;

    -- 26 jant şehir bisikleti
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = '26 jant şehir bisikleti' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-03@ornek.invalid'), 4200, 'Hafta sonu bakabilir miyim? Uygunsa alırım.')
        RETURNING id INTO t;
        ilk := t;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-16@ornek.invalid'), 4000, '4000 olursa hemen alırım.')
        RETURNING id INTO t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'İhsan Süreyya Sırma Kütüphanesi önü'),
                               date_trunc('hour', now()) + interval '1 days 13 hours');
    END IF;

    -- Mini buzdolabı (yurt tipi)
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Mini buzdolabı (yurt tipi)' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-14@ornek.invalid'), 3200, 'Yurt odam için, elden alırım.')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Lavia Kafe'),
                               date_trunc('hour', now()) + interval '2 days 13 hours');
    END IF;

    -- 15,6 inç laptop, 8 GB RAM, 256 GB SSD
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = '15,6 inç laptop, 8 GB RAM, 256 GB SSD' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-07@ornek.invalid'), 13000, 'Batarya ne kadar gidiyor? 13 bin olur mu?')
        RETURNING id INTO t;
        ilk := t;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-20@ornek.invalid'), 12000, NULL)
        RETURNING id INTO t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Mühendislik Fakültesi önü (A-B-C blok)'),
                               date_trunc('hour', now()) + interval '1 days 13 hours');
    END IF;

    -- Kışlık mont (L beden)
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Kışlık mont (L beden)' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-18@ornek.invalid'), 1000, 'Beden tam bana göre, 1000 olur mu?')
        RETURNING id INTO t;
        ilk := t;
        isl := teklif_kabul_et(ilk, sat, (SELECT id FROM bulusma_noktasi WHERE universite_id = siirt AND ad = 'Şok Market önü'),
                               date_trunc('hour', now()) + interval '2 days 13 hours');
    END IF;

    -- KPSS ve ÖABT hazırlık seti (3 kitap)
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'KPSS ve ÖABT hazırlık seti (3 kitap)' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-09@ornek.invalid'), 550, 'Testler gerçekten boş mu?')
        RETURNING id INTO t;
        ilk := t;
    END IF;

    -- Kulak üstü kablosuz kulaklık
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Kulak üstü kablosuz kulaklık' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-02@ornek.invalid'), 800, NULL)
        RETURNING id INTO t;
        ilk := t;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-11@ornek.invalid'), 850, 'Kütüphane için arıyordum, yarın alabilirim.')
        RETURNING id INTO t;
    END IF;

    -- Oyun konsolu ve bir kol
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Oyun konsolu ve bir kol' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-13@ornek.invalid'), 7000, 'Oyunlar hangileri?')
        RETURNING id INTO t;
        ilk := t;
    END IF;

    -- 10 inç tablet
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = '10 inç tablet' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-15@ornek.invalid'), 5000, 'Kalem desteği var mı?')
        RETURNING id INTO t;
        ilk := t;
    END IF;

    -- Akıllı telefon (128 GB)
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Akıllı telefon (128 GB)' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-06@ornek.invalid'), 6000, NULL)
        RETURNING id INTO t;
        ilk := t;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-08@ornek.invalid'), 6200, 'Kutusuyla alırım, 6200 olur mu?')
        RETURNING id INTO t;
    END IF;

    -- Tekerlekli çalışma sandalyesi
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Tekerlekli çalışma sandalyesi' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-04@ornek.invalid'), 1100, 'Mühendislik önünde alabilirim.')
        RETURNING id INTO t;
        ilk := t;
    END IF;

    -- Klasik gitar
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Klasik gitar' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-12@ornek.invalid'), 2000, 'Yeni başlayacağım, kılıfıyla 2000 olur mu?')
        RETURNING id INTO t;
        ilk := t;
    END IF;

    -- Çekmeceli çalışma masası
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Çekmeceli çalışma masası' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-01@ornek.invalid'), 1400, NULL)
        RETURNING id INTO t;
        ilk := t;
    END IF;

    -- Laptop bölmeli sırt çantası
    SELECT i.id, i.satici_id INTO il, sat FROM ilan i JOIN kullanici k ON k.id = i.satici_id
     WHERE k.ornek_mi AND i.baslik = 'Laptop bölmeli sırt çantası' AND i.durum = 'aktif';
    IF il IS NOT NULL THEN
        ilk := NULL;
        INSERT INTO teklif (ilan_id, alici_id, tutar, mesaj)
        VALUES (il, (SELECT id FROM kullanici WHERE eposta = 'ornek-20@ornek.invalid'), 400, 'Rengi fotoğraftaki gibi mi?')
        RETURNING id INTO t;
        ilk := t;
    END IF;
END $$;
