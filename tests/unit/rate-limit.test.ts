import { describe, expect, it } from "vitest";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("bloqueia acima do limite e libera na janela seguinte, por chave", () => {
    let now = 1_000;
    const hit = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });
    expect(hit("a")).toBe(0);
    expect(hit("a")).toBe(0);
    expect(hit("a")).toBe(60);
    expect(hit("b")).toBe(0);
    now += 30_000;
    expect(hit("a")).toBe(30);
    now += 30_000;
    expect(hit("a")).toBe(0);
  });
});

describe("clientIp", () => {
  it("sem proxy confiável, ignora o cabeçalho", () => {
    expect(clientIp("1.2.3.4", false)).toBe("global");
  });

  it("com proxy confiável, usa o último valor: o que o proxy acrescentou, não o que o cliente enviou", () => {
    expect(clientIp("9.9.9.9, 203.0.113.7", true)).toBe("203.0.113.7");
    expect(clientIp("203.0.113.7", true)).toBe("203.0.113.7");
    expect(clientIp(null, true)).toBe("global");
    expect(clientIp("  ", true)).toBe("global");
  });
});

describe("limite de memória do limitador", () => {
  it("não cresce sem fim com milhares de IPs diferentes", () => {
    const hit = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 100 });
    for (let i = 0; i < 1_000; i++) hit(`ip-${i}`);
    expect(hit.size()).toBeLessThanOrEqual(100);
  });
});
