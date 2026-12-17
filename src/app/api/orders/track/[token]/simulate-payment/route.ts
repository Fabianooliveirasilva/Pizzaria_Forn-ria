import { connection } from "next/server";
import { z } from "zod";
import { parseAuthEnv, paymentSimulationEnabled } from "@/lib/env";
import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { getOrderView } from "@/server/orders";
import { simulatePayment, webhookSecret } from "@/server/payments";

/** Botões "simular" da tela do pedido. Quem tem o link do pedido é quem pagaria. */
export const POST = route<RouteContext<"/api/orders/track/[token]/simulate-payment">>(
  async (request, context) => {
    await connection();
    if (!paymentSimulationEnabled()) throw new ApiError(404, "NOT_FOUND", "Recurso não encontrado.");
    const { result } = await readJson(request!, z.object({ result: z.enum(["approved", "rejected"]) }));
    const { token } = await context!.params;
    const secret = webhookSecret(parseAuthEnv(process.env).BETTER_AUTH_SECRET);
    if (!(await simulatePayment(prisma(), token, result, secret, new Date()))) {
      throw new ApiError(404, "NOT_FOUND", "Este pedido não tem pagamento online.");
    }
    return getOrderView(prisma(), token);
  },
  { limit: 30 },
);
