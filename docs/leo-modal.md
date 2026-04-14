## Modal "Sobre" (Leo)

### Objetivo
- Exibir o perfil do motorista (Leo) em um modal acessível, responsivo e consistente com a paleta do projeto.
- Garantir abertura/fechamento com transições suaves, backdrop com blur e navegação por teclado (WCAG 2.1 AA).

### Estrutura HTML
O modal está definido no [index.html](file:///c:/Users/Diego%20Soares/Documents/Diego/zap/index.html#L832-L880).

Requisitos importantes da marcação:
- `role="dialog"` + `aria-modal="true"` no container do conteúdo.
- `aria-labelledby` apontando para o título.
- `aria-describedby` apontando para o primeiro parágrafo.
- Botão de fechar com `aria-label="Fechar"`.

### Comportamento (JavaScript)
Implementado em [script.js](file:///c:/Users/Diego%20Soares/Documents/Diego/zap/script.js).

Interações suportadas:
- Abrir: clique no link `#about-link`.
- Fechar: clique no botão de fechar.
- Fechar: clique no backdrop (fora do conteúdo).
- Fechar: tecla `Esc`.
- Trava de foco: `Tab` e `Shift+Tab` circulam dentro do modal.

### Estilos (CSS)
Implementado em [styles.css](file:///c:/Users/Diego%20Soares/Documents/Diego/zap/css/styles.css#L2894-L3210).

Principais pontos do design:
- Backdrop semitransparente com blur (com fallback via `@supports`).
- Glassmorphism no container do modal.
- Layout interno com grid responsivo (desktop em 2 colunas, tablet/mobile em 1 coluna).
- Bordas arredondadas (>= 25px) e sombras suaves.
- Microinterações em hover/focus (botão de fechar e cards).

Breakpoints:
- Desktop: padrão.
- Tablet: `@media (max-width: 992px)`.
- Mobile: `@media (max-width: 768px)`.

### Diretrizes de uso
- Manter o modal como conteúdo curto o suficiente para caber em `max-height: 90vh` sem “respiro” artificial no final.
- Evitar adicionar margens inferiores extras nos últimos elementos do modal (preferir controle por `gap` e margens localizadas).
- Manter texto com hierarquia clara: título (`h2`), parágrafos curtos e cards de destaque.

### Testes unitários
Os testes do controlador do modal estão em [leo_modal.test.js](file:///c:/Users/Diego%20Soares/Documents/Diego/zap/tests/leo_modal.test.js).

Abrange:
- Toggle de `aria-hidden` e classe `is-open`.
- Fechamento via backdrop e tecla `Esc`.
- Trava de foco via `Tab` e `Shift+Tab`.

