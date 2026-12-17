export const heroGrid =
  "mx-auto grid max-w-7xl items-center gap-x-12 gap-y-8 px-5 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_auto] lg:py-10";

/** Título da seção do meio a meio: o mesmo no esqueleto de carregamento e na página pronta. */
export function HeroCopy() {
  return (
    <div className="lg:self-end">
      <h2 className="font-display text-[clamp(2.75rem,5vw,4.25rem)] leading-none font-medium text-balance">
        Duas vontades cabem numa pizza.
      </h2>
      <p className="mt-4 max-w-md text-lg leading-relaxed text-salvia">
        Escolha um sabor para cada metade e veja a pizza tomar forma. Você paga a média dos dois.
      </p>
    </div>
  );
}
