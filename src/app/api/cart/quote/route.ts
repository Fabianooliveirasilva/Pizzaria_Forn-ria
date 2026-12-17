import { connection } from "next/server";
import { readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { quoteRequest } from "@/schemas/quote";
import { asApi } from "@/server/api-errors";
import { quoteCart } from "@/server/quote";

export const POST = route(
  async (request) => {
    await connection();
    const input = await readJson(request!, quoteRequest);
    const quote = await asApi(() => quoteCart(prisma(), input, new Date()));
    // identificadores internos do cupom e da zona ficam no servidor
    return { ...quote, couponId: undefined, zoneId: undefined };
  },
  { limit: 120 },
);
