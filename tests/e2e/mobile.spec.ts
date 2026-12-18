import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const flavor = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`) });

test("a home no celular: foto, vídeo e carrossel logo de início, e o carrossel responde ao toque", async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const carousel = page.getByRole("region", { name: "Promoções e combos" });
  await carousel.scrollIntoViewIfNeeded();
  const label = () => carousel.locator('[aria-roledescription="slide"][aria-hidden="false"]').getAttribute("aria-label");
  const first = await label();
  await carousel.getByRole("button", { name: "Próximo" }).tap();
  expect(await label()).not.toBe(first);

  // arrastar com o dedo (o WebKit móvel não aceita criar toques sintéticos)
  test.skip(browserName === "webkit", "toques sintéticos indisponíveis no WebKit");
  const before = await label();
  await carousel.evaluate((el) => {
    const touch = (type: string, x: number) =>
      el.dispatchEvent(
        new TouchEvent(type, { bubbles: true, changedTouches: [new Touch({ identifier: 1, target: el, clientX: x, clientY: 100 })], touches: type === "touchend" ? [] : [new Touch({ identifier: 1, target: el, clientX: x, clientY: 100 })] }),
      );
    touch("touchstart", 300);
    touch("touchend", 100);
  });
  expect(await label()).not.toBe(before);
});

test("compra completa no celular, só com toques", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/cardapio");
  // a barra de categorias leva à seção
  await page.getByRole("navigation", { name: "Categorias" }).getByRole("link", { name: "Bebidas" }).tap();
  await page.getByRole("button", { name: "Adicionar Água mineral 500 ml ao carrinho" }).tap();

  await page.goto("/montar?sabor=margherita");
  await expect(page.getByText("Passo 1 de 4: Tamanho")).toBeVisible();
  await page.getByRole("button", { name: "Próximo" }).tap();
  await flavor(page, "Parma").tap();
  await expect(page.getByText("2 de 3 sabores")).toBeVisible();
  await page.getByRole("button", { name: "Próximo" }).tap();
  await page.getByRole("radio", { name: /^Catupiry/ }).tap();
  await page.getByRole("button", { name: "Próximo" }).tap();
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText(/Total\s*R\$\s73,50/);
  await page.getByRole("button", { name: "Adicionar", exact: true }).tap();

  await page.goto("/carrinho");
  await expect(page.getByRole("region", { name: "Resumo do carrinho" })).toContainText(/Total\s*R\$\s78,50/);
  await page.getByRole("link", { name: "Finalizar pedido" }).tap();
  await page.getByRole("radio", { name: /^Retirada/ }).tap();
  await page.getByLabel("Nome").fill("Celular Teste");
  await page.getByLabel("Telefone com DDD").fill("12999990000");
  await page.getByRole("button", { name: "Confirmar pedido" }).tap();
  await expect(page).toHaveURL(/\/pedido\//);
  await expect(page.getByRole("heading", { level: 2, name: "Recebido" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("a animação de montagem toca no toque e não há rolagem lateral", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/cardapio");
  const disc = page.getByRole("button", { name: "Ver a montagem da pizza de Pepperoni" });
  await disc.scrollIntoViewIfNeeded();
  await disc.tap();
  await expect(disc.locator("svg.assembly")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});

test("alvos de toque: todo controle tem ao menos 24 px (WCAG 2.5.8) e botões, 40 px", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const small: string[] = [];
  for (const path of ["/", "/cardapio", "/montar", "/carrinho", "/entrar", "/checkout"]) {
    await page.goto(path);
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    const found = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("button, a[href], input:not([type=hidden]), select, textarea, summary")]
        .filter((el) => !el.classList.contains("sr-only") && (el.offsetParent !== null || getComputedStyle(el).position === "fixed"))
        .flatMap((el) => {
          // controles nativos escondidos sob um rótulo grande (radio/checkbox) contam pelo rótulo
          const box = (el.closest("label") ?? el).getBoundingClientRect();
          const isButton = el.tagName === "BUTTON" || el.tagName === "SUMMARY";
          const min = Math.min(box.width, box.height);
          if (box.width === 0 || box.height === 0) return [];
          const inline = el.tagName === "A" && getComputedStyle(el).display === "inline";
          return min < (isButton ? 40 : 24) && !inline ? [`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)}`] : [];
        }),
    );
    small.push(...found.map((f) => `${path}: ${f}`));
  }
  expect(small).toEqual([]);
});
