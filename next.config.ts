import type { NextConfig } from "next";

const gelistirme = process.env.NODE_ENV !== "production";

// İçerik Güvenlik Politikası (PROJE_PLANI.md §9.3). Next.js satır içi betikler kullandığı için 'unsafe-inline' gerekli;
// geliştirme sunucusu ayrıca 'unsafe-eval' ister. Görseller yalnızca kendi alanımızdan ve Vercel Blob'dan gelir.
const csp = [
  "default-src 'self'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
  `script-src 'self' 'unsafe-inline'${gelistirme ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self' https://*.vercel-storage.com",
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const guvenlikBasliklari = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false, // sunucu teknolojisini başlıkta ilan etme
  reactStrictMode: true,
  // Fotoğraflar yüklenirken tarayıcıda küçültülüyor; Vercel'in görsel işleme kotasını harcamaya gerek yok
  images: { unoptimized: true },
  async headers() {
    return [{ source: "/:path*", headers: guvenlikBasliklari }];
  },
};

export default nextConfig;
