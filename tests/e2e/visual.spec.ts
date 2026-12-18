import { expect, test } from "@playwright/test";

// Regressão visual de telas estáveis (sem dados que mudam por dia ou por pedido). Só no Chromium: cada motor
// desenha o texto de um jeito, e as capturas de referência são de um só.
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "referência visual só no Chromium desktop");
test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });

const shot = { maxDiffPixelRatio: 0.03, animations: "disabled", caret: "hide" } as const;

test("montador com a margherita escolhida", async ({ page }) => {
  await page.goto("/montar?sabor=margherita");
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText(/Total\s*R\$\s58,00/);
  await expect(page).toHaveScreenshot("montador.png", shot);
});

test("página do sabor", async ({ page }) => {
  await page.goto("/cardapio/margherita");
  await expect(page.getByRole("heading", { level: 1, name: "Margherita" })).toBeVisible();
  await expect(page).toHaveScreenshot("sabor.png", shot);
});

test("entrar", async ({ page }) => {
  await page.goto("/entrar");
  await expect(page.getByRole("button", { name: "Entrar" })).toBeEnabled();
  await expect(page).toHaveScreenshot("entrar.png", shot);
});
