import { GraduationCap, MapPin, Shapes } from "lucide-react";
import { bulusmaNoktalari, kategoriler, universiteler } from "@/server/servisler/admin";
import {
  kategoriAdiAksiyon,
  kategoriEkleAksiyon,
  kategoriSilAksiyon,
  noktaEkleAksiyon,
  noktaGuncelleAksiyon,
  noktaSilAksiyon,
  universiteKaydetAksiyon,
  universiteSilAksiyon,
} from "@/app/actions/admin";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi } from "@/components/stiller";
import { Kart, SayfaBasligi } from "@/components/ui";
import { adminSayfasi } from "../yetki";

export const metadata = { title: "Katalog" };

function Bolum({ ikon: Ikon, baslik, children }: { ikon: typeof MapPin; baslik: string; children: React.ReactNode }) {
  return (
    <Kart className="p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-stone-900">
        <Ikon className="size-5 text-marka-700" aria-hidden /> {baslik}
      </h2>
      {children}
    </Kart>
  );
}

const ozet = "cursor-pointer text-sm font-medium text-marka-700 hover:underline";

export default async function Katalog() {
  const a = await adminSayfasi("/admin/katalog");
  const [unis, agac, noktalar] = await Promise.all([universiteler(a), kategoriler(a), bulusmaNoktalari(a)]);

  return (
    <div className="space-y-6">
      <SayfaBasligi
        baslik="Üniversite, kategori, buluşma noktası"
        aciklama="Kullanıcısı olan üniversite, ilanı olan kategori silinemez; veritabanı bu kuralı da korur."
      />

      <Bolum ikon={GraduationCap} baslik="Üniversiteler">
        <ul className="divide-y divide-stone-100">
          {unis.map((u) => (
            <li key={u.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-stone-900">{u.ad}</p>
                  <p className="text-xs text-stone-500">
                    {u.sehir} · @{u.eposta_alan_adi} · {u.kullanici_sayisi} kullanıcı · {u.aktif_ilan_sayisi} satıştaki
                    ilan
                  </p>
                </div>
                {u.kullanici_sayisi === 0 && (
                  <AksiyonButonu
                    aksiyon={universiteSilAksiyon.bind(null, u.id)}
                    tur="tehlike"
                    boyut="kucuk"
                    onay={`${u.ad} ve buluşma noktaları silinecek.`}
                    onayEtiketi="Evet, sil"
                  >
                    Sil
                  </AksiyonButonu>
                )}
              </div>
              <details className="mt-2">
                <summary className={ozet}>Düzenle</summary>
                <AksiyonFormu
                  action={universiteKaydetAksiyon.bind(null, u.id)}
                  className="mt-3 grid gap-3 sm:grid-cols-3"
                >
                  <Alan ad="ad" kimlik={`f0-${u.id}-ad`} etiket="Ad">
                    <input id={`f0-${u.id}-ad`} name="ad" defaultValue={u.ad} className={girdiSinifi} />
                  </Alan>
                  <Alan ad="sehir" kimlik={`f0-${u.id}-sehir`} etiket="Şehir">
                    <input id={`f0-${u.id}-sehir`} name="sehir" defaultValue={u.sehir} className={girdiSinifi} />
                  </Alan>
                  <Alan ad="epostaAlanAdi" kimlik={`f0-${u.id}-epostaAlanAdi`} etiket="E-posta alan adı">
                    <input
                      id={`f0-${u.id}-epostaAlanAdi`}
                      name="epostaAlanAdi"
                      defaultValue={u.eposta_alan_adi}
                      className={girdiSinifi}
                    />
                  </Alan>
                  <div className="sm:col-span-3">
                    <GonderButonu boyut="kucuk">Kaydet</GonderButonu>
                  </div>
                </AksiyonFormu>
              </details>
            </li>
          ))}
        </ul>
        <details className="mt-4 border-t border-stone-100 pt-4">
          <summary className={ozet}>+ Üniversite ekle</summary>
          <AksiyonFormu action={universiteKaydetAksiyon.bind(null, null)} className="mt-3 grid gap-3 sm:grid-cols-3">
            <Alan ad="ad" kimlik="f1-ad" etiket="Ad">
              <input id="f1-ad" name="ad" placeholder="Bitlis Eren Üniversitesi" className={girdiSinifi} />
            </Alan>
            <Alan ad="sehir" kimlik="f1-sehir" etiket="Şehir">
              <input id="f1-sehir" name="sehir" placeholder="Bitlis" className={girdiSinifi} />
            </Alan>
            <Alan ad="epostaAlanAdi" kimlik="f1-epostaAlanAdi" etiket="E-posta alan adı">
              <input id="f1-epostaAlanAdi" name="epostaAlanAdi" placeholder="beu.edu.tr" className={girdiSinifi} />
            </Alan>
            <div className="sm:col-span-3">
              <GonderButonu boyut="kucuk">Ekle</GonderButonu>
            </div>
          </AksiyonFormu>
        </details>
      </Bolum>

      <Bolum ikon={Shapes} baslik="Kategoriler">
        <ul className="space-y-4">
          {agac.map((ana) => (
            <li key={ana.id}>
              <KategoriSatiri
                id={ana.id}
                ad={ana.ad}
                ilan={ana.ilan_sayisi}
                silinebilir={!ana.altlar.length && !ana.ilan_sayisi}
                ana
              />
              <ul className="mt-1 ml-5 border-l border-stone-200 pl-4">
                {ana.altlar.map((alt) => (
                  <li key={alt.id}>
                    <KategoriSatiri id={alt.id} ad={alt.ad} ilan={alt.ilan_sayisi} silinebilir={!alt.ilan_sayisi} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <details className="mt-4 border-t border-stone-100 pt-4">
          <summary className={ozet}>+ Kategori ekle</summary>
          <AksiyonFormu action={kategoriEkleAksiyon} className="mt-3 grid gap-3 sm:grid-cols-2">
            <Alan ad="ad" kimlik="f2-ad" etiket="Ad">
              <input id="f2-ad" name="ad" className={girdiSinifi} />
            </Alan>
            <Alan ad="ustKategoriId" kimlik="f2-ustKategoriId" etiket="Üst kategori">
              <select id="f2-ustKategoriId" name="ustKategoriId" defaultValue="" className={girdiSinifi}>
                <option value="">— Ana kategori —</option>
                {agac.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.ad}
                  </option>
                ))}
              </select>
            </Alan>
            <div className="sm:col-span-2">
              <GonderButonu boyut="kucuk">Ekle</GonderButonu>
            </div>
          </AksiyonFormu>
        </details>
      </Bolum>

      <Bolum ikon={MapPin} baslik="Buluşma noktaları">
        <ul className="divide-y divide-stone-100">
          {noktalar.map((n) => (
            <li key={n.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-stone-900">{n.ad}</p>
                  <p className="text-xs text-stone-500">
                    {n.universite_adi}
                    {n.aciklama && ` · ${n.aciklama}`} · {n.islem_sayisi} buluşmada kullanıldı
                  </p>
                </div>
                <AksiyonButonu
                  aksiyon={noktaSilAksiyon.bind(null, n.id)}
                  tur="tehlike"
                  boyut="kucuk"
                  onay={
                    n.islem_sayisi
                      ? `Bu nokta ${n.islem_sayisi} buluşmada kullanıldı; o kayıtlarda nokta bilgisi boşalacak.`
                      : "Buluşma noktası silinecek."
                  }
                  onayEtiketi="Evet, sil"
                >
                  Sil
                </AksiyonButonu>
              </div>
              <details className="mt-2">
                <summary className={ozet}>Düzenle</summary>
                <AksiyonFormu action={noktaGuncelleAksiyon.bind(null, n.id)} className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Alan ad="ad" kimlik={`f3-${n.id}-ad`} etiket="Ad">
                    <input id={`f3-${n.id}-ad`} name="ad" defaultValue={n.ad} className={girdiSinifi} />
                  </Alan>
                  <Alan ad="aciklama" kimlik={`f3-${n.id}-aciklama`} etiket="Açıklama">
                    <input
                      id={`f3-${n.id}-aciklama`}
                      name="aciklama"
                      defaultValue={n.aciklama ?? ""}
                      className={girdiSinifi}
                    />
                  </Alan>
                  <div className="sm:col-span-2">
                    <GonderButonu boyut="kucuk">Kaydet</GonderButonu>
                  </div>
                </AksiyonFormu>
              </details>
            </li>
          ))}
        </ul>
        <details className="mt-4 border-t border-stone-100 pt-4">
          <summary className={ozet}>+ Buluşma noktası ekle</summary>
          <AksiyonFormu action={noktaEkleAksiyon} className="mt-3 grid gap-3 sm:grid-cols-3">
            <Alan ad="universiteId" kimlik="f4-universiteId" etiket="Üniversite">
              <select id="f4-universiteId" name="universiteId" defaultValue="" className={girdiSinifi}>
                <option value="" disabled>
                  Seç…
                </option>
                {unis.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.ad}
                  </option>
                ))}
              </select>
            </Alan>
            <Alan ad="ad" kimlik="f4-ad" etiket="Ad">
              <input id="f4-ad" name="ad" placeholder="Mühendislik Fakültesi girişi" className={girdiSinifi} />
            </Alan>
            <Alan ad="aciklama" kimlik="f4-aciklama" etiket="Açıklama">
              <input id="f4-aciklama" name="aciklama" placeholder="Güvenlik kulübesinin önü" className={girdiSinifi} />
            </Alan>
            <div className="sm:col-span-3">
              <GonderButonu boyut="kucuk">Ekle</GonderButonu>
            </div>
          </AksiyonFormu>
        </details>
      </Bolum>
    </div>
  );
}

function KategoriSatiri({
  id,
  ad,
  ilan,
  silinebilir,
  ana = false,
}: {
  id: number;
  ad: string;
  ilan: number;
  silinebilir: boolean;
  ana?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-1.5">
      <details className="min-w-0 flex-1">
        <summary className="cursor-pointer list-none">
          <span className={ana ? "font-semibold text-stone-900" : "text-stone-800"}>{ad}</span>{" "}
          <span className="text-xs text-stone-500">· {ilan} ilan · düzenle</span>
        </summary>
        <AksiyonFormu action={kategoriAdiAksiyon.bind(null, id)} className="mt-2 flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <Alan ad="ad" kimlik={`kat-${id}-ad`} etiket="Yeni ad">
              <input id={`kat-${id}-ad`} name="ad" defaultValue={ad} className={girdiSinifi} />
            </Alan>
          </div>
          <GonderButonu boyut="kucuk">Kaydet</GonderButonu>
        </AksiyonFormu>
      </details>
      {silinebilir && (
        <AksiyonButonu
          aksiyon={kategoriSilAksiyon.bind(null, id)}
          tur="tehlike"
          boyut="kucuk"
          onay={`"${ad}" kategorisi silinecek.`}
          onayEtiketi="Evet, sil"
        >
          Sil
        </AksiyonButonu>
      )}
    </div>
  );
}
