// POST /api/yukleme — ilan fotoğrafı yükler (multipart, alan adı "dosya"), adresini döndürür.
// Fotoğraf tarayıcıda küçültülüp (en fazla 1600 px) yeniden kodlanır; bu sırada konum (EXIF) bilgisi de silinir.
// Sunucu dosya türünü ilk baytlardan doğrular ve yeniden kodlar.
import { NextResponse } from "next/server";
import { aktorGerekli } from "@/server/auth/yetki";
import { EN_BUYUK_GORSEL, gorselKaydet } from "@/server/depolama";
import { UygulamaHatasi } from "@/server/hatalar";
import { SINIRLAR, sayVeKontrolEt } from "@/server/hiz-siniri";
import { uc } from "@/server/api-yardimci";

export const POST = uc(async ({ istek, aktor }) => {
  const a = aktorGerekli(aktor);
  // Gövdeyi okumadan önce boyuta bak: büyük dosya belleğe alınmasın
  if (Number(istek.headers.get("content-length") ?? 0) > EN_BUYUK_GORSEL + 64 * 1024) {
    throw new UygulamaHatasi("DOGRULAMA", "Görsel en fazla 4 MB olabilir.");
  }
  await sayVeKontrolEt(`yukleme:${a.id}`, SINIRLAR.yukleme);
  const dosya = (await istek.formData().catch(() => null))?.get("dosya");
  if (!(dosya instanceof File)) throw new UygulamaHatasi("DOGRULAMA", "Dosya seçilmedi (multipart alan adı: dosya).");
  const url = await gorselKaydet(Buffer.from(await dosya.arrayBuffer()));
  return NextResponse.json({ url, veri: { url } }, { status: 201 });
});
