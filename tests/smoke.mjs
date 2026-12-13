// Teste automático da app: abre a app com um Firebase simulado e um plano de exemplo,
// percorre os ecrãs principais e falha se houver erros. Corre no GitHub a cada alteração.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8080/';
const MOCK = readFileSync(new URL('./mock.js', import.meta.url), 'utf8');
const errs = [], ok = [];
const step = async (n, f) => { try { await f(); ok.push(n); console.log('✓', n) } catch (e) { errs.push(n + ': ' + e.message); console.log('✗', n, e.message) } };
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
pg.on('pageerror', e => errs.push('erro na página: ' + e.message));
// a CSP é verificada: qualquer bloqueio conta como erro
pg.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) errs.push('CSP: ' + m.text()) });
// o Firebase é simulado, por isso tiram-se os hashes SRI só no teste
await pg.route('**/index.html', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/ integrity="[^"]*"/g, '') }) });
await pg.route('https://www.gstatic.com/**', r => r.fulfill({ body: r.request().url().includes('app-compat') ? MOCK : '', contentType: 'application/javascript' }));
await pg.route('**/config.js', r => r.fulfill({ body: 'window.FIREBASE_CONFIG={apiKey:"teste"}', contentType: 'application/javascript' }));
await pg.route(/fonts\.|frankfurter/, r => r.fulfill({ body: r.request().url().includes('frankfurter') ? '{"rates":{"BRL":6}}' : '', contentType: 'text/plain' }));
await pg.addInitScript(MOCK); // no build do Vite não há pedido ao gstatic: o Firebase simulado entra antes da app
await pg.goto(BASE + 'index.html');
await step('entrar', async () => { await pg.fill('#le', 'a@b.pt'); await pg.fill('#lp', 'certa'); await pg.click('#g-login .gb'); await pg.waitForTimeout(400) });
await step('carregar o plano', async () => { await pg.setInputFiles('#ifile', new URL('./plano-exemplo.json', import.meta.url).pathname); await pg.waitForTimeout(500) });
await step('escolher o nome', async () => { await pg.click('#nwho button'); await pg.click('#g-name .gb'); await pg.waitForSelector('#app:not([hidden])', { timeout: 5000 }); await pg.waitForTimeout(1500) });
// a app abre "O que há de novo" ~1,2 s depois de arrancar: espera por ela (até 4 s) e fecha-a, senão tapa os botões num computador lento
await step('novidades', async () => { await pg.locator('#nvOk').click({ timeout: 4000 }).catch(() => {}); await pg.waitForFunction(() => !document.getElementById('sh')?.classList.contains('on'), null, { timeout: 4000 }) });
await step('pagar uma conta', async () => { await pg.click('#next4 .row'); await pg.click('#sOk'); await pg.waitForTimeout(500); if (!(await pg.$('#hPc')).textContent) throw new Error('sem percentagem') });
await step('lançar despesa', async () => { await pg.click('#qOut'); await pg.fill('#nn', 'Teste'); await pg.fill('#nv', '9.99'); await pg.click('#nf .bl'); await pg.waitForTimeout(500) });
for (const v of ['contas', 'dividas', 'brasil', 'inicio']) await step('ecrã ' + v, async () => { await pg.click(`.nav [data-v=${v}]`); await pg.waitForTimeout(500); if (!(await pg.isVisible('#v-' + v))) throw new Error('não abriu') });
const menu = async id => { await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); await pg.click('#gear'); await pg.waitForTimeout(400); await pg.click('#' + id); await pg.waitForTimeout(700) };
await step('histórico', async () => { await menu('aHist'); if (!(await pg.$('#hl [data-u]'))) throw new Error('sem alterações') });
await step('cópias', async () => { await menu('aCop'); await pg.click('#cNow'); await pg.waitForTimeout(600) });
await step('relatório', async () => { await menu('aRep'); if (!(await pg.isVisible('#rep .rpage'))) throw new Error('não abriu'); await pg.click('#rC') });
await step('lembretes', async () => { await menu('aPush'); await pg.waitForTimeout(300) });
await b.close();
console.log(`\n${ok.length} passos ok, ${errs.length} problemas`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1) }
