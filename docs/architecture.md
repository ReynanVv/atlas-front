# Arquitetura do frontend

## Estado atual

SPA React/Vite. `src/App.jsx` compõe o tema e o provedor de feedback; `src/app/AppShell.jsx` orquestra sessão, dados e navegação. As telas são módulos por domínio, sem mudança de stack.

## Fronteiras

- `src/main.jsx`: bootstrap React.
- `src/App.jsx`: composição principal, tema e provedor de feedback.
- `src/app/`: orquestração da sessão e navegação.
- `src/layout/`: barra superior e navegação desktop/mobile.
- `src/auth/`: onboarding por convite.
- `src/student/`, `src/trainer/`: telas dos respectivos perfis.
- `src/workouts/`: biblioteca, criação, templates e execução de treinos.
- `src/messages/`, `src/account/`: chat e conta.
- `src/ui/`: componentes visuais compartilhados.
- `src/lib/api.js`: fronteira compartilhada para HTTP, blob e token local.
- `src/lib/format.js`: utilidades puras e testáveis.
- `src/styles.css`: estilos globais legados.

## API

URL padrão: `https://atlas-api-vkr4.onrender.com/atlas-api`.

Pode ser sobrescrita por `VITE_API_URL` no build. Não voltar a apontar para `controlfinance-app`.

## Direção de refatoração

Manter as fronteiras por domínio e extrair hooks e componentes adicionais quando houver responsabilidade própria.

Não criar abstrações vazias só para reduzir linhas. Preservar comportamento e rodar `npm run verify` após cada corte.
