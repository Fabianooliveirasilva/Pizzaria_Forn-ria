# Testes exploratórios

| | |
|---|---|
| **Data** | 2026-12-17 |
| **Versão** | build de produção, banco de testes `forneria_e2e`, pagamento simulado ligado |
| **Técnica** | sessões com objetivo definido (SBTM), roteiro em [`tests/exploratory/explore.mjs`](../../tests/exploratory/explore.mjs) |
| **Ferramentas** | Playwright (Chromium), leitura de código, consulta ao banco |
| **Resultado** | 11 sessões, **4 defeitos** (todos corrigidos, cada um com teste automático), 2 observações aceitas |

Cada observação suspeita foi reproduzida e só então classificada. O roteiro registra o que viu; a triagem é manual.

## Sessões

| # | Objetivo | Resultado |
|---|---|---|
| S1 | Texto hostil em nome e campos livres (`<img onerror>`, `<script>`, emoji) | Nada executa; tudo aparece como texto no pedido e no painel. Sem defeito |
| S2 | Duplo clique em "Confirmar pedido", voltar e recarregar depois do pedido | **Um** pedido no banco (conferido). Voltar mostra o checkout sem travar. Recarregar o pedido mantém o status. Sem defeito |
| S3 | Rede caindo ao confirmar | Aviso claro e botão liberado; ao voltar a rede, o pedido sai na segunda tentativa. Sem defeito |
| S4 | Site aberto por `http` no IP da rede (como num celular em teste) | **D-01** |
| S5 | Só teclado: 40 tabs na home, foco visível, link "Pular para o conteúdo" | Todo foco visível, nenhum foco em área inerte ou oculta. Sem defeito |
| S6 | Endereços e parâmetros adulterados (`%00`, `..%2F`, 5 000 caracteres, `javascript:` no `next`) | Nenhum erro 500. Sabor inexistente devolve 200 com a tela "não encontramos" e `noindex` (limitação do Next com streaming, já documentada) |
| S7 | Formatos de telefone digitados por brasileiros | **D-03** (parte do roteiro tinha defeito próprio e foi refeita como teste unitário) |
| S8 | 12 trocas rápidas de tamanho e sabor no montador (respostas fora de ordem) | O preço exibido sempre corresponde à seleção final. Sem defeito |
| S9 | Texto ampliado a 200% em tela estreita | **D-04** |
| S10 | Erros de console em todas as páginas | Nenhum, além do 404 esperado de páginas que não existem |
| S11 | Duas abas mexendo no carrinho | **D-02** |

## Observações aceitas

- **Sabor inexistente com status 200:** com streaming, o Next já enviou o cabeçalho quando descobre que o sabor não existe. A página avisa e leva `noindex`.
- **Nome hostil no "primeiro nome":** o pedido mostra o texto até o primeiro espaço (`<img,`), como texto puro. Cosmético.
