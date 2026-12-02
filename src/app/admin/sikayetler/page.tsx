import Link from "next/link";
import { Flag } from "lucide-react";
import { sikayetler } from "@/server/servisler/admin";
import { sikayetAksiyon } from "@/app/actions/admin";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { BosDurum, Kart, Rozet, SayfaBasligi } from "@/components/ui";
import { goreliZaman, ILAN_DURUMLARI, SIKAYET_SEBEPLERI, tarih, type IlanDurumu } from "@/lib/format";
import { adminSayfasi } from "../yetki";

export const metadata = { title: "Şikâyetler" };

export default async function AdminSikayetler({ searchParams }: { searchParams: Promise<{ durum?: string }> }) {
  const a = await adminSayfasi("/admin/sikayetler");
  const kapali = (await searchParams).durum === "kapali";
  const liste = await sikayetler(a, kapali ? "kapali" : "acik");
  const sekme = (aktif: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium ${aktif ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"}`;

  return (
    <div>
      <SayfaBasligi
        baslik="Şikâyetler"
        aciklama="En eski açık şikâyet en üstte. Aynı hedefin tüm açık şikâyetleri birlikte kapanır."
      />
      <div className="mb-5 flex gap-2">
        <Link href="/admin/sikayetler" className={sekme(!kapali)}>
          Açık
        </Link>
        <Link href="/admin/sikayetler?durum=kapali" className={sekme(kapali)}>
          Sonuçlanan
        </Link>
      </div>
      {liste.length ? (
        <ul className="space-y-3">
          {liste.map((s) => (
            <li key={s.id}>
              <Kart className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Rozet renk="kirmizi">{SIKAYET_SEBEPLERI[s.sebep]}</Rozet>
                  <Rozet>{s.ilan_id ? "İlan" : "Kullanıcı"}</Rozet>
                  {s.ayni_hedefe_acik > 1 && <Rozet renk="amber">{s.ayni_hedefe_acik} açık şikâyet</Rozet>}
                  <span className="ml-auto text-xs text-stone-500">{goreliZaman(s.olusturma_tarihi)}</span>
                </div>
                <p className="mt-3 text-sm text-stone-900">
                  {s.ilan_id ? (
                    <>
                      İlan:{" "}
                      <Link href={`/ilan/${s.ilan_id}`} className="font-semibold hover:underline">
                        {s.ilan_baslik}
                      </Link>{" "}
                      ({ILAN_DURUMLARI[s.ilan_durum as IlanDurumu]}) · Satıcı:{" "}
                    </>
                  ) : (
                    "Kullanıcı: "
                  )}
                  <Link href={`/kullanici/${s.hedef_kullanici_id}`} className="font-semibold hover:underline">
                    {s.hedef_kullanici_ad}
                  </Link>
                  {!s.hedef_aktif && <Rozet className="ml-2">askıda</Rozet>}
                </p>
                {s.aciklama && (
                  <p className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-sm whitespace-pre-line text-stone-700">
                    {s.aciklama}
                  </p>
                )}
                <p className="mt-2 text-xs text-stone-500">Şikâyet eden: {s.sikayet_eden_ad}</p>
                {kapali ? (
                  <p className="mt-3 text-sm text-stone-700">
                    {s.durum === "islem_yapildi" ? "İşlem yapıldı" : "Reddedildi"} · {s.inceleyen_ad ?? "—"} ·{" "}
                    {s.sonuclanma_tarihi && tarih(s.sonuclanma_tarihi)}
                  </p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.ilan_id && (s.ilan_durum === "aktif" || s.ilan_durum === "kaldirildi") && (
                      <AksiyonButonu
                        aksiyon={sikayetAksiyon.bind(null, s.id, "ilani_engelle")}
                        tur="tehlike"
                        boyut="kucuk"
                        onay="İlan engellenecek ve satıcıya bildirilecek."
                        onayEtiketi="Evet, engelle"
                      >
                        İlanı engelle
                      </AksiyonButonu>
                    )}
                    {s.hedef_rol !== "admin" && s.hedef_aktif && (
                      <AksiyonButonu
                        aksiyon={sikayetAksiyon.bind(null, s.id, "kullaniciyi_askiya_al")}
                        tur="tehlike"
                        boyut="kucuk"
                        onay="Kullanıcı askıya alınacak ve tüm oturumları kapatılacak."
                        onayEtiketi="Evet, askıya al"
                      >
                        Kullanıcıyı askıya al
                      </AksiyonButonu>
                    )}
                    <AksiyonButonu aksiyon={sikayetAksiyon.bind(null, s.id, "reddet")} boyut="kucuk">
                      Reddet (sorun yok)
                    </AksiyonButonu>
                  </div>
                )}
              </Kart>
            </li>
          ))}
        </ul>
      ) : (
        <BosDurum
          ikon={<Flag className="size-6" aria-hidden />}
          baslik={kapali ? "Sonuçlanan şikâyet yok" : "Açık şikâyet yok"}
        />
      )}
    </div>
  );
}
