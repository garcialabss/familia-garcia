# src/ — app em TypeScript (roadmap #8)

A app publicada continua a ser a da raiz do repositório (index.html, app.js, …). Esta pasta é para onde ela vai mudar, por camadas:

- `domain/` — motor de cálculo puro, sem ecrã nem Firebase: dinheiro em cêntimos, totais do mês, dívidas, simulador do Brasil. Já feito, com testes Vitest em `tests/unit/` que dão os mesmos números de `tests/referencia.json`.
- `data/` — acesso ao Firebase com o SDK modular (v11), no lugar do compat e de `repositorios.js`. Por fazer.
- `state/` — estado da app (meses, ações, fundo, utilizador) e subscrições em tempo real. Por fazer.
- `ui/` — ecrãs e componentes (o que hoje está em app.js, extras.js e editor.js). Por fazer.

Comandos: `npm ci`, depois `npm run lint`, `npm run tsc`, `npm test` (ou `npm run cobertura`) e `npm run build`. O plano da troca está em `docs/roadmap-8-troca.md`.
