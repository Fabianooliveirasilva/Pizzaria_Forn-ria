# Banco de dados

PostgreSQL 17 e Prisma 7.10. A fonte do modelo é [schema.prisma](../prisma/schema.prisma).

- Dinheiro em centavos (`Int`); o banco recusa valores negativos e totais incoerentes (restrições `CHECK` na migration inicial).
- Preço de sabor e de borda por tamanho (`FlavorPrice`, `CrustPrice`). Sem preço num tamanho = não vendido nele.
- O pedido copia nomes e preços do momento da compra (`OrderItem`, `OrderItemFlavor`); frações são sempre iguais.
- Sabores e produtos são excluídos logicamente (`deletedAt`); `Restrict` protege o histórico.
- O seed é idempotente e nunca sobrescreve edições. Preços, bairros e cupom são exemplos.
- Contas, endereços, pagamentos e webhooks entram nas etapas 7 e 9.

```bash
pnpm db:up          # Postgres em localhost:5434
pnpm db:deploy      # aplica as migrations
pnpm db:seed
pnpm test:integration   # recria o banco forneria_test
```
