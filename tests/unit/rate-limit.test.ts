import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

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
