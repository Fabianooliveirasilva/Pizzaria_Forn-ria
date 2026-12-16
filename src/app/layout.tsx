import type { Metadata } from "next";
import { Bodoni_Moda, Great_Vibes, Instrument_Sans } from "next/font/google";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const display = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-bodoni" });
const text = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const brand = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-great-vibes" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Fornéria | Pizzaria italiana em São José dos Campos", template: "%s | Fornéria" },
  description: "Pizza de fermentação longa e forno a lenha. Projeto de portfólio.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${text.variable} ${brand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
