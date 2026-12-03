// GET /api/saglik — uygulama ve veritabanı ayakta mı? (Vercel önizlemesinde ilk kontrol)
import { NextResponse } from "next/server";
import { ilkSatir } from "@/server/db";
import { sql } from "drizzle-orm";
import { baglantiHatasiNedeni } from "@/server/db/teshis";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const satir = await ilkSatir<{
      surum: string;
      tablo: number;
    }>(sql`SELECT current_setting('server_version') AS surum,
              (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS tablo`);
    return NextResponse.json({
      durum: "ok",
      veritabani: "ok",
      postgresql: satir?.surum ?? null,
      tabloSayisi: satir?.tablo ?? 0, // 0 ise "Veritabanını güncelle" iş akışı henüz çalışmamış
    });
  } catch (hata) {
    console.error("Sağlık kontrolü: veritabanına bağlanılamadı", hata); // tam ayrıntı yalnızca sunucu loglarında
    return NextResponse.json(
      {
        durum: "hata",
        veritabani: "ulasilamiyor",
        neden: baglantiHatasiNedeni(hata, Boolean(process.env.DATABASE_URL)), // adres/şifre içermez
      },
      { status: 503 },
    );
  }
}
