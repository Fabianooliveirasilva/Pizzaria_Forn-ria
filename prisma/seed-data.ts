/** Cardápio de demonstração. Preços e bairros são exemplos de portfólio, editáveis no admin. */
export const sizes = [
  { name: "Broto", diameterCm: 25, slices: 4, maxFlavors: 1 },
  { name: "Média", diameterCm: 30, slices: 6, maxFlavors: 2 },
  { name: "Grande", diameterCm: 35, slices: 8, maxFlavors: 3 },
  { name: "Família", diameterCm: 40, slices: 12, maxFlavors: 4 },
];

// preços em centavos, na ordem dos tamanhos
export const groups = [
  { name: "Tradicionais", prices: [3200, 4600, 5800, 7200] },
  { name: "Especiais", prices: [3800, 5600, 6900, 8600] },
  { name: "Doces", prices: [3400, 4800, 6000, 7400] },
];

export const flavors = [
  { slug: "margherita", group: "Tradicionais", name: "Margherita", ingredients: "Molho de tomate, muçarela fresca e manjericão.", image: "margherita" },
  { slug: "calabresa", group: "Tradicionais", name: "Calabresa", ingredients: "Molho de tomate, muçarela, calabresa, cebola e azeitona.", image: null },
  { slug: "mucarela", group: "Tradicionais", name: "Muçarela", ingredients: "Molho de tomate, muçarela e orégano.", image: null },
  { slug: "bacon-cebola-roxa", group: "Tradicionais", name: "Bacon e cebola roxa", ingredients: "Molho de tomate, muçarela, bacon, cebola roxa e azeitona.", image: "bacon-cebola" },
  { slug: "parma-rucula", group: "Especiais", name: "Parma e rúcula", ingredients: "Presunto de Parma, rúcula, tomate-cereja e lascas de parmesão.", image: "parma-rucula" },
  { slug: "funghi-linguica", group: "Especiais", name: "Funghi e linguiça", ingredients: "Molho branco, muçarela, cogumelos e linguiça artesanal.", image: "funghi" },
  { slug: "chocolate", group: "Doces", name: "Chocolate", ingredients: "Chocolate ao leite sobre massa assada.", image: null },
];

export const crusts = ["Catupiry", "Cheddar", "Chocolate"];
export const crustPrices = [600, 800, 1000, 1200];

export const doughs = ["Tradicional", "Fina"];

export const categories = [
  { slug: "bebidas", name: "Bebidas" },
  { slug: "sobremesas", name: "Sobremesas" },
];

export const products = [
  { slug: "agua-500", category: "bebidas", name: "Água mineral 500 ml", description: "Com ou sem gás.", priceCents: 500 },
  { slug: "refrigerante-lata", category: "bebidas", name: "Refrigerante lata 350 ml", description: "Gelado.", priceCents: 700 },
  { slug: "suco-uva", category: "bebidas", name: "Suco de uva integral 300 ml", description: "Sem açúcar adicionado.", priceCents: 900 },
  { slug: "tiramisu", category: "sobremesas", name: "Tiramisù", description: "Creme de mascarpone, café e cacau.", priceCents: 2200 },
];

export const deliveryZones = [
  { name: "Região Oeste", neighborhoods: ["Jardim Aquarius", "Urbanova", "Jardim das Indústrias"], feeCents: 900, etaMinutes: 50 },
  { name: "Região Central", neighborhoods: ["Centro", "Vila Adyana", "Jardim São Dimas"], feeCents: 700, etaMinutes: 40 },
  { name: "Região Sul", neighborhoods: ["Jardim Satélite", "Bosque dos Eucaliptos"], feeCents: 1100, etaMinutes: 60 },
];

export const coupons = [
  { code: "BEMVINDO10", description: "10% no primeiro pedido acima de R$ 50.", type: "PERCENT" as const, value: 10, minOrderCents: 5000, isPublic: true },
];

export const storeSettings = {
  name: "Fornéria",
  city: "São José dos Campos",
  // terça a domingo, 18h às 23h30
  openingHours: [0, 2, 3, 4, 5, 6].map((day) => ({ day, open: "18:00", close: "23:30" })),
  minOrderCents: 4000,
  prepMinutes: 40,
};
