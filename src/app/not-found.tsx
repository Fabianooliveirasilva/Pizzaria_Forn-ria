import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-24">
      <h1 className="font-display text-5xl font-medium">Não encontramos essa página.</h1>
      <p className="mt-4 text-cinza">O endereço pode ter mudado ou o sabor saiu do cardápio.</p>
      <Link href="/cardapio" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-farinha px-7 font-semibold text-preto">
        Ver cardápio
      </Link>
    </div>
  );
}
