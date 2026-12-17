import { describe, expect, it } from "vitest";
import { parseAuthEnv } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";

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

  it("recusa segredo curto, e o de desenvolvimento em um site https", () => {
    expect(() => parseAuthEnv({ ...env, BETTER_AUTH_SECRET: "curto" })).toThrow("BETTER_AUTH_SECRET");
    const dev = { BETTER_AUTH_SECRET: `dev-only-${"x".repeat(32)}`, BETTER_AUTH_URL: "https://loja.test" };
    expect(() => parseAuthEnv(dev)).toThrow("BETTER_AUTH_SECRET");
  });
});
