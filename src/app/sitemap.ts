import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getMenu } from "@/server/storefront";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { flavors } = await getMenu();
  return ["", "/cardapio", "/montar", ...flavors.map((f) => `/cardapio/${f.slug}`)].map((path) => ({ url: `${siteUrl}${path}` }));
}
