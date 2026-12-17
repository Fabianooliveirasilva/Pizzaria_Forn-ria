import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a home abre com a foto grande, depois o vídeo, o carrossel e o cardápio, nessa ordem", async ({ page }) => {
  await page.goto("/");
  const top = async (locator: ReturnType<typeof page.locator>) => (await locator.boundingBox())!.y;
  const hero = page.getByRole("heading", { level: 1, name: "Pizza de massa lenta, assada na lenha." });
  const video = page.locator("video");
  const carousel = page.getByRole("region", { name: "Promoções e combos" });
  const menu = page.getByRole("heading", { name: "Sabores da casa" });
  const process = page.getByRole("heading", { name: "Como nasce a sua pizza" });
  await expect(carousel).toBeVisible();
  const order = [await top(hero), await top(video), await top(carousel), await top(menu), await top(process)];
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  await expect(page.getByRole("img", { name: /Pizza margherita recém-saída do forno/ })).toBeVisible();
});

test("o carrossel troca sozinho, pausa e pode ser usado pelo teclado", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const carousel = page.getByRole("region", { name: "Promoções e combos" });
  const visible = () => carousel.locator('[aria-roledescription="slide"][aria-hidden="false"]');
  const first = await visible().getAttribute("aria-label");
  await expect(visible()).not.toHaveAttribute("aria-label", first!, { timeout: 9_000 });

  await carousel.getByRole("button", { name: "Pausar" }).click();
  const paused = await visible().getAttribute("aria-label");
  await page.mouse.move(0, 0);
  await page.waitForTimeout(6_500);
  await expect(visible()).toHaveAttribute("aria-label", paused!);

  await carousel.getByRole("button", { name: "Próximo" }).click();
  await expect(visible()).not.toHaveAttribute("aria-label", paused!);
  // slides escondidos não recebem foco
  expect(await carousel.locator('[aria-hidden="true"] a').evaluateAll((links) => links.every((a) => a.closest("[inert]")))).toBe(true);
  expect((await new AxeBuilder({ page }).include('[aria-roledescription="carrossel"]').analyze()).violations).toEqual([]);
});

test("com movimento reduzido o carrossel fica parado", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const carousel = page.getByRole("region", { name: "Promoções e combos" });
  await expect(carousel.getByRole("button", { name: "Pausar" })).toHaveCount(0);
  const first = await carousel.locator('[aria-hidden="false"]').first().getAttribute("aria-label");
  await page.waitForTimeout(6_500);
  await expect(carousel.locator('[aria-roledescription="slide"][aria-hidden="false"]')).toHaveAttribute("aria-label", first!);
});

test("combo do carrossel ao pedido: preço fechado e o que vem junto", async ({ page }) => {
  await page.goto("/cardapio");
  await page.getByRole("link", { name: "Montar este combo: Combo Casal" }).click();
  await expect(page.getByRole("heading", { name: "Combo Casal" })).toBeVisible();
  // só sabores tradicionais, até 2
  await expect(page.getByRole("checkbox", { name: /^Parma e rúcula/ })).toHaveCount(0);
  await page.getByRole("checkbox", { name: /^Margherita/ }).check();
  await page.getByRole("checkbox", { name: /^Calabresa/ }).check();
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText(/Total\s*R\$\s54,90/);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await page.goto("/carrinho");
  await expect(page.getByText("Inclui 2× Refrigerante lata 350 ml")).toBeVisible();
  await expect(page.getByRole("region", { name: "Resumo do carrinho" })).toContainText(/Total\s*R\$\s54,90/);
});

test("ao escolher um sabor, os ingredientes dele caem sobre a massa", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/montar");
  await page.getByRole("checkbox", { name: /^Pepperoni/ }).check();
  const assembly = page.locator("aside svg.assembly");
  await expect(assembly).toBeVisible();
  await expect(assembly.locator(".assembly-drop").first()).toHaveCSS("animation-name", "topping-drop");
  // no fim, a montagem some e a foto fica
  await expect(assembly).toHaveCSS("opacity", "0", { timeout: 5_000 });
});

test("no cardápio, tocar na pizza mostra a montagem; com movimento reduzido, não", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/cardapio");
  await page.getByRole("button", { name: "Ver a montagem da pizza de Portuguesa" }).click();
  await expect(page.getByRole("button", { name: "Ver a montagem da pizza de Portuguesa" }).locator("svg.assembly")).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Ver a montagem da pizza de Calabresa" }).click();
  await expect(page.getByRole("button", { name: "Ver a montagem da pizza de Calabresa" }).locator("svg.assembly")).toBeHidden();
});
