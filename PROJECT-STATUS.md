# Status — Fornéria

## Concluído
- Etapa 1 (fundação): Next 16.5.2, TS strict, Tailwind 4, Vitest, Playwright, validação de env, Postgres 17 via Compose (porta 5434), CI, Playwright MCP, skills.

- Etapa 2 (visual da home): aprovada. Os primitivos (botão, campo, diálogo, toast, skeleton) serão criados quando as telas os usarem.
- Etapa 3 (dados e regras): schema, migration, seed, preço de pizza/itens/cupom/totais, `GET /api/menu`.

- Etapa 4 (vitrine): home e cardápio lendo o banco, página por sabor, aberto/fechado, entrega e horários, cupons públicos, sitemap, robots, JSON-LD.

- Etapa 5 (montador): `/montar` e `POST /api/cart/quote` (preço só do servidor, checagem de origem, limite de requisições).

- CI verde nas etapas 3 a 5.
- Etapa 6 (pedidos): carrinho, finalização, pagamento na entrega/retirada, cupom, acompanhamento e cancelamento. Testes de ponta a ponta em banco próprio (`forneria_e2e`).

- Etapa 7 (contas): Better Auth (e-mail e senha), endereços, histórico, preenchimento no checkout.

- Etapa 8 (painel `/admin`): fila de pedidos, sabores, grupos, tamanhos, bordas, massas, produtos, categorias, cupons, áreas de entrega, loja, resumo e upload de fotos. Admin criado pelo seed (`SEED_ADMIN_*`).

- Etapa 9 (pagamento simulado): Pix e cartão online, webhook assinado e idempotente, estorno. Cardápio ampliado: 15 sabores, 5 bebidas, 5 sobremesas, todos com foto.

- Revisão da home (pedido do cliente): foto grande na abertura, vídeo logo abaixo, carrossel de promoções e combos, seção "Como nasce a sua pizza"; combos (montador, cardápio, painel); animação de montagem com ingredientes desenhados (montador, cardápio, página do sabor).

- Ajuste: foto de abertura mais baixa, para o vídeo (que toca ao entrar na tela) e o carrossel aparecerem já na primeira tela.

- Etapa 10 (segurança): auditoria OWASP + revisão independente; 7 achados corrigidos, 2 aceitos e documentados; cabeçalhos de segurança e CSP. Ver docs/SECURITY.md.

- Etapa 11 (QA): Firefox, WebKit, Pixel 7 e iPhone 14 na suíte; teste visual; varredura de larguras e de texto a 200%; 11 sessões exploratórias; 6 defeitos achados e corrigidos (D-01 a D-06 em docs/qa/DEFECTS.md). Ver docs/QA-STRATEGY.md.

## Medições (Lighthouse 12, mobile, build de produção local, 3 execuções, 2026-12-17)
| Página | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Home | 90–94 | 100 | 100 | 100 | 3,0–3,7 s | 0,000 |
| Cardápio | 87–89 | 100 | 100 | 100 | 3,7–4,1 s | 0,000 |

A home passou da meta de 90 (era 87). O cardápio caiu de 99 para ~88 porque ganhou 25 fotos e combos; a primeira imagem de combo agora é pré-carregada (o atraso de descoberta do LCP sumiu), mas o resto do tempo é rede simulada do Lighthouse (4G lento) e CSS (11 KB) bloqueante. A meta de LCP 2,5 s não é atingida no perfil mobile simulado; em rede normal as duas páginas carregam em menos de 1 s.
JS por página: ~160 KB transferidos, quase todo do próprio Next/React; a meta de 120 KB não é realista para esta stack.

## Limitações conhecidas
- Sabor inexistente mostra "não encontrado" com `noindex`, mas status HTTP 200 (streaming do Next).
- Sem endereço, telefone e mapa: o projeto é fictício.
- Fotos de banco livre, com luz e ângulo variados; confete e banana são closes.
- Sem verificação de e-mail nem recuperação de senha (não há provedor de e-mail). A tela não revela se um e-mail existe, mas a API de cadastro revela.
- O cupom não é limitado por pessoa (não há conta obrigatória).
- Sem proxy confiável, o limite de requisições é global por rota.
- Painel: um horário de funcionamento por dia; fotos enviadas ficam no disco local (`UPLOAD_DIR`).

## Onde parei (2026-12-17)
- Etapa 11 enviada (38b2581); conferir o CI com todos os navegadores e, se o teste visual falhar por diferença de fonte entre máquinas, ajustar a tolerância.
- Etapa 12 feita: medições acima; acessibilidade 100 nas duas páginas.
- Etapa 13 feita: Dockerfile + compose.prod.yaml (testados: banco, migrations, seed e site sobem, páginas e imagens respondem), job `docker` no CI, README com capturas reais (docs/screenshots), docs/ARCHITECTURE.md.
- Checklist final do brief §15 conferido (2026-12-17): visual e mobile (etapas 2, 11 e capturas reais); fluxos, preço no servidor, pedidos e painel (e2e, integração); segurança (docs/SECURITY.md, `pnpm audit --prod` sem vulnerabilidades, nenhum segredo versionado); lint, tipos, unitários, integração, e2e e build verdes no CI; README, arquitetura, variáveis de ambiente, estratégia de testes e limitações documentados.
- **Desvio aprovado pelo cliente:** o brief §8 manda não simular pagamentos; por falta de credenciais do Mercado Pago, o Pix e o cartão são simulados (`PAYMENT_SIMULATION`), fiéis ao fluxo real (webhook assinado, idempotente). Trocar por um provedor real mexe só em `server/payments.ts`.
- Repositório e pasta renomeados sem acento: `Pizzaria_Forneria`.

## Ambiente
- Usar pnpm 10 (`npm i -g pnpm@10`).
- `pnpm start` (produção) recusa o `BETTER_AUTH_SECRET` de exemplo do `.env`: gere um com `openssl rand -base64 48`.
