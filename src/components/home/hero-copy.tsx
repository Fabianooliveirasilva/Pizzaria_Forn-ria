export const heroGrid =
  "mx-auto grid max-w-7xl items-center gap-x-12 gap-y-8 px-5 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_auto] lg:py-10";

/** Título da abertura: o mesmo no esqueleto de carregamento e na página pronta. */
export function HeroCopy() {
  return (
    <div className="lg:self-end">
      <h1 className="font-display text-[clamp(2.75rem,5vw,4.25rem)] leading-none font-medium text-balance">
        Duas vontades cabem numa pizza.
      </h1>
      <p className="mt-4 max-w-md text-lg leading-relaxed text-salvia">
        Massa de fermentação longa e forno a lenha, no jeito italiano, em São José dos Campos.
      </p>
    </div>
  );
}
