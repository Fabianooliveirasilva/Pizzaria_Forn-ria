# Fornéria — online pizzeria

🌐 [Português](README.md) · **English** · [Español](README.es.md)

A complete website for a fictional pizzeria (Italian style, São José dos Campos, Brazil): menu, a **pizza builder with half-and-half**, cart, order tracking, customer accounts and an admin panel. Portfolio project — there are no real sales, and online payment (Pix and card) is **deliberately simulated**.

![Home](docs/screenshots/home.png)

| Menu | Builder | Orders panel |
|---|---|---|
| ![Menu](docs/screenshots/cardapio.png) | ![Builder](docs/screenshots/montar.png) | ![Orders](docs/screenshots/admin-pedidos.png) |

| Home (mobile) | Builder (mobile) |
|---|---|
| <img src="docs/screenshots/home-mobile.png" width="260" alt="Home on mobile"> | <img src="docs/screenshots/montar-mobile.png" width="260" alt="Builder on mobile"> |

## Features

- **Storefront:** home with video and a promotions carousel, menu (15 flavors, drinks, desserts, combos), a page per flavor, live opening hours, SEO (metadata, sitemap, JSON-LD).
- **Builder:** size, dough, crust and up to 4 flavors depending on size (price = average of the flavors); the displayed price comes from the server (`POST /api/cart/quote`), never from the browser.
- **Orders:** delivery by neighborhood or pickup, coupons, pay on delivery/pickup or simulated Pix/card (signed, idempotent webhook), tracking through a secret link, cancellation.
- **Accounts:** sign-up and login (Better Auth), addresses, history, checkout autofill.
- **`/admin` panel:** order queue, flavors and price matrix, sizes, crusts, doughs, products, combos, coupons, delivery areas, opening hours, store pause, photos.

## Stack

Next.js 16 (App Router, cache components) · React 19 · strict TypeScript · Tailwind 4 · PostgreSQL 17 · Prisma 7 · Better Auth · Zod · Vitest · Playwright · Docker.

## Run locally

Requires Node 22+, pnpm 10 and Docker.

```bash
cp .env.example .env          # fill in SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD
pnpm install
pnpm db:up                    # Postgres at localhost:5434
pnpm db:deploy && pnpm db:seed
pnpm dev                      # http://localhost:3000
```

## Run in production (Docker)

```bash
cat > .env.prod <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 16)
BETTER_AUTH_SECRET=$(openssl rand -base64 48)
SEED_ADMIN_EMAIL=you@example.com
SEED_ADMIN_PASSWORD=a-password-with-12-or-more-characters
EOF
docker compose -f compose.prod.yaml --env-file .env.prod up -d --build
# http://localhost:3000  (WEB_PORT changes the port; SITE_URL sets the public address)
```

This starts the database, a one-off migrations + seed step and the site (`standalone` image, unprivileged user, uploaded photos on a volume). Note: if Docker fails with "non-printable ASCII" during the build, the folder path contains an accent; use `COMPOSE_BAKE=false` or clone to another path.

## Environment variables

Template in [.env.example](.env.example). Never commit `.env`.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `NEXT_PUBLIC_SITE_URL` / `BETTER_AUTH_URL` | Public site address (https enables HSTS and `upgrade-insecure-requests`) |
| `BETTER_AUTH_SECRET` | Session secret, 32+ characters (`openssl rand -base64 48`); in production the example value (`dev-only…`) is rejected |
| `TRUST_PROXY` | `true` only behind a proxy that overwrites `X-Forwarded-For` (per-IP rate limiting) |
| `UPLOAD_DIR` | Folder for photos uploaded through the panel |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Administrator created by the seed (password of 12+ characters) |
| `PAYMENT_SIMULATION` | `true` enables simulated Pix and card; `false` leaves only in-person payment |

## Tests

| Command | What runs |
|---|---|
| `pnpm test` | 114 unit tests (pricing, coupon, opening hours, cart, signature…) |
| `pnpm test:integration` | 45 tests against a real database (coupon concurrency, snapshots, webhook, IDOR) |
| `pnpm test:e2e` | 213 end-to-end tests on Chromium, Firefox, WebKit, Pixel 7 and iPhone 14, with visual testing, widths from 320 to 1920 px, 200% text and accessibility (axe) |

CI (GitHub Actions) runs lint, types, unit, integration, build, `pnpm audit` and the full e2e suite.

## Measured quality

Lighthouse mobile, local production build: Accessibility, Best Practices and SEO **100**; Performance 90–94 on the home page and 87–89 on the menu; CLS 0. Details and limits in [PROJECT-STATUS.md](PROJECT-STATUS.md) (Portuguese).

## Documentation

Most documents are in Portuguese: [Architecture](docs/ARCHITECTURE.md) · [Business rules](docs/BUSINESS-RULES.md) · [Database](docs/DATABASE.md) · [Security](docs/SECURITY.en.md) (English) · [QA strategy](docs/QA-STRATEGY.md) and [defects found](docs/qa/DEFECTS.md) · [Image credits](docs/CREDITOS-IMAGENS.md) · [Planning](docs/PLANEJAMENTO.md)

## Known limitations

- Simulated online payment (no Mercado Pago); a refund is only a record.
- No email verification or password recovery (there is no email provider).
- A coupon is not limited per person; without a trusted proxy the rate limit is global per route.
- Stock photos with varied lighting and angles; address, phone and map are omitted because the store is fictional.
- Simulated mobile LCP of 3–4 s (target was 2.5 s), limited by the large photos.

Full list in [PROJECT-STATUS.md](PROJECT-STATUS.md).
