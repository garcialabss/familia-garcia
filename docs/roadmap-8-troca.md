# Roadmap #8 — TypeScript + Vite + SDK modular (concluído a 13/12/2026)

## Como está agora
- **Publicação**: o GitHub Pages publica a partir do GitHub Actions (Settings → Pages → Source: GitHub Actions), pelo workflow `.github/workflows/publicar.yml`, em cada push para o main. Só publica se passarem: lint, `tsc` strict, Vitest do `src/domain` (cobertura ≥95%), build do Vite, verificação do SRI (`scripts/verificar-sri.mjs`) e os testes Playwright (`smoke`, `calculos`, `modelo`) **contra o build**.
- **O que é publicado**: só o `dist/` (o build). Já não é o repositório inteiro.
- **Build** (`vite.config.mts`):
  - o `index.html` da raiz continua a ser a única fonte da página; no build, os 13 `<script>` antigos (Firebase compat do gstatic + ficheiros .js) dão lugar a um só módulo, `src/main.ts`;
  - os ficheiros saem com hash em `assets/` e com `integrity="sha384-…"` (SRI) nas tags;
  - o `sw.js` é gerado a partir do da raiz, com a lista de ficheiros do build e uma versão (`fg-<hash>`) nova sempre que o conteúdo muda — já não é preciso incrementar à mão para o build;
  - ícones, manifest e a pasta `v2/` são copiados tal como estão;
  - o Firebase vai num ficheiro à parte (`assets/firebase-…js`, pré-carregado) e a app noutro (13/12/2026, por a app abrir mais devagar no telemóvel).
- **Service worker** (13/12/2026): ficheiros com hash vêm logo da cache (nunca mudam); a página e o resto pedem à rede primeiro, mas ao fim de 3 s usam a cópia guardada. Antes, cada abertura esperava pela rede para a página e para o módulo de 570 KB.
- **Arranque rápido** (13/12/2026, `app.js`): a app guarda no aparelho (`localStorage.fg_arranque`) um instantâneo do último arranque com dados do servidor (plano, meses, ações, fundo, nomes) e na abertura seguinte mostra-o logo, depois do PIN, sem esperar pelo login (o Firebase só confirma o login no servidor, 1-2 s no telemóvel, e até lá nem a cache do Firestore responde). Depois do login confirmado, os dados frescos substituem o instantâneo; se a sessão já não for válida ou for outra conta, apaga o instantâneo e mostra o ecrã de entrada. Testado em `tests/arranque.mjs` (login lento simulado, PIN, sessão terminada).
- **SDK modular**: `src/data/firebase.ts` usa o Firebase **11.10.0** modular (app, auth, firestore com cache persistente multi-aba, app-check, messaging) e expõe-o em `window.firebase` com a mesma forma do compat que a app usava. Por isso o código dos ecrãs não mudou e os testes continuam a usar o Firebase simulado (`tests/mock.js`, injetado com `addInitScript`).
- **Dinheiro**: no build, `window.__DIN` vem do motor em TypeScript (`src/domain/dinheiro.ts`).
- **CSP**: a mesma de antes (já não carrega scripts do Firebase do gstatic; `www.gstatic.com`/`www.google.com` continuam permitidos por causa do reCAPTCHA do App Check).
- **Validado na app real** (13/12/2026): sessão mantida sem novo login, os mesmos totais dos 24 meses, simulador, marcos e dívidas que a versão antiga; gravações (set e lote com mergeFields), consultas e tempo real a funcionar. Cópia de segurança feita antes: `copias/2026-12-13-13-37`.

## Voltar atrás (emergência)
Actions → "Publicar a app (GitHub Pages)" → **Run workflow** → `versao: antiga`. Publica os ficheiros da raiz como o ramo main fazia (index.html com os scripts compat). Os ficheiros antigos continuam no repositório e os testes `Testes da app` continuam a testá-los.

## Ainda por fazer (seguimento)
- Passar os ecrãs (`app.js`, `extras.js`, `editor.js`, `repositorios.js`, …) para `src/ui` e `src/state` em TypeScript, aos poucos. Hoje são importados tal como estão pelo `src/main.ts`; mexer neles continua a mexer na app.
- `package-lock.json`: não está no repositório (o upload pelo navegador não aguenta o tamanho); as versões diretas estão fixas no `package.json`. Pôr o lockfile e passar o CI a `npm ci`.
- As actions `checkout`/`setup-node`/`upload-pages-artifact`/`deploy-pages` v4/v3 avisam que usam Node 20: atualizar quando houver versões novas.
- Quando já não for preciso o regresso de emergência, retirar os scripts antigos do `index.html` e os ficheiros que só servem a versão antiga (só com ordem explícita do dono).
