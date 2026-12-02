import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false, // sunucu teknolojisini başlıkta ilan etme
  reactStrictMode: true,
  // Güvenlik başlıkları (CSP vb.) Faz 3'te eklenecek: PROJE_PLANI.md §9.3
};

export default nextConfig;
