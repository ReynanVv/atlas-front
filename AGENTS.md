# Atlas Frontend

## Produto e stack

- Produto e regras: `PRODUCT.md`.
- Arquitetura: `docs/architecture.md`.
- React 18 + Vite 6 + JavaScript.
- API oficial: Atlas API dedicada; não voltar ao backend do ControlFinance.

## Comandos

- Instalar: `npm install`
- Dev: `npm run dev`
- Testes: `npm test`
- Quality: `npm run quality`
- Build: `npm run build`
- Verificação: `npm run verify`

## Acordos

- Preserve as regras de `PRODUCT.md`.
- "Intensidade" foi removida do produto.
- UI deve continuar funcional em desktop e mobile.
- Siga sempre as diretrizes visuais e de usabilidade em `.agents/rules/ui-ux-pro-tips.md` (baseadas em pro-tips do uxpeak).
- Feedback de ações deve seguir `docs/feedback.md`; loading fica no controle local e acknowledgements globais só entram quando o resultado não é autoevidente.
- Chamadas HTTP compartilhadas pertencem a `src/lib/api.js`.
- Novos módulos JS/JSX devem ficar abaixo de 350 linhas; `src/App.jsx` é legado temporário.
- Refatore por responsabilidade, nunca por corte arbitrário de linhas.
- Não altere autenticação, URL de produção ou contrato de API sem verificar impacto.
- Rode `npm run verify` em mudanças relevantes.
- Atualize o documento responsável quando uma decisão mudar.


## Codex e agentes

- Use a skill `atlas-implementation` para mudanças de produto ou correções com código.
- Use `atlas-runtime-review` ao revisar PRs e mudanças que afetem rotas, perfis, responsividade ou estados condicionais.
- Use `atlas-post-deploy` ao validar uma revisão publicada no Render.
- Nunca considere uma mudança entregue apenas porque build/CI passou; branches condicionais precisam de evidência de runtime quando afetadas.
- Codex pode preparar código, testes, revisão e PR, mas não deve fazer merge, alterar secrets, disparar rollback ou executar ação destrutiva sem aprovação humana explícita.
