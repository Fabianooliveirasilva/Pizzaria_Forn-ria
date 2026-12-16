import { photoCredits } from "@/lib/photo-credits";

export function Footer() {
  return (
    <footer className="bg-verde text-farinha">
      <div className="mx-auto max-w-7xl px-5 py-14">
        <p className="font-marca text-7xl leading-tight sm:text-8xl">Fornéria</p>
        <p className="mt-3 text-salvia">Pizzaria italiana em São José dos Campos, SP.</p>
        <p className="mt-1 text-salvia">Projeto de portfólio: não há vendas reais.</p>
        <details className="mt-8 text-sm text-salvia">
          <summary className="min-h-11 cursor-pointer content-center">Créditos de fotos e vídeo</summary>
          <ul className="mt-2 grid gap-1">
            {photoCredits.map((credit) => (
              <li key={credit.file}>
                <a href={credit.url} className="underline" rel="noreferrer">
                  {credit.author}
                </a>
                , {credit.license}, editado
              </li>
            ))}
          </ul>
        </details>
      </div>
    </footer>
  );
}
