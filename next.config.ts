import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  // o endereço do pedido é a chave de acesso: não vaza para outros sites
  headers: async () => [{ source: "/pedido/:token", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] }],
  images: { qualities: [60, 70, 75] },
};

export default nextConfig;
