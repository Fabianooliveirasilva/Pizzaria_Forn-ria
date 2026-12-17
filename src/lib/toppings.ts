/** Ingredientes que têm desenho na animação de montagem. Bases cobrem a massa; os demais caem por cima. */
export const toppingLabels = {
  "molho-tomate": "Molho de tomate",
  "molho-branco": "Molho branco",
  "base-chocolate": "Chocolate (base)",
  mucarela: "Muçarela",
  manjericao: "Manjericão",
  "tomate-cereja": "Tomate-cereja",
  calabresa: "Calabresa",
  cebola: "Cebola",
  "cebola-roxa": "Cebola roxa",
  azeitona: "Azeitona",
  bacon: "Bacon",
  pepperoni: "Pepperoni",
  presunto: "Presunto",
  parma: "Presunto de Parma",
  ovo: "Ovo",
  frango: "Frango",
  rucula: "Rúcula",
  parmesao: "Parmesão",
  cogumelo: "Cogumelo",
  linguica: "Linguiça",
  abobrinha: "Abobrinha",
  pimentao: "Pimentão",
  oregano: "Orégano",
  "cheiro-verde": "Cheiro-verde",
  morango: "Morango",
  "chocolate-branco": "Chocolate branco",
  confete: "Confete",
  marshmallow: "Marshmallow",
  banana: "Banana",
  canela: "Canela",
} as const;

export type Topping = keyof typeof toppingLabels;
export const toppingKeys = Object.keys(toppingLabels) as Topping[];
export const BASES: Topping[] = ["molho-tomate", "molho-branco", "base-chocolate"];
