import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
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

const unique = () => Math.random().toString(36).slice(2, 10);
const randomIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const password = "senha-de-teste-123";
const origin = "http://localhost:3100";

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
});

async function signUp(page: Page, email: string, next = "") {
  await page.goto(`/cadastro${next}`);
  await page.getByLabel("Nome").fill("Carla Teste");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Criar conta" }).click();
}

/** Cria uma conta pela API e deixa o cookie no contexto. */
async function register(request: APIRequestContext, extra: object = {}) {
  const email = `${unique()}@teste.local`;
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name: "API", email, password, ...extra },
    headers: { origin, "x-forwarded-for": randomIp() },
  });
  return { email, response };
}

test("cadastro, endereço salvo, pedido no histórico e saída", async ({ page }) => {
  const email = `${unique()}@teste.local`;
  await signUp(page, email);
  await expect(page).toHaveURL(/\/conta$/);
  await expect(page.getByText("Você ainda não fez nenhum pedido")).toBeVisible();

  await page.getByRole("button", { name: "Adicionar endereço" }).click();
  const form = page.getByRole("form", { name: "Novo endereço" });
  await form.getByLabel("Nome do endereço").fill("Casa");
  await form.getByLabel("Bairro").selectOption("Urbanova");
  await form.getByLabel("Rua").fill("Rua das Palmeiras");
  await form.getByLabel("Número").fill("42");
  await form.getByRole("button", { name: "Salvar endereço" }).click();
  await expect(page.getByText("Rua das Palmeiras, 42, Urbanova")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.goto("/montar?sabor=margherita");
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await page.goto("/checkout");
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Carla Teste");
  await page.getByLabel("Telefone com DDD").fill("12988887777");
  await page.getByLabel("Endereço salvo").selectOption({ label: "Casa" });
  await expect(page.getByLabel("Rua")).toHaveValue("Rua das Palmeiras");
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await expect(page).toHaveURL(/\/pedido\//);

  const owner = await query(
    `select u.email from "Order" o join "user" u on u.id = o."userId" where o."trackingToken" = $1`,
    [page.url().split("/").pop()],
  );
  expect(owner).toEqual([{ email }]);

  await page.goto("/conta");
  await expect(page.getByRole("link", { name: /Pedido número/ })).toBeVisible();
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/conta");
  await expect(page).toHaveURL(/\/entrar\?next=%2Fconta$/);
});

test("senha errada não diz se o e-mail existe, e o destino externo é ignorado", async ({ page, request }) => {
  const { email } = await register(request);
  await page.goto("/entrar?next=//exemplo.invalid");
  for (const address of [email, `${unique()}@teste.local`]) {
    await page.getByLabel("E-mail").fill(address);
    await page.getByLabel("Senha").fill("senha-errada-000");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos." })).toBeVisible();
  }
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(`${origin}/conta`);
});

test("as rotas da conta exigem sessão", async ({ request }) => {
  const data = { label: "x", street: "x", number: "1", neighborhood: "Centro" };
  const calls = [
    request.get("/api/me/orders"),
    request.get("/api/me/addresses"),
    request.post("/api/me/addresses", { data }),
    request.patch("/api/me/addresses/qualquer", { data }),
    request.delete("/api/me/addresses/qualquer"),
    request.patch("/api/me", { data: { name: "x", phone: "" } }),
  ];
  for (const response of await Promise.all(calls)) expect(response.status()).toBe(401);
});

test("uma conta não alcança o endereço nem o histórico de outra", async ({ playwright }) => {
  const [ana, bia] = await Promise.all([playwright.request.newContext({ baseURL: origin }), playwright.request.newContext({ baseURL: origin })]);
  await register(ana);
  await register(bia);
  const data = { label: "Casa", street: "Rua da Ana", number: "1", neighborhood: "Centro" };
  const { id } = await (await ana.post("/api/me/addresses", { data })).json();

  expect((await bia.patch(`/api/me/addresses/${id}`, { data: { ...data, street: "Invadida" } })).status()).toBe(404);
  expect((await bia.delete(`/api/me/addresses/${id}`)).status()).toBe(404);
  expect(await (await bia.get("/api/me/addresses")).json()).toEqual([]);
  expect(await (await bia.get("/api/me/orders")).json()).toEqual([]);
  expect((await (await ana.get("/api/me/addresses")).json())[0].street).toBe("Rua da Ana");
  await Promise.all([ana.dispose(), bia.dispose()]);
});

test("o cadastro não permite virar administrador e o cookie é protegido", async ({ request }) => {
  const { email, response } = await register(request, { role: "admin" });
  const rows = await query(`select role from "user" where email = $1`, [email]);
  expect(rows.every((row) => row.role === "customer")).toBe(true);

  const { response: ok } = await register(request);
  const cookie = ok.headers()["set-cookie"]!;
  expect(cookie).toContain("forneria.session_token");
  expect(cookie).toContain("HttpOnly");
  expect(cookie).toMatch(/SameSite=Lax/i);
  expect(response.status()).toBeLessThan(500);
});

test("o sexto login em um minuto do mesmo IP é bloqueado", async ({ request }) => {
  const headers = { origin, "x-forwarded-for": randomIp() };
  const attempt = () =>
    request.post("/api/auth/sign-in/email", { data: { email: "ninguem@teste.local", password: "senha-errada-000" }, headers });
  for (let i = 0; i < 5; i++) expect((await attempt()).status()).toBe(401);
  expect((await attempt()).status()).toBe(429);
});
