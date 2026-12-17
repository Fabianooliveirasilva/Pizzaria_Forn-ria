import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: { default: "Painel", template: "%s | Painel Fornéria" }, robots: { index: false, follow: false } };

const links = [
  ["", "Resumo"],
  ["/pedidos", "Pedidos"],
  ["/combos", "Combos"],
  ["/sabores", "Sabores"],
  ["/grupos", "Grupos"],
  ["/tamanhos", "Tamanhos"],
  ["/bordas", "Bordas"],
  ["/massas", "Massas"],
  ["/produtos", "Produtos"],
  ["/categorias", "Categorias"],
  ["/cupons", "Cupons"],
  ["/entrega", "Entrega"],
  ["/loja", "Loja"],
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-farinha/15 bg-verde">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-5 py-2">
          <Link href="/" className="font-marca text-4xl">
            Fornéria
          </Link>
          <nav aria-label="Painel" className="flex flex-wrap gap-x-4 text-sm">
            {links.map(([path, label]) => (
              <Link key={path} href={`/admin${path}`} className="flex min-h-11 items-center underline-offset-8 hover:underline">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8">{children}</main>
    </>
  );
}
