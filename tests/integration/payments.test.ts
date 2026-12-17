import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { advanceOrder } from "@/server/admin";
import { cancelOrder, createOrder, getOrderView } from "@/server/orders";
import { PrismaPg } from "@prisma/adapter-pg";
import { handlePaymentEvent, signEvent, simulatePayment } from "@/server/payments";
import { freshDb } from "./fresh-db";

let db: PrismaClient;
const secret = "segredo-de-teste";
const now = new Date("2026-12-15T20:00:00-03:00");

beforeAll(async () => {
  db = await freshDb(inject("databaseUrl"));
});
beforeEach(async () => {
  await db.order.deleteMany();
  await db.webhookEvent.deleteMany();
});
afterAll(() => db.$disconnect());

async function place(paymentMethod: "PIX" | "CARD_ONLINE" = "PIX", online = true) {
  const soda = await db.product.findUniqueOrThrow({ where: { slug: "refrigerante-lata" } });
  const { token } = await createOrder(
    db,
    {
      items: [{ kind: "PRODUCT", productId: soda.id, quantity: 2 }],
      fulfillment: "PICKUP",
      customerName: "Paga Online",
      customerPhone: "12999990000",
      paymentMethod,
      expectedTotalCents: 1400,
    },
    now,
    null,
    { online },
  );
  const order = await db.order.findUniqueOrThrow({ where: { trackingToken: token }, include: { payments: true } });
  return { token, order, payment: order.payments[0]! };
}

const event = (providerId: string, patch: object = {}) =>
  JSON.stringify({ eventId: crypto.randomUUID(), providerId, status: "approved", amountCents: 1400, ...patch });
const deliver = (body: string, signature = signEvent(body, secret, now)) => handlePaymentEvent(db, body, signature, secret, now);
const statusOf = async (id: string) => (await db.order.findUniqueOrThrow({ where: { id } })).paymentStatus;

describe("pagamento simulado", () => {
  it("só existe quando a loja habilita o pagamento online", async () => {
    await expect(place("PIX", false)).rejects.toThrow("indisponível");
    const { payment } = await place();
    expect(payment).toMatchObject({ amountCents: 1400, status: "PENDING" });
    expect(payment.providerId).toMatch(/^sim_/);
  });

  it("a cozinha não começa antes de o pagamento ser confirmado", async () => {
    const { order, payment } = await place();
    expect(await advanceOrder(db, order.id, "RECEIVED", "PREPARING")).toBe("UNPAID");
    expect(await deliver(event(payment.providerId))).toBe("APPLIED");
    expect(await statusOf(order.id)).toBe("PAID");
    expect(await advanceOrder(db, order.id, "RECEIVED", "PREPARING")).toBe("OK");
  });

  it.each([
    ["assinatura errada", (body: string) => signEvent(body, "outro-segredo", now)],
    ["corpo alterado depois de assinado", () => signEvent("{}", secret, now)],
    ["assinatura antiga", (body: string) => signEvent(body, secret, new Date(now.getTime() - 10 * 60_000))],
    ["sem assinatura", () => ""],
  ])("recusa %s", async (_name, sign) => {
    const { order, payment } = await place();
    const body = event(payment.providerId);
    expect(await deliver(body, sign(body))).toBe("BAD_SIGNATURE");
    expect(await statusOf(order.id)).toBe("PENDING");
  });

  it("um aviso repetido não tem efeito, e um valor diferente é recusado", async () => {
    const { order, payment } = await place();
    expect(await deliver(event(payment.providerId, { amountCents: 1 }))).toBe("MISMATCH");
    expect(await statusOf(order.id)).toBe("PENDING");

    const body = event(payment.providerId);
    expect(await deliver(body)).toBe("APPLIED");
    expect(await deliver(body)).toBe("DUPLICATE");
    expect(await deliver(event(payment.providerId, { status: "rejected" }))).toBe("IGNORED");
    expect(await statusOf(order.id)).toBe("PAID");
    expect(await deliver(event("sim_inexistente"))).toBe("MISMATCH");
  });

  it("depois de uma recusa ainda é possível pagar", async () => {
    const { token } = await place("CARD_ONLINE");
    await simulatePayment(db, token, "rejected", secret, now);
    expect((await getOrderView(db, token))?.paymentStatus).toBe("FAILED");
    await simulatePayment(db, token, "approved", secret, now);
    expect((await getOrderView(db, token))?.paymentStatus).toBe("PAID");
  });

  it("pagamento aprovado de um pedido cancelado é estornado", async () => {
    const { token, order, payment } = await place();
    await cancelOrder(db, token);
    expect(await deliver(event(payment.providerId))).toBe("APPLIED");
    expect(await statusOf(order.id)).toBe("REFUNDED");
  });

  it("o cancelamento pela loja estorna o que estava pago", async () => {
    const { order, payment } = await place();
    await deliver(event(payment.providerId));
    expect(await advanceOrder(db, order.id, "RECEIVED", "CANCELED")).toBe("OK");
    expect(await statusOf(order.id)).toBe("REFUNDED");
  });

  it("cancelamento que chega no meio do processamento de um pagamento nunca deixa pedido cancelado e pago", async () => {
    const { token, order, payment } = await place();
    // um segundo cliente de banco faz o papel do cliente que cancela "ao mesmo tempo"
    const other = new PrismaClient({ adapter: new PrismaPg({ connectionString: inject("databaseUrl") }) });
    let canceled = false;
    const racing = db.$extends({
      query: {
        payment: {
          // o cancelamento confirma depois de o aviso ter lido o pedido e antes de ele gravar o resultado
          async updateMany({ args, query }) {
            if (!canceled) {
              canceled = true;
              await cancelOrder(other, token);
            }
            return query(args);
          },
        },
      },
    }) as unknown as PrismaClient;

    const body = event(payment.providerId);
    await handlePaymentEvent(racing, body, signEvent(body, secret, now), secret, now);
    await other.$disconnect();

    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved.status).toBe("CANCELED");
    expect(saved.paymentStatus).toBe("REFUNDED");
    expect((await db.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe("REFUNDED");
  });
});
