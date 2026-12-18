import { expect, test } from "@playwright/test";

const pages = ["/", "/cardapio", "/cardapio/margherita", "/montar", "/montar?combo=combo-casal", "/carrinho", "/checkout", "/entrar", "/cadastro"];

test("toda resposta leva os cabeçalhos de proteção", async ({ request }) => {
  for (const path of ["/", "/cardapio", "/api/menu", "/robots.txt"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toContain("camera=()");
    expect(headers["cross-origin-opener-policy"], path).toBe("same-origin");
    expect(headers["x-powered-by"], path).toBeUndefined();
    const csp = headers["content-security-policy"]!;
    for (const rule of ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
      expect(csp, path).toContain(rule);
    }
  }
});

test("imagens enviadas pelo painel têm a política restritiva, não a geral", async ({ request }) => {
  const headers = (await request.get("/media/00000000000000000000000000000000.webp")).headers();
  expect(headers["content-security-policy"]).toBe("default-src 'none'; sandbox");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});

test("o endereço do pedido nunca vai para outros sites pelo referrer", async ({ request }) => {
  expect((await request.get("/pedido/qualquer")).headers()["referrer-policy"]).toBe("no-referrer");
});

test("a política de conteúdo não bloqueia nada do próprio site", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const violations: string[] = [];
  page.on("console", (m) => /content[- ]security[- ]policy|refused to|violates the following/i.test(m.text()) && violations.push(m.text().slice(0, 200)));
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (e) => console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`)),
  );
  for (const path of pages) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  // o vídeo e uma troca de sabor exercitam mídia e animação sob a política
  await page.goto("/");
  await page.locator("video").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  expect(violations).toEqual([]);
});

test("a política barra script e quadro de outra origem", async ({ page }) => {
  await page.goto("/entrar");
  const result = await page.evaluate(async () => {
    const blocked: string[] = [];
    document.addEventListener("securitypolicyviolation", (e) => blocked.push(e.violatedDirective));
    const script = document.createElement("script");
    script.src = "https://exemplo.invalid/x.js";
    document.head.append(script);
    const frame = document.createElement("iframe");
    frame.src = "https://exemplo.invalid/";
    document.body.append(frame);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return blocked;
  });
  expect(result.some((d) => d.startsWith("script-src"))).toBe(true);
  expect(result.some((d) => d.startsWith("frame-src") || d.startsWith("default-src"))).toBe(true);
});
