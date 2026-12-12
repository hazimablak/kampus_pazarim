import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, CheckCircle2, MessageSquareQuote, PackageOpen, ShoppingBag, Star, UserX } from "lucide-react";
import { aktor as aktorAl } from "@/server/auth/istek";
import { profilGoruntule } from "@/server/servisler/hesap";
import { UygulamaHatasi } from "@/server/hatalar";
import { engelKaldirAksiyon, engelleAksiyon, kullaniciSikayetAksiyon } from "@/app/actions/pazar";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { IlanIzgarasi, IlanKarti } from "@/components/IlanKarti";
import { SikayetFormu } from "@/components/SikayetFormu";
import { Avatar, BosDurum, Kart, KampusRozeti, LinkButon, PuanGostergesi, Rozet, Uyari } from "@/components/ui";
import { goreliZaman, kisaAd, uyelikTarihi } from "@/lib/format";

export const dynamic = "force-dynamic";

async function getir(id: number) {
  try {
    return await profilGoruntule(await aktorAl(), id);
  } catch (e) {
    if (e instanceof UygulamaHatasi && e.kod === "BULUNAMADI") notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  try {
    const { profil } = await profilGoruntule(await aktorAl(), Number((await params).id));
    return { title: kisaAd(profil.ad_soyad) };
  } catch {
    return { title: "Kullanıcı bulunamadı" };
  }
}

export default async function Profil({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const a = await aktorAl();
  const { profil, yorumlar, ilanlar, kendisi, engel } = await getir(id);
  // Kendi profilinde tam adını görürsün; başkalarına soyadın yalnızca baş harfiyle görünür
  const ad = kendisi ? profil.ad_soyad : kisaAd(profil.ad_soyad);

  return (
    <div className="space-y-8">
      {!profil.aktif_mi && (
        <Uyari tur="hata" baslik="Bu hesap askıya alınmış.">
          Yalnızca yöneticiler görebilir.
        </Uyari>
      )}

      {profil.ornek && (
        <Uyari tur="bilgi" baslik="Bu bir örnek hesap">
          Bedesten yeni açıldı; bu hesap ve ilanları sitenin nasıl göründüğünü göstermek için eklendi. Gerçek bir kişiye
          ait değil, ilanlarına teklif verilemez.
        </Uyari>
      )}

      <Kart className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar ad={profil.ad_soyad} id={profil.id} boyut="buyuk" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">{ad}</h1>
              {profil.rol === "admin" && <Rozet renk="marka">Yönetici</Rozet>}
              {profil.ornek && <Rozet>Örnek hesap</Rozet>}
            </div>
            <p className="mt-1 text-stone-600">{profil.universite_adi}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!profil.ornek && (
                <KampusRozeti alanAdi={profil.eposta_alan_adi} dogrulandi={profil.ogrenci_dogrulandi} />
              )}
              <Rozet>
                <CalendarDays className="size-3.5" aria-hidden />
                {uyelikTarihi(profil.olusturma_tarihi)}
              </Rozet>
            </div>
          </div>
          {kendisi && (
            <LinkButon href="/hesabim/ayarlar" tur="ikincil">
              Hesap ayarları
            </LinkButon>
          )}
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-stone-100 pt-6 text-center">
          <div>
            <dt className="text-xs text-stone-500">Puan</dt>
            <dd className="mt-1 flex items-center justify-center gap-1 text-xl font-bold text-stone-900">
              <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden />
              {profil.degerlendirme_sayisi
                ? Number(profil.ortalama_puan).toLocaleString("tr-TR", {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })
                : "—"}
            </dd>
            <dd className="text-xs text-stone-500">{profil.degerlendirme_sayisi} değerlendirme</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Satış</dt>
            <dd className="mt-1 flex items-center justify-center gap-1 text-xl font-bold text-stone-900">
              <CheckCircle2 className="size-5 text-emerald-600" aria-hidden />
              {profil.tamamlanan_satis}
            </dd>
            <dd className="text-xs text-stone-500">teslim edildi</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Alış</dt>
            <dd className="mt-1 flex items-center justify-center gap-1 text-xl font-bold text-stone-900">
              <ShoppingBag className="size-5 text-sky-600" aria-hidden />
              {profil.tamamlanan_alis}
            </dd>
            <dd className="text-xs text-stone-500">teslim alındı</dd>
          </div>
        </dl>
      </Kart>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="ilanlar-baslik">
          <h2 id="ilanlar-baslik" className="mb-4 text-lg font-semibold text-stone-900">
            Satıştaki ilanları
          </h2>
          {engel.benEngelledim || engel.beniEngelledi ? (
            <BosDurum
              ikon={<UserX className="size-6" aria-hidden />}
              baslik="İlanlar gizli"
              aciklama={engel.benEngelledim ? "Bu kullanıcıyı engelledin." : "Bu kullanıcının ilanlarını göremezsin."}
            />
          ) : ilanlar.length ? (
            <IlanIzgarasi>
              {ilanlar.map((i) => (
                <IlanKarti key={i.id} ilan={i} girisli={!!a} />
              ))}
            </IlanIzgarasi>
          ) : (
            <BosDurum ikon={<PackageOpen className="size-6" aria-hidden />} baslik="Şu an satışta ilanı yok" />
          )}
        </section>

        <aside className="space-y-6">
          <section aria-labelledby="yorumlar-baslik">
            <h2 id="yorumlar-baslik" className="mb-4 text-lg font-semibold text-stone-900">
              Hakkındaki yorumlar
            </h2>
            {yorumlar.length ? (
              <ul className="space-y-3">
                {yorumlar.map((y) => (
                  <li key={y.id}>
                    <Kart className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex" aria-label={`5 üzerinden ${y.puan}`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`size-4 ${n <= y.puan ? "fill-amber-400 text-amber-400" : "text-stone-300"}`}
                              aria-hidden
                            />
                          ))}
                        </span>
                        <span className="text-xs text-stone-500">{goreliZaman(y.olusturma_tarihi)}</span>
                      </div>
                      {y.yorum && <p className="mt-2 text-sm text-stone-800">{y.yorum}</p>}
                      <p className="mt-2 text-xs text-stone-500">
                        {kisaAd(y.degerlendiren_ad)} · {y.rol === "satici" ? "bu kişiden aldı" : "bu kişiye sattı"}:{" "}
                        {y.ilan_baslik}
                      </p>
                    </Kart>
                  </li>
                ))}
              </ul>
            ) : (
              <BosDurum
                ikon={<MessageSquareQuote className="size-6" aria-hidden />}
                baslik="Henüz yorum yok"
                aciklama="Teslim edilen her alım-satımdan sonra iki taraf birbirini değerlendirir."
              />
            )}
            <div className="mt-2">
              <PuanGostergesi ortalama={profil.ortalama_puan} sayi={profil.degerlendirme_sayisi} kucuk />
            </div>
          </section>

          {a && !kendisi && (
            <section className="space-y-3 border-t border-stone-200 pt-6">
              {engel.benEngelledim ? (
                <AksiyonButonu aksiyon={engelKaldirAksiyon.bind(null, profil.id)}>Engeli kaldır</AksiyonButonu>
              ) : (
                <AksiyonButonu
                  aksiyon={engelleAksiyon.bind(null, profil.id)}
                  tur="tehlike"
                  onay="Engellediğin kişinin ilanlarını görmezsin; birbirinize teklif veremezsiniz. İstediğin zaman kaldırabilirsin."
                  onayEtiketi="Evet, engelle"
                >
                  <UserX className="size-4" aria-hidden /> Kullanıcıyı engelle
                </AksiyonButonu>
              )}
              <SikayetFormu aksiyon={kullaniciSikayetAksiyon.bind(null, profil.id)} hedef="kullanici" />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
