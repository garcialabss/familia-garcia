// Teste do modelo de dados novo (roadmap #7).
// 1) conversões antigo ↔ novo sem perdas; 2) a app com as coleções novas recusadas (como hoje) funciona igual;
// 3) com elas permitidas, a gravação em paralelo, a migração e a verificação batem certo;
// 4) com config/app.lerNovo=true a app mostra exatamente o mesmo que a ler o formato antigo.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../repositorios.js');
const P = globalThis.__REPO.puro;
const BASE = process.env.BASE || 'http://localhost:8080/';
const MOCK = readFileSync(new URL('./mock.js', import.meta.url), 'utf8');
const EX = new URL('./plano-exemplo.json', import.meta.url).pathname;
const errs = [], ok = [];
const step = async (n, f) => { try { await f(); ok.push(n); console.log('✓', n) } catch (e) { errs.push(n + ': ' + e.message); console.log('✗', n, e.message) } };
const assert = (c, m) => { if (!c) throw new Error(m) };
const cl = v => JSON.parse(JSON.stringify(v));

// ---------------- 1) conversões ----------------
const D = JSON.parse(readFileSync(EX, 'utf8'));
// casos difíceis que o plano real pode ter
const Dx = cl(D);
Dx.months[0].c[0].push('extra', ['lista', 'dentro']); Dx.months[0].e[0] = Dx.months[0].e[0].slice(0, 4);
delete Dx.months[1].note; Dx.months[1].outra = { a: 1 }; Dx.ACT.push(['Fase vazia', []]); Dx.DEB[0].push('a mais');
Dx.K.lista = [[1, 2], [3]]; Dx.novoCampo = 'x';
const meses = { '2027-01': { i: { c1: { ok: true, v: null, by: 'U1', t: 1 }, e2: { ok: false, v: 12.5, by: 'U2', t: 2 } }, x: [{ id: 'a1', t: 'c', n: 'Café', v: 1.2, c: 'Dia a dia', w: 'Casal', ok: true, by: 'U1', ts: 5 }, { n: 'antigo sem id', v: 3, c: 'Casa', t: 99 }] }, '2026-12': { i: {}, x: [] } };
const semListas = (v, dentro) => Array.isArray(v) ? (!dentro && v.every(x => semListas(x, true))) : v && typeof v === 'object' ? Object.values(v).every(x => semListas(x, false)) : v !== undefined;
for (const [nome, plano] of [['plano de exemplo', D], ['plano com casos difíceis', Dx]]) {
  await step('conversão sem perdas: ' + nome, async () => {
    const N = P.planoParaNovo(plano);
    assert(P.igual(P.novoParaPlano(N.geral, N.meses, N.dividas, N.metas), plano), 'o plano não volta igual');
    for (const d of [N.geral, ...Object.values(N.meses), ...Object.values(N.dividas), ...Object.values(N.metas)]) assert(semListas(d, false), 'listas dentro de listas não cabem no Firestore');
  });
}
await step('estado dos meses e ações sem perdas', async () => {
  for (const s of Object.values(meses)) assert(P.igual(P.novoParaEstado(P.estadoParaNovo(s)), s), 'estado diferente');
  const A = { a1: true, a2: false, b3: true };
  assert(P.igual(P.feitas(P.acoesDeMetas({ a1: { feito: true }, a2: { feito: false }, b3: { feito: true } })), P.feitas(A)), 'ações diferentes');
});
await step('migração dá sempre o mesmo resultado', async () => {
  const old = { D: Dx, meses, A: { a1: true } };
  assert(P.igual(P.alvoDaMigracao(old), P.alvoDaMigracao(cl(old))), 'duas migrações diferentes');
});
await step('ajuste do plano grava só o mês que mudou', async () => {
  const D2 = cl(D); D2.months[3].c[2][4] = 99.99;
  const ops = P.opsPlano(D, D2); assert(ops.length === 1 && ops[0][0] === 'plano/geral/meses/' + D.months[3].k, 'gravou ' + ops.map(o => o[0]).join(', '));
  assert(P.opsPlano(D, cl(D)).length === 0, 'sem mudanças não grava nada');
});

// ---------------- 2–4) na app ----------------
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function abrir(init) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  if (init) await ctx.addInitScript(init.s, init.a);
  await ctx.addInitScript(MOCK); // no build do Vite não há pedido ao gstatic: o Firebase simulado entra antes da app
  const pg = await ctx.newPage(); const perr = [];
  pg.on('pageerror', e => perr.push('erro na página: ' + e.message));
  pg.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) perr.push('CSP: ' + m.text()) });
  await pg.route('**/index.html', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/ integrity="[^"]*"/g, '') }) });
  await pg.route('https://www.gstatic.com/**', r => r.fulfill({ body: r.request().url().includes('app-compat') ? MOCK : '', contentType: 'application/javascript' }));
  await pg.route('**/config.js', r => r.fulfill({ body: 'window.FIREBASE_CONFIG={apiKey:"teste"}', contentType: 'application/javascript' }));
  await pg.route(/fonts\.|frankfurter/, r => r.fulfill({ body: r.request().url().includes('frankfurter') ? '{"rates":{"BRL":6}}' : '', contentType: 'text/plain' }));
  await pg.goto(BASE + 'index.html');
  await pg.fill('#le', 'a@b.pt'); await pg.fill('#lp', 'certa'); await pg.click('#g-login .gb'); await pg.waitForTimeout(500);
  if (await pg.isVisible('#g-imp')) { await pg.setInputFiles('#ifile', EX); await pg.waitForTimeout(500) }
  if (await pg.isVisible('#g-name')) { await pg.click('#nwho button'); await pg.click('#g-name .gb') }
  await pg.waitForSelector('#app:not([hidden])', { timeout: 5000 }); await pg.waitForTimeout(1200);
  // a app abre "O que há de novo" ~1,2 s depois de arrancar: espera por ela (até 4 s) e fecha-a, senão tapa os botões num computador lento
  await pg.locator('#nvOk').click({ timeout: 4000 }).catch(() => {}); await pg.waitForFunction(() => !document.getElementById('sh')?.classList.contains('on'), null, { timeout: 4000 });
  return { ctx, pg, perr };
}
async function mexer(pg) {
  await pg.click('#next4 .row'); await pg.click('#sOk'); await pg.waitForTimeout(500);
  await pg.click('#qOut'); await pg.fill('#nn', 'Teste'); await pg.fill('#nv', '9.99'); await pg.click('#nf .bl'); await pg.waitForTimeout(500);
  await pg.$eval('[data-act]', e => e.click()); await pg.waitForTimeout(500);
}
const ecra = pg => pg.evaluate(() => ['hSal', 'hPc', 'v-inicio', 'v-contas', 'alist'].map(id => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ') : '' }).join('\n'));
const NEGAR = '^(plano/geral|dividas/|metas/|config/app)';

await step('coleções novas recusadas (regras de hoje): a app funciona igual e pára de tentar', async () => {
  const { ctx, pg, perr } = await abrir({ s: r => { window.__mockNegar = new RegExp(r) }, a: NEGAR });
  await mexer(pg);
  const r = await pg.evaluate(() => ({ ks: Object.keys(window.__mockStore), neg: window.__mockNegados || 0, parado: window.__REPO.parado, usa: window.__REPO.usandoNovo, m: window.__mockStore['meses/2027-01'] }));
  assert(!r.usa, 'leu do modelo novo');
  assert(!r.ks.some(k => new RegExp(NEGAR).test(k)), 'gravou no modelo novo apesar da recusa');
  assert(r.parado && r.neg >= 1 && r.neg <= 2, 'tentativas recusadas: ' + r.neg);
  assert(r.m && Object.values(r.m.i).some(o => o.ok) && r.m.x.some(x => x.n === 'Teste'), 'o formato antigo não ficou gravado');
  assert(!perr.length, perr.join('; ')); await ctx.close();
});

let dump = null;
await step('coleções novas permitidas: grava em paralelo, migra e verifica', async () => {
  const { ctx, pg, perr } = await abrir();
  await mexer(pg);
  const r = await pg.evaluate(async () => {
    const S = window.__mockStore, R = window.__REPO, P = R.puro, out = {};
    const novo = S['plano/geral/meses/2027-01'];
    out.paralelo = !!novo && P.igual(P.novoParaEstado(novo), { i: S['meses/2027-01'].i, x: S['meses/2027-01'].x }) && !!novo.updatedBy && !!novo.updatedAt;
    const feitos = Object.entries(S).filter(([k, v]) => k.startsWith('metas/') && v.feito).map(([k]) => k.slice(6));
    out.metas = P.igual(feitos.sort(), P.feitas(S['plano/acoes'].d));
    out.sim1 = await R.migrar(); out.mig = await R.migrar({ simular: false }); out.sim2 = await R.migrar(); out.ver = await R.verificar();
    out.app = S['config/app'];
    // ajuste do plano: config/plano + espelho
    const D2 = JSON.parse(JSON.stringify(window.__D)); D2.months[1].c[0][4] = 123.45;
    // mantém o 'em' para a app não recarregar (é o que faz quando o outro telemóvel muda o plano)
    await window.__DB.doc('config/plano').set({ ...S['config/plano'], json: JSON.stringify(D2) }); await R.espelharPlano(window.__D, D2);
    out.ver2 = await R.verificar();
    return out;
  });
  assert(r.paralelo, 'o mês novo não ficou igual ao antigo');
  assert(r.metas, 'as metas não batem com as ações');
  assert(r.sim1.simular && r.sim1.diferentes > 0, 'a simulação não viu nada para migrar');
  assert(r.mig.escritos === r.sim1.documentos, 'migração incompleta');
  assert(r.sim2.diferentes === 0, 'migrar outra vez mudaria ' + r.sim2.quais.join(', '));
  assert(r.ver.ok, 'verificação: ' + r.ver.diferencas.join(', '));
  assert(r.app && r.app.schemaVersion === 2 && r.app.lerNovo === false, 'config/app errado');
  assert(r.ver2.ok, 'depois do ajuste: ' + r.ver2.diferencas.join(', '));
  await pg.click('#next4 .row'); await pg.click('#sOk'); await pg.waitForTimeout(500);
  assert((await pg.evaluate(() => window.__REPO.verificar())).ok, 'deixou de bater certo depois de pagar outra conta');
  dump = await pg.evaluate(() => JSON.parse(JSON.stringify(window.__mockStore)));
  assert(!perr.length, perr.join('; ')); await ctx.close();
});

await step('leitura nova (lerNovo=true) mostra o mesmo que a antiga', async () => {
  assert(dump, 'sem dados do passo anterior');
  const antigo = await abrir({ s: d => { window.__mockInicial = d }, a: dump });
  const t1 = await ecra(antigo.pg), u1 = await antigo.pg.evaluate(() => window.__REPO.usandoNovo); await antigo.ctx.close();
  const d2 = { ...dump, 'config/app': { ...dump['config/app'], lerNovo: true } };
  const novo = await abrir({ s: d => { window.__mockInicial = d }, a: d2 });
  const t2 = await ecra(novo.pg), u2 = await novo.pg.evaluate(() => window.__REPO.usandoNovo);
  assert(!u1 && u2, 'interruptor não respeitado');
  assert(t1 === t2, 'ecrãs diferentes:\n' + t1.slice(0, 300) + '\n---\n' + t2.slice(0, 300));
  await mexer(novo.pg);
  assert((await novo.pg.evaluate(() => window.__REPO.verificar())).ok, 'a ler do novo, os dois formatos deixaram de bater');
  assert(!antigo.perr.length && !novo.perr.length, [...antigo.perr, ...novo.perr].join('; ')); await novo.ctx.close();
});

await step('modelo novo incompleto: volta a ler o antigo', async () => {
  const d3 = { ...dump, 'config/app': { lerNovo: true, schemaVersion: 2 } }; delete d3['plano/geral'];
  const x = await abrir({ s: d => { window.__mockInicial = d }, a: d3 });
  assert(!(await x.pg.evaluate(() => window.__REPO.usandoNovo)), 'devia ter voltado ao antigo');
  assert(!x.perr.length, x.perr.join('; ')); await x.ctx.close();
});
await b.close();
console.log(`\n${ok.length} passos ok, ${errs.length} problemas`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1) }
