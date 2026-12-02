import { Iletisim, MetinSayfasi } from "@/components/MetinSayfasi";

export const metadata = { title: "Kullanım koşulları" };

export default function KullanimKosullari() {
  return (
    <MetinSayfasi baslik="Kullanım koşulları" guncelleme="2 Aralık 2026">
      <p>
        Kampüs Pazarım&apos;ı kullanarak aşağıdaki kuralları kabul etmiş olursun. Bu kurallar herkesin güvenle alışveriş
        yapabilmesi için var.
      </p>
      <h2>Hizmetin niteliği</h2>
      <ul>
        <li>Kampüs Pazarım alıcı ile satıcıyı buluşturan bir ilan platformudur; satışın tarafı değildir.</li>
        <li>Uygulama üzerinden para alınmaz ya da tutulmaz. Ödeme buluşmada elden yapılır.</li>
        <li>Ürünün durumu ve satışın kendisi alıcı ile satıcı arasındadır.</li>
      </ul>
      <h2>Hesap</h2>
      <ul>
        <li>Yalnızca kendi üniversite e-posta adresinle, gerçek adınla kayıt olabilirsin.</li>
        <li>Hesabını başkasına kullandırma; şifreni kimseyle paylaşma.</li>
      </ul>
      <h2>Yasak içerik ve davranış</h2>
      <ul>
        <li>Gıda ve içecek, ilaç, alkol ve tütün ürünleri, silah ve kesici aletler.</li>
        <li>Sahte, çalıntı, kopya ya da telif hakkını ihlal eden ürünler (kopya ders kitabı dahil).</li>
        <li>Yanıltıcı ilan, başkasına ait fotoğraf, gerçeğe aykırı fiyat.</li>
        <li>Hakaret, taciz, ayrımcılık, tehdit; kişisel bilgi toplama ya da kampüs dışına yönlendirme.</li>
        <li>Ön ödeme, kapora ya da IBAN&apos;a para isteme.</li>
      </ul>
      <h2>Yaptırımlar</h2>
      <p>
        Kurallara aykırı ilanlar yöneticiler tarafından kaldırılabilir; kaldırılan ilan tekrar yayınlanamaz. Kuralları
        ihlal eden hesaplar askıya alınabilir. Askıya alınan hesabın tüm oturumları kapatılır ve ilanları gizlenir.
      </p>
      <h2>İletişim</h2>
      <p>
        Soruların için: <Iletisim />.
      </p>
    </MetinSayfasi>
  );
}
