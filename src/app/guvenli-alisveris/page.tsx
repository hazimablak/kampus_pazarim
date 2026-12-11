import Link from "next/link";
import { MetinSayfasi } from "@/components/MetinSayfasi";

export const metadata = { title: "Güvenli alışveriş ve nasıl çalışır?" };

export default function GuvenliAlisveris() {
  return (
    <MetinSayfasi baslik="Nasıl çalışır, nasıl güvende kalırsın?">
      <p>
        Bedesten, aynı üniversitedeki öğrencilerin ikinci el eşyalarını birbirine satması için yapıldı. Kargo yoktur;
        para uygulama üzerinden geçmez. Alıcı ve satıcı kampüste buluşur, ürün görülür, ödeme elden yapılır.
      </p>
      <h2>Adım adım</h2>
      <ul>
        <li>
          <strong>Kayıt:</strong> her gün kullandığın e-postayla kayıt olur, gelen kodu girersin. Okul e-postanı da (ör.
          @ogr.siirt.edu.tr) doğrularsan ilanlarında “Doğrulanmış öğrenci” rozeti görünür.
        </li>
        <li>
          <strong>Teklif:</strong> beğendiğin ilana fiyat teklifi verirsin. Aynı ilana aynı anda tek teklifin olabilir.
        </li>
        <li>
          <strong>Kabul:</strong> satıcı bir teklifi kabul ederken kampüsteki bir buluşma noktası ve saat seçer. İlan
          rezerve olur, diğer teklifler kapanır.
        </li>
        <li>
          <strong>Buluşma ve teslim:</strong> buluşup ürünü kontrol edersin, ödemeyi elden yaparsın. Taraflardan biri
          “Teslim edildi” der; buluşma olmazsa “İptal” ile ilan tekrar satışa çıkar.
        </li>
        <li>
          <strong>Değerlendirme:</strong> iki taraf birbirine 1-5 puan ve yorum bırakır. Puanlar profilde görünür.
        </li>
      </ul>
      <h2>Güvenlik ipuçları</h2>
      <ul>
        <li>Kampüste kalabalık ve aydınlık bir noktada, gündüz buluş. Buluşma noktaları bunun için seçildi.</li>
        <li>
          Ürünü görmeden ve denemeden ödeme yapma. Kapora, IBAN&apos;a ön ödeme ya da kargo isteyenlere dikkat et.
        </li>
        <li>Telefon numaranı, adresini ve kimlik bilgilerini paylaşmak zorunda değilsin.</li>
        <li>Satıcının puanına, yorumlarına, üyelik süresine ve “Doğrulanmış öğrenci” rozeti olup olmadığına bak.</li>
        <li>
          Rahatsız olduğun bir kişiyi profilinden <strong>engelleyebilir</strong>, ilanı ya da kullanıcıyı{" "}
          <strong>şikâyet</strong> edebilirsin. Şikâyetleri yöneticiler inceler.
        </li>
        <li>Acil bir tehlike varsa kampüs güvenliğine ya da 112&apos;ye başvur.</li>
      </ul>
      <h2>Satışı yasak olanlar</h2>
      <p>
        Gıda ve içecek, ilaç, alkol ve tütün ürünleri, silah ve kesici aletler, sahte ya da çalıntı ürünler, kopya ders
        materyali ve yasalara aykırı her şey. Ayrıntılar için{" "}
        <Link href="/kullanim-kosullari" className="font-medium text-marka-700 underline">
          kullanım koşulları
        </Link>
        .
      </p>
    </MetinSayfasi>
  );
}
