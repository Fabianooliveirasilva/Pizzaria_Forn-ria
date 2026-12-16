"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-3xl px-5 py-24">
      <h1 className="font-display text-5xl font-medium">Não foi possível carregar.</h1>
      <p className="mt-4 text-cinza">Verifique sua conexão e tente de novo.</p>
      <button type="button" onClick={reset} className="mt-8 min-h-12 cursor-pointer rounded-full bg-farinha px-7 font-semibold text-preto">
        Tentar de novo
      </button>
    </div>
  );
}
