import { connection } from "next/server";
import { ApiError, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { getOrderView } from "@/server/orders";

export const GET = route<RouteContext<"/api/orders/track/[token]">>(
  async (_request, context) => {
    await connection();
    const { token } = await context!.params;
    const order = await getOrderView(prisma(), token);
    if (!order) throw new ApiError(404, "NOT_FOUND", "Pedido não encontrado.");
    return order;
  },
  { limit: 120 },
);
