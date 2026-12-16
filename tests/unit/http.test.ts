import { notFound } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { ApiError, route } from "@/lib/http";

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
    log.mockRestore();
  });

  it("deixa passar os sinais internos do Next", async () => {
    await expect(route(async () => notFound())()).rejects.toThrow();
  });
});
