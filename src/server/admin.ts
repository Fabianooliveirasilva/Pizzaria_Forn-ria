import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { canTransition, type OrderStatus } from "@/lib/order-status";

const FINISHED: OrderStatus[] = ["DELIVERED", "CANCELED"];

const orderInclude = {
  items: { include: { flavors: { orderBy: { position: "asc" } } } },
} as const;

export async function listAdminOrders(db: PrismaClient) {
  const [active, finished] = await Promise.all([
    db.order.findMany({ where: { status: { notIn: FINISHED } }, orderBy: { createdAt: "asc" }, include: orderInclude }),
    db.order.findMany({ where: { status: { in: FINISHED } }, orderBy: { updatedAt: "desc" }, take: 30, include: orderInclude }),
  ]);
  const view = (order: (typeof active)[number]) => ({
    id: order.id,
    number: order.number,
    status: order.status,
    fulfillment: order.fulfillment,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    address: order.street
      ? [order.street, order.addressNumber, order.complement, order.neighborhood, order.reference].filter(Boolean).join(", ")
      : null,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    changeForCents: order.changeForCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      flavors: i.flavors.map((f) => f.flavorName),
      doughName: i.doughName,
      crustName: i.crustName,
      notes: i.notes,
      includes: i.includes,
    })),
  });
  return { active: active.map(view), finished: finished.map(view) };
}

export type AdminOrder = Awaited<ReturnType<typeof listAdminOrders>>["active"][number];

/** `from` é o status que o operador estava vendo: se mudou, nada é feito. */
export async function advanceOrder(db: PrismaClient, id: string, from: OrderStatus, to: OrderStatus): Promise<"OK" | "STALE" | "INVALID" | "MISSING" | "UNPAID"> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { couponUsage: true } });
    if (!order) return "MISSING";
    if (!canTransition(from, to, order.fulfillment)) return "INVALID";
    const online = order.paymentMethod === "PIX" || order.paymentMethod === "CARD_ONLINE";
    // pedido pago pelo site só vai para a cozinha depois da confirmação
    if (online && to !== "CANCELED" && order.paymentStatus !== "PAID") return "UNPAID";
    const refund = to === "CANCELED" && order.paymentStatus === "PAID";

    // no ato da entrega/retirada o pagamento presencial foi recebido
    const paid = to === "DELIVERED" && (order.paymentMethod === "CASH" || order.paymentMethod === "CARD_ON_DELIVERY");
    const { count } = await tx.order.updateMany({
      where: { id, status: from },
      data: {
        status: to,
        ...(paid && { paymentStatus: "PAID" }),
        ...(refund && { paymentStatus: "REFUNDED" }),
        ...(to === "CANCELED" && { cancelReason: "Cancelado pela loja" }),
      },
    });
    if (count === 0) return "STALE";

    await tx.orderStatusEvent.create({ data: { orderId: id, status: to } });
    if (refund) await tx.payment.updateMany({ where: { orderId: id, status: "PAID" }, data: { status: "REFUNDED" } });
    if (to === "CANCELED" && order.couponUsage) {
      await tx.couponUsage.delete({ where: { orderId: id } });
      await tx.coupon.update({ where: { id: order.couponUsage.couponId }, data: { usesCount: { decrement: 1 } } });
    }
    return "OK";
  });
}

export async function dashboard(db: PrismaClient, now: Date) {
  // meia-noite de hoje em São Paulo (UTC-3, sem horário de verão)
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);
  const since = new Date(`${day}T00:00:00-03:00`);
  const month = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [today, byStatus, top] = await Promise.all([
    db.order.aggregate({ where: { createdAt: { gte: since }, status: { not: "CANCELED" } }, _count: true, _sum: { totalCents: true } }),
    db.order.groupBy({ by: ["status"], where: { status: { notIn: FINISHED } }, _count: true }),
    db.orderItemFlavor.groupBy({
      by: ["flavorName"],
      where: { orderItem: { order: { createdAt: { gte: month }, status: { not: "CANCELED" } } } },
      _count: true,
      orderBy: { _count: { flavorName: "desc" } },
      take: 5,
    }),
  ]);
  const revenueCents = today._sum.totalCents ?? 0;
  return {
    orders: today._count,
    revenueCents,
    averageCents: today._count ? Math.round(revenueCents / today._count) : 0,
    open: byStatus.reduce((sum, row) => sum + row._count, 0),
    topFlavors: top.map((row) => ({ name: row.flavorName, count: row._count })),
  };
}

/** Cria a conta administradora. Nunca promove uma conta que já existe: qualquer um pode cadastrar um e-mail. */
export async function ensureAdmin(db: PrismaClient, email: string, password: string): Promise<"CREATED" | "EXISTS" | "NOT_ADMIN"> {
  const address = email.trim().toLowerCase();
  const existing = await db.user.findUnique({ where: { email: address } });
  if (existing) return existing.role === "admin" ? "EXISTS" : "NOT_ADMIN";
  if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD precisa de pelo menos 12 caracteres.");

  const id = randomUUID();
  await db.user.create({
    data: {
      id,
      name: "Administração",
      email: address,
      role: "admin",
      accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: await hashPassword(password) } },
    },
  });
  return "CREATED";
}
