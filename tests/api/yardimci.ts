// API testleri için: route handler'ları gerçek bir Request nesnesiyle, Next.js sunucusu olmadan çağırır.

type Isleyici = (istek: Request, ctx: { params: Promise<unknown> }) => Promise<Response>;

export type Cevap = {
  durum: number;
  govde: { veri?: unknown; hata?: { kod: string; mesaj: string; alanlar?: Record<string, string> } } & Record<
    string,
    unknown
  >;
  basliklar: Headers;
  /** Set-Cookie ile gelen oturum token'ı (varsa) */
  token: string | null;
};

export async function cagir(
  isleyici: Isleyici,
  secenek: {
    yol?: string;
    govde?: unknown;
    token?: string | null;
    parametreler?: Record<string, string>;
    basliklar?: Record<string, string>;
    hamGovde?: string;
    yontem?: string;
  } = {},
): Promise<Cevap> {
  const basliklar: Record<string, string> = { ...secenek.basliklar };
  if (secenek.token) basliklar.cookie = `oturum=${secenek.token}`;
  let body: string | undefined = secenek.hamGovde;
  if (secenek.govde !== undefined) {
    body = JSON.stringify(secenek.govde);
    basliklar["content-type"] ??= "application/json";
  }
  const yontem = secenek.yontem ?? (body !== undefined ? "POST" : "GET");
  const istek = new Request(`http://localhost${secenek.yol ?? "/api/test"}`, {
    method: yontem,
    headers: basliklar,
    body,
  });
  const yanit = await isleyici(istek, { params: Promise.resolve(secenek.parametreler ?? {}) });
  const metin = await yanit.text();
  const cerez = yanit.headers.get("set-cookie") ?? "";
  const eslesme = /(?:^|,\s*)oturum=([^;]*)/.exec(cerez);
  return {
    durum: yanit.status,
    govde: metin ? JSON.parse(metin) : {},
    basliklar: yanit.headers,
    token: eslesme ? decodeURIComponent(eslesme[1]!) : null,
  };
}

/** Hata cevabının "KOD: mesaj" özeti */
export const hataOzeti = (c: Cevap) => (c.govde.hata ? `${c.durum} ${c.govde.hata.kod}` : `${c.durum}`);
