# Roadmap #8 — plano da troca (precisa de autorização do dono)

## Estado atual (preparado a 11/12/2026)
- `src/domain/*.ts`: motor de cálculo em TypeScript strict (dinheiro em cêntimos, totais do mês, dívidas, simulador do Brasil), cópia fiel do que está em `app.js`/`dinheiro.js`.
- `tests/unit/*.test.ts` (Vitest): os 9 cenários e os totais do mês dão exatamente os números de `tests/referencia.json`; cobertura do domain/ ≥95% (obrigatória no CI).
- `package.json`, `tsconfig.json`, `vite.config.mts` (ficheiros com hash + manifesto), `eslint.config.mjs`, `.npmrc` (legacy-peer-deps, contorna um erro do npm 10 com as dependências opcionais do Vitest).
- Workflow `TypeScript` (lint, tsc, vitest com cobertura, build) — **não publica**.
- A app publicada **não mudou**: GitHub Pages continua a servir a raiz do ramo main; os testes Playwright continuam iguais.

## A troca (por fases, cada uma reversível)

**Fase 1 — Pages via GitHub Actions, com a mesma app (risco baixo)**
1. O dono muda em Settings → Pages → Source: "Deploy from a branch" → "GitHub Actions".
2. Workflow `publicar.yml` (push no main): `npm ci` → lint, tsc, vitest → testes Playwright atuais → copia os ficheiros da app da raiz para `_site/` → `actions/upload-pages-artifact` → `actions/deploy-pages` (permissões `pages: write`, `id-token: write`, ambiente `github-pages`).
3. Resultado: a app é exatamente a mesma, mas só é publicada se os testes passarem.
4. Reverter: voltar a pôr Source = "Deploy from a branch" (main, raiz). Nada é apagado.

**Fase 2 — app a partir do build do Vite**
1. `index.html` passa a ter um único `<script type="module" src="/src/main.ts">`; app.js, extras.js e editor.js são passados para `src/ui` + `src/state`; `repositorios.js` passa para `src/data` com o SDK modular (`firebase/app`, `firebase/auth`, `firebase/firestore`, `firebase/app-check`; persistência com `initializeFirestore(…, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})})`). O roadmap pede v11; à data já há v12/v13 — fixar a versão no momento da troca.
2. `vite.config`: `base: '/familia-garcia/'`, entrada `index.html`; o build gera `assets/*-[hash].js`.
3. **CSP**: o Firebase passa a estar dentro do bundle, por isso `script-src` fica `'self'` + o que o reCAPTCHA Enterprise precisa (`https://www.google.com/recaptcha/`, `https://www.gstatic.com/recaptcha/`); sai `https://www.gstatic.com/firebasejs/`. `connect-src` mantém Firestore/Identity Toolkit/securetoken/firebaseappcheck/frankfurter. Sem scripts inline (o Vite não os gera com esta config).
4. **SRI**: os scripts do gstatic deixam de existir; para os ficheiros próprios, um passo no fim do build acrescenta `integrity="sha384-…"` às tags `<script>`/`<link rel=modulepreload>` do `dist/index.html` (lendo o manifesto) e o teste de fumo confirma que os hashes batem certo.
5. **Service worker**: `sw.js` gerado no build com a lista de ficheiros do manifesto e `V` = hash do build (deixa de ser preciso incrementar à mão).
6. Testes: o Playwright corre contra `vite preview` do `dist/` (o mock do Firebase passa a ser injetado por alias do Vite em vez de interceptar o gstatic); `calculos.mjs` e `referencia.json` não mudam.
7. Publicar primeiro numa pré-visualização (artefacto do workflow), verificar com a sessão aberta, fazer cópia de segurança pela app, e só então publicar. Reverter = publicar de novo o commit anterior pelo workflow (ou voltar à Fase 1).
8. Os ficheiros antigos da raiz só são retirados com ordem explícita do dono.

## O que precisa do dono
- Autorizar (ou fazer) a mudança de Settings → Pages → Source para "GitHub Actions".
- Autorizar a Fase 2 (publicar a app a partir do build).
