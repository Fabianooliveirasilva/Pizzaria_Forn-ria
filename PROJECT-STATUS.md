# Status — Fornéria

## Concluído
- Etapa 1 (fundação): Next 16.5.2, TS strict, Tailwind 4, Vitest, Playwright, validação de env, Postgres 17 via Compose (porta 5434), CI, Playwright MCP, skills.

- Etapa 2 (visual da home): aprovada. Os primitivos (botão, campo, diálogo, toast, skeleton) serão criados quando as telas os usarem.
- Etapa 3 (dados e regras): schema, migration, seed, preço de pizza/itens/cupom/totais, `GET /api/menu`.

## Próximo
- Etapa 4 (vitrine): a home passa a ler o banco (`src/lib/preview-data.ts` e créditos saem do estático), cardápio, horário real, SEO.

## Pendências
- CI ainda não executado: falta o repositório remoto.
- Calabresa, Muçarela e Chocolate sem foto no banco.
- Usar pnpm 10 (`npm i -g pnpm@10`).
