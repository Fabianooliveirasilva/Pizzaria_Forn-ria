import { inspect } from "node:util";
import { notFound } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/http";

describe("route", () => {
  it("devolve o resultado em JSON sem cache", async () => {
    const response = await route(async () => ({ ok: true }))();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
  });

  it("converte ApiError no envelope padrão", async () => {
    const response = await route(async () => {
      throw new ApiError(422, "INVALID", "Dados inválidos.");
    })();
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: { code: "INVALID", message: "Dados inválidos." } });
  });

  it("não vaza detalhes de erros inesperados", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await route(async () => {
      throw new Error("senha=segredo no host interno");
    })();
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("segredo");
    expect(log).toHaveBeenCalled();
    // nem o log carrega o conteúdo do erro: erros do banco trazem nome e telefone do cliente
    expect(inspect(log.mock.calls, { depth: 6 })).not.toContain("segredo");
    log.mockRestore();
  });

  it("deixa passar os sinais internos do Next", async () => {
    await expect(route(async () => notFound())()).rejects.toThrow();
  });
});

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://loja.test/api/x", { method: "POST", body, headers: { host: "loja.test", ...headers } });
const echo = route(async (request) => readJson(request!, z.object({ n: z.number() })));

describe("proteções de escrita", () => {
  it("aceita a própria origem e ignora campos a mais", async () => {
    const response = await echo(post('{"n":1,"preco":0}', { origin: "http://loja.test" }));
    expect(await response.json()).toEqual({ n: 1 });
  });

  it.each([
    ["outra origem", { origin: "http://mal.test" }],
    ["origem opaca", { origin: "null" }],
    ["navegação cross-site", { "sec-fetch-site": "cross-site" }],
  ] as Array<[string, Record<string, string>]>)("recusa %s", async (_name, headers) => {
    expect((await echo(post('{"n":1}', headers))).status).toBe(403);
  });

  it.each([
    ["JSON quebrado", "{", 400],
    ["formato errado", '{"n":"1"}', 422],
    ["corpo grande demais", JSON.stringify({ n: 1, x: "a".repeat(20_000) }), 413],
  ])("recusa %s", async (_name, body, status) => {
    expect((await echo(post(body))).status).toBe(status);
  });

  it("aplica o limite de requisições com Retry-After", async () => {
    const limited = route(async () => ({}), { limit: 1 });
    expect((await limited(post("{}"))).status).toBe(200);
    const blocked = await limited(post("{}"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
  });
});
