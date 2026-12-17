const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatBRL = (cents: number): string => brl.format(cents / 100);

/** "R$ 1.234,50" em centavos; undefined quando não é um valor. */
export function parseBRL(text: string): number | undefined {
  const clean = text.replace(/[R$\s.]/g, "");
  return /^\d+(,\d{1,2})?$/.test(clean) ? Math.round(Number(clean.replace(",", ".")) * 100) : undefined;
}
