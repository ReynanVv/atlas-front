# Qualidade

## Gate canônico

```bash
npm run verify
```

Executa quality gates, testes e build.

## Invariantes automatizados

- todos os arquivos JS/JSX/MJS em `src/`: máximo de 350 linhas, sem exceção;
- "intensidade" não pode reaparecer no código-fonte;
- a URL antiga do ControlFinance não pode reaparecer.

## Estratégia de legado

Não transformar toda dívida antiga em erro de uma vez. Primeiro impedir dívida nova; depois reduzir o legado em cortes por responsabilidade.

A extração das telas e navegação de `src/App.jsx` removeu a exceção de tamanho. Preservar as fronteiras e verificar a aplicação após cada mudança.
