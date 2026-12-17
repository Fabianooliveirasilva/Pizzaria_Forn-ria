import { z } from "zod";
import { readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/require-user";
import { openingWindows, parseOpeningHours } from "@/server/hours";

const settings = z.object({
  acceptsOrders: z.boolean(),
  minOrderCents: z.int().min(0).max(1_000_000),
  prepMinutes: z.int().min(1).max(600),
  pricingMode: z.enum(["AVERAGE", "HIGHEST"]),
  openingHours: openingWindows,
});

export const GET = route(async (request) => {
  await requireApiAdmin(request!);
  const row = await prisma().storeSettings.findUniqueOrThrow({ where: { id: 1 } });
  return {
    acceptsOrders: row.acceptsOrders,
    minOrderCents: row.minOrderCents,
    prepMinutes: row.prepMinutes,
    pricingMode: row.pricingMode,
    openingHours: parseOpeningHours(row.openingHours),
  };
});

export const PUT = route(
  async (request) => {
    await requireApiAdmin(request!);
    const data = await readJson(request!, settings);
    await prisma().storeSettings.update({ where: { id: 1 }, data });
    return { ok: true };
  },
  { limit: 60 },
);
