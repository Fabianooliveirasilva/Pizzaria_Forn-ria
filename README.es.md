# Fornéria — pizzería en línea

🌐 [Português](README.md) · [English](README.en.md) · **Español**

Sitio completo de una pizzería ficticia (estilo italiano, São José dos Campos, Brasil): menú, **armador de pizza mitad y mitad**, carrito, seguimiento de pedidos, cuentas de clientes y panel administrativo. Proyecto de portafolio — no hay ventas reales, y el pago en línea (Pix y tarjeta) es **simulado a propósito**.

![Inicio](docs/screenshots/home.png)

| Menú | Armador | Panel de pedidos |
|---|---|---|
| ![Menú](docs/screenshots/cardapio.png) | ![Armador](docs/screenshots/montar.png) | ![Pedidos](docs/screenshots/admin-pedidos.png) |

| Inicio (móvil) | Armador (móvil) |
|---|---|
| <img src="docs/screenshots/home-mobile.png" width="260" alt="Inicio en móvil"> | <img src="docs/screenshots/montar-mobile.png" width="260" alt="Armador en móvil"> |

## Qué incluye

- **Vitrina:** inicio con video y carrusel de promociones, menú (15 sabores, bebidas, postres, combos), página por sabor, horario de atención en vivo, SEO (metadata, sitemap, JSON-LD).
- **Armador:** tamaño, masa, borde y hasta 4 sabores según el tamaño (precio = promedio de los sabores); el precio mostrado viene del servidor (`POST /api/cart/quote`), nunca del navegador.
- **Pedido:** entrega por barrio o retiro, cupón, pago contra entrega/retiro o Pix/tarjeta simulados (webhook firmado e idempotente), seguimiento por enlace secreto, cancelación.
- **Cuenta:** registro e inicio de sesión (Better Auth), direcciones, historial, autocompletado en el checkout.
- **Panel `/admin`:** cola de pedidos, sabores y matriz de precios, tamaños, bordes, masas, productos, combos, cupones, zonas de entrega, horarios, pausa de la tienda, fotos.

## Stack

Next.js 16 (App Router, cache components) · React 19 · TypeScript estricto · Tailwind 4 · PostgreSQL 17 · Prisma 7 · Better Auth · Zod · Vitest · Playwright · Docker.

## Ejecutar en local

Requiere Node 22+, pnpm 10 y Docker.

```bash
cp .env.example .env          # complete SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD
pnpm install
pnpm db:up                    # Postgres en localhost:5434
pnpm db:deploy && pnpm db:seed
pnpm dev                      # http://localhost:3000
```

## Ejecutar en producción (Docker)

```bash
cat > .env.prod <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 16)
BETTER_AUTH_SECRET=$(openssl rand -base64 48)
SEED_ADMIN_EMAIL=usted@ejemplo.com
SEED_ADMIN_PASSWORD=una-contraseña-de-12-o-más-caracteres
EOF
docker compose -f compose.prod.yaml --env-file .env.prod up -d --build
# http://localhost:3000  (WEB_PORT cambia el puerto; SITE_URL define la dirección pública)
```

Se levantan la base de datos, un paso único de migraciones + seed y el sitio (imagen `standalone`, usuario sin privilegios, fotos subidas en un volumen). Nota: si Docker falla con "non-printable ASCII" durante el build, la ruta de la carpeta tiene tilde; use `COMPOSE_BAKE=false` o clone en otra ruta.

## Variables de entorno

Plantilla en [.env.example](.env.example). Nunca versione el `.env`.

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Conexión con PostgreSQL |
| `NEXT_PUBLIC_SITE_URL` / `BETTER_AUTH_URL` | Dirección pública del sitio (https activa HSTS y `upgrade-insecure-requests`) |
| `BETTER_AUTH_SECRET` | Secreto de las sesiones, 32+ caracteres (`openssl rand -base64 48`); en producción se rechaza el valor de ejemplo (`dev-only…`) |
| `TRUST_PROXY` | `true` solo detrás de un proxy que sobrescriba `X-Forwarded-For` (límite de solicitudes por IP) |
| `UPLOAD_DIR` | Carpeta de las fotos subidas desde el panel |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Administrador creado por el seed (contraseña de 12+ caracteres) |
| `PAYMENT_SIMULATION` | `true` activa Pix y tarjeta simulados; `false` deja solo el pago presencial |

## Pruebas

| Comando | Qué ejecuta |
|---|---|
| `pnpm test` | 114 pruebas unitarias (precio, cupón, horario, carrito, firma…) |
| `pnpm test:integration` | 45 pruebas con base de datos real (concurrencia de cupón, snapshots, webhook, IDOR) |
| `pnpm test:e2e` | 213 pruebas de extremo a extremo en Chromium, Firefox, WebKit, Pixel 7 e iPhone 14, con prueba visual, anchos de 320 a 1920 px, texto al 200 % y accesibilidad (axe) |

El CI (GitHub Actions) ejecuta lint, tipos, unitarias, integración, build, `pnpm audit` y el e2e completo.

## Calidad medida

Lighthouse móvil, build de producción local: Accesibilidad, Buenas prácticas y SEO **100**; Rendimiento 90–94 en el inicio y 87–89 en el menú; CLS 0. Detalles y límites en [PROJECT-STATUS.md](PROJECT-STATUS.md) (en portugués).

## Documentación

La mayoría de los documentos están en portugués: [Arquitectura](docs/ARCHITECTURE.md) · [Reglas de negocio](docs/BUSINESS-RULES.md) · [Base de datos](docs/DATABASE.md) · [Seguridad](docs/SECURITY.es.md) (español) · [Estrategia de QA](docs/QA-STRATEGY.md) y [defectos encontrados](docs/qa/DEFECTS.md) · [Créditos de imágenes](docs/CREDITOS-IMAGENS.md) · [Planificación](docs/PLANEJAMENTO.md)

## Limitaciones conocidas

- Pago en línea simulado (sin Mercado Pago); el reembolso es solo un registro.
- Sin verificación de correo ni recuperación de contraseña (no hay proveedor de correo).
- El cupón no se limita por persona; sin un proxy de confianza el límite de solicitudes es global por ruta.
- Fotos de banco libre, con luz y ángulo variados; dirección, teléfono y mapa se omiten porque la tienda es ficticia.
- LCP móvil simulado de 3–4 s (la meta era 2,5 s), limitado por las fotos grandes.

Lista completa en [PROJECT-STATUS.md](PROJECT-STATUS.md).
