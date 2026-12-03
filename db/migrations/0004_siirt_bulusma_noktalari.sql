-- =====================================================================
--  0004 — Siirt Üniversitesi'nin gerçek buluşma noktaları (veri migration'ı, 3 Aralık 2026)
--  İlk kurulumda (referans verisi yokken) hiçbir şey yapmaz; yeni kurulumlar bu listeyi db/seed/referans.sql'den alır.
--  Canlıda: genel isimli üç nokta gerçek adlarına çevrilir, kalanlar eklenir. Eski işlemlerin noktası korunur
--  (silinen tek nokta "Merkez Yemekhane önü": işlemlerdeki bağlantısı ON DELETE SET NULL ile boşalır).
-- =====================================================================

UPDATE bulusma_noktasi bn
   SET ad = 'İhsan Süreyya Sırma Kütüphanesi önü', aciklama = 'Kütüphane ana girişi'
  FROM universite u
 WHERE u.id = bn.universite_id AND u.eposta_alan_adi = 'siirt.edu.tr' AND bn.ad = 'Merkez Kütüphane girişi';

UPDATE bulusma_noktasi bn
   SET ad = 'Rektörlük binası önü (A-B-C blok)', aciklama = NULL
  FROM universite u
 WHERE u.id = bn.universite_id AND u.eposta_alan_adi = 'siirt.edu.tr' AND bn.ad = 'Rektörlük binası önü';

DELETE FROM bulusma_noktasi bn
 USING universite u
 WHERE u.id = bn.universite_id AND u.eposta_alan_adi = 'siirt.edu.tr' AND bn.ad = 'Merkez Yemekhane önü';

INSERT INTO bulusma_noktasi (universite_id, ad)
SELECT u.id, n.ad
  FROM universite u
 CROSS JOIN (VALUES
        ('Lavia Kafe'),
        ('Mühendislik Fakültesi önü (A-B-C blok)'),
        ('Eğitim Fakültesi önü'),
        ('Fen-Edebiyat Fakültesi önü'),
        ('BESYO önü'),
        ('Ziraat Fakültesi önü'),
        ('İlahiyat Fakültesi önü'),
        ('Rektörlük binası önü (A-B-C blok)'),
        ('Üniversite camii avlusu'),
        ('Üniversite giriş kapısı'),
        ('Üniversite dolmuş durağı'),
        ('Sağlık ocağı binası önü'),
        ('İhsan Süreyya Sırma Kütüphanesi önü'),
        ('Şok Market önü'),
        ('SİÜ Genç Ofis')
       ) AS n(ad)
 WHERE u.eposta_alan_adi = 'siirt.edu.tr'
ON CONFLICT (universite_id, ad) DO NOTHING;
