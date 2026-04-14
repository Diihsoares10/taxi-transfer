# Checklist de Usabilidade

Use este roteiro para validar as novas interacoes dos cards e do fluxo de reserva em desktop, tablet e mobile.

## Cards de servico

- Confirme que os cards ficaram visualmente mais largos, com no maximo 2 cards por linha em desktop amplo.
- Valide se o espacamento entre cards esta entre 20 e 24 px, sem sensacao de elementos apertados.
- Verifique se o padding interno dos cards esta confortavel e se nenhum bloco parece colado nas bordas.
- Confira se os titulos estao maiores e com leitura facil, e se o texto corrido permanece legivel sem parecer miudo.
- Observe a profundidade visual: as sombras devem ser suaves, sem serrilhado ou contraste excessivo.
- Passe o mouse sobre cada card e confirme que o resumo aparece sem deslocamentos bruscos.
- Clique em "Ver resumo" e confirme que o texto permanece aberto ate novo clique em "Ocultar resumo".
- Clique em "Atendemos" e confirme que a seta gira e o conteudo abre com transicao suave.
- Verifique se os valores original e promocional aparecem lado a lado, com o valor original riscado em vermelho e o desconto destacado.
- Confirme que a mensagem de desconto deixa claro que a tarifa promocional vale apenas para agendamentos antecipados.

## Teclado e acessibilidade

- Navegue com `Tab` pelos botoes "Ver resumo", "Atendemos" e "Agendar antecipadamente" e confirme foco visivel.
- Acione os botoes com `Enter` e `Espaco` para validar o comportamento sem mouse.
- Verifique contraste de textos sobre fundos claros e escuros usando uma extensao WCAG AA no navegador.
- Confirme que a informacao de origem no aeroporto aparece apenas no modal de detalhes do servico.

## Fluxo de data e hora

- Abra o modal principal e confirme que o campo de horario fica oculto antes da escolha da data.
- Selecione uma data valida e confirme que o seletor de horario aparece logo em seguida.
- Valide os grupos de horarios em intervalos de 30 minutos: madrugada, manha, tarde e noite.
- Repita o fluxo no agendamento rapido e confirme o mesmo comportamento.

## Responsividade

- Desktop: valide cards em grade larga, com respiro visual, precos lado a lado e acordeoes sem sobreposicao.
- Tablet: valide a quebra da grade sem cards estreitos demais e com imagens proporcionais.
- Mobile: valide cards empilhados, leitura clara dos valores, titulos sem quebra agressiva e campo de horario ocupando 100% da largura.

## Textos informativos (ícone "i")

- Confirme que os textos longos dos passeios permanecem ocultos no estado inicial (sem quebrar o layout dos cards).
- Passe o mouse (desktop) e clique (desktop/mobile) no ícone "i" e confirme que um popover abre sobre o conteúdo com animação suave.
- Valide fechamento ao clicar fora do popover.
- Valide fechamento ao pressionar `Esc`.
- Use `Tab` até o ícone "i" e acione com `Enter`/`Espaço`; confirme foco visível e que o popover abre.
- Confirme que o foco vai para o botão de fechar ao abrir e retorna ao elemento anterior ao fechar.
- Mobile: valide que o popover abre como “bottom sheet” sem cobrir o botão de fechar e com rolagem interna quando o texto é grande.
- Verifique contraste (WCAG AA) do título, texto e badges em tema claro e escuro.
