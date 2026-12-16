import Link from "next/link";

export function Header() {
  return (
    <header className="bg-verde text-farinha">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-farinha/20 px-5 py-3">
        <Link href="/" className="font-marca text-6xl leading-tight sm:text-7xl">
          Fornéria
        </Link>
        <nav aria-label="Principal" className="flex gap-6 text-sm">
          {[
            ["#sabores", "Sabores"],
            ["#tamanhos", "Tamanhos"],
            ["#forno", "O forno"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="flex min-h-11 items-center underline-offset-8 hover:underline">
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
