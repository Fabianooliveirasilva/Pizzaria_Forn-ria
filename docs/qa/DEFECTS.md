# Registro de defeitos

Encontrados por testes exploratórios, pela varredura de larguras, pelos testes cross-browser e pela auditoria de segurança.
Todos corrigidos e cobertos por teste automático.

| ID | Onde | Defeito | Como foi achado | Correção | Teste |
|---|---|---|---|---|---|
| D-01 | Carrinho | Quem abre o site por `http` num endereço de rede (celular em teste) **não conseguia adicionar nada**: `crypto.randomUUID` só existe em conexão segura | Exploratório S4 | `lib/id.ts` com alternativa por `getRandomValues` | unit `cart` (`newId`); e2e `order` |
| D-02 | Carrinho | Com duas abas abertas, **uma apagava os itens da outra** (cada aba regravava o carrinho inteiro) | Exploratório S11 | A aba relê o carrinho quando outra grava (`storage`) | e2e `order` (duas abas) |
| D-03 | Finalização | Telefone com `+55` ou `55` na frente era recusado | Exploratório S7 | O schema remove o código do país | unit `cart` (`telefone`) |
| D-04 | Home, cardápio, sabor | Com texto ampliado a 200%, as páginas ganhavam rolagem lateral (colunas que não encolhem, título que não quebra) | Exploratório S9 | `grid-cols-1`, `min-w-0`, `break-words` | e2e `responsive` (200%) |
| D-05 | Home | Em telas de 320 px, a lista "Sabores da casa" estourava a largura em 3 px | Varredura de larguras | Disco e fonte menores em tela pequena | e2e `responsive` |
| D-06 | Todas as páginas com formulário | No Firefox, o Zod tentava gerar código dinâmico e a política de segurança registrava um erro no console em cada página | Cross-browser (Firefox) | `z.config({ jitless: true })` | e2e `responsive` e `security-headers` (agora reconhecem o aviso do Firefox) |
| D-07 | Pagamento | Cancelamento no meio do processamento de um pagamento deixava o pedido cancelado e pago | Auditoria de segurança | Condição no próprio `UPDATE` | integração `payments` |
| D-08 | Imagens enviadas | A política de conteúdo geral sobrescrevia a política restritiva das imagens | Auditoria de segurança | Regra própria para `/media` | e2e `security-headers` |
