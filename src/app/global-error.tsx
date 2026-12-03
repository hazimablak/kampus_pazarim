"use client";

// Kök düzen (layout) bile yüklenemezse gösterilir: kendi <html>'ini kurar, başka bileşene dayanmaz.
export default function KokHata({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#fafaf9", color: "#1c1917" }}>
        <main style={{ maxWidth: 480, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22 }}>Kampüs Pazarım şu an açılamıyor</h1>
          <p style={{ color: "#57534e", lineHeight: 1.6 }}>
            Beklenmeyen bir hata oluştu. Birkaç saniye sonra tekrar dene; sorun sürerse bize yaz.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 12,
              padding: "10px 20px",
              borderRadius: 12,
              border: 0,
              background: "#0f766e",
              color: "#fff",
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            Tekrar dene
          </button>
        </main>
      </body>
    </html>
  );
}
