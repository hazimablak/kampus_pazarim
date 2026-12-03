import "server-only";
import { UygulamaHatasi } from "@/server/hatalar";

// E-posta gönderimi. Canlıda Resend (HTTP API, ek paket gerekmez); yerelde sunucu konsoluna yazar;
// testte bellekte tutar (testler gönderilen kodu buradan okur).

export type Eposta = { kime: string; konu: string; metin: string; html: string };

const gonderilenler: Eposta[] = [];

/** Yalnızca testler için: bellek sürücüsünde gönderilen son e-postalar */
export function bellektekiEpostalar(): readonly Eposta[] {
  return gonderilenler;
}

export async function epostaGonder(e: Eposta): Promise<void> {
  if (process.env.EPOSTA === "bellek") {
    gonderilenler.push(e);
    return;
  }
  const anahtar = process.env.RESEND_API_KEY;
  if (!anahtar) {
    if (process.env.NODE_ENV !== "production") {
      // Geliştirme: gerçek e-posta yerine konsola (kodu oradan okuyup deneyebilirsin)
      console.info(`\n[e-posta] Kime: ${e.kime}\nKonu: ${e.konu}\n${e.metin}\n`);
      return;
    }
    console.error("RESEND_API_KEY tanımlı değil; e-posta gönderilemedi.");
    throw new UygulamaHatasi("SUNUCU", "Şu an e-posta gönderilemiyor. Lütfen biraz sonra tekrar dene.");
  }
  const yanit = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${anahtar}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EPOSTA_GONDEREN ?? "Bedesten <noreply@marifetlabs.com>",
      to: [e.kime],
      subject: e.konu,
      text: e.metin,
      html: e.html,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!yanit.ok) {
    console.error("E-posta gönderilemedi:", yanit.status, await yanit.text().catch(() => ""));
    throw new UygulamaHatasi("SUNUCU", "E-posta gönderilemedi. Adresi kontrol edip biraz sonra tekrar dene.");
  }
}

/** HTML'e girecek metni kaçışlar (ad soyad gibi kullanıcı girdisi) */
function kacis(s: string): string {
  return s.replace(/[&<>"']/g, (k) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[k]!);
}

/** Doğrulama kodu e-postası: kısa, kod büyük, uyarı açık */
export function kodEpostasi(kime: string, ad: string, kod: string, neden: string, dakika: number): Eposta {
  const konu = `${kod} — Bedesten doğrulama kodun`;
  const metin = [
    `Merhaba ${ad},`,
    ``,
    `${neden} için doğrulama kodun: ${kod}`,
    ``,
    `Kod ${dakika} dakika geçerli. Bu kodu kimseyle paylaşma; Bedesten kodunu hiçbir zaman sormaz.`,
    `Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.`,
  ].join("\n");
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px" cellpadding="0" cellspacing="0">
<tr><td><span style="display:inline-block;background:#17141f;color:#c8f53b;font-size:20px;font-weight:bold;padding:6px 14px;border-radius:10px">bedesten</span></td></tr>
<tr><td style="padding-top:24px;font-size:15px;line-height:1.5">Merhaba ${kacis(ad)},<br>${kacis(neden)} için doğrulama kodun:</td></tr>
<tr><td style="padding:24px 0;font-size:36px;font-weight:bold;letter-spacing:8px;text-align:center;color:#1c1917">${kod}</td></tr>
<tr><td style="font-size:13px;line-height:1.5;color:#57534e">Kod ${dakika} dakika geçerli. Bu kodu kimseyle paylaşma; Bedesten kodunu hiçbir zaman sormaz.<br><br>Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.</td></tr>
</table></td></tr></table></body></html>`;
  return { kime, konu, metin, html };
}
