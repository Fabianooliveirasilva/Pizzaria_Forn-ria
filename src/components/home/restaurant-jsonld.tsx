import { siteUrl } from "@/lib/site";
import type { getStore } from "@/server/storefront";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Dados estruturados: só o que é verdadeiro neste projeto (sem endereço nem telefone fictícios). */
export function RestaurantJsonLd({ store }: { store: Awaited<ReturnType<typeof getStore>> }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: "Fornéria",
    description: "Pizzaria italiana. Projeto de portfólio, sem vendas reais.",
    servesCuisine: "Pizza",
    url: siteUrl,
    address: { "@type": "PostalAddress", addressLocality: store.city, addressRegion: "SP", addressCountry: "BR" },
    openingHoursSpecification: store.hours.map((w) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: DAYS[w.day],
      opens: w.open,
      closes: w.close,
    })),
  };
  // "<" escapado para o conteúdo nunca fechar a tag script
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
