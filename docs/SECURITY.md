# Segurança

🌐 **Português** · [English](SECURITY.en.md) · [Español](SECURITY.es.md)

Auditoria da etapa 10 (2026-12-17): checklist OWASP Top 10:2025 / ASVS 5.0 (skill `owasp-security`) e revisão por um
agente independente, que leu o código sem ter participado dele. Cada controle abaixo aponta o teste que o prova.
Projeto de portfólio, loja fictícia, pagamento simulado.

## Controles

| Risco | Controle | Onde | Teste |
|---|---|---|---|
| Acesso indevido ao painel | Toda rota `/api/admin/**` exige administrador **antes** de qualquer outra coisa (inclusive de saber se o recurso existe); toda página `/admin/**` verifica de novo, sem depender do layout; o papel vem do banco | `lib/require-user.ts`, `server/session.ts` | e2e `admin`: 28 endpoints × visitante (401) e cliente (403); telas do painel somem para quem não é admin |
| Virar administrador | `role` e `phone` com `input: false`; o seed nunca promove uma conta existente | `lib/auth.ts`, `server/admin.ts` | e2e `account` (cadastro com `role: admin`); integração `admin` |
| IDOR | Endereços e histórico filtrados por `userId` em toda consulta (404 para o alheio); pedido só por token aleatório de 192 bits; visão pública sem telefone, rua ou IDs | `server/addresses.ts`, `server/orders.ts` | e2e `account` (duas contas); integração `account`, `orders` |
| Manipulação de preço | O cliente envia só IDs; preço, taxa, cupom e combo são recalculados do banco; total esperado só confere | `server/quote.ts`, `pizza-pricing.ts`, `combo-pricing.ts` | unit `pizza-pricing`, `combo-pricing`; e2e `builder` (preço injetado ignorado) |
| Cupom | Incremento atômico condicionado ao limite; devolvido uma única vez no cancelamento | `server/orders.ts` | integração `orders` (6 pedidos simultâneos, 2 usos) |
| Status do pedido | Uma etapa por vez, condicionada ao status que o operador via; concorrência otimista | `server/admin.ts`, `lib/order-status.ts` | integração `admin` (dois operadores), unit `account` |
| Pagamento (simulado) | Aviso assinado com HMAC-SHA256 e prazo de 5 min, comparação em tempo constante, processado uma vez, valor conferido; pedido online só vai à cozinha depois de pago | `server/payments.ts` | integração `payments` (assinatura, repetição, valor, **corrida cancelar × pagar**) |
| CSRF | Escrita só do próprio site (`Origin`/`Sec-Fetch-Site`); cookie `SameSite=Lax`, `HttpOnly` | `lib/http.ts`, `lib/auth.ts` | unit `http`; e2e `account` (cookie), `order` (origem alheia) |
| Força bruta e abuso | Limite de login (5/min) e cadastro; limite por rota; sem proxy confiável, nenhum cabeçalho de IP é aceito | `lib/auth.ts`, `lib/rate-limit.ts` | e2e `account` (6º login → 429); unit `rate-limit` |
| XSS e injeção de conteúdo | React escapa; único `dangerouslySetInnerHTML` é o JSON-LD, com `<` escapado; carrinho do navegador validado por Zod; imagens só de caminhos locais | `components/home/restaurant-jsonld.tsx`, `lib/cart.ts` | unit `cart`; e2e `order` (carrinho adulterado) |
| SQL injection | Prisma parametrizado; nenhum SQL montado com entrada | `server/**` | — (sem SQL manual) |
| Upload | Só administrador; JPG/PNG/WebP decodificado e **regravado** em WebP com nome aleatório; SVG recusado; corpo sem tamanho declarado recusado; servido com `nosniff` e `default-src 'none'; sandbox` | `server/uploads.ts`, `app/media/[file]`, `next.config.ts` | e2e `admin` (SVG, falso PNG, 6 MB, travessia de caminho), `security-headers` |
| Redirecionamento aberto | `?next=` só aceita caminho interno | `lib/safe-next.ts` | unit `account` |
| Cabeçalhos | CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP; HSTS em https | `next.config.ts` | e2e `security-headers` (também prova que a CSP não bloqueia o site e barra script/quadro externos) |
| Vazamento do endereço do pedido | `Referrer-Policy: no-referrer` e `noindex` na página do pedido | `next.config.ts` | e2e `security-headers` |
| Segredos | `.env*` fora do git; env validada com Zod; segredo de exemplo recusado em produção; o build não precisa de segredos | `lib/env.ts`, `.gitignore` | unit `account`; `git ls-files` só lista `.env.example` |
| Logs | Erro inesperado registra só nome e código, nunca a mensagem (erros do banco trazem dados do cliente) | `lib/http.ts` | unit `http` |
| Dependências | `pnpm audit --prod` no CI (falha em alta/crítica); versão corrigida de `effect` fixada | `.github/workflows/ci.yml`, `pnpm-workspace.yaml` | CI |

## Achados da auditoria

Nenhum de gravidade alta.

| # | Gravidade | Achado | Situação |
|---|---|---|---|
| 1 | Média | Cancelamento chegando no meio do processamento de um pagamento deixava o pedido **cancelado e pago**, sem estorno | **Corrigido** (condição no próprio `UPDATE`); teste reproduz a intercalação |
| 2 | Média | Política de conteúdo geral sobrescrevia a política restritiva das imagens enviadas | **Corrigido**; teste |
| 3 | Média | Endpoint de "simular pagamento" marca como pago quem tem o link do pedido | **Aceito e documentado** (ver abaixo) |
| 4 | Baixa | Com proxy confiável, o IP vinha do **primeiro** valor de `X-Forwarded-For` (forjável) | **Corrigido** (último valor); teste |
| 5 | Baixa | Limitador de requisições podia crescer sem limite com IPs forjados | **Corrigido** (teto de chaves); teste |
| 6 | Baixa | `console.error` imprimia o erro inteiro, que pode conter dados de clientes | **Corrigido**; teste |
| 7 | Baixa | Segredo de exemplo só era barrado em `https` | **Corrigido**: barrado em produção; testes e CI usam outro segredo |
| 8 | Baixa | Upload lia o corpo antes de conferir o tamanho quando faltava `Content-Length` | **Corrigido** (411) |
| 9 | Baixa | Com todos os clientes no mesmo "balde" (sem proxy), 5 requisições por minuto travam o login de todos | **Aceito e documentado** (ver abaixo) |

## Riscos residuais

- **Pagamento simulado (nº 3).** `PAYMENT_SIMULATION=true` existe para a demonstração: qualquer pessoa com o link de um pedido
  pode "aprovar" o pagamento. Numa loja real a variável deve ser `false` (só pagamento presencial) ou o pagamento deve ser
  trocado por um provedor real, cujo aviso entra pelo mesmo caminho assinado de `/api/webhooks/payment`.
- **Atrás de um proxy (nº 9).** Defina `TRUST_PROXY=true` **somente** com um proxy que acrescente o IP do cliente ao fim de
  `X-Forwarded-For`. O Better Auth lê o cabeçalho por conta própria (primeiro valor): o proxy deve **sobrescrever** o cabeçalho
  em vez de acrescentar. Sem proxy, o limite é um só por rota.
- **CSP com `'unsafe-inline'` em scripts.** O Next injeta scripts em linha para hidratar; um nonce obrigaria a renderizar tudo
  a cada requisição. Compensado pelo resto da política (sem origens externas, sem `eval` em produção).
- **Cadastro revela e-mail existente** na resposta da API (a tela não revela). Sem verificação de e-mail e sem recuperação de senha.
- **2FA do administrador** não existe.
- **Fotos enviadas ficam no disco do servidor**, sem antivírus; recodificar para WebP elimina conteúdo executável.
- **Ações do GitHub** referenciadas por tag (`@v5`), não por hash de commit.
