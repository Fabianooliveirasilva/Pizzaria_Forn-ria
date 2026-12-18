// Sessões exploratórias com objetivo definido (charters). Cada observação é registrada; quem decide é a triagem manual.
// Uso: servidor de produção em http://localhost:3200 com o banco de testes. Veja docs/qa/EXPLORATORY-TESTING.md.
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://localhost:3200";
const log = [];
const note = (session, what, flag = "") => { log.push({ session, flag, what }); console.log(`[${session}]${flag ? ` ${flag}` : ""} ${what}`); };
const browser = await chromium.launch();
const ctx = async (opts = {}) => { const c = await browser.newContext({ baseURL: base, viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", ...opts }); const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 140))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 140))); p.errs = errs; return p; };
const addPizza = async (p) => { await p.goto("/montar?sabor=margherita"); await p.getByRole("button", { name: "Adicionar ao carrinho" }).click(); };
const fill = async (p, name, phone) => { await p.getByRole("radio", { name: /^Retirada/ }).check(); await p.getByLabel("Nome").fill(name); await p.getByLabel("Telefone com DDD").fill(phone); };

// S1: texto hostil nos campos livres
{
  const p = await ctx(); await addPizza(p); await p.goto("/checkout");
  let dialog = false; p.on("dialog", (d) => { dialog = true; d.dismiss(); });
  await fill(p, `<img src=x onerror=alert(1)> "'><script>alert(2)</script> 😀`, "(12) 99999-0000");
  await p.getByRole("button", { name: "Confirmar pedido" }).click(); await p.waitForURL(/pedido/, { timeout: 8000 }).catch(() => note("S1", "pedido com nome hostil não foi criado", "BUG?"));
  await p.waitForTimeout(500);
  note("S1", `nome hostil renderizado como texto; alert disparado: ${dialog}`, dialog ? "BUG" : "");
  note("S1", `primeiro nome exibido: ${JSON.stringify(await p.getByText(/seu pedido número/).textContent())}`);
}

// S2: cliques duplos, voltar e recarregar
{
  const p = await ctx(); await addPizza(p); await p.goto("/checkout"); await fill(p, "Clique Duplo", "12999990000");
  const before = await (await p.request.get("/api/menu")).json(); void before;
  await p.getByRole("button", { name: "Confirmar pedido" }).dblclick(); await p.waitForURL(/pedido/);
  const url = p.url(); await p.waitForTimeout(800);
  const count = await p.evaluate(async () => (await (await fetch("/api/me/orders")).status));
  note("S2", `duplo clique em confirmar levou a ${url.split("/").pop().slice(0, 6)}…`);
  await p.goBack(); await p.waitForTimeout(500);
  note("S2", `voltar após o pedido: url=${new URL(p.url()).pathname}, carrinho vazio: ${await p.getByText("Seu carrinho está vazio.").count() > 0}`);
  await p.goto("/pedido/" + url.split("/").pop()); await p.reload();
  note("S2", `recarregar o pedido mostra: ${await p.getByRole("heading", { level: 2 }).first().textContent()}`);
  void count;
}

// S3: rede ruim
{
  const p = await ctx(); await addPizza(p); await p.goto("/checkout"); await fill(p, "Sem Rede", "12999990000");
  await p.waitForTimeout(500);
  await p.context().setOffline(true);
  await p.getByRole("button", { name: "Confirmar pedido" }).click(); await p.waitForTimeout(800);
  const msg = await p.getByRole("alert").allTextContents();
  note("S3", `sem rede ao confirmar: ${JSON.stringify(msg)}`, msg.length ? "" : "BUG: sem aviso");
  await p.context().setOffline(false);
  await p.getByRole("button", { name: "Confirmar pedido" }).click(); await p.waitForURL(/pedido/, { timeout: 8000 }).then(() => note("S3", "voltou a rede e o pedido foi feito na segunda tentativa")).catch(() => note("S3", "após voltar a rede, o botão não permite reenviar", "BUG"));
}

// S4: contexto inseguro (site aberto por http no IP da rede, como num celular)
{
  const p = await ctx(); await p.addInitScript(() => { Object.defineProperty(window.crypto, "randomUUID", { value: undefined }); });
  await p.goto("/montar?sabor=margherita"); await p.getByRole("button", { name: "Adicionar ao carrinho" }).click(); await p.waitForTimeout(300);
  const n = await p.evaluate(() => JSON.parse(localStorage.getItem("forneria.cart") ?? "{}")?.state?.entries?.length ?? 0);
  note("S4", `sem crypto.randomUUID (http fora do localhost): itens no carrinho = ${n}; erros: ${JSON.stringify(p.errs.slice(0, 2))}`, n === 0 ? "BUG" : "");
}

// S5: só teclado
{
  const p = await ctx(); await p.goto("/");
  const stops = []; let invisible = 0;
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press("Tab");
    const info = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); const out = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0; const lab = e.closest("label"); const ring = lab ? getComputedStyle(lab).outlineStyle !== "none" : false; return { tag: e.tagName.toLowerCase(), name: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30), visible: out || ring, inert: !!e.closest("[inert]"), hidden: !!e.closest("[aria-hidden=true]") }; });
    stops.push(info); if (!info.visible && info.tag !== "body") invisible++;
  }
  note("S5", `40 tabs na home; sem foco visível: ${invisible}; focou em área inerte/oculta: ${stops.filter((s) => s.inert || s.hidden).length}`, invisible || stops.some((s) => s.inert || s.hidden) ? "BUG?" : "");
  if (invisible) note("S5", `sem foco visível: ${JSON.stringify(stops.filter((s) => !s.visible).slice(0, 5))}`);
  await p.goto("/"); await p.keyboard.press("Tab"); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  note("S5", `"Pular para o conteúdo" leva o foco para: ${await p.evaluate(() => document.activeElement?.id || document.activeElement?.tagName)} (hash ${new URL(p.url()).hash})`);
}

// S6: endereços e parâmetros adulterados
{
  const p = await ctx();
  for (const path of ["/cardapio/%00", "/cardapio/..%2F..%2Fetc", "/montar?sabor=%3Cscript%3E", "/montar?combo=nao-existe", "/montar?sabor=" + "a".repeat(5000), "/pedido/" + "x".repeat(3000), "/entrar?next=javascript:alert(1)", "/admin/../admin/loja", "/cardapio/margherita?x=" + "b".repeat(8000), "/api/menu/extra", "/_next/static/x.js", "/favicon.ico", "/robots.txt", "/sitemap.xml"]) {
    const r = await p.goto(path, { waitUntil: "domcontentloaded" }).catch((e) => ({ status: () => `erro ${String(e).slice(0, 40)}` }));
    const s = r.status?.(); note("S6", `${path.slice(0, 60)} → ${s}`, typeof s === "number" && s >= 500 ? "BUG" : "");
  }
}

// S7: telefone e nome em formatos reais
{
  const p = await ctx(); await addPizza(p); await p.goto("/checkout"); await p.getByRole("radio", { name: /^Retirada/ }).check(); await p.getByLabel("Nome").fill("Ana");
  for (const phone of ["(12) 99999-0000", "12 99999 0000", "12999990000", "+55 12 99999-0000", "5512999990000", "99999-0000", "(12) 3333-4444", "abc"]) {
    await p.getByLabel("Telefone com DDD").fill(phone); await p.getByRole("button", { name: "Confirmar pedido" }).click({ trial: false }).catch(() => {});
    await p.waitForTimeout(250);
    const rejected = await p.getByText("Informe o telefone com DDD.").count() > 0;
    note("S7", `telefone "${phone}" → ${rejected ? "recusado" : "aceito"}`, phone.startsWith("+55") && rejected ? "MELHORIA: quem digita +55 é recusado" : "");
    if (!rejected) break;
  }
}

// S8: mudanças rápidas no montador (respostas fora de ordem)
{
  const p = await ctx(); await p.goto("/montar");
  const sizes = ["Broto", "Família", "Média", "Grande"]; const names = ["Margherita", "Calabresa", "Muçarela"];
  for (let i = 0; i < 12; i++) { await p.getByRole("radio", { name: new RegExp(`^${sizes[i % 4]}`) }).check(); const cb = p.getByRole("checkbox", { name: new RegExp(`^${names[i % 3]}`) }); if (await cb.isEnabled().catch(() => false)) await cb.setChecked(i % 2 === 0).catch(() => {}); }
  await p.waitForTimeout(1500);
  const shown = await p.locator("aside p[aria-live]").textContent();
  const selected = await p.getByRole("checkbox").evaluateAll((l) => l.filter((x) => x.checked).length + l.filter((x) => x.type === "radio" && x.checked).length);
  note("S8", `após 12 trocas rápidas o preço exibido é ${JSON.stringify(shown)} com ${selected} sabor(es) marcado(s), tamanho ${sizes[11 % 4]}`);
  const quoted = await p.evaluate(async () => { const ids = [...document.querySelectorAll("input[name=flavor]")].filter((i) => i.checked); return ids.length; });
  note("S8", `sabores marcados no DOM: ${quoted}`);
}

// S9: texto ampliado (200%) e tela estreita
{
  const p = await ctx({ viewport: { width: 640, height: 800 } }); let bad = [];
  for (const path of ["/", "/cardapio", "/montar", "/checkout", "/entrar"]) {
    await p.goto(path); await p.addStyleTag({ content: "html{font-size:200%!important}" }); await p.waitForTimeout(250);
    const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 640) bad.push(`${path}:${w}`);
  }
  note("S9", `fonte a 200% em 640 px: páginas com rolagem lateral = ${JSON.stringify(bad)}`, bad.length ? "BUG?" : "");
}

// S10: erros de console em todas as páginas, incluindo ações
{
  const p = await ctx({ reducedMotion: "no-preference" });
  for (const path of ["/", "/cardapio", "/cardapio/calabresa", "/montar", "/montar?combo=combo-casal", "/carrinho", "/checkout", "/entrar", "/cadastro", "/pedido/abc", "/nao-existe"]) { await p.goto(path); await p.waitForTimeout(400); }
  note("S10", `erros de console/página na navegação: ${JSON.stringify([...new Set(p.errs)])}`, p.errs.length ? "BUG?" : "");
}

// S11: sair e voltar com o carrinho, duas abas
{
  const c = await browser.newContext({ baseURL: base, reducedMotion: "reduce" }); const a = await c.newPage(); const b = await c.newPage();
  await a.goto("/cardapio"); await b.goto("/cardapio");
  await a.getByRole("button", { name: "Adicionar Água mineral 500 ml ao carrinho" }).click(); await a.waitForTimeout(300);
  await b.getByRole("button", { name: "Adicionar Refrigerante lata 350 ml ao carrinho" }).click(); await b.waitForTimeout(300);
  await a.goto("/carrinho"); await a.waitForTimeout(500);
  note("S11", `duas abas adicionando: itens no carrinho = ${await a.locator("main li h2").count()} (esperado 2)`, (await a.locator("main li h2").count()) === 2 ? "" : "BUG: uma aba apagou o item da outra");
}

await browser.close();
import("node:fs").then((fs) => fs.writeFileSync(process.env.OUT ?? "/tmp/explore.json", JSON.stringify(log, null, 1)));
