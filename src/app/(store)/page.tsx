import type { Metadata } from "next";
import { Suspense } from "react";
import { HeroBuilder } from "@/components/home/hero-builder";
import { HomeHero } from "@/components/home/home-hero";
import { Process } from "@/components/home/process";
import { PromoCarousel, type Slide } from "@/components/home/promo-carousel";
import { RestaurantJsonLd } from "@/components/home/restaurant-jsonld";
import { Flavors, MenuShortcuts, Sizes, StoreInfo } from "@/components/home/sections";
import { VideoSection } from "@/components/home/video-section";
import { comboDays } from "@/components/menu/combo-list";
import { getMenu, getStore } from "@/server/storefront";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      {/* foto e vídeo não dependem do banco: chegam no primeiro HTML */}
      <HomeHero />
      <VideoSection />
      <Suspense fallback={<HomeFallback />}>
        <HomeContent />
      </Suspense>
    </>
  );
}

async function HomeContent() {
  const [menu, store] = await Promise.all([getMenu(), getStore()]);
  // destaques escolhidos no painel; sem nenhum, os primeiros com foto
  const sellable = menu.flavors.filter((f) => f.available && f.imageUrl);
  const chosen = sellable.filter((f) => f.featured);
  const featured = (chosen.length >= 2 ? chosen : sellable).slice(0, 4);
  const [first, second, ...rest] = featured;
  const groups = [...new Set(menu.flavors.map((f) => f.group)), ...menu.categories.map((c) => c.name)];

  // promoções do dia primeiro, depois os combos de sempre, depois os cupons
  const slides: Slide[] = [
    ...menu.combos
      .filter((c) => c.today && c.imageUrl)
      .sort((a, b) => b.days.length - a.days.length)
      .map((c) => ({
        id: c.id,
        tag: c.days.length ? `Promoção de hoje · ${comboDays(c.days).toLowerCase()}` : "Combo",
        title: c.name,
        text: c.description,
        imageUrl: c.imageUrl!,
        priceCents: c.priceCents,
        regularCents: c.regularCents,
        href: `/montar?combo=${c.slug}`,
        cta: "Montar este combo",
      })),
    ...store.coupons.map((coupon) => ({
      id: coupon.code,
      tag: "Cupom",
      title: `Use ${coupon.code}`,
      text: coupon.description,
      imageUrl: "/images/processo/cobertura.webp",
      href: "/cardapio",
      cta: "Ver cardápio",
    })),
  ];

  return (
    <>
      <RestaurantJsonLd store={store} />
      <PromoCarousel slides={slides} />
      {featured.length > 0 && <Flavors flavors={featured} />}
      <MenuShortcuts groups={menu.combos.length ? ["Combos", ...groups] : groups} coupons={[]} />
      <Process />
      {first && second && <HeroBuilder flavors={[first, second, ...rest]} />}
      <Sizes sizes={menu.sizes} pricingMode={store.pricingMode} />
      <StoreInfo store={store} />
    </>
  );
}

function HomeFallback() {
  return (
    <div aria-busy="true" className="min-h-[min(78svh,40rem)] bg-preto">
      <span className="sr-only">Carregando promoções e cardápio</span>
    </div>
  );
}
