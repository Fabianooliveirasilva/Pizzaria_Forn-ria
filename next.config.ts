import type { NextConfig } from "next";

const https = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");
const dev = process.env.NODE_ENV !== "production";

/**
 * 'unsafe-inline' em script-src: o Next injeta scripts em linha para hidratar. Um nonce exigiria renderizar
 * tudo a cada requisição e desligaria o pré-carregamento parcial. Tudo o mais é restrito ao próprio site.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(https ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];
const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "standalone",
  cacheComponents: true,
  // o endereço do pedido é a chave de acesso: não vaza para outros sites
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    // as regras abaixo vêm depois e vencem a regra geral nos seus caminhos
    { source: "/pedido/:token", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    // imagens enviadas pelo painel: nada executa, nem se alguém abrir o arquivo direto
    { source: "/media/:file", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; sandbox" }] },
  ],
  images: { qualities: [60, 70, 75] },
};

export default nextConfig;
