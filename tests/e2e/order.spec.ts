import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import pg from "pg";

async function query<T extends pg.QueryResultRow>(sql: string, values: unknown[]): Promise<T[]> {
  const client = new pg.Client({ connectionString: process.env.E2E_DATABASE_URL });
  await client.connect();
  try {
    return (await client.query<T>(sql, values)).rows;
  } finally {
    await client.end();
  }
}

async function addHalfAndHalf(page: Page) {
  await page.goto("/montar?sabor=margherita");
  await page.getByRole("checkbox", { name: /^Parma/ }).check();
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByText("Pizza no carrinho.")).toBeVisible();
}

async function fillCustomer(page: Page) {
  await page.getByLabel("Nome").fill("Joana Teste");
  await page.getByLabel("Telefone com DDD").fill("(12) 99999-0000");
}

async function fillAddress(page: Page) {
  await page.getByLabel("Bairro").selectOption("Urbanova");
  await page.getByLabel("Rua").fill("Rua das Flores");
  await page.getByLabel("Número").fill("10");
}

const axe = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations;

test("do montador ao pedido gravado, com cupom, e depois cancelado", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await addHalfAndHalf(page);
  await page.goto("/cardapio");
  await page.getByRole("button", { name: "Adicionar Refrigerante lata 350 ml ao carrinho" }).click();

  await expect(page.getByRole("link", { name: /^Carrinho/ })).toContainText("2");
  await page.getByRole("link", { name: /^Carrinho/ }).click();
  await page.getByRole("group", { name: /Quantidade de Refrigerante/ }).getByRole("button", { name: "Aumentar" }).click();
  const cart = page.getByRole("region", { name: "Resumo do carrinho" });
  await expect(cart).toContainText(/Total\s*R\$\s77,50/);
  expect(await axe(page)).toEqual([]);

  await page.getByRole("link", { name: "Finalizar pedido" }).click();
  await fillCustomer(page);
  await fillAddress(page);
  await page.getByLabel("Cupom").fill("bemvindo10");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByText("Cupom BEMVINDO10 aplicado.")).toBeVisible();
  // 77,50 - 7,75 de cupom + 9,00 de entrega
  await expect(page.getByRole("region", { name: "Resumo do pedido" })).toContainText(/Total\s*R\$\s78,75/);
  expect(await axe(page)).toEqual([]);
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  await expect(page).toHaveURL(/\/pedido\/[\w-]{32}$/);
  await expect(page.getByRole("heading", { level: 2, name: "Recebido" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await expect(page.getByRole("link", { name: /^Carrinho/ })).toContainText("0");

  const token = page.url().split("/").pop()!;
  const select = `select "totalCents", "discountCents", "deliveryFeeCents", "customerPhone", status from "Order" where "trackingToken" = $1`;
  expect(await query(select, [token])).toEqual([
    { totalCents: 7875, discountCents: 775, deliveryFeeCents: 900, customerPhone: "12999990000", status: "RECEIVED" },
  ]);

  await page.getByRole("button", { name: "Cancelar pedido" }).click();
  await page.getByRole("button", { name: "Sim, cancelar" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Pedido cancelado" })).toBeVisible();
  expect((await query(select, [token]))[0]).toMatchObject({ status: "CANCELED" });
});

test("o formulário aponta o que falta e não envia", async ({ page }) => {
  await addHalfAndHalf(page);
  await page.goto("/checkout");
  await page.getByLabel("Bairro").selectOption("Urbanova");
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await expect(page.getByLabel("Nome")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Informe o telefone com DDD.")).toBeVisible();
  await expect(page.getByText("Informe a rua.")).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});

test("retirada com troco, e o carrinho sobrevive a recarregar a página", async ({ page }) => {
  await addHalfAndHalf(page);
  await page.reload();
  await page.goto("/checkout");
  await page.getByRole("radio", { name: /^Retirada/ }).check();
  await fillCustomer(page);
  await page.getByRole("radio", { name: /^Dinheiro/ }).check();
  await page.getByLabel(/Troco para quanto/).fill("100");
  await expect(page.getByRole("region", { name: "Resumo do pedido" })).toContainText(/Total\s*R\$\s63,50/);
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await expect(page.getByText(/troco para R\$\s100,00/)).toBeVisible();
});

test("conteúdo adulterado no navegador é descartado", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("forneria.cart", JSON.stringify({ state: { entries: [{ id: "x", item: { quantity: -9 } }] }, version: 1 })),
  );
  await page.goto("/carrinho");
  await expect(page.getByText("Seu carrinho está vazio.")).toBeVisible();
});

test("a API de pedidos recusa total forjado e origem alheia, e não revela pedidos", async ({ request }) => {
  const menu = await (await request.get("/api/menu")).json();
  const product = menu.categories[0].products[0];
  const body = {
    items: [{ kind: "PRODUCT", productId: product.id, quantity: 1, priceCents: 1 }],
    fulfillment: "PICKUP",
    customerName: "Robô",
    customerPhone: "12999990000",
    paymentMethod: "CASH",
    expectedTotalCents: 1,
  };
  const forged = await request.post("/api/orders", { data: body });
  expect(forged.status()).toBe(409);
  expect((await forged.json()).error.code).toBe("PRICE_CHANGED");

  const foreign = await request.post("/api/orders", { data: body, headers: { origin: "https://mal.example" } });
  expect(foreign.status()).toBe(403);
  expect((await request.get("/api/orders/track/inexistente")).status()).toBe(404);
  expect((await request.post("/api/orders/track/inexistente/cancel")).status()).toBe(409);
});

test("a página do pedido não vaza o endereço para outros sites nem é indexada", async ({ request }) => {
  const response = await request.get("/pedido/inexistente");
  expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  expect(await response.text()).toContain('content="noindex');
});

test("duas abas adicionando itens ao carrinho não apagam os itens uma da outra", async ({ browser }) => {
  const context = await browser.newContext();
  const [a, b] = [await context.newPage(), await context.newPage()];
  await a.goto("/cardapio");
  await b.goto("/cardapio");
  await a.getByRole("button", { name: "Adicionar Água mineral 500 ml ao carrinho" }).click();
  await expect(a.getByRole("link", { name: /^Carrinho/ })).toContainText("1");
  await b.getByRole("button", { name: "Adicionar Refrigerante lata 350 ml ao carrinho" }).click();
  await expect(b.getByRole("link", { name: /^Carrinho/ })).toContainText("2");
  // a aba que não foi usada acompanha sem recarregar
  await expect(a.getByRole("link", { name: /^Carrinho/ })).toContainText("2");
  await a.goto("/carrinho");
  await expect(a.locator("main li h2")).toHaveCount(2);
  await context.close();
});

test("sem crypto.randomUUID (site por http fora do localhost) ainda dá para adicionar ao carrinho", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window.crypto, "randomUUID", { value: undefined }));
  await page.goto("/montar?sabor=margherita");
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByText("Pizza no carrinho.")).toBeVisible();
  await expect(page.getByRole("link", { name: /^Carrinho/ })).toContainText("1");
});
