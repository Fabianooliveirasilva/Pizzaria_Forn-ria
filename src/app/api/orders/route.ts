import { connection } from "next/server";
import { readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { orderRequest } from "@/schemas/order";
import { asApi } from "@/server/api-errors";
import { createOrder } from "@/server/orders";

export const POST = route(
  async (request) => {
    await connection();
    const input = await readJson(request!, orderRequest);
    return asApi(() => createOrder(prisma(), input, new Date()));
  },
  { limit: 20 },
);
