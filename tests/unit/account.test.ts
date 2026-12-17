import { describe, expect, it } from "vitest";
import { parseAuthEnv } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { canTransition, nextStatus } from "@/lib/order-status";

describe("safeNext (sem redirecionamento aberto)", () => {
  it.each(["/conta", "/checkout?x=1"])("aceita o caminho interno %s", (path) => {
    expect(safeNext(path)).toBe(path);
  });

  it.each([undefined, "", "https://mal.test", "//mal.test", "/\\mal.test", "/\t/mal.test", "conta", "javascript:alert(1)"])(
    "troca %j pela conta",
    (value) => {
      expect(safeNext(value)).toBe("/conta");
    },
  );
});

describe("parseAuthEnv", () => {
  const env = { BETTER_AUTH_SECRET: "x".repeat(32), BETTER_AUTH_URL: "http://localhost:3000" };

  it("aceita um segredo longo", () => {
    expect(parseAuthEnv(env)).toMatchObject({ ...env, TRUST_PROXY: false });
  });

  it("recusa segredo curto, e o de desenvolvimento em produção, mesmo em http", () => {
    expect(() => parseAuthEnv({ ...env, BETTER_AUTH_SECRET: "curto" })).toThrow("BETTER_AUTH_SECRET");
    const dev = { ...env, BETTER_AUTH_SECRET: `dev-only-${"x".repeat(32)}` };
    expect(() => parseAuthEnv({ ...dev, NODE_ENV: "production" })).toThrow("BETTER_AUTH_SECRET");
    expect(() => parseAuthEnv({ ...dev, BETTER_AUTH_URL: "https://loja.test" })).toThrow("BETTER_AUTH_SECRET");
    expect(parseAuthEnv({ ...dev, NODE_ENV: "development" }).BETTER_AUTH_SECRET).toBe(dev.BETTER_AUTH_SECRET);
  });
});

describe("fluxo de status do pedido", () => {
  it("avança na ordem da cozinha, de acordo com entrega ou retirada", () => {
    expect(nextStatus("RECEIVED", "DELIVERY")).toBe("PREPARING");
    expect(nextStatus("IN_OVEN", "DELIVERY")).toBe("OUT_FOR_DELIVERY");
    expect(nextStatus("IN_OVEN", "PICKUP")).toBe("READY_FOR_PICKUP");
    expect(nextStatus("DELIVERED", "PICKUP")).toBeNull();
    expect(nextStatus("CANCELED", "PICKUP")).toBeNull();
  });

  it("não pula etapas e só cancela antes do forno", () => {
    expect(canTransition("RECEIVED", "IN_OVEN", "DELIVERY")).toBe(false);
    expect(canTransition("IN_OVEN", "READY_FOR_PICKUP", "DELIVERY")).toBe(false);
    expect(canTransition("PREPARING", "CANCELED", "DELIVERY")).toBe(true);
    expect(canTransition("IN_OVEN", "CANCELED", "DELIVERY")).toBe(false);
  });
});
