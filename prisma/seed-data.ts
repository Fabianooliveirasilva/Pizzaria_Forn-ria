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
  { slug: "margherita", group: "Tradicionais", name: "Margherita", ingredients: "Molho de tomate, muçarela fresca e manjericão.", image: "margherita", featured: true, toppings: ["molho-tomate", "mucarela", "tomate-cereja", "manjericao"] },
  { slug: "calabresa", group: "Tradicionais", name: "Calabresa", ingredients: "Molho de tomate, muçarela, calabresa, cebola e azeitona.", image: "calabresa", toppings: ["molho-tomate", "mucarela", "calabresa", "cebola", "azeitona"] },
  { slug: "mucarela", group: "Tradicionais", name: "Muçarela", ingredients: "Molho de tomate, muçarela e orégano.", image: "mucarela", toppings: ["molho-tomate", "mucarela", "oregano"] },
  { slug: "bacon-cebola-roxa", group: "Tradicionais", name: "Bacon e cebola roxa", ingredients: "Molho de tomate, muçarela, bacon, cebola roxa e azeitona.", image: "bacon-cebola", featured: true, toppings: ["molho-tomate", "mucarela", "bacon", "cebola-roxa", "azeitona"] },
  { slug: "parma-rucula", group: "Especiais", name: "Parma e rúcula", ingredients: "Presunto de Parma, rúcula, tomate-cereja e lascas de parmesão.", image: "parma-rucula", featured: true, toppings: ["molho-tomate", "mucarela", "parma", "rucula", "tomate-cereja", "parmesao"] },
  { slug: "funghi-linguica", group: "Especiais", name: "Funghi e linguiça", ingredients: "Molho branco, muçarela, cogumelos e linguiça artesanal.", image: "funghi", featured: true, toppings: ["molho-branco", "mucarela", "cogumelo", "linguica"] },
  { slug: "chocolate", group: "Doces", name: "Chocolate", ingredients: "Chocolate ao leite sobre massa assada.", image: "chocolate", toppings: ["base-chocolate", "chocolate-branco"] },
  { slug: "portuguesa", group: "Tradicionais", name: "Portuguesa", ingredients: "Molho de tomate, muçarela, presunto, ovo, cebola e azeitona preta.", image: "portuguesa", toppings: ["molho-tomate", "mucarela", "presunto", "ovo", "cebola", "azeitona"] },
  { slug: "pepperoni", group: "Tradicionais", name: "Pepperoni", ingredients: "Molho de tomate, muçarela e pepperoni.", image: "pepperoni", toppings: ["molho-tomate", "mucarela", "pepperoni", "oregano"] },
  { slug: "frango-cebola-roxa", group: "Tradicionais", name: "Frango com cebola roxa", ingredients: "Molho de tomate, muçarela, frango, cebola roxa e cheiro-verde.", image: "frango-cebola-roxa", toppings: ["molho-tomate", "mucarela", "frango", "cebola-roxa", "cheiro-verde"] },
  { slug: "vegetariana", group: "Especiais", name: "Vegetariana", ingredients: "Molho de tomate, muçarela, abobrinha, pimentão, cogumelos e tomate-cereja.", image: "vegetariana", toppings: ["molho-tomate", "mucarela", "abobrinha", "pimentao", "cogumelo", "tomate-cereja"] },
  { slug: "chocolate-morango", group: "Doces", name: "Chocolate com morango", ingredients: "Chocolate ao leite, morangos frescos e fios de chocolate branco.", image: "chocolate-morango", toppings: ["base-chocolate", "morango", "chocolate-branco"] },
  { slug: "chocolate-confete", group: "Doces", name: "Chocolate com confete", ingredients: "Chocolate ao leite coberto de confeitos coloridos.", image: "chocolate-confete", toppings: ["base-chocolate", "confete"] },
  { slug: "chocolate-marshmallow", group: "Doces", name: "Chocolate com marshmallow", ingredients: "Chocolate ao leite com marshmallows tostados.", image: "chocolate-marshmallow", toppings: ["base-chocolate", "marshmallow"] },
  { slug: "banana-canela", group: "Doces", name: "Banana com canela", ingredients: "Banana, muçarela, açúcar e canela.", image: "banana-canela", toppings: ["mucarela", "banana", "canela"] },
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
  { slug: "suco-laranja", category: "bebidas", name: "Suco de laranja 300 ml", description: "Espremido na hora.", priceCents: 1000 },
  { slug: "limonada-hortela", category: "bebidas", name: "Limonada com hortelã 400 ml", description: "Limão, hortelã e bastante gelo.", priceCents: 1100 },
  { slug: "panna-cotta", category: "sobremesas", name: "Panna cotta com romã", description: "Creme italiano cozido, com sementes de romã.", priceCents: 1800 },
  { slug: "cannoli", category: "sobremesas", name: "Cannoli", description: "Massa crocante recheada de creme de ricota e chocolate.", priceCents: 1900 },
  { slug: "petit-gateau", category: "sobremesas", name: "Petit gâteau", description: "Bolinho quente de chocolate com sorvete de creme.", priceCents: 2400 },
  { slug: "gelato", category: "sobremesas", name: "Gelato de creme", description: "Uma bola generosa, feita na casa.", priceCents: 1400 },
];

export const deliveryZones = [
  { name: "Região Oeste", neighborhoods: ["Jardim Aquarius", "Urbanova", "Jardim das Indústrias"], feeCents: 900, etaMinutes: 50 },
  { name: "Região Central", neighborhoods: ["Centro", "Vila Adyana", "Jardim São Dimas"], feeCents: 700, etaMinutes: 40 },
  { name: "Região Sul", neighborhoods: ["Jardim Satélite", "Bosque dos Eucaliptos"], feeCents: 1100, etaMinutes: 60 },
];

export const coupons = [
  { code: "BEMVINDO10", description: "10% em pedidos acima de R$ 50.", type: "PERCENT" as const, value: 10, minOrderCents: 5000, isPublic: true },
];

export const storeSettings = {
  name: "Fornéria",
  city: "São José dos Campos",
  // terça a domingo, 18h às 23h30
  openingHours: [0, 2, 3, 4, 5, 6].map((day) => ({ day, open: "18:00", close: "23:30" })),
  minOrderCents: 4000,
  prepMinutes: 40,
};

// Combos de demonstração: uma pizza + itens, preço fechado. days vazio = todo dia (0 = domingo).
export const combos = [
  { slug: "combo-casal", name: "Combo Casal", description: "Pizza média de até 2 sabores tradicionais e 2 refrigerantes.", image: "/images/promo/mesa.webp", size: "Média", groups: ["Tradicionais"], items: [["refrigerante-lata", 2]], priceCents: 5490, days: [] },
  { slug: "combo-familia", name: "Combo Família", description: "Pizza família de até 4 sabores, tradicionais ou especiais, e 4 refrigerantes.", image: "/images/promo/inteira.webp", size: "Família", groups: ["Tradicionais", "Especiais"], items: [["refrigerante-lata", 4]], priceCents: 8990, days: [] },
  { slug: "quarta-do-pepperoni", name: "Quarta da grande", description: "Só às quartas: pizza grande tradicional e um tiramisù.", image: "/images/promo/pepperoni.webp", size: "Grande", groups: ["Tradicionais"], items: [["tiramisu", 1]], priceCents: 6490, days: [3] },
  { slug: "doce-fim-de-semana", name: "Doce de fim de semana", description: "Sexta a domingo: pizza broto doce e um gelato.", image: "/images/promo/borda.webp", size: "Broto", groups: ["Doces"], items: [["gelato", 1]], priceCents: 3990, days: [5, 6, 0] },
] as const;
