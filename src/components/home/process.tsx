import Image from "next/image";

/** Sequência real de preparo: aqui a numeração tem sentido. Textos de demonstração do portfólio. */
const steps = [
  {
    title: "Farinha, água e quase nada de fermento",
    text: "Farinha italiana tipo 00, água fria, sal e uma pitada de fermento. A massa leva bastante água, o que deixa o miolo leve e cheio de bolhas.",
    fact: "65% de hidratação",
    image: "/images/processo/mistura.webp",
    alt: "Mãos misturando farinha e água sobre a bancada",
  },
  {
    title: "Sova até ficar lisa",
    text: "A massa é trabalhada até ganhar elasticidade. É essa rede de glúten que vai segurar o ar no forno.",
    fact: "Sovada à mão",
    image: "/images/processo/sova.webp",
    alt: "Massa sendo sovada à mão",
  },
  {
    title: "Maturação: o tempo faz o sabor",
    text: "Dividida em bolas, a massa descansa na câmara fria. Devagar, o fermento consome os açúcares, o amido se quebra e a massa fica mais saborosa, mais leve e mais fácil de digerir.",
    fact: "48 a 72 horas a 4 °C",
    image: "/images/processo/maturacao.webp",
    alt: "Bola de massa descansando, polvilhada de farinha",
    highlight: true,
  },
  {
    title: "Aberta à mão, sem rolo",
    text: "Os dedos empurram o ar do centro para a borda. É assim que nasce a borda alta e aerada, que rolo nenhum consegue fazer.",
    fact: "Uma pizza por vez",
    image: "/images/processo/abertura.webp",
    alt: "Pizzaiolo abrindo a massa com as mãos",
  },
  {
    title: "Molho e cobertura na hora",
    text: "Tomate pelado amassado à mão e os ingredientes do seu pedido, colocados só quando ele chega à cozinha.",
    fact: "Montada no pedido",
    image: "/images/processo/cobertura.webp",
    alt: "Molho de tomate sendo espalhado sobre a massa",
  },
  {
    title: "Forno a lenha",
    text: "Na pedra muito quente, a borda cresce em segundos e ganha as manchas escuras que dão o sabor de fogo.",
    fact: "Cerca de 90 segundos a 450 °C",
    image: "/images/casa/forno-poster.webp",
    alt: "Pizzas assando ao lado da lenha em brasa",
  },
];

export function Process() {
  return (
    <section id="como-fazemos" aria-labelledby="processo-titulo" className="border-t border-farinha/15">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <h2 id="processo-titulo" className="max-w-[18ch] font-display text-4xl font-medium sm:text-6xl">
          Como nasce a sua pizza
        </h2>
        <p className="mt-4 max-w-lg leading-relaxed text-cinza">Seis passos, dois dias. A maior parte do trabalho é esperar.</p>
        <ol className="mt-14 grid gap-16 lg:gap-24">
          {steps.map((step, index) => (
            <li key={step.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div className={`relative aspect-[3/2] overflow-hidden rounded-lg ${index % 2 ? "lg:order-2" : ""} ${step.highlight ? "lg:aspect-[4/3]" : ""}`}>
                <Image src={step.image} alt={step.alt} fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" />
              </div>
              <div className="max-w-lg">
                <p aria-hidden className="font-display text-7xl leading-none text-ouro/80 italic">
                  {index + 1}
                </p>
                <h3 className="mt-3 font-display text-3xl sm:text-4xl">{step.title}</h3>
                <p className="mt-4 leading-relaxed text-cinza">{step.text}</p>
                <p className={`mt-5 w-fit border-t pt-3 font-semibold ${step.highlight ? "border-ouro text-xl text-ouro" : "border-farinha/30"}`}>{step.fact}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
