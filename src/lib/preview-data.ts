/** Dados estáticos do protótipo visual (etapa 2). Substituídos pelo banco na etapa 3. */
export const previewFlavors = [
  { id: "margherita", name: "Margherita", ingredients: "Molho de tomate, muçarela fresca e manjericão." },
  { id: "bacon-cebola", name: "Bacon e cebola roxa", ingredients: "Molho de tomate, muçarela, bacon, cebola roxa e azeitona." },
  { id: "parma-rucula", name: "Parma e rúcula", ingredients: "Presunto de Parma, rúcula, tomate-cereja e lascas de parmesão." },
  { id: "funghi", name: "Funghi e linguiça", ingredients: "Molho branco, muçarela, cogumelos e linguiça artesanal." },
] as const;

export type PreviewFlavor = (typeof previewFlavors)[number];

export const sizes = [
  { name: "Broto", cm: 25, slices: 4, maxFlavors: 1 },
  { name: "Média", cm: 30, slices: 6, maxFlavors: 2 },
  { name: "Grande", cm: 35, slices: 8, maxFlavors: 3 },
  { name: "Família", cm: 40, slices: 12, maxFlavors: 4 },
] as const;
