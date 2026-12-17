import type { PrismaClient } from "../src/generated/prisma/client";
import * as data from "./seed-data";

/** Idempotente: cria o que falta e nunca sobrescreve o que o admin já editou. */
export async function seed(db: PrismaClient): Promise<void> {
  const sizeIds: string[] = [];
  for (const [sortOrder, size] of data.sizes.entries()) {
    const row = await db.pizzaSize.upsert({ where: { name: size.name }, update: {}, create: { ...size, sortOrder } });
    sizeIds.push(row.id);
  }
  const pricesFor = (cents: number[]) => sizeIds.map((sizeId, i) => ({ sizeId, priceCents: cents[i]! }));

  const groupIds = new Map<string, string>();
  for (const [sortOrder, { name }] of data.groups.entries()) {
    const row = await db.flavorGroup.upsert({ where: { name }, update: {}, create: { name, sortOrder } });
    groupIds.set(name, row.id);
  }

  for (const [sortOrder, { group, image, featured, toppings, ...flavor }] of data.flavors.entries()) {
    await db.flavor.upsert({
      where: { slug: flavor.slug },
      update: {},
      create: {
        ...flavor,
        sortOrder,
        groupId: groupIds.get(group)!,
        imageUrl: image ? `/images/sabores/${image}.webp` : null,
        isFeatured: Boolean(featured),
        toppings: [...toppings],
        prices: { create: pricesFor(data.groups.find((g) => g.name === group)!.prices) },
      },
    });
  }

  for (const { slug, image, toppings } of data.flavors) {
    if (image) await db.flavor.updateMany({ where: { slug, imageUrl: null }, data: { imageUrl: `/images/sabores/${image}.webp` } });
    // ingredientes da animação: só preenche quem ainda não tem
    await db.flavor.updateMany({ where: { slug, toppings: { isEmpty: true } }, data: { toppings: [...toppings] } });
  }

  for (const [sortOrder, name] of data.crusts.entries()) {
    await db.crust.upsert({
      where: { name },
      update: {},
      create: { name, sortOrder, prices: { create: pricesFor(data.crustPrices) } },
    });
  }

  for (const [sortOrder, name] of data.doughs.entries()) {
    await db.dough.upsert({ where: { name }, update: {}, create: { name, sortOrder } });
  }

  const categoryIds = new Map<string, string>();
  for (const [sortOrder, category] of data.categories.entries()) {
    const row = await db.category.upsert({ where: { slug: category.slug }, update: {}, create: { ...category, sortOrder } });
    categoryIds.set(category.slug, row.id);
  }

  for (const [sortOrder, { category, ...product }] of data.products.entries()) {
    const imageUrl = `/images/produtos/${product.slug}.webp`;
    await db.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: { ...product, imageUrl, sortOrder, categoryId: categoryIds.get(category)! },
    });
    // completa quem ainda não tem foto, sem trocar uma escolhida no painel
    await db.product.updateMany({ where: { slug: product.slug, imageUrl: null }, data: { imageUrl } });
  }

  for (const [sortOrder, { slug, name, description, image, size, groups, items, priceCents, days }] of data.combos.entries()) {
    if (await db.combo.findUnique({ where: { slug } })) continue;
    const sizeRow = await db.pizzaSize.findUniqueOrThrow({ where: { name: size } });
    const products = await db.product.findMany({ where: { slug: { in: items.map(([s]) => s) } } });
    await db.combo.create({
      data: {
        slug,
        name,
        description,
        imageUrl: image,
        sizeId: sizeRow.id,
        priceCents,
        days: [...days],
        sortOrder,
        groups: { create: groups.map((g) => ({ groupId: groupIds.get(g)! })) },
        items: { create: items.map(([s, quantity]) => ({ productId: products.find((p) => p.slug === s)!.id, quantity })) },
      },
    });
  }

  for (const zone of data.deliveryZones) {
    await db.deliveryZone.upsert({ where: { name: zone.name }, update: {}, create: zone });
  }
  for (const coupon of data.coupons) {
    await db.coupon.upsert({ where: { code: coupon.code }, update: {}, create: coupon });
  }
  await db.storeSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, ...data.storeSettings } });
}
