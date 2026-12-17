import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import sharp from "sharp";

const origin = "http://localhost:3100";
const randomIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

async function signIn(request: APIRequestContext, email = "admin@teste.local", password = "admin-de-teste-123") {
  const response = await request.post("/api/auth/sign-in/email", {
    data: { email, password },
    headers: { origin, "x-forwarded-for": randomIp() },
  });
  expect(response.status()).toBe(200);
}

async function asCustomer(request: APIRequestContext) {
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name: "Cliente", email: `c${Math.random().toString(36).slice(2)}@teste.local`, password: "senha-de-teste-123" },
    headers: { origin, "x-forwarded-for": randomIp() },
  });
  expect(response.status()).toBe(200);
}

const resources = ["combos", "flavors", "sizes", "crusts", "doughs", "groups", "products", "categories", "coupons", "zones"];
const endpoints: Array<[string, string]> = [
  ...resources.flatMap((r): Array<[string, string]> => [["GET", r], ["POST", r], ["PATCH", `${r}/x`], ["DELETE", `${r}/x`]]),
  ["GET", "orders"],
  ["PATCH", "orders/x"],
  ["GET", "settings"],
  ["PUT", "settings"],
  ["POST", "uploads"],
  ["GET", "nao-existe"],
];

test("todo endpoint do painel recusa visitantes (401) e clientes (403)", async ({ request }) => {
  const status = async () =>
    Promise.all(endpoints.map(async ([method, path]) => [method, path, (await request.fetch(`/api/admin/${path}`, { method, data: {} })).status()]));

  expect(await status()).toEqual(endpoints.map(([m, p]) => [m, p, 401]));
  await asCustomer(request);
  expect(await status()).toEqual(endpoints.map(([m, p]) => [m, p, 403]));
});

test("as telas do painel não aparecem para visitante nem cliente", async ({ page }) => {
  await page.goto("/admin/pedidos");
  await expect(page).toHaveURL(/\/entrar/);
  await asCustomer(page.request);
  for (const path of ["/admin", "/admin/pedidos", "/admin/loja", "/admin/cupons"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Não encontramos essa página." })).toBeVisible();
  }
});

async function createFlavor(page: Page, name: string, price: string) {
  await page.goto("/admin/sabores");
  await page.getByRole("button", { name: "Cadastrar sabor" }).click();
  await page.getByLabel("Nome", { exact: true }).fill(name);
  await page.getByLabel("Ingredientes").fill("Criado pelo teste.");
  await page.getByRole("group", { name: /Preço por tamanho/ }).getByLabel("Grande").fill(price);
}

test("cadastrar um sabor com foto e mudar o preço reflete no cardápio e na cotação", async ({ page }) => {
  await signIn(page.request);
  const name = `Teste ${Math.random().toString(36).slice(2, 7)}`;
  await createFlavor(page, name, "51,00");
  const png = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#b92d1d" } }).png().toBuffer();
  await page.getByLabel("Foto vista de cima").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: png });
  await expect(page.getByAltText("Imagem atual")).toBeVisible();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Salvo.")).toBeVisible();

  const menu = async () => {
    const data = await (await page.request.get("/api/menu")).json();
    return { data, flavor: data.flavors.find((f: { name: string }) => f.name === name) };
  };
  const { flavor } = await menu();
  const media = await page.request.get(flavor.imageUrl);
  expect(media.headers()["content-type"]).toBe("image/webp");
  expect(media.headers()["content-security-policy"]).toContain("sandbox");

  await page.getByRole("button", { name: `Editar ${name}` }).click();
  await page.getByRole("group", { name: /Preço por tamanho/ }).getByLabel("Grande").fill("57,50");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Salvo.")).toBeVisible();

  await page.goto(`/montar?sabor=${flavor.slug}`);
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText(/Total\s*R\$\s57,50/);

  await page.goto("/admin/sabores");
  await page.getByRole("button", { name: `Excluir ${name}` }).click();
  await page.getByRole("button", { name: `Confirmar exclusão de ${name}` }).click();
  await expect(page.getByText("Excluído.")).toBeVisible();
  expect((await menu()).flavor).toBeUndefined();
});

test("o formulário mostra o erro no campo", async ({ page }) => {
  await signIn(page.request);
  await createFlavor(page, "", "abc");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Preencha este campo.").first()).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveAttribute("aria-invalid", "true");
});

test("upload recusa SVG, texto disfarçado e arquivo grande", async ({ request }) => {
  await signIn(request);
  const send = (name: string, mimeType: string, buffer: Buffer) =>
    request.post("/api/admin/uploads", { multipart: { file: { name, mimeType, buffer } } });
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
  expect((await send("a.svg", "image/svg+xml", svg)).status()).toBe(415);
  expect((await send("a.png", "image/png", Buffer.from("<html>oi</html>"))).status()).toBe(415);
  expect((await send("a.png", "image/png", Buffer.alloc(6 * 1024 * 1024))).status()).toBe(413);
  expect((await request.get("/media/..%2F..%2Fpackage.json")).status()).toBe(404);
});

test("o status mudado no painel aparece no acompanhamento do cliente", async ({ page, browser }) => {
  const menu = await (await page.request.get("/api/menu")).json();
  const order = await page.request.post("/api/orders", {
    data: {
      items: [{ kind: "PRODUCT", productId: menu.categories[0].products[0].id, quantity: 1 }],
      fulfillment: "PICKUP",
      customerName: "Painel E2E",
      customerPhone: "12999990000",
      paymentMethod: "CARD_ON_DELIVERY",
      expectedTotalCents: menu.categories[0].products[0].priceCents,
    },
  });
  const { token } = await order.json();

  const customer = await (await browser.newContext()).newPage();
  await customer.goto(`${origin}/pedido/${token}`);
  const number = (await customer.getByText(/seu pedido número/).textContent())!.match(/\d+$/)![0];

  await signIn(page.request);
  await page.goto("/admin/pedidos");
  const card = page.getByRole("listitem", { name: `Pedido ${number}`, exact: true });
  await card.getByRole("button", { name: "Marcar: Em preparo" }).click();
  await expect(card.getByRole("button", { name: "Marcar: No forno" })).toBeVisible();

  await customer.reload();
  await expect(customer.getByRole("heading", { level: 2, name: "Em preparo" })).toBeVisible();
  await expect(customer.getByRole("button", { name: "Cancelar pedido" })).toHaveCount(0);
  await customer.context().close();
});

test("painel sem violações de acessibilidade, e configurações salvam", async ({ page }) => {
  await signIn(page.request);
  for (const path of ["/admin", "/admin/pedidos", "/admin/sabores", "/admin/cupons", "/admin/loja"]) {
    await page.goto(path);
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations, path).toEqual([]);
  }
  // a tela de loja guarda uma janela por dia; salvar sem mudar o mínimo não altera os outros testes
  const before = await (await page.request.get("/api/admin/settings")).json();
  await page.getByRole("button", { name: "Salvar configurações" }).click();
  await expect(page.getByText("Configurações salvas.")).toBeVisible();
  const after = await (await page.request.get("/api/admin/settings")).json();
  expect(after.minOrderCents).toBe(before.minOrderCents);
  await page.request.put("/api/admin/settings", { data: before });
});
