-- =====================================================================
--  Referans verisi: üniversiteler, kategori ağacı, buluşma noktaları.
--  Canlı ortamda da çalışır. Tekrar çalıştırılabilir (ON CONFLICT DO NOTHING).
--  Yeni kayıtlar sonradan admin panelinden eklenir.
-- =====================================================================

INSERT INTO universite (ad, sehir, eposta_alan_adi) VALUES
    ('Siirt Üniversitesi',              'Siirt',     'siirt.edu.tr'),
    ('Batman Üniversitesi',             'Batman',    'batman.edu.tr'),
    ('Dicle Üniversitesi',              'Diyarbakır','dicle.edu.tr'),
    ('Van Yüzüncü Yıl Üniversitesi',    'Van',       'yyu.edu.tr'),
    ('Mardin Artuklu Üniversitesi',     'Mardin',    'artuklu.edu.tr'),
    ('Harran Üniversitesi',             'Şanlıurfa', 'harran.edu.tr')
ON CONFLICT DO NOTHING;

-- Ana kategoriler
INSERT INTO kategori (ad) VALUES
    ('Elektronik'), ('Kitap ve Ders Materyali'), ('Yurt ve Ev'),
    ('Giyim ve Aksesuar'), ('Spor ve Hobi'), ('Kırtasiye'), ('Diğer')
ON CONFLICT (COALESCE(ust_kategori_id, 0), lower(ad)) DO NOTHING;

-- Alt kategoriler (üst kategori adına göre bağlanır)
INSERT INTO kategori (ad, ust_kategori_id)
SELECT alt.ad, ust.id
  FROM (VALUES
        ('Elektronik', 'Laptop'),
        ('Elektronik', 'Telefon'),
        ('Elektronik', 'Tablet'),
        ('Elektronik', 'Kulaklık ve Ses'),
        ('Elektronik', 'Bilgisayar Parçaları'),
        ('Kitap ve Ders Materyali', 'Ders Kitabı'),
        ('Kitap ve Ders Materyali', 'Sınav Hazırlık'),
        ('Kitap ve Ders Materyali', 'Roman ve Edebiyat'),
        ('Yurt ve Ev', 'Mobilya'),
        ('Yurt ve Ev', 'Küçük Ev Aletleri'),
        ('Yurt ve Ev', 'Mutfak'),
        ('Yurt ve Ev', 'Ev Tekstili'),
        ('Giyim ve Aksesuar', 'Kadın Giyim'),
        ('Giyim ve Aksesuar', 'Erkek Giyim'),
        ('Giyim ve Aksesuar', 'Ayakkabı'),
        ('Giyim ve Aksesuar', 'Çanta'),
        ('Spor ve Hobi', 'Spor Ekipmanı'),
        ('Spor ve Hobi', 'Bisiklet'),
        ('Spor ve Hobi', 'Müzik Aleti'),
        ('Spor ve Hobi', 'Oyun ve Konsol'),
        ('Kırtasiye', 'Hesap Makinesi'),
        ('Kırtasiye', 'Çizim Malzemesi'),
        ('Kırtasiye', 'Laboratuvar Malzemesi')
       ) AS alt(ust_ad, ad)
  JOIN kategori ust ON ust.ad = alt.ust_ad AND ust.ust_kategori_id IS NULL
ON CONFLICT (COALESCE(ust_kategori_id, 0), lower(ad)) DO NOTHING;

-- Her kampüste kalabalık, herkesin bildiği teslim noktaları. Siirt'in noktaları öğrencilerden alındı (3 Aralık 2026);
-- diğer kampüsler için genel isimler, yönetici panelinden gerçek adlarla değiştirilir.
INSERT INTO bulusma_noktasi (universite_id, ad, aciklama)
SELECT u.id, n.ad, n.aciklama
  FROM universite u
 CROSS JOIN (VALUES
        ('Merkez Kütüphane girişi', 'Kütüphane ana kapısının önü'),
        ('Merkez Yemekhane önü',    'Yemekhane girişindeki oturma alanı'),
        ('Rektörlük binası önü',    'Rektörlük ana girişi, güvenlik kulübesinin yanı')
       ) AS n(ad, aciklama)
 WHERE u.eposta_alan_adi <> 'siirt.edu.tr'
ON CONFLICT DO NOTHING;

INSERT INTO bulusma_noktasi (universite_id, ad, aciklama)
SELECT u.id, n.ad, n.aciklama
  FROM universite u
 CROSS JOIN (VALUES
        ('İhsan Süreyya Sırma Kütüphanesi önü', 'Kütüphane ana girişi'),
        ('Lavia Kafe', NULL),
        ('Mühendislik Fakültesi önü (A-B-C blok)', NULL),
        ('Eğitim Fakültesi önü', NULL),
        ('Fen-Edebiyat Fakültesi önü', NULL),
        ('BESYO önü', NULL),
        ('Ziraat Fakültesi önü', NULL),
        ('İlahiyat Fakültesi önü', NULL),
        ('Rektörlük binası önü (A-B-C blok)', NULL),
        ('Üniversite camii avlusu', NULL),
        ('Üniversite giriş kapısı', NULL),
        ('Üniversite dolmuş durağı', NULL),
        ('Sağlık ocağı binası önü', NULL),
        ('Şok Market önü', NULL),
        ('SİÜ Genç Ofis', NULL)
       ) AS n(ad, aciklama)
 WHERE u.eposta_alan_adi = 'siirt.edu.tr'
ON CONFLICT DO NOTHING;
