import type { Metadata } from "next";
import { Suspense } from "react";
import { HeroBuilder } from "@/components/home/hero-builder";
import { HeroCopy, heroGrid } from "@/components/home/hero-copy";
import { RestaurantJsonLd } from "@/components/home/restaurant-jsonld";
import { Flavors, MenuShortcuts, Sizes, StoreInfo } from "@/components/home/sections";
import { VideoSection } from "@/components/home/video-section";
import { getMenu, getStore } from "@/server/storefront";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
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

  return (
    <>
      <RestaurantJsonLd store={store} />
      {first && second ? (
        <HeroBuilder flavors={[first, second, ...rest]} />
      ) : (
        <section className="bg-verde text-farinha">
          <div className={heroGrid}>
            <HeroCopy />
          </div>
        </section>
      )}
      {featured.length > 0 && <Flavors flavors={featured} />}
      <Sizes sizes={menu.sizes} pricingMode={store.pricingMode} />
      <VideoSection />
      <MenuShortcuts groups={groups} coupons={store.coupons} />
      <StoreInfo store={store} />
    </>
  );
}

function HomeFallback() {
  return (
    <section className="min-h-screen bg-verde text-farinha" aria-busy="true">
      <div className={heroGrid}>
        <HeroCopy />
        <div aria-hidden className="mx-auto aspect-square w-full max-w-[min(34rem,calc(100svh-15rem))] rounded-full bg-farinha/10 lg:col-start-2 lg:row-start-1" />
      </div>
    </section>
  );
}
