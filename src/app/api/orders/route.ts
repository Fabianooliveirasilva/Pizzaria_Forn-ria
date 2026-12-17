import { connection } from "next/server";
import { readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { orderRequest } from "@/schemas/order";
import { paymentSimulationEnabled } from "@/lib/env";
import { sessionFrom } from "@/lib/auth";
import { asApi } from "@/server/api-errors";
import { createOrder } from "@/server/orders";

export const POST = route(
  async (request) => {
    await connection();
    const input = await readJson(request!, orderRequest);
    // o dono do pedido vem da sessão, nunca do corpo
    const session = await sessionFrom(request!);
    return asApi(() => createOrder(prisma(), input, new Date(), session?.user.id, { online: paymentSimulationEnabled() }));
  },
  { limit: 20 },
);
