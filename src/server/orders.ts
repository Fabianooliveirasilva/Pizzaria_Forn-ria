import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import type { OrderRequest } from "@/schemas/order";
import { describeStatus, parseOpeningHours } from "./hours";
import { quoteCart } from "./quote";

export class OrderError extends Error {
  constructor(
    public code:
      | "STORE_CLOSED"
      | "UNAVAILABLE_AREA"
      | "BELOW_MINIMUM"
      | "COUPON_REJECTED"
      | "PRICE_CHANGED"
      | "INVALID_CHANGE"
      | "CANNOT_CANCEL"
      | "PAYMENT_UNAVAILABLE",
    message: string,
  ) {
    super(message);
  }
}

/** Recalcula tudo no servidor e grava em uma transação. */
export async function createOrder(
  db: PrismaClient,
  input: OrderRequest,
  now: Date,
  userId: string | null = null,
  options: { online?: boolean } = {},
) {
  const online = input.paymentMethod === "PIX" || input.paymentMethod === "CARD_ONLINE";
  if (online && !options.online) throw new OrderError("PAYMENT_UNAVAILABLE", "Pagamento online indisponível.");
  const settings = await db.storeSettings.findUniqueOrThrow({ where: { id: 1 } });
  const status = describeStatus(now, parseOpeningHours(settings.openingHours), settings.acceptsOrders);
  if (!status.open) throw new OrderError("STORE_CLOSED", `Não dá para pedir agora. ${status.label}.`);

  const delivery = input.fulfillment === "DELIVERY";
  const quote = await quoteCart(db, input, now);
  if (delivery && !quote.zoneId) throw new OrderError("UNAVAILABLE_AREA", "Ainda não entregamos nesse bairro.");
  if (quote.belowMinimum) throw new OrderError("BELOW_MINIMUM", "O pedido está abaixo do mínimo para entrega.");
  if (quote.coupon && !quote.coupon.ok) throw new OrderError("COUPON_REJECTED", quote.coupon.message);
  if (quote.totalCents !== input.expectedTotalCents) {
    throw new OrderError("PRICE_CHANGED", "O preço mudou. Confira o novo total antes de confirmar.");
  }
  const changeForCents = input.paymentMethod === "CASH" ? (input.changeForCents ?? null) : null;
  if (changeForCents !== null && changeForCents < quote.totalCents) {
    throw new OrderError("INVALID_CHANGE", "O valor para troco é menor que o total.");
  }

  const token = randomBytes(24).toString("base64url");

  await db.$transaction(async (tx) => {
    if (quote.couponId) {
      // atômico: só incrementa se ainda houver uso disponível
      const { count } = await tx.coupon.updateMany({
        where: { id: quote.couponId, active: true, OR: [{ maxUses: null }, { usesCount: { lt: tx.coupon.fields.maxUses } }] },
        data: { usesCount: { increment: 1 } },
      });
      if (count === 0) throw new OrderError("COUPON_REJECTED", "Este cupom atingiu o limite de usos.");
    }

    const order = await tx.order.create({
      data: {
        trackingToken: token,
        userId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        fulfillment: input.fulfillment,
        ...(delivery && {
          neighborhood: input.neighborhood,
          street: input.street,
          addressNumber: input.addressNumber,
          complement: input.complement || null,
          reference: input.reference || null,
          deliveryZoneId: quote.zoneId,
        }),
        paymentMethod: input.paymentMethod,
        changeForCents,
        subtotalCents: quote.subtotalCents,
        discountCents: quote.discountCents,
        deliveryFeeCents: quote.deliveryFeeCents,
        totalCents: quote.totalCents,
        couponId: quote.couponId,
        events: { create: { status: "RECEIVED" } },
        items: {
          create: quote.items.map((line) =>
            line.kind === "COMBO"
              ? {
                  kind: line.kind,
                  name: line.name,
                  comboId: line.comboId,
                  includes: line.includes,
                  sizeName: line.sizeName,
                  doughName: line.doughName,
                  crustName: line.crustName,
                  crustPriceCents: line.crustPriceCents,
                  unitPriceCents: line.unitPriceCents,
                  quantity: line.quantity,
                  lineTotalCents: line.lineTotalCents,
                  notes: line.notes,
                  flavors: {
                    create: line.flavors.map((flavor, position) => ({
                      position,
                      flavorId: flavor.flavorId,
                      flavorName: flavor.name,
                      priceCents: flavor.priceCents,
                    })),
                  },
                }
              : line.kind === "PRODUCT"
              ? {
                  kind: line.kind,
                  name: line.productName,
                  productId: line.productId,
                  unitPriceCents: line.unitPriceCents,
                  quantity: line.quantity,
                  lineTotalCents: line.lineTotalCents,
                }
              : {
                  kind: line.kind,
                  name: `Pizza ${line.sizeName}`,
                  sizeName: line.sizeName,
                  doughName: line.doughName,
                  crustName: line.crustName,
                  crustPriceCents: line.crustPriceCents,
                  unitPriceCents: line.unitPriceCents,
                  quantity: line.quantity,
                  lineTotalCents: line.lineTotalCents,
                  notes: line.notes,
                  flavors: {
                    create: line.flavors.map((flavor, position) => ({
                      position,
                      flavorId: flavor.flavorId,
                      flavorName: flavor.name,
                      priceCents: flavor.priceCents,
                    })),
                  },
                },
          ),
        },
      },
    });
    if (online) {
      await tx.payment.create({
        data: { orderId: order.id, providerId: `sim_${randomBytes(16).toString("hex")}`, amountCents: quote.totalCents },
      });
    }
    if (quote.couponId) await tx.couponUsage.create({ data: { orderId: order.id, couponId: quote.couponId } });
  });

  return { token };
}

/** O que quem tem o link pode ver: sem telefone, rua ou identificadores internos. */
export async function getOrderView(db: PrismaClient, token: string) {
  const order = await db.order.findUnique({
    where: { trackingToken: token },
    include: {
      items: { include: { flavors: { orderBy: { position: "asc" }, include: { flavor: { select: { imageUrl: true, toppings: true } } } } } },
      events: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) return null;
  return {
    number: order.number,
    status: order.status,
    fulfillment: order.fulfillment,
    neighborhood: order.neighborhood,
    firstName: order.customerName.split(" ")[0]!,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    changeForCents: order.changeForCents,
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    deliveryFeeCents: order.deliveryFeeCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    events: order.events.map((e) => ({ status: e.status, at: e.createdAt.toISOString() })),
    items: order.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
      doughName: item.doughName,
      crustName: item.crustName,
      notes: item.notes,
      includes: item.includes,
      flavors: item.flavors.map((f) => ({ name: f.flavorName, imageUrl: f.flavor.imageUrl, toppings: f.flavor.toppings })),
    })),
  };
}

export type OrderView = NonNullable<Awaited<ReturnType<typeof getOrderView>>>;

/** O cliente só cancela enquanto o preparo não começou. */
export async function cancelOrder(db: PrismaClient, token: string) {
  await db.$transaction(async (tx) => {
    // a condição no próprio UPDATE impede cancelar duas vezes ou depois do preparo
    const { count } = await tx.order.updateMany({
      where: { trackingToken: token, status: "RECEIVED", paymentStatus: "PENDING" },
      data: { status: "CANCELED", cancelReason: "Cancelado pelo cliente" },
    });
    if (count === 0) throw new OrderError("CANNOT_CANCEL", "Este pedido não pode mais ser cancelado.");

    const order = await tx.order.findUniqueOrThrow({ where: { trackingToken: token }, include: { couponUsage: true } });
    await tx.orderStatusEvent.create({ data: { orderId: order.id, status: "CANCELED" } });
    if (order.couponUsage) {
      await tx.couponUsage.delete({ where: { orderId: order.id } });
      await tx.coupon.update({ where: { id: order.couponUsage.couponId }, data: { usesCount: { decrement: 1 } } });
    }
  });
}

/** Histórico da conta, do mais recente para o mais antigo. */
export async function listOrders(db: PrismaClient, userId: string) {
  const orders = await db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { number: true, trackingToken: true, status: true, fulfillment: true, totalCents: true, createdAt: true },
  });
  return orders.map(({ trackingToken, createdAt, ...order }) => ({ ...order, token: trackingToken, createdAt: createdAt.toISOString() }));
}
