# src/ — app em TypeScript (roadmap #8)

A app publicada é o build do Vite (ver `docs/roadmap-8-troca.md`). O ponto de entrada é `src/main.ts`.

- `domain/` — motor de cálculo puro, sem ecrã nem Firebase: dinheiro em cêntimos, totais do mês, dívidas, simulador do Brasil. Testes Vitest em `tests/unit/` (dão os números de `tests/referencia.json`; cobertura ≥95%). No build, `window.__DIN` vem daqui (`ui/dinheiro-global.ts`).
- `data/` — Firebase com o SDK modular v11 (`firebase.ts`), exposto em `window.firebase` com a forma do compat que os ecrãs usam (`instalar.ts`).
- `state/` e `ui/` — os ecrãs ainda estão nos ficheiros .js da raiz (app.js, extras.js, editor.js, repositorios.js, …), importados pelo `main.ts`; passam para aqui em TypeScript aos poucos.

Comandos: `npm install`, depois `npm run ci` (lint, tsc, Vitest com cobertura, build) e `node scripts/verificar-sri.mjs`.
