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

  for (const [sortOrder, { group, image, ...flavor }] of data.flavors.entries()) {
    await db.flavor.upsert({
      where: { slug: flavor.slug },
      update: {},
      create: {
        ...flavor,
        sortOrder,
        groupId: groupIds.get(group)!,
        imageUrl: image ? `/images/sabores/${image}.webp` : null,
        isFeatured: image !== null,
        prices: { create: pricesFor(data.groups.find((g) => g.name === group)!.prices) },
      },
    });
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
    await db.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: { ...product, sortOrder, categoryId: categoryIds.get(category)! },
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
