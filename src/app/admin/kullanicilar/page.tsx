import Link from "next/link";
import { Search } from "lucide-react";
import { kullanicilar } from "@/server/servisler/admin";
import { kullaniciAktiflikAksiyon } from "@/app/actions/admin";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { Sayfalama } from "@/components/Sayfalama";
import { Kart, Rozet, SayfaBasligi, butonSinifi } from "@/components/ui";
import { tarih } from "@/lib/format";
import { adminSayfasi } from "../yetki";

export const metadata = { title: "Kullanıcılar" };

export default async function AdminKullanicilar({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sayfa?: string }>;
}) {
  const a = await adminSayfasi("/admin/kullanicilar");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const sonuc = await kullanicilar(a, q || null, Number(sp.sayfa) || 1);

  return (
    <div>
      <SayfaBasligi baslik="Kullanıcılar" aciklama={`${sonuc.toplam} kullanıcı`} />
      <form className="mb-4 flex gap-2" role="search">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400"
            aria-hidden
          />
          <input
            name="q"
            defaultValue={q}
            placeholder="Ad veya e-posta"
            aria-label="Kullanıcı ara"
            className="h-10 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-9 text-sm focus:border-marka-600 focus:outline-none"
          />
        </div>
        <button className={butonSinifi("ikincil", "orta")}>Ara</button>
      </form>
      <Kart className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-stone-50 text-left text-xs text-stone-500">
            <tr>
              <th className="px-4 py-2 font-medium">Kullanıcı</th>
              <th className="px-4 py-2 font-medium">Kampüs</th>
              <th className="px-4 py-2 font-medium">Kayıt</th>
              <th className="px-4 py-2 text-right font-medium">İlan</th>
              <th className="px-4 py-2 text-right font-medium">Açık şikâyet</th>
              <th className="px-4 py-2 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {sonuc.satirlar.map((k) => (
              <tr key={k.id} className={k.aktif_mi ? "" : "bg-red-50/40"}>
                <td className="px-4 py-3">
                  <Link href={`/kullanici/${k.id}`} className="font-medium text-stone-900 hover:underline">
                    {k.ad_soyad}
                  </Link>
                  {k.rol === "admin" && (
                    <Rozet renk="marka" className="ml-2">
                      Yönetici
                    </Rozet>
                  )}
                  <span className="block text-xs text-stone-500">{k.eposta}</span>
                </td>
                <td className="px-4 py-3 text-stone-700">{k.universite_adi.replace(/ Üniversitesi$/, "")}</td>
                <td className="px-4 py-3 text-stone-700">{tarih(k.olusturma_tarihi)}</td>
                <td className="rakam px-4 py-3 text-right">{k.ilan_sayisi}</td>
                <td className="rakam px-4 py-3 text-right">
                  {k.acik_sikayet > 0 ? <Rozet renk="kirmizi">{k.acik_sikayet}</Rozet> : 0}
                </td>
                <td className="px-4 py-3">
                  {k.rol === "admin" ? (
                    <span className="text-xs text-stone-500">—</span>
                  ) : k.aktif_mi ? (
                    <AksiyonButonu
                      aksiyon={kullaniciAktiflikAksiyon.bind(null, k.id, false)}
                      tur="tehlike"
                      boyut="kucuk"
                      onay={`${k.ad_soyad} askıya alınacak; tüm oturumları kapanır, ilanları gizlenir.`}
                      onayEtiketi="Askıya al"
                    >
                      Askıya al
                    </AksiyonButonu>
                  ) : (
                    <AksiyonButonu aksiyon={kullaniciAktiflikAksiyon.bind(null, k.id, true)} boyut="kucuk">
                      Etkinleştir
                    </AksiyonButonu>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Kart>
      <Sayfalama
        sayfa={sonuc.sayfa}
        sayfaSayisi={sonuc.sayfaSayisi}
        yol="/admin/kullanicilar"
        parametreler={{ q: q || undefined }}
      />
    </div>
  );
}
