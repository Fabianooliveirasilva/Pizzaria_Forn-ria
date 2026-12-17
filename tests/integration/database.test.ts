import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { freshDb } from "./fresh-db";
import { pricePizza } from "@/server/pizza-pricing";
import { toPizzaCatalog } from "@/server/catalog-map";
import { pizzaCatalogQuery } from "@/server/catalog-query";
import { quoteCart } from "@/server/quote";
import { publicMenu } from "@/server/menu";
import { seed } from "../../prisma/seed-lib";

let db: PrismaClient;

beforeAll(async () => {
  db = await freshDb(inject("databaseUrl"));
});

afterAll(() => db.$disconnect());

describe("seed", () => {
  it("cria os quatro tamanhos com os limites de sabores das regras", async () => {
    const sizes = await db.pizzaSize.findMany({ orderBy: { sortOrder: "asc" } });
    expect(sizes.map((s) => [s.name, s.diameterCm, s.slices, s.maxFlavors])).toEqual([
      ["Broto", 25, 4, 1],
      ["Média", 30, 6, 2],
      ["Grande", 35, 8, 3],
      ["Família", 40, 12, 4],
    ]);
  });

  it("pode rodar de novo sem duplicar nem desfazer edições", async () => {
    const before = await db.flavorPrice.count();
    const flavor = await db.flavor.findUniqueOrThrow({ where: { slug: "margherita" } });
    await db.flavorPrice.updateMany({ where: { flavorId: flavor.id }, data: { priceCents: 12345 } });
    await db.storeSettings.update({ where: { id: 1 }, data: { pricingMode: "HIGHEST" } });

    await seed(db);

    expect(await db.flavorPrice.count()).toBe(before);
    expect((await db.flavorPrice.findFirstOrThrow({ where: { flavorId: flavor.id } })).priceCents).toBe(12345);
    expect((await db.storeSettings.findUniqueOrThrow({ where: { id: 1 } })).pricingMode).toBe("HIGHEST");
  });

  it("o catálogo lido do banco precifica uma meio a meio pela média", async () => {
    const catalog = toPizzaCatalog(await pizzaCatalogQuery(db));
    const size = catalog.sizes.find((s) => s.name === "Grande")!;
    const [calabresa, parma] = ["Calabresa", "Parma e rúcula"].map((n) => catalog.flavors.find((f) => f.name === n)!);
    const line = pricePizza(
      catalog,
      { sizeId: size.id, flavorIds: [calabresa!.id, parma!.id], doughId: catalog.doughs[0]!.id, quantity: 1 },
      "AVERAGE",
    );
    expect(line.unitPriceCents).toBe((5800 + 6900) / 2);
  });

  it("um sabor excluído sai do catálogo", async () => {
    await db.flavor.update({ where: { slug: "calabresa" }, data: { deletedAt: new Date() } });
    const catalog = toPizzaCatalog(await pizzaCatalogQuery(db));
    expect(catalog.flavors.map((f) => f.name)).not.toContain("Calabresa");
  });
});

describe("integridade no banco", () => {
  it("recusa preço negativo", async () => {
    await expect(db.flavorPrice.updateMany({ data: { priceCents: -1 } })).rejects.toThrow();
  });
});

describe("cardápio público", () => {
  it("expõe só o necessário, sem itens inativos nem campos internos", async () => {
    await db.crust.update({ where: { name: "Cheddar" }, data: { active: false } });
    const categories = await db.category.findMany({ include: { products: true } });
    const menu = publicMenu(await pizzaCatalogQuery(db), categories);

    expect(menu.crusts.map((c) => c.name)).not.toContain("Cheddar");
    expect(menu.flavors[0]).toEqual({
      id: expect.any(String),
      slug: "margherita",
      name: "Margherita",
      group: "Tradicionais",
      groupId: expect.any(String),
      ingredients: expect.any(String),
      imageUrl: "/images/sabores/margherita.webp",
      available: true,
      featured: true,
      toppings: expect.any(Array),
      prices: expect.any(Object),
    });
    expect(JSON.stringify(menu)).not.toMatch(/deletedAt|createdAt|updatedAt|sortOrder/);
  });
});

describe("cotação", () => {
  it("usa o preço atual do banco e a regra configurada na loja", async () => {
    const size = await db.pizzaSize.findUniqueOrThrow({ where: { name: "Grande" } });
    const dough = await db.dough.findFirstOrThrow();
    const ids = await db.flavor.findMany({ where: { slug: { in: ["mucarela", "parma-rucula"] } }, orderBy: { sortOrder: "asc" } });
    const items = [{ kind: "PIZZA" as const, sizeId: size.id, doughId: dough.id, flavorIds: ids.map((f) => f.id), quantity: 1 }];

    await db.storeSettings.update({ where: { id: 1 }, data: { pricingMode: "AVERAGE" } });
    expect((await quoteCart(db, { items }, new Date())).subtotalCents).toBe(6350);

    await db.storeSettings.update({ where: { id: 1 }, data: { pricingMode: "HIGHEST" } });
    expect(await quoteCart(db, { items }, new Date())).toMatchObject({ subtotalCents: 6900, pricingMode: "HIGHEST" });
  });
});
