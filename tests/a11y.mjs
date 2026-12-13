// Acessibilidade (roadmap #10): axe-core (WCAG 2.2 A/AA) nos 5 ecrãs, em modo escuro e claro; alvos de toque >= 44 px;
// e sem deslocamento lateral com letra grande (tamanho de letra do telemóvel a 200%).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const BASE = process.env.BASE || 'http://localhost:8080/';
const MOCK = readFileSync(new URL('./mock.js', import.meta.url), 'utf8');
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const RELATORIO = process.env.RELATORIO === '1';
const errs = [];
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function abrir(tema, raiz) {
  // bypassCSP só aqui: para injetar o axe-core (a CSP da app proíbe scripts de fora, e bem)
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Lisbon', bypassCSP: true, colorScheme: tema === 'light' ? 'light' : 'dark', reducedMotion: 'reduce' });
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript(([t, r]) => { try { localStorage.setItem('fg_theme', t); localStorage.setItem('fg_ver', '999'); } catch (e) {} if (r) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = r; }); }, [tema, raiz || '']);
  await ctx.route(/fonts\.|frankfurter|gstatic|google\.com/, r => r.fulfill({ body: r.request().url().includes('frankfurter') ? '{"rates":{"BRL":6}}' : '', contentType: 'text/plain' }));
  await ctx.route('**/config.js', r => r.fulfill({ body: 'window.FIREBASE_CONFIG={apiKey:"teste"}', contentType: 'application/javascript' }));
  await ctx.route('**/index.html', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/ integrity="[^"]*"/g, '') }) });
  const pg = await ctx.newPage();
  await pg.clock.setFixedTime(new Date('2026-12-11T12:00:00Z'));
  pg.on('pageerror', e => errs.push('erro na página: ' + e.message));
  await pg.goto(BASE + 'index.html');
  await pg.fill('#le', 'a@b.pt'); await pg.fill('#lp', 'certa'); await pg.click('#g-login .gb'); await pg.waitForTimeout(400);
  await pg.setInputFiles('#ifile', new URL('./plano-exemplo.json', import.meta.url).pathname); await pg.waitForTimeout(500);
  await pg.click('#nwho button'); await pg.click('#g-name .gb'); await pg.waitForSelector('#app:not([hidden])', { timeout: 5000 });
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { const s = document.getElementById('sh'); if (s) s.classList.remove('on'); });
  return { ctx, pg };
}
const ECRAS = ['inicio', 'contas', 'dividas', 'plano', 'brasil'];
const irPara = (pg, v) => pg.evaluate(v => { window.__APP.go(v); }, v).then(() => pg.waitForTimeout(500));

for (const tema of ['dark', 'light']) {
  const { ctx, pg } = await abrir(tema);
  await pg.addScriptTag({ content: AXE });
  for (const v of ECRAS) {
    await irPara(pg, v);
    const r = await pg.evaluate(async v => {
      const res = await axe.run(document.getElementById('app'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, exclude: [['.view:not(.on)']] });
      return res.violations.map(x => ({ id: x.id, n: x.nodes.length, ex: x.nodes.slice(0, 3).map(n => (n.target.join(' ') + ' ' + (n.any[0]?.message || n.failureSummary || '')).slice(0, 220)) }));
    }, v);
    for (const x of r) errs.push(`[${tema}] ${v}: ${x.id} (${x.n}) ${RELATORIO ? '\n      ' + x.ex.join('\n      ') : ''}`);
    // alvos de toque visíveis com menos de 44 px
    const peq = await pg.evaluate(() => [...document.querySelectorAll('#app button, #app [role=button], #app input:not([type=hidden]), #app select, #app a[href], #app .row, #app .ac')]
      .filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && e.closest('.view.on, .top, .nav, .mbar') && (r.width < 44 || r.height < 44) && !(e.type === 'checkbox' && e.closest('label')); })
      .map(e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.')) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
    const unicos = [...new Set(peq)];
    if (unicos.length) errs.push(`[${tema}] ${v}: alvos de toque < 44px (${unicos.length}) ${RELATORIO ? unicos.slice(0, 12).join(', ') : ''}`);
  }
  await ctx.close();
}
// letra a 200%: sem deslocamento lateral
{
  const { ctx, pg } = await abrir('dark', '200%');
  for (const v of ECRAS) {
    await irPara(pg, v);
    const o = await pg.evaluate(() => ({ fs: getComputedStyle(document.documentElement).fontSize, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    if (o.sw > o.cw + 1) errs.push(`[letra 200%] ${v}: deslocamento lateral (${o.sw} > ${o.cw}, raiz ${o.fs})`);
    // nenhum valor pode sair do cartão onde está
    const fora = await pg.evaluate(() => [...document.querySelectorAll('.view.on .num, .top .num')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width) return false; const c = e.closest('.hero,.card,.lst,.dc,.sub div'); if (!c) return false; const q = c.getBoundingClientRect(); return r.right > q.right + 1 || r.left < q.left - 1; }).map(e => (e.id || e.className) + ':' + e.textContent.trim()).slice(0, 5));
    if (fora.length) errs.push(`[letra 200%] ${v}: valores a sair do cartão: ${fora.join(' | ')}`);
  }
  const fs = await pg.evaluate(() => getComputedStyle(document.querySelector('.mut') || document.body).fontSize);
  console.log('letra a 200%: tamanho de um texto secundário =', fs);
  await ctx.close();
}
await b.close();
console.log(`\n${errs.length} problemas`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
