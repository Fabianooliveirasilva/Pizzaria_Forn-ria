import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a página inicial responde em português, sem violações de acessibilidade", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  expect(response?.headers()["x-powered-by"]).toBeUndefined();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});

test("escolher as metades atualiza o disco, inclusive pelo teclado", async ({ page }) => {
  await page.goto("/");
  const right = page.getByRole("group", { name: "Metade direita" });
  await right.getByText("Funghi e linguiça").click();
  await expect(page.getByRole("img", { name: "Pizza dividida: Margherita, Funghi e linguiça" })).toBeVisible();

  await right.getByRole("radio", { name: "Funghi e linguiça" }).press("ArrowLeft");
  await expect(page.getByText("Meio margherita, meio parma e rúcula")).toBeVisible();

  await right.getByText("Margherita").click();
  await expect(page.getByText("Margherita inteira")).toBeVisible();
});

test("não há rolagem horizontal no celular", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("o vídeo pode ser pausado e reproduzido pelo visitante", async ({ page }) => {
  await page.goto("/");
  await page.locator("video").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Pausar vídeo" }).click();
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
});

test("com movimento reduzido o vídeo não toca sozinho", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("video").scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Reproduzir vídeo" })).toBeVisible();
  expect(await page.locator("video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

for (const [motion, expected] of [["no-preference", "slice-in"], ["reduce", "none"]] as const) {
  test(`troca de sabor com movimento "${motion}" usa a animação "${expected}"`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/");
    await page.getByRole("group", { name: "Metade direita" }).getByText("Funghi e linguiça").click();
    const slice = page.getByRole("img", { name: "Pizza dividida: Margherita, Funghi e linguiça" }).locator("div").nth(1);
    await expect(slice).toHaveCSS("animation-name", expected);
  });
}

test("a API do cardápio responde com o catálogo do banco, sem cache", async ({ request }) => {
  const response = await request.get("/api/menu");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  const menu = await response.json();
  expect(menu.sizes.map((s: { name: string }) => s.name)).toEqual(["Broto", "Média", "Grande", "Família"]);
  expect(menu.flavors.length).toBeGreaterThanOrEqual(7);
});
