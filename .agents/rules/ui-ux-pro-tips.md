---
description: Diretrizes profissionais de UI/UX inspiradas no uxpeak para manter o visual do Atlas limpo, profissional e envolvente.
---

# Regras de UI/UX Pro-Tips (Estilo uxpeak)

Siga sempre estas diretrizes ao criar ou refinar qualquer tela do Atlas (web e mobile):

## 1. Grid de 8pt e Lei da Proximidade
- Use múltiplos de **8px** (`8, 16, 24, 32, 48, 64px`) para margens, paddings e gaps; use `4px` apenas em micro-detalhes (ícones, badges, pílulas). Evite valores quebrados aleatórios (`13px`, `17px`, `22px`).
- **Proximidade:** mantenha labels colados aos seus campos (`6–8px`) e dê respiro generoso (`24–48px`) entre grupos e seções distintas. Espaço em branco é elemento ativo de qualidade, não espaço desperdiçado.

## 2. Hierarquia Visual Clara (1º → 2º → 3º)
- Toda tela deve ter **um único ponto focal dominante**. Se tudo tem alto contraste, nada se destaca.
- Use contraste nítido entre título (peso alto, tracking levemente negativo `-0.02em` a `-0.03em`, `line-height` compacto `1.05–1.15`) e texto auxiliar (peso regular, `line-height: 1.5–1.6`, largura confortável de `45–65ch`).
- Reserve **ALL-CAPS** exclusivamente para micro-labels/kickers curtos, nunca para frases ou títulos.

## 3. Regra de Cor 60-30-10 e Dark Mode Profissional
- **60%** fundo base profundo e calmo (nunca preto puro `#000000` — use tons slate/navy como `#091322`).
- **30%** superfícies elevadas em degraus sutis de tom (`#0F1D32`, `#162740`) para criar profundidade real sem poluir.
- **10%** cor de acento da marca (`#B8E400`) reservada estritamente para o CTA primário, estados ativos e sinais-chave de progresso.
- Use texto principal off-white (`#F4F7FB`) e texto secundário com contraste acessível (`>= 4.5:1`, nunca cinza apagado sobre cinza). Nunca dependa apenas de cor para indicar erro ou sucesso — combine cor + ícone + texto.

## 4. Menos Bordas, Sombras Suaves e Zero Caixas Dentro de Caixas
- Evite **over-bordering**: não contorne cada bloco, card e sub-card com bordas fortes. Prefira separação por espaço em branco e variação sutil de superfície.
- Quando usar bordas (inputs, cards elevados, botões secundários), use traços *hairline* de baixa opacidade (`rgba(255,255,255,0.08)` no escuro / `rgba(11,27,58,0.08)` no claro).
- Substitua drop-shadows pretos pesados por sombras suaves em camadas, levemente tingidas pelo fundo.

## 5. Hierarquia de Botões e Ergonomia
- Nunca dê o mesmo peso visual a ações concorrentes:
  - **Primário:** preenchimento sólido de alto contraste (único por bloco/seção).
  - **Secundário:** ghost discreto, borda suave ou link de texto.
- Garanta alvos de toque confortáveis (`>= 44–48px` de altura) e posicione ações principais na *thumb-zone* no mobile.
- Todo elemento clicável deve ter estados claros (`default`, `hover`, `active`, `focus-visible`, `disabled`) com micro-transições rápidas (`150–250ms ease-out`, respeitando `prefers-reduced-motion`).

## 6. Formulários sem Fricção
- **Nunca use placeholder como substituto de label**: mantenha sempre labels externos persistentes acima dos inputs.
- Configure `type`, `inputMode` e `autoComplete` adequados para teclado mobile e preenchimento automático.
- Exiba validação/dicas inline próximas ao campo afetado e feedback de loading no próprio botão acionado.

## 7. Tela Inicial Deslogada: Honestidade e Fricção Zero
- **Nunca exiba dados fictícios ou simulados de usuário** (como treinos, séries, cargas ou estatísticas falsas) quando a pessoa não está logada — isso confunde o estado real da conta e viola a clareza de affordance.
- Priorize **entrada imediata sem cliques extras**: em telas de acesso do app, apresente identidade limpa + o fluxo real (`Entrar` / `Criar conta`) pronto para uso em um único cartão elevado, sem paredes de texto, listas repetitivas ou excesso de caixas.

## 8. Bottom Navigation Bar (Navegação Mobile)
- **Limite estrito de 3 a 5 destinos principais:** nunca esprema 6 ou mais abas na barra inferior (isso reduz alvos de toque e obriga fontes minúsculas/truncadas). Destinos secundários (como `Ajustes` ou `Avaliações`) pertencem ao menu de perfil da barra superior no mobile (mantendo acesso direto na sidebar desktop).
- **Ícone + rótulo curto (1 palavra):** nunca use apenas ícones ambíguos na barra inferior; use substantivos curtos (`Início`, `Treinos`, `Chat`) com fonte legível (`>= 11px`) e sem quebras estranhas.
- **Estado ativo inconfundível (mudança combinada):** combine cor de destaque + pílula/indicador sutil no ícone + traço mais firme (`strokeWidth` maior) + label mais forte, em vez de blocos sólidos pesados ou mudança apenas de cor.
- **Ergonomia e consistência:** represente apenas destinos de topo (nunca ações temporárias como "Criar"), mantenha alvos `>= 48px`, `safe-area-inset-bottom` e transições rápidas (`<= 200ms ease-out`).

## 9. Home e Dashboard (Hierarquia de Dados e Progressive Disclosure)
- **Faça os dados falarem, não os rótulos:** inverta o peso visual nos cards de métrica — números e status recebem maior tamanho, peso e contraste (`Manrope` 700–800), enquanto labels e descrições recuam para cor secundária menor (`12px`).
- **Pesos visuais variados (Hero + Grid secundário):** comece com saudação pessoal limpa (`<h1>`) seguida de um **Hero Card dominante** para a ação principal do dia (ex.: próxima prescrição do aluno) ou KPIs em grid simétrico (`4 colunas` no desktop, `2×2` no mobile — nunca deixe card órfão em linha isolada).
- **Progressive Disclosure:** na Home, mostre o resumo acionável em vez de despejar todos os detalhes; em listas longas dentro de cards (ex.: exercícios do treino do dia), limite a prévia visível e indique quantos itens adicionais existem, mantendo cada linha com texto legível (`>= 12px`, nunca `9px`) e alvos clicáveis `>= 44px`.
- **Disciplina de cards:** use raio consistente (`16–20px`), espaçamento em múltiplos de 8pt (`16–24px`), bordas *hairline* sutis e contraste equivalente nos modos claro e escuro.
