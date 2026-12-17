import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { comboQuery, pizzaCatalogQuery } from "./catalog-query";
import { describeStatus, parseOpeningHours, weeklyHours } from "./hours";
import { publicCombos, publicMenu } from "./menu";
import { evaluateCoupon } from "./pricing";

/** Dados da vitrine, lidos a cada requisição (uma vez por requisição). Nunca roda no build. */
export const getMenu = cache(async () => {
  await connection();
  const db = prisma();
  const [catalog, categories, combos] = await Promise.all([
    pizzaCatalogQuery(db),
    db.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      include: { products: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } } },
    }),
    comboQuery(db),
  ]);
  return { ...publicMenu(catalog, categories), combos: publicCombos(combos, catalog, new Date()) };
});

export type Menu = Awaited<ReturnType<typeof getMenu>>;
export type MenuFlavor = Menu["flavors"][number];

export const getStore = cache(async () => {
  await connection();
  const db = prisma();
  const now = new Date();
  const [settings, zones, coupons] = await Promise.all([
    db.storeSettings.findUniqueOrThrow({ where: { id: 1 } }),
    db.deliveryZone.findMany({ where: { active: true }, orderBy: { feeCents: "asc" } }),
    db.coupon.findMany({ where: { isPublic: true, active: true }, orderBy: { code: "asc" } }),
  ]);
  const hours = parseOpeningHours(settings.openingHours);
  return {
    city: settings.city,
    pricingMode: settings.pricingMode,
    minOrderCents: settings.minOrderCents,
    prepMinutes: settings.prepMinutes,
    hours,
    week: weeklyHours(hours),
    status: describeStatus(now, hours, settings.acceptsOrders),
    zones: zones.map(({ name, neighborhoods, feeCents, etaMinutes }) => ({ name, neighborhoods, feeCents, etaMinutes })),
    // só divulga cupom que seria aceito agora
    coupons: coupons
      .filter((c) => evaluateCoupon(c, c.minOrderCents, now).ok)
      .map(({ code, description }) => ({ code, description })),
  };
});
