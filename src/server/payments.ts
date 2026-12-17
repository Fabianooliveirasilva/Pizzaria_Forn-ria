/**
 * Pagamento SIMULADO, desenhado como um provedor real: a confirmação chega por um aviso assinado,
 * processado uma única vez e conferido com o valor cobrado. Nenhum dado de cartão é recebido.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

const TOLERANCE_MS = 5 * 60_000;

const paymentEvent = z.object({
  eventId: z.string().min(8).max(64),
  providerId: z.string().min(1).max(64),
  status: z.enum(["approved", "rejected"]),
  amountCents: z.int().nonnegative(),
});

const hmac = (text: string, secret: string) => createHmac("sha256", secret).update(text).digest("hex");

/** Segredo próprio dos avisos, derivado do segredo do servidor. */
export const webhookSecret = (serverSecret: string) => hmac("payment-webhook", serverSecret);

export const signEvent = (body: string, secret: string, now: Date) => `ts=${now.getTime()},v1=${hmac(`${now.getTime()}.${body}`, secret)}`;

function validSignature(body: string, signature: string, secret: string, now: Date): boolean {
  const match = /^ts=(\d+),v1=([a-f0-9]{64})$/.exec(signature);
  if (!match || Math.abs(now.getTime() - Number(match[1])) > TOLERANCE_MS) return false;
  return timingSafeEqual(Buffer.from(match[2]!, "hex"), Buffer.from(hmac(`${match[1]}.${body}`, secret), "hex"));
}

export type EventResult = "APPLIED" | "DUPLICATE" | "IGNORED" | "MISMATCH" | "BAD_SIGNATURE";

export async function handlePaymentEvent(db: PrismaClient, body: string, signature: string, secret: string, now: Date): Promise<EventResult> {
  if (!validSignature(body, signature, secret, now)) return "BAD_SIGNATURE";
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return "MISMATCH";
  }
  const parsed = paymentEvent.safeParse(json);
  if (!parsed.success) return "MISMATCH";
  const event = parsed.data;

  return db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { providerId: event.providerId }, });
    if (!payment || payment.amountCents !== event.amountCents) return "MISMATCH";

    // a chave primária do aviso garante que ele só conta uma vez, mesmo em paralelo
    const { count } = await tx.webhookEvent.createMany({ data: { eventId: event.eventId }, skipDuplicates: true });
    if (count === 0) return "DUPLICATE";

    let status: "PAID" | "FAILED" | "REFUNDED" = event.status === "rejected" ? "FAILED" : "PAID";
    // um pagamento já concluído não volta atrás
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { in: ["PENDING", "FAILED"] } },
      data: { status },
    });
    if (updated.count === 0) return "IGNORED";

    // A condição no próprio UPDATE vale mesmo que o cliente cancele entre a leitura e a gravação:
    // pedido já cancelado não vira "pago", e um pagamento aprovado dele é estornado.
    const marked = await tx.order.updateMany({
      where: { id: payment.orderId, ...(status === "PAID" && { status: { not: "CANCELED" } }) },
      data: { paymentStatus: status },
    });
    if (marked.count === 0) {
      status = "REFUNDED";
      await tx.payment.update({ where: { id: payment.id }, data: { status } });
      await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: status } });
    }
    return "APPLIED";
  });
}

/** Faz o papel do provedor: monta o aviso, assina e entrega pelo mesmo caminho do webhook. */
export async function simulatePayment(db: PrismaClient, token: string, result: "approved" | "rejected", secret: string, now: Date) {
  const payment = await db.payment.findFirst({ where: { order: { trackingToken: token } } });
  if (!payment) return null;
  const body = JSON.stringify({
    eventId: crypto.randomUUID(),
    providerId: payment.providerId,
    status: result,
    amountCents: payment.amountCents,
  });
  return handlePaymentEvent(db, body, signEvent(body, secret, now), secret, now);
}
