# Arquitetura

Um único app Next.js (App Router) com PostgreSQL. Sem serviços extras: o acompanhamento do pedido usa polling, e o pagamento é simulado dentro do próprio app.

```
Navegador ──► proxy.ts (cabeçalhos, proteção de /admin e /conta)
              ├─ (store)/*   páginas da loja (Server Components + ilhas client: carrinho, montador)
              ├─ admin/*     painel (verifica o papel no servidor em cada página)
              └─ api/*       rotas HTTP: menu, cart/quote, orders, me/*, admin/*, auth, webhooks/payment
                     │
                     ▼
              server/*  regras de negócio (preço, cupom, horário, pedido, pagamento) ── Prisma ──► PostgreSQL
```

## Camadas

| Pasta | Papel |
|---|---|
| `src/app` | Rotas e páginas; finas, só orquestram. |
| `src/server` | Regras e consultas ao banco (`pricing`, `pizza-pricing`, `combo-pricing`, `quote`, `orders`, `payments`, `admin`). Importam `server-only`. |
| `src/lib` | Utilitários sem banco: dinheiro, env (Zod), HTTP/CSRF, limite de requisições, carrinho, status de pedido. |
| `src/schemas` | Contratos Zod compartilhados entre formulário e API. |
| `src/components` | UI; o estado do carrinho fica no navegador (localStorage, validado por Zod ao ler). |
| `prisma/` | Schema, migrations, seed idempotente. |

## Decisões

- **Preço só no servidor.** O cliente envia IDs; `quote` recalcula tamanho, borda, sabores (média), combos, taxa e cupom a partir do banco. O total enviado só é conferido.
- **Dinheiro em centavos** (`Int`) com `CHECK` no banco; o pedido copia nomes e preços do momento da compra.
- **Concorrência explícita:** cupom com incremento atômico condicionado ao limite; mudança de status do pedido otimista (uma etapa por vez, condicionada ao status que o operador via).
- **Pagamento simulado fiel:** webhook com HMAC e prazo, idempotente, valor conferido; pedido online só vai à cozinha depois de pago. Trocar por um provedor real mexe apenas em `server/payments.ts`.
- **Acesso ao pedido por token** de 192 bits no endereço (`Referrer-Policy: no-referrer` nessa rota).
- **Renderização:** cache components com pré-renderização parcial; o que depende do horário e da sessão vem em streaming.
- **Segurança:** CSP e cabeçalhos em `next.config.ts`; controles e testes correspondentes em [SECURITY.md](SECURITY.md).

## Implantação

`Dockerfile` em estágios (`deps` → `build` → `migrate` | `runner`); `compose.prod.yaml` encadeia banco, migrate (migrations + seed) e web. Fotos enviadas pelo painel ficam em volume (`UPLOAD_DIR`).
