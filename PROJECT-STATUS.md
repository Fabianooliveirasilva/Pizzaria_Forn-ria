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

## Medições (Lighthouse 12, mobile, local, mediana de 3, 2026-12-16, antes do cardápio ampliado)
| Página | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Home | 87 | 100 | 100 | 100 | 4,1 s | 0,000 |
| Cardápio | 99 | 100 | 100 | 100 | 2,3 s | 0,000 |

Abaixo da meta (tratar na etapa 12): Performance e LCP da home (fotos da abertura, 4 fontes, conteúdo em streaming).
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
- Etapa 11 pronta no código e nos testes locais; falta só confirmar o CI com todos os navegadores (job novo, mais longo) e, se o teste visual falhar no CI por diferença de fonte entre máquinas, ajustar a tolerância.
- **Próximo: etapa 12** (desempenho e acessibilidade): a home mede Performance 87 e LCP 4,1 s no Lighthouse mobile (meta 90 e 2,5 s); a medição é anterior ao cardápio ampliado e à nova home, repetir. Depois **etapa 13** (README com capturas reais, Docker de produção, CI final, checklist do brief §15).

## Ambiente
- Usar pnpm 10 (`npm i -g pnpm@10`).
- `pnpm start` (produção) recusa o `BETTER_AUTH_SECRET` de exemplo do `.env`: gere um com `openssl rand -base64 48`.
