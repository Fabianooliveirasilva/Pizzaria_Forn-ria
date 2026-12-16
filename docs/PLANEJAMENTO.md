# Planejamento — Pizzaria Fornéria (Fase 1)

> Status: **aprovado em 2026-12-16**. Respostas da §10 em [BUSINESS-RULES.md](BUSINESS-RULES.md) (prevalecem sobre o texto abaixo).
> Data: 2026-12-16. Autor do planejamento: Opus. Implementação: Sonnet, após aprovação.

---

## 1. O que foi pesquisado

| Fonte | O que se extraiu |
|---|---|
| Repositório Black Smoke Burger (clonado e lido: README, `docs/*`, schema Prisma, `pricing.ts`, CI, estrutura de `src/` e `tests/`, screenshots) | Padrão de maturidade a igualar: regras de negócio puras em `src/server/`, wrapper único de rotas (`lib/http.ts`: Zod + auth + rate limit + Origin + envelope de erro), dinheiro em centavos, snapshot nos itens do pedido, token de rastreio de 192 bits, máquina de estados com concorrência otimista, cupom com incremento atômico, webhook MP com HMAC + idempotência + consulta à API, CI em 4 jobs, QA exploratório documentado com evidências. |
| Ambiente local | Pasta vazia, sem git. Node 26.13, pnpm 9.15 (corepack disponível), **Docker 29 + Compose 2.40 disponíveis** (o Black Smoke não tinha Docker), 5,5 GB de RAM (≈1,3 GB livres), 8 núcleos. |
| npm registry (hoje) | `next` 16.5.2 · `react` 19.3.1 · `better-auth` 1.7.30 · `@prisma/client` 7.10.1 · **`prisma` CLI marca `latest` = 8.0.0-rc.43 (release candidate)** · `zod` 4.6.7 · `tailwindcss` 4.3.5 · `@playwright/test` 1.66.0 · `vitest` 5.1.2 · `@playwright/mcp` 0.0.87. |
| Skills/MCPs do ambiente | Ver §5. |

**Achados relevantes do Black Smoke que mudam decisões aqui:**
1. A origem/licença das fotos **não está documentada** no repositório. Na pizzaria isso vira requisito (§4.4).
2. `pnpm add prisma` hoje instalaria um **RC do Prisma 8** → versões serão fixadas explicitamente.
3. O Black Smoke usava `embedded-postgres` por falta de Docker; aqui o Docker existe → usamos Compose também em dev (uma ferramenta a menos).
4. O modelo "produto + adicionais + ingredientes removíveis" **não serve** para pizza (tamanho × sabores fracionados × borda). É a principal decisão própria de domínio (§6).

---

## 2. Princípios do projeto

- Mesma base técnica do Black Smoke (consistência de portfólio); divergir só onde o domínio pede, sempre justificado.
- Identidade visual **oposta** à do Black Smoke: claro, quente, editorial, artesanal (lá: escuro, industrial, brasa).
- Nenhuma regra comercial inventada: tudo que é regra de preço/composição é **configurável no admin** e os valores iniciais dependem das suas respostas (§10).
- O servidor calcula e valida todo valor monetário. O navegador só envia IDs e escolhas.

---

## 3. Stack (decisão: manter, com versões fixadas)

| Camada | Escolha | Observação |
|---|---|---|
| Web | Next.js **16.5.x** (App Router, Cache Components/PPR), React **19.3.x**, TypeScript strict | Ler `node_modules/next/dist/docs/` antes de usar APIs (o próprio Next 16 recomenda). |
| Estilo | Tailwind CSS 4 com tokens próprios (`@theme`) | Sem kit de componentes; visual autoral. |
| Motion | CSS puro + `prefers-reduced-motion` | Sem Framer Motion (lição medida no Black Smoke). Exceção possível: animação do montador, se CSS não bastar — exigirá justificativa. |
| Formulários | React Hook Form + Zod 4 (schemas compartilhados) | |
| Carrinho | Zustand + persist (localStorage, schema versionado) | Servidor recalcula tudo. |
| Dados | PostgreSQL 17 + Prisma **7.10.x** (`@prisma/adapter-pg`) | **Não** usar Prisma 8 RC. |
| Auth | Better Auth 1.7.x (e-mail/senha, sessões em banco, rate limit em banco) | |
| Pagamento | Mercado Pago via `fetch` (Pix `/v1/payments` + Checkout Pro) | Sem SDK, como no Black Smoke. |
| Ícones | lucide-react | Consistente, tree-shakeable. |
| Imagens | `next/image` + `sharp` (uploads do admin re-encodados em WebP) | |
| Testes | Vitest 5 (unit + integração com Postgres real), Playwright 1.66 (API, E2E, a11y com `@axe-core/playwright`, visual) | |
| Infra | Docker multi-stage (`output: standalone`), Compose (db + migrate + app), GitHub Actions | Compose também para o Postgres de dev. |
| Gerenciador | pnpm 10 via corepack | |

Nenhuma troca de tecnologia proposta. Nada além disso será adicionado sem justificativa.

---

## 4. Identidade visual e UX (prioridade máxima)

### 4.1 Conceito: "Forno, farinha e tempo"
Pizzaria de **massa de fermentação longa e forno a lenha** (proposta de posicionamento — confirmar em §10). O mundo visual vem do ofício: farinha sobre a bancada de mármore, a massa aberta à mão, o tomate, o manjericão, o vermelho-alaranjado da boca do forno, papel-manteiga.

Contraste deliberado com o Black Smoke: **base clara e quente**, serifas editoriais, muito respiro, fotografia zenital (de cima) como linguagem principal.

### 4.2 Paleta (proposta)

| Token | Hex | Papel |
|---|---|---|
| `farinha` | `#F6F1E7` | Fundo base (off-white quente) |
| `marmore` | `#ECE5D8` | Superfícies, cards, campos |
| `forno` | `#1F1A16` | Texto principal, seções escuras pontuais (rodapé, faixa do forno) |
| `cinza-lenha` | `#6B6158` | Texto secundário (AA sobre `farinha`) |
| `pomodoro` | `#B83A24` | Ação primária, preço em destaque, foco |
| `manjericao` | `#3E5B3F` | Estados de sucesso, "aberto agora", selos vegetarianos |
| `azeite` | `#C99A3B` | Detalhes finos (linhas, numerais), nunca como fundo de texto |

Todos os pares texto/fundo serão validados ≥ 4.5:1 (ou 3:1 para texto grande) antes de entrar no código.

### 4.3 Tipografia (proposta)
- **Display:** *Fraunces* (serifa variável com eixo óptico e "SOFT": nomes de pizzas, títulos, numerais grandes de preço).
- **Texto/UI:** *Instrument Sans* (grotesca limpa, números tabulares para preços e totais).
- Carregadas com `next/font` (self-hosted, `display: swap`, subset latin), apenas os pesos usados.

### 4.4 Fotografia (requisito, não detalhe)
- Linguagem: **zenital** para pizzas (permite o montador visual, §4.6) + close-ups laterais com luz natural para seções editoriais (massa, forno, ingredientes).
- Fonte: banco com licença comercial clara (Unsplash/Pexels) **ou** fotos reais da pizzaria — **decisão sua (§10)**. Sem imagens geradas por IA.
- Cada imagem registrada em `docs/CREDITOS-IMAGENS.md` (autor, URL, licença) — corrige a lacuna do Black Smoke.
- Tratamento: mesma temperatura de cor/recorte para todo o cardápio; otimização via script (AVIF/WebP, larguras responsivas, `placeholder="blur"`).
- **Risco:** conseguir ~15–20 fotos zenitais de pizza com luz e ângulo consistentes em banco gratuito é difícil. Mitigação no §10.

### 4.5 Elemento-assinatura: o disco
O carrinho do Black Smoke é uma comanda kraft. Aqui, a assinatura é **o disco da pizza**:
- No montador, a pizza aparece vista de cima, dividida nas frações escolhidas (½, ⅓…), cada fração mostrando a foto zenital do sabor recortada (CSS `clip-path`/máscara SVG, sem canvas, sem biblioteca).
- O mesmo disco em miniatura identifica a pizza no carrinho, no checkout e no acompanhamento do pedido.
- Todo o resto da interface fica sóbrio para o disco e a fotografia protagonizarem.

### 4.6 Páginas e composição

**Home** (ordem preliminar; a composição final sai do passo de design com a skill `frontend-design`):
1. Header: logotipo, Cardápio, Monte sua pizza, Sobre, Onde estamos; status "aberto/fechado" real (horário do banco); carrinho.
2. Hero editorial assimétrico: foto zenital grande sangrando a borda + título em Fraunces + 2 CTAs (cardápio / montar pizza). Uma única animação de entrada, em CSS.
3. Sabores da casa (destaques definidos no admin).
4. O processo (massa → fermentação → forno), em sequência real — único lugar com numeração.
5. Categorias do cardápio (atalho).
6. Promoções ativas (vindas dos cupons públicos do banco, não texto fixo).
7. Informações práticas: horários, área de entrega, retirada, contato, mapa por facade (carrega só após clique).
8. Rodapé completo.

**Cardápio:** navegação por categorias fixa no topo (scroll-spy), sabores agrupados (ex.: tradicionais, especiais, doces), cada item com foto, nome, ingredientes, "a partir de R$ X" por tamanho, selos (vegetariano/picante) só se você aprovar como atributos, estado indisponível visível (não oculto).

**Montador de pizza** (página dedicada + abre a partir de qualquer sabor já pré-selecionado):
1. Tamanho (cards com fatias/diâmetro/máx. de sabores) → 2. Sabores (disco atualiza a cada escolha; limite explícito "2 de 3 sabores") → 3. Massa/Borda → 4. Observação → resumo com preço por regra explicada ("cobrado pelo sabor de maior valor", conforme regra aprovada).
- Mobile: passos em tela cheia com barra inferior fixa contendo o disco em miniatura, o preço e o botão de avançar. Desktop: duas colunas (disco fixo à esquerda, opções à direita).
- Preço exibido vem de `POST /api/cart/quote` (o cálculo local é só otimista e substituído pela resposta do servidor).

**Carrinho / Checkout / Pedido:** como no Black Smoke em fluxo (entrega ou retirada, zona de entrega, cupom, pagamento), com visual próprio. Checkout mobile em uma coluna, teclado numérico em telefone/CEP, autocomplete correto, botão de envio fixo.

**Acompanhamento:** linha do tempo com as etapas reais da pizzaria (§6.4), atualização por polling leve (sem WebSocket).

**Admin:** sóbrio e funcional (mesma tipografia, sem fotografia decorativa), tabelas densas, foco em operação em tablet no balcão.

### 4.7 Estados e acessibilidade
- Estados de carregamento (skeleton com dimensões reais, CLS ≈ 0), vazio, erro e sucesso desenhados para cada tela.
- WCAG 2.2 AA: navegação por teclado completa no montador (seleção de sabores via `radio`/`checkbox` reais, não divs), foco visível em `pomodoro`, `aria-live` para mudanças de preço e limite de sabores, alvos de toque ≥ 44px, textos alternativos descritivos, hierarquia de títulos correta.

---

## 5. Skills, Agents e MCPs

### Skills (usar somente estas)

| Skill | Origem | Quando |
|---|---|---|
| `frontend-design` | Plugin já instalado | Antes de criar a Home, o montador e o design system (plano de tokens → crítica). |
| `web-design-guidelines` | Copiar de `.claude/skills/` do Black Smoke (já auditada lá) | Auditoria de UI/a11y na etapa de qualidade. |
| `react-best-practices` | Idem | Consulta pontual de regras (ler só o arquivo da regra). |
| `owasp-security` | Idem | Revisão de segurança. |
| `webapp-testing` | Idem | QA exploratório assistido. |
| `superpowers:test-driven-development` | Plugin instalado | Regras de preço, montagem e pedido (TDD). |
| `superpowers:verification-before-completion` | Plugin instalado | Antes de declarar cada etapa concluída. |
| `superpowers:systematic-debugging` | Plugin instalado | Quando surgir bug. |
| `/code-review`, `/security-review`, `claude-security` | Nativos/plugin | Fim das etapas de back-end e auditoria final. |

Não usar: `subagent-driven-development` (custo alto, sem paralelismo real neste projeto), `dispatching-parallel-agents`, skills de deck/doc/planilha.
Observação: o hook `SessionStart` do plugin superpowers injeta contexto em toda sessão; o Black Smoke o descartou por custo. Se quiser economia máxima, você pode desativá-lo durante a implementação.

### Agents
- **Agente principal (Sonnet):** implementa tudo, sequencialmente. Sem agentes paralelos no mesmo código.
- **Revisor de segurança independente** (1 agente, `claude-security` ou `feature-dev:code-reviewer`): ao final da etapa 10, sem contexto da implementação.
- **QA exploratório** (1 agente com Playwright MCP): na etapa 11.
- Opus volta apenas se: mudança de regra comercial, falha de arquitetura, ou auditoria final.

### MCPs
- **Playwright MCP** (`@playwright/mcp@0.0.87`, fixado, headless) via `.mcp.json` do projeto: inspeção visual, snapshot de acessibilidade, console, exploração. Será configurado na etapa 1; exige reiniciar o Claude Code e aprovar o arquivo.
- **context7** (documentação): está instalado mas **precisa de autorização** (`/mcp` numa sessão interativa). É opcional: o Next 16 traz a documentação em `node_modules/next/dist/docs/`.
- Não serão adicionados outros MCPs.

---

## 6. Arquitetura

### 6.1 Estrutura (mesma organização do Black Smoke, para coerência de portfólio)

```
src/
  proxy.ts                 redirecionamento otimista (/admin, /conta)
  app/(store)/             home, cardapio, montar, carrinho, checkout, pedido/[token], conta, entrar
  app/admin/               painel (requireAdmin em cada página)
  app/api/                 REST (route handlers)
  app/media/[file]/        imagens enviadas pelo admin
  components/              ui/, layout/, menu/, builder/ (montador + disco), cart/, admin/
  lib/                     env, prisma, auth, http (wrapper de rotas), money, rate-limit
  server/                  regras de negócio sem HTTP:
    pizza-pricing.ts       cálculo puro de pizza (tamanho × sabores × borda × massa)
    pricing.ts             itens simples, cupom, taxa, total
    orders.ts, order-status.ts, coupons.ts, catalog.ts, hours.ts, payments/mercadopago.ts, uploads.ts
  schemas/                 Zod compartilhado
prisma/                    schema, migrations, seed
tests/                     unit/, integration/, api/, e2e/, exploratory/
```

### 6.2 Modelo de dados

Reaproveitado do Black Smoke (com os mesmos índices e convenções: centavos `Int`, `cuid`, UTC, snapshots, exclusão lógica): `user`/`session`/`account`/`verification`/`rateLimit` (Better Auth), `Address`, `Category`, `Order`, `OrderStatusEvent`, `Payment`, `WebhookEvent`, `Coupon`, `CouponUsage`, `DeliveryZone`, `StoreSettings`.

**Próprio da pizzaria (núcleo do domínio):**

| Tabela | Papel | Pontos-chave |
|---|---|---|
| `Product` | Itens simples (bebidas, sobremesas, entradas) | `priceCents`, disponibilidade, `deletedAt` — sem adicionais/ingredientes removíveis (só se você pedir). |
| `PizzaSize` | Tamanhos | nome, fatias, diâmetro (cm), `maxFlavors`, `active`, `sortOrder`. |
| `Flavor` | Sabores | nome, slug, descrição/ingredientes (texto), imagem zenital, grupo (FK `FlavorGroup`), `isAvailable`, `deletedAt`. |
| `FlavorGroup` | Agrupamento do cardápio (ex.: tradicionais, especiais, doces) | Se a regra de preço for por **faixa**, o preço fica aqui; ver Q4. Também pode restringir mistura (Q6). |
| `FlavorPrice` | Preço por sabor (ou por grupo) **e** tamanho | `@@unique([flavorId, sizeId])`; tamanho sem preço = sabor indisponível naquele tamanho. |
| `Crust` | Bordas recheadas | `CrustPrice` por tamanho (mesma estrutura). |
| `Dough` | Tipos de massa | só se Q7 confirmar; preço por tamanho opcional. |
| `OrderItem` | Linha do pedido | `kind` (`PIZZA`/`PRODUCT`), snapshots de nome/preço, `sizeName`, `crustName`, `doughName`, observação. |
| `OrderItemFlavor` | Sabores da pizza na linha | `flavorId` (Restrict), snapshot do nome, `fraction` (numerador/denominador), preço do sabor naquele tamanho no momento da compra. |
| `StoreSettings` (estendido) | Regra de preço multissabor | `multiFlavorPricing`: `HIGHEST` / `AVERAGE` / `PROPORTIONAL` (valor inicial = sua resposta Q3). |

Não haverá tabela de carrinho (carrinho no cliente, cotado no servidor) nem de "ingredientes" estruturados para pizza, salvo se você aprovar "remover ingrediente" (Q8).

### 6.3 Cálculo de preço (servidor)
`pricePizza(catalogo, { sizeId, flavorIds[], crustId?, doughId? })`, função pura:
1. tamanho ativo; 1 ≤ nº de sabores ≤ `maxFlavors`; sabores distintos, disponíveis e com preço nesse tamanho; mistura permitida (Q6);
2. preço base pela regra configurada (`HIGHEST`/`AVERAGE`/`PROPORTIONAL`, arredondamento definido em Q3);
3. + borda + massa (preço do tamanho);
4. retorna linha com snapshot e erro tipado (`PricingError`) em qualquer violação.
Depois entra no pipeline já provado do Black Smoke: subtotal → cupom → taxa de entrega → mínimo → total, tudo em centavos e numa transação.

### 6.4 Pedido, status e pagamento
- Status proposto (ajustável): `RECEIVED → PREPARING → IN_OVEN → OUT_FOR_DELIVERY | READY_FOR_PICKUP → DELIVERED`; `CANCELED` a partir de `RECEIVED/PREPARING`. Transições com `updateMany WHERE status = anterior` (409 em conflito) e evento em `OrderStatusEvent`.
- Rastreio por `trackingToken` aleatório (192 bits); nunca por ID/número.
- Mercado Pago: sandbox; Pix + Checkout Pro; `X-Idempotency-Key`; webhook com HMAC `x-signature`, janela de tempo, `WebhookEvent` único, **consulta do pagamento na API** antes de mudar o estado, conferência de `external_reference` e valor. Sem credenciais: formas online ocultas, só pagamento na entrega/retirada. Testes contra mock fiel da API. Nada é simulado como pago.

### 6.5 API REST (resumo)
Mesmo contrato do Black Smoke (`{ error: { code, message, details? } }`, `no-store`, Origin check), adaptando o catálogo:
- Público: `GET /api/menu` (tamanhos, sabores, preços, bordas, produtos), `POST /api/cart/quote`, `POST /api/orders`, `GET /api/orders/track/:token`, `POST .../cancel`, `POST .../pay`.
- Cliente: `/api/me`, `/api/me/orders`, `/api/me/addresses[/:id]`.
- Admin: `dashboard`, `orders[/:id]`, `products`, `categories`, `flavors`, `flavor-groups`, `sizes`, `crusts`, `prices` (edição em matriz sabor × tamanho), `coupons`, `delivery-zones`, `settings`, `uploads`.
- Webhook: `POST /api/webhooks/mercadopago`.

---

## 7. Segurança (cada controle com teste)

Herdados do Black Smoke e reverificados por teste: SQLi (Prisma parametrizado), XSS (escape do React, CSP, imagens só locais), CSRF (SameSite + Origin/Sec-Fetch-Site), controle de acesso em **cada** rota e página, IDOR (filtro por dono, token de rastreio), brute force e rate limit, cookies seguros, mass assignment (`.strict()`), uploads (sharp, re-encode, nome aleatório, nosniff), webhooks (HMAC + idempotência + consulta), headers (CSP, XFO, HSTS em HTTPS), segredos só em env validado com Zod, logs sem PII.

Novos, específicos da pizzaria (testes dedicados):
- Pizza com mais sabores que o tamanho permite → 422.
- Sabor repetido, indisponível, sem preço no tamanho, de grupo não combinável → 422.
- Fração/preço/total enviados pelo cliente → ignorados (teste de API injeta valores).
- Borda/massa inexistente ou inativa → 422.
- Alteração de preço no admin entre cotação e pedido → pedido usa o preço atual e a UI mostra a diferença antes de confirmar.
- Cupom: concorrência (N pedidos simultâneos, limite respeitado), janela, mínimo, revalidação no pedido.

---

## 8. Estratégia de testes

| Nível | Ferramenta | Foco |
|---|---|---|
| Unit | Vitest | `pizza-pricing` (todas as regras × limites × arredondamento), pricing geral, cupons, status, horários, schemas. TDD. |
| Integração | Vitest + Postgres real (Compose) | criação transacional do pedido, concorrência de cupom, webhook, snapshots após edição/exclusão de sabor. |
| API | Playwright `request` | autenticação/autorização (401/403 em todo endpoint admin), IDOR, CSRF, rate limit, manipulação de preço, uploads. |
| E2E | Playwright (Chromium, Firefox, WebKit, Pixel 7, iPhone 14) | jornada completa: montar pizza meio a meio → carrinho → checkout → acompanhamento → admin muda status → cliente vê. Verificação de **dados persistidos**, não só cliques. |
| A11y | `@axe-core/playwright` + teclado | montador navegável só por teclado. |
| Visual | snapshots Playwright | hero, montador, carrinho. |
| Exploratório | skill `webapp-testing` + Playwright MCP | sessões com charter, bugs registrados com evidência. |
| Performance | Lighthouse CI (mobile, mediana de 3) | metas no §9. |

Artefatos: `docs/QA-STRATEGY.md`, `docs/qa/` (casos, evidências, defeitos). Nenhum teste válido é removido para passar CI.

## 9. Metas de qualidade (medidas, não declaradas)
Lighthouse mobile: Performance ≥ 90 (home e cardápio), Acessibilidade 100, Boas práticas 100, SEO ≥ 95. LCP < 2,5 s, CLS < 0,05, INP < 200 ms. JS do cliente na home ≤ ~120 KB gz (medir na etapa 2 e ajustar a meta se irreal, com registro).

---

## 10. Decisões que preciso de você

### Regras comerciais (bloqueiam a etapa 5; as demais etapas podem começar)
- **Q1. Tamanhos:** quais (ex.: broto/média/grande/família), fatias e diâmetro de cada?
- **Q2. Máximo de sabores por tamanho:** ex.: broto 1, média 2, grande 3, família 4?
- **Q3. Preço com sabores diferentes:** cobra pelo **sabor mais caro** (mais comum no Brasil), pela **média**, ou **proporcional** às frações? Arredondamento para cima em centavos ou para R$ 0,50/1,00?
- **Q4. Tabela de preço:** preço **por sabor e tamanho** (cada sabor tem seu preço) ou **por faixa** (tradicionais/especiais/premium, todos da faixa com o mesmo preço)?
- **Q5. Frações:** só divisões iguais (½, ⅓, ¼) ou o cliente pode fazer ex.: ¾ + ¼?
- **Q6. Combinações:** pode misturar doce com salgada na mesma pizza? Algum sabor só existe em certos tamanhos?
- **Q7. Massa:** há tipos de massa (tradicional, fina, integral…)? Com acréscimo de preço?
- **Q8. Bordas:** quais, preço varia por tamanho? Cliente pode **remover ingredientes** ou adicionar extras por pizza? (Proposta: não, na v1.)
- **Q9. Outros itens:** bebidas, sobremesas, entradas, combos? (Proposta: produtos simples sim, combos não na v1.)
- **Q10. Operação:** entrega + retirada? Pedido mínimo? Formas de pagamento na entrega (dinheiro com troco, cartão)?

### Marca e conteúdo
- **Q11. Nome e posicionamento:** "Fornéria" (nome da pasta) é o nome da marca? O conceito "fermentação longa + forno a lenha" está correto, ou é outro estilo (paulistana, napolitana, delivery popular)? Cidade/bairro para o texto e as zonas de entrega?
- **Q12. Fotografia:** (a) você tem/terá fotos reais; (b) banco gratuito (Unsplash/Pexels) com créditos — risco de inconsistência das fotos zenitais; (c) banco pago para um conjunto consistente. Minha recomendação: (b) agora, com curadoria rigorosa e substituição futura, e o montador projetado para funcionar bem mesmo com fotos imperfeitas (máscara circular + ajuste de cor via CSS).
- **Q13. Paleta e tipografia** da §4 aprovadas como ponto de partida?

### Técnicas
- **Q14.** Confirmar Prisma **7.10.x** (estável) em vez do 8 RC.
- **Q15.** Repositório GitHub novo (público?) e nome. O CI só roda após o primeiro push.
- **Q16.** Mercado Pago: você tem conta/credenciais de sandbox? Se não, entrego estrutura + mock, como no Black Smoke.

---

## 11. Fora do escopo (deliberadamente)
App nativo/PWA instalável, multi-loja/franquia, programa de fidelidade/pontos, combos e promoções compostas ("leve 2 pague 1"), agendamento de pedidos, rastreio do entregador em mapa, WebSocket/tempo real (polling basta), notificações por e-mail/SMS/WhatsApp, impressão térmica de comanda, avaliações de clientes, i18n, 2FA para admin (fica como risco residual documentado), estorno automático completo (só solicitação + log, como no Black Smoke), integração com iFood/marketplaces, cálculo de frete por distância (zonas por bairro, como no Black Smoke).

---

## 12. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Regras comerciais indefinidas | Retrabalho no núcleo | Etapa 5 bloqueada até Q1–Q9; modelo configurável. |
| Fotos inconsistentes/sem licença | Visual "de banco" | Q12, créditos documentados, curadoria antes do código da Home. |
| Montador visual complexo | Bugs de a11y e performance | Inputs nativos por baixo, disco só em CSS/SVG, testes de teclado e axe. |
| Pouca RAM (≈1,3 GB livres) | Builds/E2E lentos localmente | E2E local só Chromium; cross-browser e Lighthouse no CI (mesma solução do Black Smoke). |
| Versões "latest" instáveis (Prisma 8 RC) | Quebras | Versões fixadas, lockfile, sem atualização indiscriminada. |
| MP sem credenciais | Pagamento online não validado de verdade | Mock fiel + documentação; validação com sandbox quando houver conta. |
| Escopo crescer | Atraso/custo | Somente o aprovado aqui; novas ideias vão para uma lista "depois". |

---

## 13. Ordem de implementação e critérios de aceitação

Cada etapa termina com: lint + typecheck + testes da etapa verdes, verificação visual quando houver UI, atualização de `PROJECT-STATUS.md`, e commit.

| # | Etapa | Aceite |
|---|---|---|
| 1 | **Fundação:** git, pnpm, Next/TS strict, Tailwind, ESLint, Vitest, Playwright, `lib/env` (Zod), Compose com Postgres 17, `.env.example`, CI (lint/typecheck/unit), `.mcp.json`, skills copiadas. | `pnpm lint/typecheck/test/build` verdes; `docker compose up db` funciona; CI verde no primeiro push. |
| 2 | **Design system e direção visual:** tokens, fontes, primitivos (botão, campo, seletor, diálogo, toast, skeleton), seleção e tratamento das fotos, créditos. **Protótipo estático do hero + disco** para sua aprovação visual. | Contraste AA validado; página de primitivos sem erros de axe; **sua aprovação do visual** antes de seguir. |
| 3 | **Dados e núcleo de regras:** schema, migration, seed configurável, `lib/http`, `pricing` + `pizza-pricing` em TDD. | Unit 100% das regras de preço; migration aplica do zero; seed idempotente. |
| 4 | **Vitrine:** layout, Home, Cardápio, produto/sabor, horário real, SEO básico (metadata, sitemap, JSON-LD). | E2E navegação; axe sem violações; Lighthouse local da home medido. |
| 5 | **Montador de pizza** + `POST /api/cart/quote`. *(bloqueada até Q1–Q9)* | Teclado completo; preço da UI = preço do servidor em todos os casos de teste; limites e mensagens corretos; mobile validado. |
| 6 | **Carrinho, checkout, pedido e acompanhamento:** criação transacional, cupom atômico, zonas, mínimo, horário, token de rastreio. | Integração (concorrência de cupom, snapshots); E2E jornada completa conferindo o banco. |
| 7 | **Contas:** Better Auth, cadastro/login, endereços, histórico, `proxy.ts`. | API: 401/403/IDOR; rate limit de login testado. |
| 8 | **Admin:** pedidos (fila por status, mudança com concorrência otimista), sabores/tamanhos/bordas/massas, **matriz de preços**, produtos, categorias, disponibilidade, cupons, zonas, horários, pausa da loja, dashboard, uploads. | API: todo endpoint admin 401/403; E2E: mudança de preço reflete no cardápio e na cotação; status reflete no rastreio do cliente. |
| 9 | **Pagamentos:** MP Pix + Checkout Pro, webhook, conciliação, mock. | Unit da assinatura; integração do webhook (replay, valor divergente, referência errada); nada pago sem confirmação da API. |
| 10 | **Auditoria de segurança:** `owasp-security`, `/security-review`, revisor independente; correções. | `docs/SECURITY.md` com controle → teste; `pnpm audit --prod` sem alta/crítica. |
| 11 | **QA completo:** cross-browser, mobile, visual, exploratório com MCP, registro de defeitos. | Suítes verdes no CI; defeitos encontrados registrados e corrigidos ou documentados. |
| 12 | **Performance e acessibilidade:** Lighthouse CI, imagens, fontes, bundle, auditoria `web-design-guidelines`. | Metas do §9 medidas e registradas (ou desvio justificado). |
| 13 | **Entrega:** Dockerfile, Compose de produção + smoke test, CI completo (4 jobs), README de portfólio com screenshots reais, ARCHITECTURE/DATABASE/QA-STRATEGY, limitações conhecidas. | Checklist final do brief §15 atendido item a item. |

Documentação final prevista (sem redundância): `README.md`, `PROJECT-STATUS.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/BUSINESS-RULES.md` (respostas Q1–Q10), `docs/SECURITY.md`, `docs/QA-STRATEGY.md`, `docs/qa/*`, `docs/CREDITOS-IMAGENS.md`.
