import { expect, test } from "@playwright/test";

const pages = [
  "/",
  "/cardapio",
  "/cardapio/margherita",
  "/montar",
  "/montar?combo=combo-casal",
  "/carrinho",
  "/checkout",
  "/entrar",
  "/cadastro",
  "/pedido/inexistente",
];
const widths = [320, 375, 768, 1024, 1366, 1920];

test("nenhuma página estoura a largura, perde imagem ou emite erro em qualquer tela", async ({ page }) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text().slice(0, 160)}`));
  page.on("pageerror", (e) => problems.push(`erro: ${String(e).slice(0, 160)}`));

  for (const path of pages) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
      // percorre a página para as imagens preguiçosas carregarem
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 700) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 40));
        }
      });
      await page.waitForLoadState("networkidle");
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      if (scrollWidth > width) problems.push(`${path} @${width}: largura ${scrollWidth}`);
      const broken = await page.evaluate(() =>
        [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc.slice(-60)),
      );
      if (broken.length) problems.push(`${path} @${width}: imagens quebradas ${broken.join(", ")}`);
    }
  }
  expect(problems).toEqual([]);
});

test("com o texto ampliado a 200%, nenhuma página ganha rolagem lateral", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 640, height: 800 });
  const wide: string[] = [];
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.waitForTimeout(200);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    if (width > 640) wide.push(`${path}: ${width}`);
  }
  expect(wide).toEqual([]);
});
