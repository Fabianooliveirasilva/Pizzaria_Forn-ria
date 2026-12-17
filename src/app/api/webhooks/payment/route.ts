import { connection } from "next/server";
import { parseAuthEnv, paymentSimulationEnabled } from "@/lib/env";
import { ApiError, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { handlePaymentEvent, webhookSecret } from "@/server/payments";

export const POST = route(
  async (request) => {
    await connection();
    if (!paymentSimulationEnabled()) throw new ApiError(404, "NOT_FOUND", "Recurso não encontrado.");
    const body = await request!.text();
    if (body.length > 2_000) throw new ApiError(413, "TOO_LARGE", "Requisição grande demais.");
    const secret = webhookSecret(parseAuthEnv(process.env).BETTER_AUTH_SECRET);
    const result = await handlePaymentEvent(prisma(), body, request!.headers.get("x-signature") ?? "", secret, new Date());
    if (result === "BAD_SIGNATURE") throw new ApiError(401, "BAD_SIGNATURE", "Assinatura inválida.");
    if (result === "MISMATCH") throw new ApiError(422, "MISMATCH", "Aviso não confere com nenhuma cobrança.");
    return { result };
  },
  { limit: 60 },
);
