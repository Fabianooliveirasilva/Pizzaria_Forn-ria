/** Regras de seleção do montador. O preço nunca é calculado aqui: vem do servidor. */
type Flavor = { id: string; available: boolean; prices: Readonly<Partial<Record<string, number>>> };

export function fitSelection(selected: string[], size: { id: string; maxFlavors: number }, flavors: readonly Flavor[]): string[] {
  return selected
    .filter((id) => flavors.some((f) => f.id === id && f.available && f.prices[size.id] !== undefined))
    .slice(0, size.maxFlavors);
}

export function toggleFlavor(selected: string[], id: string, maxFlavors: number): string[] {
  if (selected.includes(id)) return selected.filter((other) => other !== id);
  if (maxFlavors === 1) return [id];
  return selected.length < maxFlavors ? [...selected, id] : selected;
}
