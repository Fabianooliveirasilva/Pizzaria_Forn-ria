import { describe, expect, it } from "vitest";
import { PricingError } from "@/server/pizza-pricing";
import { computeTotals, evaluateCoupon, type PricingCoupon, priceProduct } from "@/server/pricing";

const now = new Date("2026-12-16T20:00:00Z");
const coupon: PricingCoupon = {
  type: "PERCENT",
  value: 10,
  minOrderCents: 5000,
  maxUses: 100,
  usesCount: 0,
  startsAt: null,
  expiresAt: null,
  active: true,
};

describe("priceProduct", () => {
  const soda = { id: "p1", name: "Refrigerante", priceCents: 700, available: true };

  it("multiplica o preço do banco pela quantidade", () => {
    expect(priceProduct(soda, 3)).toMatchObject({ unitPriceCents: 700, lineTotalCents: 2100, productName: "Refrigerante" });
  });

  it("recusa produto inexistente, em falta ou quantidade inválida", () => {
    expect(() => priceProduct(undefined, 1)).toThrow(PricingError);
    expect(() => priceProduct({ ...soda, available: false }, 1)).toThrow(PricingError);
    expect(() => priceProduct(soda, -1)).toThrow(PricingError);
  });
});

describe("evaluateCoupon", () => {
  it("calcula percentual arredondando o desconto para baixo", () => {
    expect(evaluateCoupon(coupon, 5999, now)).toEqual({ ok: true, discountCents: 599 });
  });

  it("limita o desconto fixo ao subtotal", () => {
    expect(evaluateCoupon({ ...coupon, type: "FIXED", value: 9000 }, 6000, now)).toEqual({ ok: true, discountCents: 6000 });
  });

  it.each([
    ["inativo", { active: false }, "INACTIVE"],
    ["ainda não começou", { startsAt: new Date("2027-01-01") }, "NOT_STARTED"],
    ["expirado no instante final", { expiresAt: now }, "EXPIRED"],
    ["esgotado", { usesCount: 100 }, "EXHAUSTED"],
  ] as const)("recusa cupom %s", (_name, patch, reason) => {
    expect(evaluateCoupon({ ...coupon, ...patch }, 6000, now)).toEqual({ ok: false, reason });
  });

  it("recusa abaixo do mínimo do cupom", () => {
    expect(evaluateCoupon(coupon, 4999, now)).toEqual({ ok: false, reason: "BELOW_MINIMUM" });
  });
});

describe("computeTotals", () => {
  const lines = [{ lineTotalCents: 4600 }, { lineTotalCents: 700 }];

  it("soma linhas, abate o desconto e cobra a taxa na entrega", () => {
    expect(computeTotals({ lines, discountCents: 530, fulfillment: "DELIVERY", deliveryFeeCents: 900, minOrderCents: 4000 })).toEqual({
      subtotalCents: 5300,
      discountCents: 530,
      deliveryFeeCents: 900,
      totalCents: 5670,
      belowMinimum: false,
    });
  });

  it("na retirada não cobra taxa nem exige mínimo", () => {
    expect(computeTotals({ lines, discountCents: 0, fulfillment: "PICKUP", deliveryFeeCents: 900, minOrderCents: 99999 })).toMatchObject({
      deliveryFeeCents: 0,
      totalCents: 5300,
      belowMinimum: false,
    });
  });

  it("na entrega sinaliza subtotal abaixo do mínimo, antes do desconto", () => {
    const input = { lines, fulfillment: "DELIVERY", deliveryFeeCents: 0 } as const;
    expect(computeTotals({ ...input, discountCents: 0, minOrderCents: 5301 }).belowMinimum).toBe(true);
    expect(computeTotals({ ...input, discountCents: 1000, minOrderCents: 5300 }).belowMinimum).toBe(false);
  });

  it("recusa pedido vazio", () => {
    expect(() => computeTotals({ lines: [], discountCents: 0, fulfillment: "PICKUP", deliveryFeeCents: 0, minOrderCents: 0 })).toThrow(PricingError);
  });
});
