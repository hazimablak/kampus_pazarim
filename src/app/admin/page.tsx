import Link from "next/link";
import { ArrowRight, Flag, Sparkles } from "lucide-react";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { ornekIcerigiKaldirAksiyon } from "@/app/actions/admin";
import { ozet } from "@/server/servisler/admin";
import { Kart, SayfaBasligi, Uyari } from "@/components/ui";
import { fiyat } from "@/lib/format";
import { adminSayfasi } from "./yetki";

export const metadata = { title: "Özet" };

export default async function AdminOzet() {
  const a = await adminSayfasi("/admin");
  const { genel, universiteler } = await ozet(a);

  // 4. alan: etiketli örnek içerikteki karşılığı (gerçek sayıya eklenmez, ayrı satırda gösterilir)
  const ornekVar = genel.ornek_kullanici > 0;
  const ornek = (n: number | string, metin = String(n)) => (ornekVar && Number(n) > 0 ? `+${metin} örnek` : undefined);
  const kutular: [string, string | number, string?, string?][] = [
    [
      "Aktif kullanıcı",
      genel.aktif_kullanici,
      `son 7 günde +${genel.son7_yeni_kullanici}`,
      ornek(genel.ornek_kullanici),
    ],
    ["Satıştaki ilan", genel.satistaki_ilan, `son 7 günde +${genel.son7_yeni_ilan}`, ornek(genel.ornek_satistaki_ilan)],
    ["Rezerve ilan", genel.rezerve_ilan, undefined, ornek(genel.ornek_rezerve_ilan)],
    ["Yanıt bekleyen teklif", genel.bekleyen_teklif, undefined, ornek(genel.ornek_bekleyen_teklif)],
    ["Tamamlanan satış", genel.tamamlanan_satis, undefined, ornek(genel.ornek_satis)],
    [
      "Toplam hacim",
      fiyat(genel.toplam_hacim),
      genel.ortalama_satis ? `ort. ${fiyat(genel.ortalama_satis)}` : undefined,
      ornek(genel.ornek_hacim, fiyat(genel.ornek_hacim)),
    ],
    ["Askıdaki kullanıcı", genel.askidaki_kullanici],
    ["Açık şikâyet", genel.acik_sikayet],
  ];

  return (
    <div className="space-y-6">
      <SayfaBasligi baslik="Özet" />
      {genel.acik_sikayet > 0 && (
        <Uyari tur="uyari">
          <Link href="/admin/sikayetler" className="flex items-center justify-between gap-2 font-medium">
            <span className="flex items-center gap-2">
              <Flag className="size-4" aria-hidden /> {genel.acik_sikayet} açık şikâyet inceleme bekliyor
            </span>
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Uyari>
      )}
      {genel.ornek_kullanici > 0 && (
        <Kart className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-sakiz-700" aria-hidden />
            <div>
              <h2 className="font-semibold text-stone-900">Örnek içerik yayında</h2>
              <p className="text-sm text-stone-600">
                <span className="rakam">{genel.ornek_ilan}</span> örnek ilan,{" "}
                <span className="rakam">{genel.ornek_kullanici}</span> örnek hesap. Hepsi “Örnek” etiketli; teklifleri
                ve satışları yalnızca kendi aralarında, gerçek kullanıcı katılamaz. Kartlardaki büyük sayı gerçek, pembe
                satır örnek. Gerçek ilanlar çoğalınca kaldır.
              </p>
            </div>
          </div>
          <AksiyonButonu
            aksiyon={ornekIcerigiKaldirAksiyon}
            tur="tehlike"
            onay="Tüm örnek ilanlar ve hesaplar silinecek. Geri alınamaz."
            onayEtiketi="Evet, hepsini kaldır"
          >
            Örnek içeriği kaldır
          </AksiyonButonu>
        </Kart>
      )}
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kutular.map(([ad, deger, alt, ornekSayi]) => (
          <Kart key={ad} className="p-4">
            <dt className="text-xs text-stone-500">{ad}</dt>
            <dd className="rakam mt-1 text-2xl font-bold text-stone-900">{deger}</dd>
            {alt && <dd className="text-xs text-stone-500">{alt}</dd>}
            {ornekSayi && <dd className="rakam text-xs font-medium text-sakiz-700">{ornekSayi}</dd>}
          </Kart>
        ))}
      </dl>

      <Kart className="overflow-hidden">
        <h2 className="border-b border-stone-100 px-4 py-3 font-semibold text-stone-900">Kampüslere göre</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs text-stone-500">
              <tr>
                <th className="px-4 py-2 font-medium">Üniversite</th>
                <th className="px-4 py-2 text-right font-medium">Kullanıcı</th>
                <th className="px-4 py-2 text-right font-medium">Satıştaki ilan</th>
                <th className="px-4 py-2 text-right font-medium">Satış</th>
                <th className="px-4 py-2 text-right font-medium">Hacim</th>
              </tr>
            </thead>
            <tbody className="rakam divide-y divide-stone-100">
              {universiteler.map((u) => (
                <tr key={u.universite_adi}>
                  <td className="px-4 py-2 text-stone-900">{u.universite_adi}</td>
                  <td className="px-4 py-2 text-right">{u.kullanici}</td>
                  <td className="px-4 py-2 text-right">{u.aktif_ilan}</td>
                  <td className="px-4 py-2 text-right">{u.tamamlanan_satis}</td>
                  <td className="px-4 py-2 text-right">{fiyat(u.hacim)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kart>
    </div>
  );
}
