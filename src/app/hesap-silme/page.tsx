import Link from "next/link";
import { aktifKullanici } from "@/server/auth/istek";
import { Iletisim, MetinSayfasi } from "@/components/MetinSayfasi";
import { LinkButon, Uyari } from "@/components/ui";

export const metadata = {
  title: "Hesap silme",
  description: "Bedesten hesabını ve verilerini nasıl silebileceğin.",
};

/** Google Play'in istediği web üzerinden hesap silme sayfası: uygulamayı kurmadan da yol gösterir */
export default async function HesapSilme({ searchParams }: { searchParams: Promise<{ tamam?: string }> }) {
  const tamam = (await searchParams).tamam;
  const k = await aktifKullanici();
  return (
    <MetinSayfasi baslik="Bedesten hesabını silme">
      {tamam && (
        <Uyari tur="basari" baslik="Hesabın silindi.">
          Bedesten&apos;i kullandığın için teşekkürler. Aynı e-posta adresiyle istediğin zaman yeniden kayıt
          olabilirsin.
        </Uyari>
      )}
      <p>Hesabını istediğin zaman, kimseye sormadan kendin silebilirsin:</p>
      <ul>
        <li>Giriş yap.</li>
        <li>
          <strong>Hesabım → Ayarlar → Hesabı sil</strong> bölümüne git.
        </li>
        <li>Şifreni gir, onay kutusunu işaretle ve “Hesabımı kalıcı olarak sil” düğmesine bas.</li>
      </ul>
      {!tamam && (
        <div className="py-2">
          <LinkButon href={k ? "/hesabim/ayarlar#hesap-sil" : "/giris?sonra=/hesabim/ayarlar%23hesap-sil"}>
            {k ? "Hesap silme bölümüne git" : "Giriş yap ve hesabımı sil"}
          </LinkButon>
        </div>
      )}
      <h2>Neler silinir?</h2>
      <ul>
        <li>Adın, giriş ve okul e-posta adreslerin ve şifren (geri getirilemez biçimde).</li>
        <li>Tüm oturumların, favorilerin, bildirimlerin ve engelleme listen.</li>
        <li>Alım-satım geçmişi olmayan ilanların ve fotoğrafları.</li>
        <li>Bekleyen tekliflerin geri çekilir; ilanlarına gelen bekleyen teklifler reddedilir.</li>
      </ul>
      <h2>Neler kalır?</h2>
      <p>
        Tamamlanmış ya da iptal edilmiş alım-satımlar ve bu alım-satımlarla ilgili yorumlar, karşı tarafın geçmişi
        olduğu için <strong>adın olmadan, “Silinmiş Kullanıcı” olarak</strong> kalır. Bu kayıtlar seni tanımlayan bilgi
        içermez.
      </p>
      <h2>Ayarlanmış bir buluşman varsa</h2>
      <p>
        Önce{" "}
        <Link href="/hesabim/alim-satim" className="font-medium text-marka-700 underline">
          Alım-satımlarım
        </Link>{" "}
        sayfasından buluşmayı “Teslim edildi” ya da “İptal” olarak işaretlemelisin; karşı taraf ortada kalmasın.
      </p>
      <h2>Giriş yapamıyorsan</h2>
      <p>
        Hesabına erişemiyorsan ve silinmesini istiyorsan hesaba kayıtlı e-posta adresinden bize yaz: <Iletisim />.
      </p>
    </MetinSayfasi>
  );
}
