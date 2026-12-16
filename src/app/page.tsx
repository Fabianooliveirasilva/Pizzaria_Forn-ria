import { HeroBuilder } from "@/components/home/hero-builder";
import { Flavors, Sizes } from "@/components/home/sections";
import { VideoSection } from "@/components/home/video-section";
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
        <VideoSection />
      </main>
      <Footer />
    </>
  );
}
