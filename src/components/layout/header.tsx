import Link from "next/link";
import { Suspense } from "react";
import { CartLink } from "@/components/cart/cart-link";
import { getStore } from "@/server/storefront";

export function Header() {
  return (
    <header className="bg-verde text-farinha">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-farinha/20 px-5 py-3">
        <Link href="/" className="font-marca text-6xl leading-tight sm:text-7xl">
          Fornéria
        </Link>
        <div className="flex flex-wrap items-center gap-x-8">
          <nav aria-label="Principal" className="flex flex-wrap gap-x-5 text-sm sm:gap-x-6">
            {[
              ["/cardapio", "Cardápio"],
              ["/montar", "Monte a sua"],
              ["/#tamanhos", "Tamanhos"],
              ["/#informacoes", "Horários"],
            ].map(([href, label]) => (
              <Link key={href} href={href!} className="flex min-h-11 items-center underline-offset-8 hover:underline">
                {label}
              </Link>
            ))}
          </nav>
          <CartLink />
          {/* altura reservada: o status chega depois sem empurrar a página */}
          <div className="flex min-h-6 w-full items-center text-sm xl:w-56 xl:justify-end">
            <Suspense fallback={null}>
              <Status />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}

async function Status() {
  const { status } = await getStore();
  return (
    <p className="flex items-center gap-2">
      <span aria-hidden className={`size-2 rounded-full ${status.open ? "bg-ouro" : "bg-brasa"}`} />
      {status.label}
    </p>
  );
}
