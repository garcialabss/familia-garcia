// Arranque rápido: com o login lento (simulado), a app tem de abrir logo com os últimos dados guardados no aparelho,
// pedir o PIN antes de mostrar dados, não recarregar sem motivo e, se a sessão deixar de ser válida, voltar ao ecrã
// de entrada e apagar o instantâneo.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8080/';
const MOCK = readFileSync(new URL('./mock.js', import.meta.url), 'utf8');
const errs = []; let ok = 0;
const passo = async (nome, f) => { try { await f(); ok++; console.log('✓', nome); } catch (e) { errs.push(nome + ': ' + e.message.split('\n')[0]); console.log('✗', nome, e.message.split('\n')[0]); } };
const certo = (c, m) => { if (!c) throw new Error(m); };
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Lisbon' });
await ctx.addInitScript(() => { window.__mockManterSessao = true; });
await ctx.addInitScript(MOCK);
await ctx.route(/fonts\.|frankfurter|gstatic|google\.com/, r => r.fulfill({ body: r.request().url().includes('frankfurter') ? '{"rates":{"BRL":6}}' : '', contentType: 'text/plain' }));
await ctx.route('**/config.js', r => r.fulfill({ body: 'window.FIREBASE_CONFIG={apiKey:"teste"}', contentType: 'application/javascript' }));
await ctx.route('**/index.html', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/ integrity="[^"]*"/g, '') }) });
const pg = await ctx.newPage();
pg.on('pageerror', e => { errs.push('erro na página: ' + e.message); console.log('   PAGEERROR', e.message, (e.stack||'').split('\n')[1]); });
pg.on('console', m => { if (/arranque rápido falhou/.test(m.text())) errs.push(m.text().slice(0, 300)); if (/Content Security Policy|Refused to/i.test(m.text())) errs.push('CSP: ' + m.text()) });
const visivel = id => pg.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }, id);
const totais = () => pg.evaluate(() => { const a = window.__APP; return JSON.stringify(a.M.map(m => a.calc(m))); });
const esperar = async (f, ms, msg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(f).catch(() => false)) return; await pg.waitForTimeout(100); } throw new Error(msg); };
let ref = '';

await passo('primeiro arranque normal (entrar, importar plano, nome)', async () => {
  await pg.goto(BASE + 'index.html');
  await pg.fill('#le', 'a@b.pt'); await pg.fill('#lp', 'certa'); await pg.click('#g-login .gb'); await pg.waitForTimeout(400);
  await pg.setInputFiles('#ifile', new URL('./plano-exemplo.json', import.meta.url).pathname); await pg.waitForTimeout(500);
  await pg.click('#nwho button'); await pg.click('#g-name .gb'); await pg.waitForSelector('#app:not([hidden])', { timeout: 5000 });
  await pg.locator('#nvOk').click({ timeout: 4000 }).catch(() => {});
  // um lançamento para o instantâneo ter dados de meses
  await pg.evaluate(() => { const a = window.__APP, k = a.M[a.cur].k; a.st(k).x.push({ id: 'arr1', t: 'c', n: 'teste arranque', v: 12.34, c: 'Dia a dia', ok: true, by: a.ME, ts: Date.now() }); a.save(k); });
  await pg.waitForTimeout(800);
  certo(await pg.evaluate(() => !!(window.__arranque && window.__arranque.guardar)), 'sem função para guardar o instantâneo');
  await pg.evaluate(() => window.__arranque.guardar());
  certo(await pg.evaluate(() => !!localStorage.getItem('fg_arranque')), 'instantâneo não foi guardado');
  ref = await totais();
});

await ctx.addInitScript(() => { window.__mockAtrasoAuth = 4000; }); // login lento a partir daqui

await passo('com login lento, abre com os dados guardados em menos de 2,5 s', async () => {
  const t0 = Date.now(); await pg.reload();
  await pg.waitForSelector('#app:not([hidden])', { timeout: 2500 });
  const t = Date.now() - t0;
  certo(await pg.evaluate(() => window.__arranque.rapido()) === 'U1', 'não usou o arranque rápido');
  await pg.waitForTimeout(300);
  certo(await totais() === ref, 'os números do arranque rápido não batem com os guardados');
  console.log('   app visível em', t, 'ms (login a demorar 4000 ms)');
});

await passo('depois de o login ser confirmado, continua igual e não recarrega', async () => {
  await pg.evaluate(() => { window.__marca = 1; });
  await pg.waitForTimeout(5000);
  certo(await pg.evaluate(() => window.__marca === 1), 'a página recarregou');
  certo(await pg.evaluate(() => window.__confirmado === true), 'o login não foi confirmado');
  certo(await totais() === ref, 'os números mudaram');
});

await passo('com PIN, pede o PIN antes de mostrar os dados', async () => {
  await pg.evaluate(async () => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('1234U1')); localStorage.setItem('fg_pin_U1', [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')); });
  await pg.reload(); await pg.waitForTimeout(800);
  certo(await visivel('pin'), 'o PIN não apareceu');
  certo(!(await visivel('app')), 'os dados apareceram antes do PIN');
  for (const k of '1234') await pg.click(`#pad [data-k="${k}"]`);
  await pg.waitForSelector('#app:not([hidden])', { timeout: 3000 });
  await pg.evaluate(() => localStorage.removeItem('fg_pin_U1'));
  await pg.waitForTimeout(4500); // deixa o login confirmar antes do passo seguinte
});

await passo('sessão terminada noutro sítio: volta ao ecrã de entrada e apaga o instantâneo', async () => {
  await pg.evaluate(() => firebase.auth().signOut()); // sessão terminada (sem avisar a app aberta)
  const t1 = Date.now(); await pg.reload();
  await esperar(() => { const g = document.getElementById('g-login'); return !!g && !g.hidden && !document.getElementById('gate').hidden; }, 15000, 'o ecrã de entrada não apareceu');
  console.log('   ok em', Date.now() - t1, 'ms');
  certo(await pg.evaluate(() => localStorage.getItem('fg_arranque')) === null, 'o instantâneo não foi apagado');
  certo(!(await visivel('app')), 'os dados continuam à vista');
});

await b.close();
console.log(`\n${ok} passos ok, ${errs.length} problemas`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
