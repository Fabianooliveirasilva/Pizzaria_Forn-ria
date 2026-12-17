# Regras comerciais — Fornéria

Decididas em 2026-12-16: "usar como referência o mais usado nas pizzarias do Brasil".
São valores iniciais de um projeto de portfólio; tamanhos, preços, sabores, bordas e massas são editáveis no admin.

## Marca
Fornéria, estilo italiano, São José dos Campos (SP).

## Pizzas
| Tamanho | Diâmetro | Fatias | Máx. de sabores |
|---|---|---|---|
| Broto | 25 cm | 4 | 1 |
| Média | 30 cm | 6 | 2 |
| Grande | 35 cm | 8 | 3 |
| Família | 40 cm | 12 | 4 |

- Frações sempre iguais (½, ⅓, ¼); sabores sem repetição.
- **Preço multissabor: média** dos sabores no tamanho escolhido, arredondada ao centavo (metade para cima).
  Configurável para "maior valor". Padrão é a média porque o Procon-AM considera abusivo cobrar pelo mais caro.
- Preço por sabor e tamanho (o seed usa três faixas: tradicionais, especiais, doces).
  Exemplos (broto, média, grande, família): tradicionais 32, 46, 58, 72; especiais 38, 56, 69, 86; doces 34, 48, 60, 74 reais. Bordas 6, 8, 10, 12.
- Doce e salgada podem ser combinadas.
- Massa: tradicional ou fina, sem acréscimo.
- Borda recheada (catupiry, cheddar, chocolate): preço por tamanho.
- Sem remoção de ingredientes nem adicionais na v1.

## Outros itens
Bebidas e sobremesas como produtos simples. O cardápio de demonstração tem 15 sabores, 5 bebidas e 5 sobremesas.

## Operação
Entrega (taxa e pedido mínimo por zona/loja) e retirada (sem mínimo). Pagamento na entrega: dinheiro (com troco) ou cartão.
Online (Pix e cartão): **simulados**, a pedido (decisão de 2026-12-16, substitui o Mercado Pago do planejamento).
O site avisa que nada é cobrado, não pede dado de cartão e não gera QR Code. A confirmação passa por um aviso assinado,
como em um provedor real. Pedido online só vai para a cozinha depois de aprovado; cancelamento pela loja estorna.
Ligado por `PAYMENT_SIMULATION=true`.

## Fontes
- Tamanhos: https://valorfinal.com.br/guia/tamanhos-de-pizza-quantas-fatias
- Meio a meio: https://redeondadigital.com.br/amazonas/procon-am-alerta-para-regras-de-cobranca-da-pizza-de-dois-sabores

## Combos e promoções (pedido em 2026-12-16; antes fora do escopo)
- Combo = uma pizza de tamanho fixo, com sabores de grupos permitidos, + itens inclusos, por **preço fechado**.
- Borda recheada é cobrada à parte; massa à escolha. O limite de sabores é o do tamanho.
- Promoção do dia = combo com dias da semana marcados (horário de São Paulo); sem dias, vale sempre.
- O carrossel da home mostra as promoções de hoje, os combos e os cupons públicos. "Separado" = pizza permitida mais barata + itens.
- Combos de demonstração: Casal (média + 2 refri, R$ 54,90), Família (família + 4 refri, R$ 89,90),
  Quarta da grande (grande + tiramisù, quartas, R$ 64,90), Doce de fim de semana (broto doce + gelato, sex a dom, R$ 39,90).
