# Security

🌐 [Português](SECURITY.md) · **English** · [Español](SECURITY.es.md)

Stage 10 audit (2026-12-17): OWASP Top 10:2025 / ASVS 5.0 checklist (`owasp-security` skill) and a review by an independent agent that read the code without having taken part in writing it. Each control below points to the test that proves it. Portfolio project, fictional store, simulated payment.

## Controls

| Risk | Control | Where | Test |
|---|---|---|---|
| Unauthorized access to the panel | Every `/api/admin/**` route requires an administrator **before** anything else (even before checking whether the resource exists); every `/admin/**` page checks again, without relying on the layout; the role comes from the database | `lib/require-user.ts`, `server/session.ts` | e2e `admin`: 28 endpoints × visitor (401) and customer (403); panel screens disappear for non-admins |
| Becoming an administrator | `role` and `phone` with `input: false`; the seed never promotes an existing account | `lib/auth.ts`, `server/admin.ts` | e2e `account` (sign-up with `role: admin`); integration `admin` |
| IDOR | Addresses and history filtered by `userId` in every query (404 for someone else's); an order is reachable only by a random 192-bit token; the public view has no phone, street or IDs | `server/addresses.ts`, `server/orders.ts` | e2e `account` (two accounts); integration `account`, `orders` |
| Price tampering | The client sends only IDs; price, fee, coupon and combo are recalculated from the database; the expected total is only a cross-check | `server/quote.ts`, `pizza-pricing.ts`, `combo-pricing.ts` | unit `pizza-pricing`, `combo-pricing`; e2e `builder` (injected price ignored) |
| Coupon | Atomic increment conditioned on the limit; returned exactly once on cancellation | `server/orders.ts` | integration `orders` (6 simultaneous orders, 2 uses) |
| Order status | One step at a time, conditioned on the status the operator saw; optimistic concurrency | `server/admin.ts`, `lib/order-status.ts` | integration `admin` (two operators), unit `account` |
| Payment (simulated) | Notification signed with HMAC-SHA256 and a 5-minute window, constant-time comparison, processed once, amount checked; an online order reaches the kitchen only after payment | `server/payments.ts` | integration `payments` (signature, replay, amount, **cancel × pay race**) |
| CSRF | Writes only from the site itself (`Origin`/`Sec-Fetch-Site`); cookie `SameSite=Lax`, `HttpOnly` | `lib/http.ts`, `lib/auth.ts` | unit `http`; e2e `account` (cookie), `order` (foreign origin) |
| Brute force and abuse | Login (5/min) and sign-up limits; per-route limit; without a trusted proxy, no IP header is accepted | `lib/auth.ts`, `lib/rate-limit.ts` | e2e `account` (6th login → 429); unit `rate-limit` |
| XSS and content injection | React escapes output; the only `dangerouslySetInnerHTML` is the JSON-LD, with `<` escaped; the browser cart is validated by Zod; images only from local paths | `components/home/restaurant-jsonld.tsx`, `lib/cart.ts` | unit `cart`; e2e `order` (tampered cart) |
| SQL injection | Parameterized Prisma; no SQL built from input | `server/**` | — (no manual SQL) |
| Upload | Administrator only; JPG/PNG/WebP decoded and **re-encoded** to WebP with a random name; SVG rejected; body without a declared size rejected; served with `nosniff` and `default-src 'none'; sandbox` | `server/uploads.ts`, `app/media/[file]`, `next.config.ts` | e2e `admin` (SVG, fake PNG, 6 MB, path traversal), `security-headers` |
| Open redirect | `?next=` accepts only an internal path | `lib/safe-next.ts` | unit `account` |
| Headers | CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP; HSTS on https | `next.config.ts` | e2e `security-headers` (also proves the CSP does not block the site and does block external scripts/frames) |
| Order address leak | `Referrer-Policy: no-referrer` and `noindex` on the order page | `next.config.ts` | e2e `security-headers` |
| Secrets | `.env*` kept out of git; env validated with Zod; example secret rejected in production; the build needs no secrets | `lib/env.ts`, `.gitignore` | unit `account`; `git ls-files` lists only `.env.example` |
| Logs | An unexpected error logs only its name and code, never the message (database errors carry customer data) | `lib/http.ts` | unit `http` |
| Dependencies | `pnpm audit --prod` in CI (fails on high/critical); patched `effect` version pinned | `.github/workflows/ci.yml`, `pnpm-workspace.yaml` | CI |

## Audit findings

None of high severity.

| # | Severity | Finding | Status |
|---|---|---|---|
| 1 | Medium | A cancellation arriving in the middle of processing a payment left the order **cancelled and paid**, with no refund | **Fixed** (condition in the `UPDATE` itself); a test reproduces the interleaving |
| 2 | Medium | The general content policy overrode the restrictive policy of uploaded images | **Fixed**; test |
| 3 | Medium | The "simulate payment" endpoint marks an order as paid for anyone with the order link | **Accepted and documented** (see below) |
| 4 | Low | With a trusted proxy, the IP came from the **first** value of `X-Forwarded-For` (forgeable) | **Fixed** (last value); test |
| 5 | Low | The rate limiter could grow without bound with forged IPs | **Fixed** (key cap); test |
| 6 | Low | `console.error` printed the whole error, which may contain customer data | **Fixed**; test |
| 7 | Low | The example secret was only rejected on `https` | **Fixed**: rejected in production; tests and CI use another secret |
| 8 | Low | Upload read the body before checking its size when `Content-Length` was missing | **Fixed** (411) |
| 9 | Low | With all clients in the same bucket (no proxy), 5 requests per minute lock everyone out of login | **Accepted and documented** (see below) |

## Residual risks

- **Simulated payment (#3).** `PAYMENT_SIMULATION=true` exists for the demo: anyone with an order link can "approve" the payment. In a real store the variable must be `false` (in-person payment only) or payment must be replaced by a real provider, whose notification enters through the same signed path at `/api/webhooks/payment`.
- **Behind a proxy (#9).** Set `TRUST_PROXY=true` **only** with a proxy that appends the client IP at the end of `X-Forwarded-For`. Better Auth reads the header on its own (first value): the proxy must **overwrite** the header instead of appending. Without a proxy, the limit is a single one per route.
- **CSP with `'unsafe-inline'` in scripts.** Next injects inline scripts to hydrate; a nonce would force rendering everything on each request. Compensated by the rest of the policy (no external origins, no `eval` in production).
- **Sign-up reveals an existing email** in the API response (the screen does not). No email verification and no password recovery.
- **No 2FA** for the administrator.
- **Uploaded photos stay on the server disk**, with no antivirus; re-encoding to WebP removes executable content.
- **GitHub Actions** are referenced by tag (`@v5`), not by commit hash.
