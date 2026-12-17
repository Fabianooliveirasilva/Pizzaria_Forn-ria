import { connection } from "next/server";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { asApi } from "@/server/api-errors";
import { cancelOrder, getOrderView } from "@/server/orders";

export const POST = route<RouteContext<"/api/orders/track/[token]/cancel">>(
  async (_request, context) => {
    await connection();
    const { token } = await context!.params;
    await asApi(() => cancelOrder(prisma(), token));
    return getOrderView(prisma(), token);
  },
  { limit: 20 },
);
