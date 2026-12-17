/** Cadastros do painel: cada recurso define o que aceita e como grava. A autorização fica na rota. */
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { slugify } from "@/lib/site";
import { toppingKeys } from "@/lib/toppings";

const name = (max = 80) => z.string().trim().min(1, "Preencha este campo.").max(max, "Texto muito longo.");
const id = z.string().min(1).max(40);
const cents = z.int("Informe um valor.").min(0).max(1_000_000);
const count = z.int("Informe um número.").min(0).max(10_000);
const sortOrder = count.default(0);
/** Só arquivos do próprio site. */
const image = z.string().regex(/^\/(images|media)\/[\w-]+(\/[\w-]+)*\.webp$/, "Imagem inválida.").nullable();
const prices = z.record(id, cents);
const date = z.iso.datetime({ offset: true }).nullable().default(null);

export interface Resource {
  schema: z.ZodType;
  list: (db: PrismaClient) => Promise<Array<Record<string, unknown> & { id: string }>>;
  create: (db: PrismaClient, input: never) => Promise<{ id: string }>;
  update: (db: PrismaClient, id: string, input: never) => Promise<unknown>;
  remove?: (db: PrismaClient, id: string) => Promise<unknown>;
}

const define = <T>(resource: {
  schema: z.ZodType<T>;
  list: Resource["list"];
  create: (db: PrismaClient, input: T) => Promise<{ id: string }>;
  update: (db: PrismaClient, id: string, input: T) => Promise<unknown>;
  remove?: Resource["remove"];
}) => resource as unknown as Resource & { create: (db: PrismaClient, input: unknown) => Promise<{ id: string }>; update: (db: PrismaClient, id: string, input: unknown) => Promise<unknown> };

const priceRows = (map: Record<string, number>) => Object.entries(map).map(([sizeId, priceCents]) => ({ sizeId, priceCents }));
const priceMap = (rows: Array<{ sizeId: string; priceCents: number }>) => Object.fromEntries(rows.map((r) => [r.sizeId, r.priceCents]));
/** Excluído libera o nome e o endereço para um cadastro novo. */
const retired = (slug: string, recordId: string) => `${slug}--${recordId}`.slice(0, 80);

const flavors = define({
  schema: z.object({
    name: name(),
    ingredients: name(300),
    groupId: id,
    imageUrl: image,
    isAvailable: z.boolean(),
    isFeatured: z.boolean(),
    toppings: z.array(z.enum(toppingKeys)).max(10).default([]),
    sortOrder,
    prices,
  }),
  list: async (db) =>
    (await db.flavor.findMany({ where: { deletedAt: null }, include: { prices: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] })).map(
      ({ id, name, ingredients, groupId, imageUrl, isAvailable, isFeatured, toppings, sortOrder, prices }) => ({
        id, name, ingredients, groupId, imageUrl, isAvailable, isFeatured, toppings, sortOrder, prices: priceMap(prices),
      }),
    ),
  create: (db, { prices, ...data }) => db.flavor.create({ data: { ...data, slug: slugify(data.name), prices: { create: priceRows(prices) } } }),
  update: (db, id, { prices, ...data }) =>
    // o slug não muda na edição: links continuam valendo
    db.flavor.update({ where: { id, deletedAt: null }, data: { ...data, prices: { deleteMany: {}, create: priceRows(prices) } } }),
  remove: async (db, id) => {
    const flavor = await db.flavor.findUniqueOrThrow({ where: { id, deletedAt: null } });
    await db.flavor.update({ where: { id }, data: { deletedAt: new Date(), slug: retired(flavor.slug, id) } });
  },
});

const sizes = define({
  schema: z.object({
    name: name(40),
    diameterCm: z.int().min(10).max(80),
    slices: z.int().min(1).max(32),
    maxFlavors: z.int().min(1, "De 1 a 4.").max(4, "De 1 a 4."),
    active: z.boolean(),
    sortOrder,
  }),
  list: (db) => db.pizzaSize.findMany({ orderBy: { sortOrder: "asc" } }),
  create: (db, data) => db.pizzaSize.create({ data }),
  update: (db, id, data) => db.pizzaSize.update({ where: { id }, data }),
});

const crusts = define({
  schema: z.object({ name: name(40), active: z.boolean(), sortOrder, prices }),
  list: async (db) =>
    (await db.crust.findMany({ include: { prices: true }, orderBy: { sortOrder: "asc" } })).map((c) => ({ ...c, prices: priceMap(c.prices) })),
  create: (db, { prices, ...data }) => db.crust.create({ data: { ...data, prices: { create: priceRows(prices) } } }),
  update: (db, id, { prices, ...data }) => db.crust.update({ where: { id }, data: { ...data, prices: { deleteMany: {}, create: priceRows(prices) } } }),
});

const doughs = define({
  schema: z.object({ name: name(40), active: z.boolean(), sortOrder }),
  list: (db) => db.dough.findMany({ orderBy: { sortOrder: "asc" } }),
  create: (db, data) => db.dough.create({ data }),
  update: (db, id, data) => db.dough.update({ where: { id }, data }),
});

const groups = define({
  schema: z.object({ name: name(40), sortOrder }),
  list: (db) => db.flavorGroup.findMany({ orderBy: { sortOrder: "asc" } }),
  create: (db, data) => db.flavorGroup.create({ data }),
  update: (db, id, data) => db.flavorGroup.update({ where: { id }, data }),
  // o banco recusa enquanto houver sabor no grupo
  remove: (db, id) => db.flavorGroup.delete({ where: { id } }),
});

const products = define({
  schema: z.object({ name: name(), description: name(300), priceCents: cents, categoryId: id, imageUrl: image, isAvailable: z.boolean(), sortOrder }),
  list: (db) => db.product.findMany({ where: { deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  create: (db, data) => db.product.create({ data: { ...data, slug: slugify(data.name) } }),
  update: (db, id, data) => db.product.update({ where: { id, deletedAt: null }, data }),
  remove: async (db, id) => {
    const product = await db.product.findUniqueOrThrow({ where: { id, deletedAt: null } });
    await db.product.update({ where: { id }, data: { deletedAt: new Date(), slug: retired(product.slug, id) } });
  },
});

const categories = define({
  schema: z.object({ name: name(60), active: z.boolean(), sortOrder }),
  list: (db) => db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  create: (db, data) => db.category.create({ data: { ...data, slug: slugify(data.name) } }),
  update: (db, id, data) => db.category.update({ where: { id }, data }),
});

const coupons = define({
  schema: z
    .object({
      code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/, "Use de 3 a 30 letras e números."),
      description: name(140),
      type: z.enum(["PERCENT", "FIXED"]),
      value: z.int().min(1, "Informe o valor.").max(1_000_000),
      minOrderCents: cents,
      maxUses: z.int().min(1).max(1_000_000).nullable(),
      startsAt: date,
      expiresAt: date,
      active: z.boolean(),
      isPublic: z.boolean(),
    })
    .refine((c) => c.type !== "PERCENT" || c.value <= 100, { path: ["value"], message: "No máximo 100%." })
    .refine((c) => !c.startsAt || !c.expiresAt || c.startsAt < c.expiresAt, { path: ["expiresAt"], message: "Deve ser depois do início." }),
  list: (db) => db.coupon.findMany({ orderBy: { code: "asc" } }),
  create: (db, data) => db.coupon.create({ data }),
  update: (db, id, data) => db.coupon.update({ where: { id }, data }),
});

const zones = define({
  schema: z.object({
    name: name(60),
    neighborhoods: z.array(name(80)).min(1, "Informe ao menos um bairro.").max(100),
    feeCents: cents,
    etaMinutes: z.int().min(1, "Informe o tempo.").max(600),
    active: z.boolean(),
  }),
  list: (db) => db.deliveryZone.findMany({ orderBy: { name: "asc" } }),
  create: (db, data) => db.deliveryZone.create({ data }),
  update: (db, id, data) => db.deliveryZone.update({ where: { id }, data }),
  remove: (db, id) => db.deliveryZone.delete({ where: { id } }),
});

const combos = define({
  schema: z.object({
    name: name(),
    description: name(300),
    imageUrl: image,
    sizeId: id,
    groupIds: z.array(id).min(1, "Escolha ao menos um grupo de sabores.").max(20),
    /** id do produto -> quantidade; zero fica de fora */
    items: z.record(id, z.int().min(0).max(20)).transform((map) => Object.entries(map).filter(([, quantity]) => quantity > 0)),
    priceCents: cents,
    days: z.array(z.int().min(0).max(6)).max(7),
    active: z.boolean(),
    sortOrder,
  }),
  list: async (db) =>
    (await db.combo.findMany({ where: { deletedAt: null }, include: { groups: true, items: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] })).map(
      ({ groups, items, ...combo }) => ({
        ...combo,
        groupIds: groups.map((g) => g.groupId),
        items: Object.fromEntries(items.map((i) => [i.productId, i.quantity])),
      }),
    ),
  create: (db, { groupIds, items, ...data }) =>
    db.combo.create({
      data: {
        ...data,
        slug: slugify(data.name),
        groups: { create: groupIds.map((groupId) => ({ groupId })) },
        items: { create: items.map(([productId, quantity]) => ({ productId, quantity })) },
      },
    }),
  update: (db, id, { groupIds, items, ...data }) =>
    db.combo.update({
      where: { id, deletedAt: null },
      data: {
        ...data,
        groups: { deleteMany: {}, create: groupIds.map((groupId) => ({ groupId })) },
        items: { deleteMany: {}, create: items.map(([productId, quantity]) => ({ productId, quantity })) },
      },
    }),
  remove: async (db, id) => {
    const combo = await db.combo.findUniqueOrThrow({ where: { id, deletedAt: null } });
    await db.combo.update({ where: { id }, data: { deletedAt: new Date(), slug: retired(combo.slug, id) } });
  },
});

export const resources: Record<string, ReturnType<typeof define>> = {
  combos,
  flavors, sizes, crusts, doughs, groups, products, categories, coupons, zones,
};
