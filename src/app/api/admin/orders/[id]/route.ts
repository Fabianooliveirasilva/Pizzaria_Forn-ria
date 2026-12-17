import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/require-user";
import { advanceOrder } from "@/server/admin";

const status = z.enum(["RECEIVED", "PREPARING", "IN_OVEN", "OUT_FOR_DELIVERY", "READY_FOR_PICKUP", "DELIVERED", "CANCELED"]);

export const PATCH = route<RouteContext<"/api/admin/orders/[id]">>(
  async (request, context) => {
    await requireApiAdmin(request!);
    const { from, to } = await readJson(request!, z.object({ from: status, to: status }));
    const result = await advanceOrder(prisma(), (await context!.params).id, from, to);
    if (result === "MISSING") throw new ApiError(404, "NOT_FOUND", "Pedido não encontrado.");
    if (result === "STALE") throw new ApiError(409, "STALE", "O pedido mudou em outra tela. A lista foi atualizada.");
    if (result === "UNPAID") throw new ApiError(409, "UNPAID", "Aguardando a confirmação do pagamento.");
    if (result === "INVALID") throw new ApiError(422, "INVALID_TRANSITION", "Essa mudança de status não é permitida.");
    return { ok: true };
  },
  { limit: 200 },
);
