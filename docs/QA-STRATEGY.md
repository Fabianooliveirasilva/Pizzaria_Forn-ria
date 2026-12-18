# Estratégia de testes

Princípio: um teste só passa quando confere o resultado (valor no banco, texto na tela, estado da interface), não
quando consegue clicar. Nenhum teste válido é removido para o CI passar.

## Camadas

| Camada | Ferramenta | O que cobre | Quantidade |
|---|---|---|---|
| Unitária | Vitest | Regras de preço (pizza, combo, cupom, totais), horário, status do pedido, carrinho, schemas, limite de requisições, assinatura do pagamento, proteções da API | 114 |
| Integração | Vitest + PostgreSQL 17 real | Pedido transacional, cupom sob concorrência, histórico congelado, status com dois operadores, pagamento (assinatura, repetição, corrida com cancelamento), contas, painel, combos, seed idempotente | 45 |
| Ponta a ponta | Playwright | Jornadas completas conferindo o banco; todos os endpoints do painel (401/403); upload malicioso; cabeçalhos e CSP; acessibilidade (axe); teclado; movimento reduzido | 67 por navegador |
| Celular | Playwright (Pixel 7, iPhone 14) | Compra só com toques, carrossel, alvos de toque, varredura de larguras de 320 a 1920 px | 6 por celular |
| Visual | Playwright (`toHaveScreenshot`) | Montador, página do sabor e login, só no Chromium desktop | 3 |
| Exploratório | Roteiro Playwright + triagem manual | 11 sessões com objetivo, ver [EXPLORATORY-TESTING.md](qa/EXPLORATORY-TESTING.md) | 11 |
| Dependências | `pnpm audit --prod` | Vulnerabilidades altas e críticas | CI |

## Navegadores

Chromium, Firefox e WebKit (motor do Safari) no desktop; Pixel 7 (Chromium) e iPhone 14 (WebKit) no celular.
Os testes de desktop rodam nos três motores; `mobile` e `responsive` rodam nos dois celulares.

## Dados de teste

Os testes de ponta a ponta usam um banco próprio (`forneria_e2e`), recriado a cada execução, com a loja aberta 24 horas
para não depender do relógio. O banco de desenvolvimento nunca é tocado. Cada arquivo de integração parte do mesmo estado
(`tests/integration/fresh-db.ts`).

## Como rodar

```bash
pnpm db:up                      # PostgreSQL
pnpm test                       # unitários
pnpm test:integration           # banco real (recria forneria_test)
pnpm build && pnpm test:e2e     # todos os navegadores; --project=firefox para um só
```

A primeira vez: `pnpm exec playwright install chromium firefox webkit`.

## Defeitos

Registro em [qa/DEFECTS.md](qa/DEFECTS.md): 8 defeitos encontrados nas etapas de QA e segurança, todos corrigidos e com teste.
Dois deles só aparecem fora do Chromium (D-06 no Firefox) ou fora do uso comum (D-01 em `http` por IP da rede).

## O que não é coberto

- Safari e Firefox reais em celular (usamos emulação de dispositivo).
- Leitores de tela de verdade (testamos o que o axe e a navegação por teclado alcançam).
- Carga e desempenho sob muitos acessos: medidos só no Lighthouse (etapa 12).
- Pagamento real: é simulado.
