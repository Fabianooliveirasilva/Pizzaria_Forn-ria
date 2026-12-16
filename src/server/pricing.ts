/** Regras puras de itens simples, cupom e totais do pedido (centavos). */
import { assertQuantity, PricingError } from "./pizza-pricing";

export function priceProduct(
  product: { id: string; name: string; priceCents: number; available: boolean } | undefined,
  quantity: number,
) {
  assertQuantity(quantity);
  if (!product?.available) {
    throw new PricingError("PRODUCT_UNAVAILABLE", `${product?.name ?? "Um dos itens"} não está disponível.`);
  }
  return {
    productId: product.id,
    productName: product.name,
    unitPriceCents: product.priceCents,
    quantity,
    lineTotalCents: product.priceCents * quantity,
  };
}

export interface PricingCoupon {
  type: "PERCENT" | "FIXED";
  value: number;
  minOrderCents: number;
  maxUses: number | null;
  usesCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  active: boolean;
}

export type CouponRejection = "INACTIVE" | "NOT_STARTED" | "EXPIRED" | "EXHAUSTED" | "BELOW_MINIMUM";

export function evaluateCoupon(
  coupon: PricingCoupon,
  subtotalCents: number,
  now: Date,
): { ok: true; discountCents: number } | { ok: false; reason: CouponRejection } {
  if (!coupon.active) return { ok: false, reason: "INACTIVE" };
  if (coupon.startsAt && now < coupon.startsAt) return { ok: false, reason: "NOT_STARTED" };
  if (coupon.expiresAt && now >= coupon.expiresAt) return { ok: false, reason: "EXPIRED" };
  if (coupon.maxUses !== null && coupon.usesCount >= coupon.maxUses) return { ok: false, reason: "EXHAUSTED" };
  if (subtotalCents < coupon.minOrderCents) return { ok: false, reason: "BELOW_MINIMUM" };
  const raw = coupon.type === "PERCENT" ? Math.floor((subtotalCents * coupon.value) / 100) : coupon.value;
  return { ok: true, discountCents: Math.min(raw, subtotalCents) };
}

export function computeTotals(input: {
  lines: ReadonlyArray<{ lineTotalCents: number }>;
  discountCents: number;
  fulfillment: "DELIVERY" | "PICKUP";
  deliveryFeeCents: number;
  minOrderCents: number;
}) {
  if (input.lines.length === 0) throw new PricingError("EMPTY_ORDER", "O pedido está vazio.");
  const subtotalCents = input.lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const discountCents = Math.min(input.discountCents, subtotalCents);
  const delivery = input.fulfillment === "DELIVERY";
  const deliveryFeeCents = delivery ? input.deliveryFeeCents : 0;
  return {
    subtotalCents,
    discountCents,
    deliveryFeeCents,
    totalCents: subtotalCents - discountCents + deliveryFeeCents,
    belowMinimum: delivery && subtotalCents < input.minOrderCents,
  };
}
