import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/cardapio", "/montar?combo=combo-casal", "/cardapio/margherita", "/montar", "/montar?sabor=margherita", "/carrinho", "/entrar", "/cadastro"];

for (const path of pages) {
  test(`${path} não tem violações de acessibilidade nem rolagem lateral no celular`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(path);
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("da home ao preço de um sabor", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toContainText(/Aberto agora|Fechado|Pedidos pausados/);
  await page.getByRole("link", { name: "Ver cardápio" }).first().click();
  await expect(page).toHaveURL(/\/cardapio$/);
  await expect(page.getByRole("heading", { name: "Tradicionais" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bebidas" })).toBeVisible();

  await page.getByRole("link", { name: /Calabresa/ }).click();
  await expect(page).toHaveURL(/\/cardapio\/calabresa$/);
  await expect(page).toHaveTitle("Calabresa | Fornéria");
  await expect(page.getByRole("row", { name: /Grande/ })).toContainText("58,00");
});

test("a navegação por categorias marca a seção atual", async ({ page }) => {
  // sem rolagem suave: o que se verifica é a marcação da seção, não a duração da animação (varia com a carga da máquina)
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/cardapio");
  const nav = page.getByRole("navigation", { name: "Categorias" });
  await nav.getByRole("link", { name: "Doces" }).click();
  await expect(nav.getByRole("link", { name: "Doces" })).toHaveAttribute("aria-current", "location");
});

test("sabor inexistente avisa e não é indexado", async ({ page }) => {
  await page.goto("/cardapio/nao-existe");
  await expect(page.getByRole("heading", { name: "Não encontramos essa página." })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
});

test("sitemap, robots e dados estruturados", async ({ page, request }) => {
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/cardapio/margherita");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /api/");
  await page.goto("/");
  const json = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(json["@type"]).toBe("Restaurant");
  expect(json.openingHoursSpecification.length).toBeGreaterThan(0);
});
