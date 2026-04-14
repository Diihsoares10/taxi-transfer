# Logica de Precificacao da Reserva

## Regra atual

- Cada rota possui uma tarifa promocional fixa por reserva.
- A tarifa fixa vale para reservas com 1, 2, 3 ou 4 passageiros.
- O valor total nao aumenta por quantidade de passageiros dentro desse limite.
- A data escolhida serve apenas para agendamento e nao altera o preco.

## Validacao

- Reservas com menos de 1 passageiro sao invalidas.
- Reservas com mais de 4 passageiros sao invalidadas na interface e na camada de calculo.

## Exibicao na interface

- O modal mostra o comparativo entre valor de box e valor antecipado.
- O resumo final deixa explicito que a cobranca e uma tarifa fixa por reserva ate 4 passageiros.
- As mensagens enviadas ao WhatsApp repetem a mesma regra para evitar ambiguidades no atendimento.

## Interior da Bahia (desconto no agendamento)

- Para rotas do interior, o valor de box (venda normal) e o valor maior.
- O agendamento antecipado aplica um desconto automatico baseado na distancia (km).
- Regra (percentuais):
  - >= 400 km: 49% OFF
  - 300 a 399 km: 45% OFF
  - 200 a 299 km: 40% OFF
  - 100 a 199 km: 30% OFF
  - < 100 km: 25% OFF

### Como calcular

- box = preco de referencia (venda normal)
- agendamento = box * (1 - desconto)

### Exemplos praticos

- Petrolina (500 km): box R$ 3.340,38 -> agendamento 49% OFF = R$ 1.703,59
- Feira de Santana (120 km): box R$ 661,33 -> agendamento 30% OFF = R$ 462,93
- Candeias (50 km): box R$ 291,94 -> agendamento 25% OFF = R$ 218,96

### Identificacao (cidade ou CEP)

- Por cidade: nomes como "Ilheus", "Itabuna", "Jequie" etc.
- Por CEP: o sistema tenta mapear prefixos (3 primeiros digitos) para as cidades cadastradas.

## Local atual -> Aeroporto (tarifa a combinar)

- Quando o trajeto selecionado for "Local atual -> Aeroporto", a interface exibe "A combinar" no lugar do valor.
- A mesma regra e aplicada no resumo e na mensagem enviada ao WhatsApp para evitar confusao.

## Atualizacao de preco (Escuna Ilha dos Frades)

- Passeio de Escuna na Ilha dos Frades: R$ 160 por pessoa (atualizado a partir do valor anterior).

## Padronizacao de precos (hoteis)

- Definido o valor de agendamento de R$ 140 para:
  - Hotel Fera (Feras)
  - Hotel Fasano (Fasano / Fasano Salvador)
  - Hotel Wish (Wish Hotel / Wish Hotel da Bahia)
