# Fornéria — pizzaria online

🌐 **Português** · [English](README.en.md) · [Español](README.es.md)

Site completo de uma pizzaria fictícia (estilo italiano, São José dos Campos): cardápio, **montador de pizza com meio a meio**, carrinho, pedido com acompanhamento, contas de cliente e painel administrativo. Projeto de portfólio — não há vendas reais, e o pagamento online (Pix e cartão) é **simulado de propósito**.

![Home](docs/screenshots/home.png)

| Cardápio | Montador | Painel de pedidos |
|---|---|---|
| ![Cardápio](docs/screenshots/cardapio.png) | ![Montador](docs/screenshots/montar.png) | ![Pedidos](docs/screenshots/admin-pedidos.png) |

| Home (celular) | Montador (celular) |
|---|---|
| <img src="docs/screenshots/home-mobile.png" width="260" alt="Home no celular"> | <img src="docs/screenshots/montar-mobile.png" width="260" alt="Montador no celular"> |

## O que tem

- **Vitrine:** home com vídeo e carrossel de promoções, cardápio (15 sabores, bebidas, sobremesas, combos), página por sabor, horário de funcionamento ao vivo, SEO (metadata, sitemap, JSON-LD).
- **Montador:** tamanho, massa, borda e até 4 sabores conforme o tamanho (preço = média dos sabores); o preço mostrado vem do servidor (`POST /api/cart/quote`), nunca do navegador.
- **Pedido:** entrega por bairro ou retirada, cupom, pagamento na entrega/retirada ou Pix/cartão simulados (webhook assinado, idempotente), acompanhamento por link secreto, cancelamento.
- **Conta:** cadastro e login (Better Auth), endereços, histórico, preenchimento automático no checkout.
- **Painel `/admin`:** fila de pedidos, sabores e matriz de preços, tamanhos, bordas, massas, produtos, combos, cupons, áreas de entrega, horários, pausa da loja, fotos.

## Stack

Next.js 16 (App Router, cache components) · React 19 · TypeScript estrito · Tailwind 4 · PostgreSQL 17 · Prisma 7 · Better Auth · Zod · Vitest · Playwright · Docker.

## Rodar localmente

Requer Node 22+, pnpm 10 e Docker.

```bash
cp .env.example .env          # preencha SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD
pnpm install
pnpm db:up                    # Postgres em localhost:5434
pnpm db:deploy && pnpm db:seed
pnpm dev                      # http://localhost:3000
```

## Rodar em produção (Docker)

```bash
cat > .env.prod <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 16)
BETTER_AUTH_SECRET=$(openssl rand -base64 48)
SEED_ADMIN_EMAIL=voce@exemplo.com
SEED_ADMIN_PASSWORD=uma-senha-com-12-ou-mais-caracteres
EOF
docker compose -f compose.prod.yaml --env-file .env.prod up -d --build
# http://localhost:3000  (WEB_PORT muda a porta; SITE_URL define o endereço público)
```

Sobem o banco, um passo único de migrations + seed e o site (imagem `standalone`, usuário sem privilégios, fotos enviadas em volume). Obs.: se o Docker falhar com "non-printable ASCII" no build, o caminho da pasta tem acento; use `COMPOSE_BAKE=false` ou clone em outro caminho.

## Variáveis de ambiente

Modelo em [.env.example](.env.example). Nunca versione o `.env`.

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL |
| `NEXT_PUBLIC_SITE_URL` / `BETTER_AUTH_URL` | Endereço público do site (https ativa HSTS e `upgrade-insecure-requests`) |
| `BETTER_AUTH_SECRET` | Segredo das sessões, 32+ caracteres (`openssl rand -base64 48`); em produção o valor de exemplo (`dev-only…`) é recusado |
| `TRUST_PROXY` | `true` só atrás de proxy que sobrescreve `X-Forwarded-For` (limite de requisições por IP) |
| `UPLOAD_DIR` | Pasta das fotos enviadas pelo painel |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Administrador criado pelo seed (senha com 12+ caracteres) |
| `PAYMENT_SIMULATION` | `true` liga Pix e cartão simulados; `false` deixa só o pagamento presencial |

## Testes

| Comando | O que roda |
|---|---|
| `pnpm test` | 114 testes unitários (preço, cupom, horário, carrinho, assinatura…) |
| `pnpm test:integration` | 45 testes com banco real (concorrência de cupom, snapshots, webhook, IDOR) |
| `pnpm test:e2e` | 213 testes de ponta a ponta em Chromium, Firefox, WebKit, Pixel 7 e iPhone 14, com teste visual, larguras de 320 a 1920 px, texto a 200% e acessibilidade (axe) |

O CI (GitHub Actions) roda lint, tipos, unitários, integração, build, `pnpm audit` e o e2e completo.

## Qualidade medida

Lighthouse mobile, build de produção local: Acessibilidade, Boas práticas e SEO **100**; Performance 90–94 na home e 87–89 no cardápio; CLS 0. Detalhes e limites em [PROJECT-STATUS.md](PROJECT-STATUS.md).

## Documentação

[Arquitetura](docs/ARCHITECTURE.md) · [Regras de negócio](docs/BUSINESS-RULES.md) · [Banco de dados](docs/DATABASE.md) · [Segurança](docs/SECURITY.md) · [Estratégia de QA](docs/QA-STRATEGY.md) e [defeitos achados](docs/qa/DEFECTS.md) · [Créditos das imagens](docs/CREDITOS-IMAGENS.md) · [Planejamento](docs/PLANEJAMENTO.md)

## Limitações conhecidas

- Pagamento online simulado (sem Mercado Pago); estorno é só registro.
- Sem verificação de e-mail nem recuperação de senha (não há provedor de e-mail).
- Cupom não é limitado por pessoa; sem proxy confiável o limite de requisições é global por rota.
- Fotos de banco livre, com luz e ângulo variados; endereço, telefone e mapa são omitidos porque a loja é fictícia.
- LCP mobile simulado de 3–4 s (meta era 2,5 s), limitado pelas fotos grandes.

Lista completa em [PROJECT-STATUS.md](PROJECT-STATUS.md).
