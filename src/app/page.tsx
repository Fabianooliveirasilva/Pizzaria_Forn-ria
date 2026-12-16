import { HeroBuilder } from "@/components/home/hero-builder";
import { Flavors, Oven, Sizes } from "@/components/home/sections";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <HeroBuilder />
        <Flavors />
        <Sizes />
        <Oven />
      </main>
      <Footer />
    </>
  );
}
