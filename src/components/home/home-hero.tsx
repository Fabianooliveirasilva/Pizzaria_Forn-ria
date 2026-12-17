import Image from "next/image";
import Link from "next/link";

/** Abertura: estática, sem esperar o banco, para a foto aparecer o quanto antes. */
export function HomeHero() {
  return (
    <section className="relative isolate overflow-hidden bg-carvao text-farinha">
      <Image
        src="/images/casa/abertura.webp"
        alt="Pizza margherita recém-saída do forno, com muçarela derretida e manjericão"
        fill
        preload
        fetchPriority="high"
        sizes="100vw"
        quality={70}
        className="-z-10 object-cover object-[70%_center]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-preto/90 via-preto/55 to-preto/0 max-md:bg-linear-to-t max-md:via-preto/60" />
      <div className="mx-auto flex min-h-[min(54svh,30rem)] max-w-7xl flex-col justify-end px-5 py-10 md:justify-center">
        <h1 className="max-w-[13ch] font-display text-[clamp(2.75rem,6vw,5rem)] leading-[0.95] font-medium text-balance">
          Pizza de massa lenta, assada na lenha.
        </h1>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-farinha/85">
          Fermentação de dois dias, abertura à mão e forno a lenha, no jeito italiano. Em São José dos Campos.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/montar" className="flex min-h-12 items-center rounded-full bg-farinha px-7 font-semibold text-preto hover:bg-salvia">
            Montar minha pizza
          </Link>
          <Link href="/cardapio" className="flex min-h-12 items-center rounded-full border border-farinha/60 px-7 font-semibold backdrop-blur-sm hover:border-farinha">
            Ver cardápio
          </Link>
        </div>
      </div>
    </section>
  );
}
