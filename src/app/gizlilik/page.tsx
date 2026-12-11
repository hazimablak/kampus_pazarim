import Link from "next/link";
import { Iletisim, MetinSayfasi } from "@/components/MetinSayfasi";

export const metadata = { title: "Gizlilik politikası" };

export default function Gizlilik() {
  return (
    <MetinSayfasi baslik="Gizlilik politikası" guncelleme="11 Aralık 2026">
      <p>
        Bu sayfa, Bedesten&apos;in (Marifet Labs) hangi verileri neden topladığını, nerede sakladığını ve nasıl
        silebileceğini anlatır. Verilerini satmayız, reklam için kullanmayız ve reklam ağlarıyla paylaşmayız.
      </p>
      <h2>Topladığımız veriler</h2>
      <ul>
        <li>
          <strong>Hesap:</strong> ad soyad, üniversite ve giriş e-posta adresin (Gmail gibi kişisel bir adres olabilir).
          Öğrenci rozeti almak istersen okul e-posta adresin de saklanır; yalnızca öğrenciliğini doğrulamak ve istersen
          onunla giriş yapabilmen içindir. Şifren yalnızca geri döndürülemez biçimde (bcrypt) saklanır; biz de
          göremeyiz.
        </li>
        <li>
          <strong>İçerik:</strong> ilanların, ilan fotoğrafların, tekliflerin ve teklif notların, değerlendirmelerin,
          şikâyetlerin. Fotoğraflar yüklenmeden önce telefonunda küçültülür; bu sırada konum (GPS) bilgisi silinir.
        </li>
        <li>
          <strong>Doğrulama kodları:</strong> e-posta doğrulaması ve şifre sıfırlama için gönderdiğimiz kodların
          yalnızca geri döndürülemez özeti saklanır; kod 15 dakika sonra geçersiz olur.
        </li>
        <li>
          <strong>Oturum ve güvenlik:</strong> giriş yaptığın cihazların tarayıcı bilgisi (“Açık oturumlar” listesi
          için) ve kaba kuvvet saldırılarına karşı IP adresine bağlı kısa süreli deneme sayaçları.
        </li>
        <li>
          <strong>İstatistik:</strong> bir ilanın kaç kişi tarafından görüntülendiği. Giriş yapmamış ziyaretçiler için
          tarayıcıya rastgele bir kimlik çerezi (“ziyaretci”) yazılır; kişiyi tanımlamaz, yalnızca aynı kişinin tekrar
          bakışını saymamak içindir.
        </li>
      </ul>
      <h2>Kimler ne görür?</h2>
      <ul>
        <li>
          Diğer kullanıcılar adını “Ayşe Y.” biçiminde, üniversiteni, üyelik tarihini, puanını ve yorumlarını görür.{" "}
          <strong>E-posta adreslerin (giriş ve okul adresi) hiçbir kullanıcıya gösterilmez.</strong> Okul adresini
          doğruladıysan başkaları yalnızca “Doğrulanmış öğrenci” rozetini görür.
        </li>
        <li>
          Bir teklifin kabul edildiğinde, buluşma için yalnızca o alım-satımın karşı tarafı adını görür ve buluşma
          bilgisi ikinize gösterilir.
        </li>
        <li>Yöneticiler, şikâyetleri incelemek ve kuralları uygulamak için hesap bilgilerini görebilir.</li>
      </ul>
      <h2>Çerezler</h2>
      <p>
        Yalnızca zorunlu iki çerez kullanırız: oturum çerezi (giriş yapmış kalman için) ve ziyaretçi çerezi
        (görüntülenme sayımı için). Reklam ya da üçüncü taraf takip çerezi yoktur.
      </p>
      <h2>Nerede saklanıyor?</h2>
      <p>
        Uygulama Vercel üzerinde, veritabanı Neon (PostgreSQL) üzerinde, fotoğraflar Vercel Blob üzerinde, Avrupa
        Birliği&apos;nde (Frankfurt) çalışır. Doğrulama ve şifre sıfırlama e-postaları Resend aracılığıyla gönderilir.
        Tüm bağlantılar HTTPS ile şifrelidir.
      </p>
      <h2>Ne kadar süre saklanıyor?</h2>
      <ul>
        <li>Hesabın açık olduğu sürece hesap ve içerik verileri.</li>
        <li>Oturumlar 30 gün kullanılmazsa geçersiz olur; çıkış yapınca hemen silinir.</li>
        <li>Deneme sayaçları en fazla bir gün içinde geçersizleşir.</li>
      </ul>
      <h2>Haklarını kullanmak ve hesabı silmek</h2>
      <p>
        Hesabını istediğin zaman <strong>Hesabım → Ayarlar → Hesabı sil</strong> yoluyla kendin silebilirsin. Silince
        adın, e-posta adreslerin ve şifren kalıcı olarak silinir; geçmişi olmayan ilanların ve fotoğrafları silinir.
        Tamamlanmış alım-satımlar ve yorumlar, karşı tarafın geçmişi olduğu için “Silinmiş Kullanıcı” adıyla kalır.
        Ayrıntılar:{" "}
        <Link href="/hesap-silme" className="font-medium text-marka-700 underline">
          Hesap silme
        </Link>
        .
      </p>
      <p>
        Kişisel verilerinle ilgili her türlü soru ve talep için: <Iletisim />.
      </p>
    </MetinSayfasi>
  );
}
