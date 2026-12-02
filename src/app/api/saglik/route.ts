// GET /api/saglik — uygulama ve veritabanı ayakta mı? (Vercel önizlemesinde ilk kontrol)
import { NextResponse } from "next/server";
import { tekSatir } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const satir = await tekSatir<{ surum: string }>("SELECT current_setting('server_version') AS surum");
    return NextResponse.json({ durum: "ok", veritabani: "ok", postgresql: satir?.surum ?? null });
  } catch {
    // Ayrıntıyı (bağlantı adresi vb.) dışarı sızdırmıyoruz
    return NextResponse.json({ durum: "hata", veritabani: "ulasilamiyor" }, { status: 503 });
  }
}
