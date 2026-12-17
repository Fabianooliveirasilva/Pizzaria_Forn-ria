import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("Pix simulado: recusa, nova tentativa e aprovação, sem pedir dado nenhum", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/montar?sabor=margherita");
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await page.goto("/checkout");
  await page.getByRole("radio", { name: /^Retirada/ }).check();
  await page.getByLabel("Nome").fill("Pix Teste");
  await page.getByLabel("Telefone com DDD").fill("12999990000");
  await page.getByRole("radio", { name: /^Pix pelo site/ }).check();
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  const panel = page.getByRole("region", { name: /Pix simulado/ });
  await expect(panel).toContainText("nenhum valor é cobrado");
  await expect(panel.locator("input")).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await panel.getByRole("button", { name: "Simular recusa" }).click();
  await expect(panel.getByRole("alert")).toContainText("Pagamento recusado");
  await panel.getByRole("button", { name: "Simular pagamento aprovado" }).click();
  await expect(page.getByText("Pagamento aprovado (simulado).")).toBeVisible();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancelar pedido" })).toHaveCount(0);
});

test("um aviso de pagamento sem assinatura válida é recusado", async ({ request }) => {
  const body = { eventId: "evento-forjado-1", providerId: "sim_qualquer", status: "approved", amountCents: 1 };
  expect((await request.post("/api/webhooks/payment", { data: body })).status()).toBe(401);
  const forged = await request.post("/api/webhooks/payment", { data: body, headers: { "x-signature": `ts=${Date.now()},v1=${"0".repeat(64)}` } });
  expect(forged.status()).toBe(401);
});

test("o cardápio mostra os novos sabores, bebidas e sobremesas com foto", async ({ page }) => {
  await page.goto("/cardapio");
  for (const name of ["Portuguesa", "Chocolate com morango", "Banana com canela", "Suco de laranja 300 ml", "Cannoli", "Petit gâteau"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  }
});
