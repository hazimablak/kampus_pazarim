// POST /api/yukleme — ilan fotoğrafı yükler, adresini döndürür.
// Fotoğraf tarayıcıda küçültülüp (en fazla 1600 px) yeniden kodlanır; bu sırada konum (EXIF) bilgisi de silinir.
import { NextResponse } from "next/server";
import { aktor } from "@/server/auth/istek";
import { aktorGerekli } from "@/server/auth/yetki";
import { EN_BUYUK_GORSEL, gorselKaydet } from "@/server/depolama";
import { UygulamaHatasi } from "@/server/hatalar";
import { SINIRLAR, sayVeKontrolEt } from "@/server/hiz-siniri";
import { hataCevabi, originKontrol } from "@/server/api-yardimci";

export async function POST(istek: Request) {
  try {
    originKontrol(istek);
    const a = aktorGerekli(await aktor());
    // Gövdeyi okumadan önce boyuta bak: büyük dosya belleğe alınmasın
    if (Number(istek.headers.get("content-length") ?? 0) > EN_BUYUK_GORSEL + 64 * 1024) {
      throw new UygulamaHatasi("DOGRULAMA", "Görsel en fazla 4 MB olabilir.");
    }
    await sayVeKontrolEt(`yukleme:${a.id}`, SINIRLAR.yukleme);
    const dosya = (await istek.formData()).get("dosya");
    if (!(dosya instanceof File)) throw new UygulamaHatasi("DOGRULAMA", "Dosya seçilmedi.");
    const url = await gorselKaydet(Buffer.from(await dosya.arrayBuffer()));
    return NextResponse.json({ url }, { status: 201 });
  } catch (e) {
    return hataCevabi(e);
  }
}
