import { expect, type Page, test } from "@playwright/test";

const flavor = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`) });
const summary = (page: Page) => page.getByRole("region", { name: "Resumo" });

test("meio a meio com borda: o preço da tela é o que o servidor calculou", async ({ page }) => {
  await page.goto("/montar?sabor=calabresa");
  await expect(flavor(page, "Calabresa")).toBeChecked();

  const quoted = page.waitForResponse((r) => r.url().endsWith("/api/cart/quote") && r.request().postData()!.includes('"crustId":"'));
  await flavor(page, "Parma e rúcula").check();
  await page.getByRole("radio", { name: /^Catupiry/ }).check();
  const body = await (await quoted).json();

  // grande: (58 + 69) / 2 = 63,50, mais 10 de borda
  expect(body.items[0].unitPriceCents).toBe(7350);
  await expect(summary(page)).toContainText("Média dos 2 sabores");
  await expect(summary(page)).toContainText(/Total\s*R\$\s73,50/);
  await expect(page.getByRole("img", { name: "Pizza dividida: Calabresa, Parma e rúcula" })).toBeVisible();
});

test("respeita o limite do tamanho e avisa quando um sabor sai", async ({ page }) => {
  await page.goto("/montar");
  for (const name of ["Margherita", "Calabresa", "Muçarela"]) await flavor(page, name).check();
  await expect(page.getByText("3 de 3 sabores")).toBeVisible();
  await expect(flavor(page, "Banana com canela")).toBeDisabled();

  await page.getByRole("radio", { name: /^Média/ }).check();
  await expect(page.getByText("Muçarela saiu: não cabe no tamanho Média.")).toBeVisible();
  await expect(page.getByText("2 de 2 sabores")).toBeVisible();

  await page.getByRole("radio", { name: /^Broto/ }).check();
  await page.getByRole("radio", { name: /^Chocolate Chocolate ao leite com raspas|^Chocolate Chocolate ao leite sobre/ }).check();
  await expect(summary(page)).toContainText(/Total\s*R\$\s34,00/);
});

test("é possível montar só com o teclado", async ({ page }) => {
  await page.goto("/montar");
  await page.getByRole("radio", { name: /^Grande/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: /^Família/ })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(flavor(page, "Margherita")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(summary(page)).toContainText(/Total\s*R\$\s72,00/);
});

test("falha no cálculo mostra erro e permite tentar de novo", async ({ page }) => {
  await page.route("**/api/cart/quote", (route) => route.abort());
  await page.goto("/montar?sabor=margherita");
  await expect(summary(page).getByRole("alert")).toContainText("Não foi possível calcular o preço.");
  await page.unroute("**/api/cart/quote");
  await page.getByRole("button", { name: "Calcular de novo" }).click();
  await expect(summary(page)).toContainText(/Total\s*R\$\s58,00/);
});

test("no celular os passos avançam pela barra fixa", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/montar");
  await expect(page.getByRole("radio", { name: /^Grande/ })).toBeVisible();
  await expect(flavor(page, "Margherita")).toBeHidden();

  await page.getByRole("button", { name: "Próximo" }).click();
  await expect(page.getByRole("button", { name: "Próximo" })).toBeDisabled();
  await flavor(page, "Margherita").check();
  await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByRole("button", { name: "Próximo" }).click();
  await expect(summary(page)).toContainText(/Total\s*R\$\s58,00/);
});

test("a API recusa manipulação e ignora preço enviado pelo cliente", async ({ request }) => {
  const menu = await (await request.get("/api/menu")).json();
  const size = (name: string) => menu.sizes.find((s: { name: string }) => s.name === name).id;
  const id = (slug: string) => menu.flavors.find((f: { slug: string }) => f.slug === slug).id;
  const item = { kind: "PIZZA", sizeId: size("Grande"), doughId: menu.doughs[0].id, flavorIds: [id("margherita")], quantity: 1 };
  const quote = (patch: object, headers = {}) => request.post("/api/cart/quote", { data: { items: [{ ...item, ...patch }] }, headers });

  const injected = await quote({ unitPriceCents: 1, lineTotalCents: 1, fraction: 0.01 });
  expect((await injected.json()).subtotalCents).toBe(5800);

  const tooMany = await quote({ sizeId: size("Broto"), flavorIds: [id("margherita"), id("calabresa")] });
  expect(tooMany.status()).toBe(422);
  expect((await tooMany.json()).error.code).toBe("INVALID_FLAVOR_COUNT");
  expect((await quote({ flavorIds: [id("margherita"), id("margherita")] })).status()).toBe(422);
  expect((await quote({ crustId: "inexistente" })).status()).toBe(422);
  expect((await quote({ quantity: -1 })).status()).toBe(422);
  expect((await quote({}, { origin: "https://mal.example" })).status()).toBe(403);
});
