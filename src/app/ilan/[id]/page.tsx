import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { after } from "next/server";
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Eye,
  Heart,
  MapPin,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  Tag,
  UserX,
} from "lucide-react";
import { aktifKullanici, aktor as aktorAl } from "@/server/auth/istek";
import { goruntulenmeKaydet, ilanGoruntule, type IlanSayfasi } from "@/server/servisler/ilan";
import { ilanSurecBilgisi } from "@/server/servisler/teklif";
import { islemYapabilir } from "@/server/servisler/dogrulama";
import { UygulamaHatasi } from "@/server/hatalar";
import type { Aktor } from "@/server/auth/yetki";
import {
  degerlendirAksiyon,
  ilanEngelleAksiyon,
  ilanKaldirAksiyon,
  ilanSikayetAksiyon,
  ilanSilAksiyon,
  ilanYayinlaAksiyon,
  islemIptalAksiyon,
  islemTamamlaAksiyon,
  teklifGeriCekAksiyon,
  teklifKabulAksiyon,
  teklifReddetAksiyon,
  teklifVerAksiyon,
} from "@/app/actions/pazar";
import { AksiyonFormu, Alan, GonderButonu } from "@/components/AksiyonFormu";
import { girdiSinifi, metinAlaniSinifi } from "@/components/stiller";
import { AksiyonButonu } from "@/components/AksiyonButonu";
import { FavoriButonu } from "@/components/FavoriButonu";
import { Galeri } from "@/components/Galeri";
import { SikayetFormu } from "@/components/SikayetFormu";
import { DegerlendirmeFormu, KabulFormu } from "@/components/Surec";
import { Avatar, Kart, KampusRozeti, LinkButon, PuanGostergesi, Rozet, Uyari, butonSinifi } from "@/components/ui";
import {
  fiyat,
  goreliZaman,
  ILAN_DURUMLARI,
  kisaAd,
  tarih,
  tarihSaat,
  TEKLIF_DURUMLARI,
  URUN_DURUMLARI,
  uyelikTarihi,
} from "@/lib/format";

export const dynamic = "force-dynamic";

async function sayfayiGetir(id: number, a: Aktor): Promise<IlanSayfasi> {
  try {
    return await ilanGoruntule(a, id);
  } catch (e) {
    if (e instanceof UygulamaHatasi && e.kod === "BULUNAMADI") notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  try {
    const { ilan } = await ilanGoruntule(await aktorAl(), Number((await params).id));
    return { title: `${ilan.baslik} · ${fiyat(ilan.fiyat)}`, description: ilan.aciklama.slice(0, 160) };
  } catch {
    return { title: "İlan bulunamadı" };
  }
}

export default async function IlanSayfasiBileseni({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ yeni?: string; kabul?: string }>;
}) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const [a, k] = await Promise.all([aktorAl(), aktifKullanici()]);
  const sayfa = await sayfayiGetir(id, a);
  const { ilan, sahibiMi, adminMi, favorideMi, engel } = sayfa;
  const surec = await ilanSurecBilgisi(a, ilan);

  // Görüntülenme yanıt gönderildikten sonra yazılır: sayfa bunu beklemez
  const ziyaretci = (await cookies()).get("ziyaretci")?.value ?? null;
  after(() => goruntulenmeKaydet(a, ilan.id, ilan.satici_id, ziyaretci).catch(() => undefined));

  const baskaKampus = a && !sahibiMi && a.universiteId !== ilan.universite_id;

  return (
    <div>
      <nav aria-label="Konum" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-stone-500">
        <Link href="/" className="hover:text-stone-900">
          İlanlar
        </Link>
        {ilan.ust_kategori_id && (
          <>
            <span aria-hidden>/</span>
            <Link href={`/?uni=tum&kategori=${ilan.ust_kategori_id}`} className="hover:text-stone-900">
              {ilan.ust_kategori_adi}
            </Link>
          </>
        )}
        <span aria-hidden>/</span>
        <Link href={`/?uni=tum&kategori=${ilan.kategori_id}`} className="hover:text-stone-900">
          {ilan.kategori_adi}
        </Link>
      </nav>

      {sp.yeni && sahibiMi && (
        <Uyari tur="basari" baslik="İlanın yayında!" className="mb-6">
          Teklif geldiğinde bildirim alacaksın. İlanı paylaşmak için bu sayfanın adresini kopyalayabilirsin.
        </Uyari>
      )}
      {sp.kabul && sahibiMi && (
        <Uyari tur="basari" baslik="Teklifi kabul ettin, buluşma ayarlandı." className="mb-6">
          Alıcıya bildirim gitti. Buluşmadan sonra “Teslim edildi” olarak işaretlemeyi unutma.
        </Uyari>
      )}
      {ilan.ornek && (
        <Uyari tur="bilgi" baslik="Bu bir örnek ilan" className="mb-6">
          Bedesten yeni açıldı; bu ilan sitenin nasıl göründüğünü göstermek için eklendi. Satıcısı gerçek bir kişi
          değil, ürün satılık değil ve teklif verilemez.{" "}
          <Link href="/ilan/yeni" className="font-medium underline">
            Kendi ilanını ver
          </Link>
          , ilk gerçek ilanlardan biri ol.
        </Uyari>
      )}
      {ilan.durum === "engellendi" && (
        <Uyari tur="hata" baslik="Bu ilan yönetici tarafından kaldırıldı." className="mb-6">
          Kullanım koşullarına aykırı bulunduğu için yayından kaldırıldı ve tekrar yayınlanamaz.
        </Uyari>
      )}
      {ilan.durum === "kaldirildi" && (sahibiMi || adminMi) && (
        <Uyari tur="uyari" baslik="Bu ilan yayında değil." className="mb-6">
          Yalnızca sen{adminMi && !sahibiMi ? " (yönetici)" : ""} görebilirsin.
        </Uyari>
      )}

      {/* Telefonda sıra: fotoğraflar → fiyat ve teklif → açıklama. Masaüstünde fiyat kutusu sağda sabit. */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Galeri gorseller={ilan.gorseller} baslik={ilan.baslik} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <Kart className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl leading-snug font-bold text-stone-900">{ilan.baslik}</h1>
              {!sahibiMi && ilan.durum === "aktif" && !ilan.ornek && (
                <FavoriButonu ilanId={ilan.id} favoride={favorideMi} girisli={!!a} />
              )}
            </div>
            <p className="rakam mt-2 text-3xl font-bold tracking-tight text-stone-900">{fiyat(ilan.fiyat)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ilan.ornek ? (
                <Rozet>Örnek ilan</Rozet>
              ) : (
                <Rozet renk={ilan.durum === "aktif" ? "yesil" : ilan.durum === "rezerve" ? "amber" : "gri"}>
                  {ILAN_DURUMLARI[ilan.durum]}
                </Rozet>
              )}
              <Rozet>{URUN_DURUMLARI[ilan.urun_durumu]}</Rozet>
              <Rozet>
                <MapPin className="size-3" aria-hidden />
                {ilan.universite_adi.replace(/ Üniversitesi$/, "")}
              </Rozet>
            </div>
            {baskaKampus && (
              <p className="mt-3 text-sm text-amber-800">
                Bu ilan {ilan.universite_adi} kampüsünde; teslim orada yapılır.
              </p>
            )}

            <div id="surec" className="mt-5 scroll-mt-24 border-t border-stone-100 pt-5">
              {ilan.ornek ? (
                <p className="text-sm text-stone-600">
                  Örnek ilana teklif verilemez. Benzer bir ürün arıyorsan ana sayfadaki gerçek ilanlara bak.
                </p>
              ) : (
                <SurecKutusu sayfa={sayfa} surec={surec} girisli={!!a} dogrulanmis={!!k && islemYapabilir(k)} />
              )}
            </div>
          </Kart>

          <SaticiKarti ilan={ilan} />

          {adminMi && !sahibiMi && (ilan.durum === "aktif" || ilan.durum === "kaldirildi") && (
            <Kart className="border-red-200 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-800">
                <ShieldAlert className="size-4" aria-hidden /> Yönetici
              </p>
              <AksiyonButonu
                aksiyon={ilanEngelleAksiyon.bind(null, ilan.id)}
                tur="tehlike"
                onay="İlan engellenecek, bekleyen teklifler reddedilecek. Satıcı ilanı tekrar yayınlayamaz."
                onayEtiketi="Evet, engelle"
              >
                İlanı engelle
              </AksiyonButonu>
            </Kart>
          )}

          {a && !sahibiMi && !ilan.ornek && (
            <div className="px-1">
              <SikayetFormu aksiyon={ilanSikayetAksiyon.bind(null, ilan.id)} hedef="ilan" />
            </div>
          )}
          {engel.benEngelledim && (
            <p className="px-1 text-sm text-stone-600">
              Bu satıcıyı engelledin.{" "}
              <Link href="/hesabim/ayarlar#engellenenler" className="text-marka-700 hover:underline">
                Engeli kaldır
              </Link>
            </p>
          )}
        </aside>

        <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
          <section aria-labelledby="aciklama-baslik">
            <h2 id="aciklama-baslik" className="mb-3 text-lg font-semibold text-stone-900">
              Açıklama
            </h2>
            {ilan.aciklama ? (
              // React metni kaçışlar: açıklamaya yazılan HTML/JS çalışmaz, düz metin görünür (XSS koruması)
              <p className="leading-relaxed whitespace-pre-line text-stone-700">{ilan.aciklama}</p>
            ) : (
              <p className="text-stone-500">Satıcı açıklama yazmamış.</p>
            )}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl border border-stone-200 bg-white p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-stone-500">Durumu</dt>
                <dd className="font-medium text-stone-900">{URUN_DURUMLARI[ilan.urun_durumu]}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Kategori</dt>
                <dd className="font-medium text-stone-900">{ilan.kategori_adi}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Kampüs</dt>
                <dd className="font-medium text-stone-900">{ilan.universite_adi}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Yayın tarihi</dt>
                <dd className="font-medium text-stone-900">{tarih(ilan.olusturma_tarihi)}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Görüntülenme</dt>
                <dd className="rakam flex items-center gap-1 font-medium text-stone-900">
                  <Eye className="size-4 text-stone-400" aria-hidden /> {ilan.goruntulenme_sayisi}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500">Favori</dt>
                <dd className="rakam flex items-center gap-1 font-medium text-stone-900">
                  <Heart className="size-4 text-stone-400" aria-hidden /> {ilan.favori_sayisi}
                </dd>
              </div>
            </dl>
          </section>

          <GuvenlikIpuclari />
        </div>
      </div>
    </div>
  );
}

type Surec = Awaited<ReturnType<typeof ilanSurecBilgisi>>;

/** İlanın durumu ve bakan kişinin rolüne göre: teklif ver / gelen teklifler / buluşma / değerlendirme */
function SurecKutusu({
  sayfa,
  surec,
  girisli,
  dogrulanmis,
}: {
  sayfa: IlanSayfasi;
  surec: Surec;
  girisli: boolean;
  /** Bakan kişinin e-postası doğrulanmış mı (teklif verebilmek için şart) */
  dogrulanmis: boolean;
}) {
  const { ilan, sahibiMi, engel } = sayfa;
  const { islem } = surec;

  // Alım-satımın tarafıysan buluşma ya da değerlendirme her şeyden önce gelir
  if (islem && islem.islem_durum === "bekliyor") return <BulusmaKarti islem={islem} benSaticiyim={sahibiMi} />;
  if (islem && islem.islem_durum === "tamamlandi" && ilan.durum === "satildi") {
    const karsi = sahibiMi ? islem.alici_ad : islem.satici_ad;
    return islem.degerlendirdim ? (
      <p className="flex items-center gap-2 text-sm text-emerald-800">
        <CheckCircle2 className="size-5" aria-hidden /> Teslim edildi. Değerlendirmen için teşekkürler!
      </p>
    ) : (
      <div>
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="size-5" aria-hidden /> Teslim edildi.
        </p>
        <DegerlendirmeFormu
          aksiyon={degerlendirAksiyon.bind(null, islem.islem_id, ilan.id)}
          kimi={kisaAd(karsi) || "Karşı taraf"}
        />
      </div>
    );
  }

  if (sahibiMi) return <SahipKontrolleri sayfa={sayfa} surec={surec} />;

  if (ilan.durum === "rezerve") {
    return (
      <Uyari tur="uyari">Bu ilan için bir alıcıyla buluşma ayarlandı. Buluşma iptal olursa tekrar satışa çıkar.</Uyari>
    );
  }
  if (ilan.durum === "satildi") return <Uyari>Bu ürün satıldı.</Uyari>;
  if (ilan.durum !== "aktif") return null;

  if (!girisli) {
    return (
      <div className="space-y-3">
        <LinkButon href={`/giris?sonra=/ilan/${ilan.id}`} boyut="buyuk" className="w-full">
          Teklif vermek için giriş yap
        </LinkButon>
        <p className="text-center text-sm text-stone-600">
          Hesabın yok mu?{" "}
          <Link href="/kayit" className="font-medium text-marka-700 hover:underline">
            Üniversite e-postanla kayıt ol
          </Link>
        </p>
      </div>
    );
  }
  if (engel.benEngelledim || engel.beniEngelledi) {
    return (
      <p className="flex items-center gap-2 text-sm text-stone-600">
        <UserX className="size-5" aria-hidden /> Bu satıcıyla aranızda engel olduğu için teklif veremezsin.
      </p>
    );
  }

  if (!dogrulanmis) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-stone-700">
          Teklif vermeden önce e-posta adresini bir kez doğrulaman gerekiyor. Bir dakika sürer.
        </p>
        <LinkButon href={`/dogrula?sonra=/ilan/${ilan.id}`} boyut="buyuk" className="w-full">
          <BadgeCheck className="size-4" aria-hidden /> E-postamı doğrula
        </LinkButon>
      </div>
    );
  }

  const son = surec.sonTeklifim;
  if (son?.durum === "beklemede") {
    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-marka-50 p-4">
          <p className="text-sm text-marka-900">Teklifin satıcının yanıtını bekliyor</p>
          <p className="rakam mt-1 text-2xl font-bold text-marka-900">{fiyat(son.tutar)}</p>
          <p className="mt-1 text-xs text-marka-800">{goreliZaman(son.olusturma_tarihi)} gönderildi</p>
        </div>
        <AksiyonButonu
          aksiyon={teklifGeriCekAksiyon.bind(null, son.id, ilan.id)}
          onay="Teklifini geri çekmek istediğine emin misin?"
          onayEtiketi="Evet, geri çek"
        >
          Teklifi geri çek
        </AksiyonButonu>
      </div>
    );
  }

  return (
    <div>
      {son && (son.durum === "reddedildi" || son.durum === "iptal") && (
        <p className="mb-3 text-sm text-stone-600">
          Önceki {fiyat(son.tutar)} teklifin {TEKLIF_DURUMLARI[son.durum].toLocaleLowerCase("tr-TR")}. Yeni bir teklif
          verebilirsin.
        </p>
      )}
      <AksiyonFormu action={teklifVerAksiyon.bind(null, ilan.id)} className="space-y-3">
        <Alan ad="tutar" etiket="Teklifin (₺)">
          <div className="relative">
            <input
              id="tutar"
              name="tutar"
              inputMode="decimal"
              required
              defaultValue={Number(ilan.fiyat) > 0 ? Number(ilan.fiyat).toLocaleString("tr-TR") : ""}
              className={`${girdiSinifi} rakam pr-10 text-lg font-semibold`}
            />
            <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-stone-500">₺</span>
          </div>
        </Alan>
        <Alan ad="mesaj" etiket="Satıcıya not (isteğe bağlı)">
          <textarea
            id="mesaj"
            name="mesaj"
            maxLength={500}
            rows={2}
            placeholder="Ne zaman alabileceğini yaz; telefon numarası paylaşma."
            className={metinAlaniSinifi.replace("min-h-28", "min-h-20")}
          />
        </Alan>
        <GonderButonu boyut="buyuk" className="w-full">
          <Tag className="size-4" aria-hidden /> Teklif ver
        </GonderButonu>
        <p className="text-xs text-stone-500">
          Satıcı kabul ederse kampüste buluşur, ürünü görüp elden ödersin. Uygulama içinde para alınmaz.
        </p>
      </AksiyonFormu>
    </div>
  );
}

function BulusmaKarti({ islem, benSaticiyim }: { islem: NonNullable<Surec["islem"]>; benSaticiyim: boolean }) {
  const karsi = benSaticiyim ? islem.alici_ad : islem.satici_ad;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <CalendarClock className="size-4" aria-hidden /> Buluşma ayarlandı
        </p>
        <dl className="mt-3 space-y-2 text-sm">
          <div>
            <dt className="text-amber-800">Ne zaman</dt>
            <dd className="font-semibold text-stone-900">{tarihSaat(islem.bulusma_zamani)}</dd>
          </div>
          <div>
            <dt className="text-amber-800">Nerede</dt>
            <dd className="font-semibold text-stone-900">
              {islem.bulusma_noktasi ?? "Nokta silindi; karşı tarafla netleştirin"}
            </dd>
            {islem.bulusma_aciklama && <dd className="text-stone-600">{islem.bulusma_aciklama}</dd>}
          </div>
          <div>
            <dt className="text-amber-800">{benSaticiyim ? "Alıcı" : "Satıcı"}</dt>
            <dd className="font-semibold text-stone-900">{karsi}</dd>
          </div>
          <div>
            <dt className="text-amber-800">Anlaşılan fiyat</dt>
            <dd className="rakam font-semibold text-stone-900">{fiyat(islem.satis_fiyati)}</dd>
          </div>
        </dl>
      </div>
      <AksiyonButonu
        aksiyon={islemTamamlaAksiyon.bind(null, islem.islem_id, islem.ilan_id)}
        tur="ana"
        onay={
          benSaticiyim
            ? "Ürünü teslim edip ödemeyi aldın mı?"
            : "Ürünü teslim alıp kontrol ettin mi? Bu işlem geri alınamaz."
        }
        onayEtiketi="Evet, teslim edildi"
      >
        <CheckCircle2 className="size-4" aria-hidden /> Teslim edildi
      </AksiyonButonu>
      <AksiyonButonu
        aksiyon={islemIptalAksiyon.bind(null, islem.islem_id, islem.ilan_id)}
        tur="tehlike"
        onay="Buluşmayı iptal edersen ilan tekrar satışa çıkar ve karşı tarafa bildirilir."
        onayEtiketi="Evet, iptal et"
      >
        Buluşmayı iptal et
      </AksiyonButonu>
    </div>
  );
}

function SahipKontrolleri({ sayfa, surec }: { sayfa: IlanSayfasi; surec: Surec }) {
  const { ilan } = sayfa;
  const bekleyenler = surec.gelenler.filter((t) => t.durum === "beklemede");
  const gecmis = surec.gelenler.filter((t) => t.durum !== "beklemede");

  return (
    <div className="space-y-5">
      {ilan.durum === "aktif" && (
        <section aria-labelledby="teklifler-baslik">
          <h2 id="teklifler-baslik" className="mb-3 text-sm font-semibold text-stone-900">
            Gelen teklifler {bekleyenler.length > 0 && <span className="text-marka-700">({bekleyenler.length})</span>}
          </h2>
          {bekleyenler.length === 0 ? (
            <p className="text-sm text-stone-600">Henüz yanıt bekleyen teklif yok.</p>
          ) : (
            <ul className="space-y-3">
              {bekleyenler.map((t) => (
                <li key={t.id} className="rounded-xl border border-stone-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/kullanici/${t.alici_id}`}
                        className="text-sm font-medium text-stone-900 hover:underline"
                      >
                        {kisaAd(t.alici_ad)}
                      </Link>
                      <div>
                        <PuanGostergesi ortalama={t.alici_puan} sayi={t.alici_degerlendirme} kucuk />
                      </div>
                    </div>
                    <p className="rakam text-lg font-bold text-stone-900">{fiyat(t.tutar)}</p>
                  </div>
                  {t.mesaj && (
                    <p className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-sm whitespace-pre-line text-stone-700">
                      {t.mesaj}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-stone-500">{goreliZaman(t.olusturma_tarihi)}</p>
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    <KabulFormu
                      aksiyon={teklifKabulAksiyon.bind(null, t.id, ilan.id)}
                      noktalar={surec.noktalar}
                      aliciAd={kisaAd(t.alici_ad)}
                      tutar={fiyat(t.tutar)}
                    />
                    <AksiyonButonu
                      aksiyon={teklifReddetAksiyon.bind(null, t.id, ilan.id)}
                      boyut="kucuk"
                      onay="Bu teklifi reddetmek istediğine emin misin?"
                      onayEtiketi="Evet, reddet"
                    >
                      Reddet
                    </AksiyonButonu>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {gecmis.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-stone-600">Sonuçlanmış teklifler ({gecmis.length})</summary>
              <ul className="mt-2 divide-y divide-stone-100">
                {gecmis.map((t) => (
                  <li key={t.id} className="flex justify-between gap-2 py-2 text-stone-600">
                    <span>
                      {kisaAd(t.alici_ad)} · {TEKLIF_DURUMLARI[t.durum]}
                    </span>
                    <span className="rakam">{fiyat(t.tutar)}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      <div className="grid gap-2 border-t border-stone-100 pt-4">
        {ilan.durum === "aktif" && (
          <>
            <Link href={`/ilan/${ilan.id}/duzenle`} className={butonSinifi("ikincil", "orta", "w-full")}>
              <Pencil className="size-4" aria-hidden /> Düzenle
            </Link>
            <AksiyonButonu
              aksiyon={ilanKaldirAksiyon.bind(null, ilan.id)}
              onay={
                bekleyenler.length
                  ? `İlan yayından kalkacak ve bekleyen ${bekleyenler.length} teklif reddedilecek.`
                  : "İlan yayından kalkacak; istediğin zaman tekrar yayınlayabilirsin."
              }
              onayEtiketi="Evet, kaldır"
            >
              Yayından kaldır
            </AksiyonButonu>
          </>
        )}
        {ilan.durum === "kaldirildi" && (
          <AksiyonButonu aksiyon={ilanYayinlaAksiyon.bind(null, ilan.id)} tur="ana">
            Tekrar yayınla
          </AksiyonButonu>
        )}
        {ilan.durum !== "rezerve" && ilan.durum !== "satildi" && (
          <AksiyonButonu
            aksiyon={ilanSilAksiyon.bind(null, ilan.id)}
            tur="tehlike"
            onay="İlan ve fotoğrafları kalıcı olarak silinecek. Bu işlem geri alınamaz."
            onayEtiketi="Evet, kalıcı olarak sil"
          >
            İlanı sil
          </AksiyonButonu>
        )}
        {ilan.durum === "satildi" && <Uyari tur="basari">Bu ürünü sattın. Tebrikler!</Uyari>}
      </div>
    </div>
  );
}

function SaticiKarti({ ilan }: { ilan: IlanSayfasi["ilan"] }) {
  return (
    <Kart className="p-5">
      <p className="mb-3 text-xs font-semibold tracking-wide text-stone-500 uppercase">Satıcı</p>
      <Link href={`/kullanici/${ilan.satici_id}`} className="group flex items-center gap-3">
        <Avatar ad={ilan.satici_ad} id={ilan.satici_id} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-stone-900 group-hover:underline">{kisaAd(ilan.satici_ad)}</p>
          <PuanGostergesi ortalama={ilan.ortalama_puan} sayi={ilan.degerlendirme_sayisi} kucuk />
        </div>
      </Link>
      <div className="mt-3 flex flex-wrap gap-2">
        {ilan.ornek ? (
          <Rozet renk="gri">Örnek hesap</Rozet>
        ) : (
          <KampusRozeti alanAdi={ilan.eposta_alan_adi} dogrulandi={ilan.satici_ogrenci_dogrulandi} />
        )}
        {ilan.tamamlanan_satis > 0 && (
          <Rozet renk="yesil">
            <CheckCircle2 className="size-3.5" aria-hidden />
            {ilan.tamamlanan_satis} başarılı satış
          </Rozet>
        )}
      </div>
      <p className="mt-3 text-xs text-stone-500">{uyelikTarihi(ilan.satici_uyelik)}</p>
    </Kart>
  );
}

function GuvenlikIpuclari() {
  const ipuclari = [
    "Kampüste, kalabalık ve aydınlık bir noktada gündüz buluş.",
    "Ürünü görmeden, denemeden ödeme yapma; IBAN'a ön ödeme isteyenlere dikkat.",
    "Telefon numaranı ve adresini ilk mesajda paylaşma.",
    "Bir şeyler ters giderse ilanı ya da kullanıcıyı şikâyet et.",
  ];
  return (
    <section aria-labelledby="guvenlik-baslik" className="rounded-2xl border border-marka-200 bg-marka-50/60 p-5">
      <h2 id="guvenlik-baslik" className="flex items-center gap-2 font-semibold text-marka-900">
        <ShieldCheck className="size-5" aria-hidden /> Güvenli alışveriş için
      </h2>
      <ul className="mt-3 space-y-2 text-sm text-marka-950">
        {ipuclari.map((m) => (
          <li key={m} className="flex gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-marka-600" />
            {m}
          </li>
        ))}
      </ul>
      <Link href="/guvenli-alisveris" className="mt-3 inline-block text-sm font-medium text-marka-800 hover:underline">
        Daha fazla bilgi
      </Link>
    </section>
  );
}
