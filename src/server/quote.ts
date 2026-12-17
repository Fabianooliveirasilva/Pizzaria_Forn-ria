import type { PrismaClient } from "@/generated/prisma/client";
import type { QuoteRequest } from "@/schemas/quote";
import { toPizzaCatalog } from "./catalog-map";
import { comboQuery, pizzaCatalogQuery } from "./catalog-query";
import { priceCombo } from "./combo-pricing";
import { toComboRule } from "./catalog-map";
import { pricePizza, PricingError } from "./pizza-pricing";
import { computeTotals, type CouponRejection, evaluateCoupon, priceProduct } from "./pricing";

const couponMessages: Record<CouponRejection, string> = {
  INACTIVE: "Cupom inválido.",
  NOT_STARTED: "Este cupom ainda não está valendo.",
  EXPIRED: "Este cupom expirou.",
  EXHAUSTED: "Este cupom atingiu o limite de usos.",
  BELOW_MINIMUM: "O subtotal não atinge o mínimo deste cupom.",
};

/** Erro de preço que aponta qual item do carrinho o causou. */
export class CartItemError extends PricingError {
  constructor(
    error: PricingError,
    public item: number,
  ) {
    super(error.code, error.message);
  }
}

/** Preço oficial: cardápio, cupom, taxa e regra de cobrança lidos do banco agora. */
export async function quoteCart(db: PrismaClient, input: QuoteRequest, now: Date) {
  const fulfillment = input.fulfillment ?? "PICKUP";
  const productIds = input.items.flatMap((i) => (i.kind === "PRODUCT" ? [i.productId] : []));
  const comboIds = input.items.flatMap((i) => (i.kind === "COMBO" ? [i.comboId] : []));
  const code = input.couponCode?.toUpperCase();

  const [rows, settings, products, coupon, zone, combos] = await Promise.all([
    pizzaCatalogQuery(db),
    db.storeSettings.findUniqueOrThrow({ where: { id: 1 } }),
    db.product.findMany({ where: { id: { in: productIds }, deletedAt: null, category: { active: true } } }),
    code ? db.coupon.findUnique({ where: { code } }) : null,
    input.neighborhood ? db.deliveryZone.findFirst({ where: { active: true, neighborhoods: { has: input.neighborhood } } }) : null,
    comboIds.length ? comboQuery(db, comboIds) : [],
  ]);
  const catalog = toPizzaCatalog(rows);

  const items = input.items.map((item, index) => {
    try {
      if (item.kind === "PIZZA") return { kind: item.kind, ...pricePizza(catalog, item, settings.pricingMode) };
      if (item.kind === "COMBO") {
        const combo = combos.find((c) => c.id === item.comboId);
        if (!combo) throw new PricingError("COMBO_UNAVAILABLE", "Este combo não está mais disponível.");
        return { kind: item.kind, ...priceCombo(catalog, toComboRule(combo), item, now) };
      }
      const product = products.find((p) => p.id === item.productId);
      return { kind: item.kind, ...priceProduct(product && { ...product, available: product.isAvailable }, item.quantity) };
    } catch (error) {
      if (error instanceof PricingError) throw new CartItemError(error, index);
      throw error;
    }
  });

  const subtotal = items.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const verdict = !code ? null : coupon ? evaluateCoupon(coupon, subtotal, now) : { ok: false as const, reason: "INACTIVE" as const };
  const totals = computeTotals({
    lines: items,
    discountCents: verdict?.ok ? verdict.discountCents : 0,
    fulfillment,
    deliveryFeeCents: zone?.feeCents ?? 0,
    minOrderCents: settings.minOrderCents,
  });

  return {
    items,
    ...totals,
    minOrderCents: settings.minOrderCents,
    pricingMode: settings.pricingMode,
    zoneId: fulfillment === "DELIVERY" ? (zone?.id ?? null) : null,
    couponId: verdict?.ok ? coupon!.id : null,
    coupon: !code || !verdict ? null : verdict.ok ? { code, ok: true as const } : { code, ok: false as const, message: couponMessages[verdict.reason] },
  };
}
