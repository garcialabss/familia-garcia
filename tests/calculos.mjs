// Teste dos cálculos: abre a app com o plano de exemplo, corre o simulador com vários valores
// e compara com os números de referência (tests/referencia.json). Também verifica regras de bom senso,
// por exemplo: vender o carro mais caro nunca pode aumentar o que falta por mês.
// Para gravar uma referência nova (só quando uma mudança de números é intencional): REF=gravar node tests/calculos.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8080/';
const MOCK = readFileSync(new URL('./mock.js', import.meta.url), 'utf8');
const REF = new URL('./referencia.json', import.meta.url);
const errs = [];
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Lisbon' })).newPage();
await pg.clock.setFixedTime(new Date('2026-12-11T12:00:00Z'));
pg.on('pageerror', e => errs.push('erro na página: ' + e.message));
// a CSP é verificada: qualquer bloqueio conta como erro
pg.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) errs.push('CSP: ' + m.text()) });
// o Firebase é simulado, por isso tiram-se os hashes SRI só no teste
await pg.route('**/index.html', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/ integrity="[^"]*"/g, '') }) });
await pg.route('https://www.gstatic.com/**', r => r.fulfill({ body: r.request().url().includes('app-compat') ? MOCK : '', contentType: 'application/javascript' }));
await pg.route('**/config.js', r => r.fulfill({ body: 'window.FIREBASE_CONFIG={apiKey:"teste"}', contentType: 'application/javascript' }));
await pg.route(/fonts\.|frankfurter/, r => r.fulfill({ body: r.request().url().includes('frankfurter') ? '{"rates":{"BRL":6}}' : '', contentType: 'text/plain' }));
await pg.goto(BASE + 'index.html');
await pg.fill('#le', 'a@b.pt'); await pg.fill('#lp', 'certa'); await pg.click('#g-login .gb'); await pg.waitForTimeout(400);
await pg.setInputFiles('#ifile', new URL('./plano-exemplo.json', import.meta.url).pathname); await pg.waitForTimeout(500);
await pg.click('#nwho button'); await pg.click('#g-name .gb'); await pg.waitForSelector('#app:not([hidden])', { timeout: 5000 }); await pg.waitForTimeout(1200);
if (await pg.isVisible('#nvOk')) await pg.click('#nvOk');
await pg.click('.nav [data-v=brasil]'); await pg.waitForTimeout(400);

// corre o simulador com um conjunto de valores e devolve o que aparece no ecrã
const sim = v => pg.evaluate(async v => {
  const set = (id, x) => { const e = document.getElementById(id); if (!e) return; if (e.type === 'checkbox') e.checked = !!x; else e.value = x; };
  for (const [k, x] of Object.entries(v)) set(k, x);
  document.getElementById('xin').dispatchEvent(new Event('input'));
  await new Promise(r => setTimeout(r, 30));
  const t = id => (document.getElementById(id)?.textContent || '').replace(/\s+/g, ' ').trim();
  const num = s => { const m = s.replace(/\./g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
  return { precisam: t('nval'), precisamNum: num(t('nval')), marcos: t('ms'), nota: t('nsub'), mistura: t('nmix') };
}, v);

const base = { xin: 0, rq: 630, th: false, atr: 0, mt: 10000, vm: '', vc: '' };
const casos = {
  'base': base,
  'meta 20000': { ...base, mt: 20000 },
  'carro 3000': { ...base, vc: 3000 },
  'carro 6000': { ...base, vc: 6000 },
  'moto 2500 + carro 3000': { ...base, vm: 2500, vc: 3000 },
  'abono do Théo': { ...base, th: true },
  'ordenado real da Raquel': { ...base, rq: 770 },
  'extra 300 por mês': { ...base, xin: 300 },
  'tudo junto': { ...base, xin: 300, rq: 770, th: true, vm: 2500, vc: 3000, mt: 20000 },
};
const res = {};
for (const [n, v] of Object.entries(casos)) res[n] = await sim(v);

// totais do mês atual, tal como a app os calcula
res['totais do mês'] = await pg.evaluate(() => { const a = window.__APP; const c = a.calc(a.M[a.cur]); return JSON.parse(JSON.stringify(c)); });

// regras de bom senso, independentes da referência
const regra = (nome, cond) => { if (!cond) errs.push('regra falhou: ' + nome); else console.log('✓', nome); };
const n = k => res[k].precisamNum;
regra('vender o carro reduz o que falta', n('carro 3000') <= n('base'));
regra('vender o carro mais caro não aumenta o que falta', n('carro 6000') <= n('carro 3000'));
regra('vender a moto reduz o que falta', n('moto 2500 + carro 3000') <= n('carro 3000'));
regra('meta maior não reduz o que falta', n('meta 20000') >= n('base'));
regra('abono do Théo não aumenta o que falta', n('abono do Théo') <= n('base'));
regra('mais extra por mês não aumenta o que falta', n('extra 300 por mês') <= n('base'));
regra('nenhum valor negativo', Object.values(res).every(r => r.precisamNum == null || r.precisamNum >= 0));

if (process.env.REF === 'gravar' || !existsSync(REF)) {
  writeFileSync(REF, JSON.stringify(res, null, 1) + '\n');
  console.log('Referência gravada em tests/referencia.json');
} else {
  const ref = JSON.parse(readFileSync(REF, 'utf8'));
  for (const k of Object.keys(ref)) {
    const a = JSON.stringify(ref[k]), c = JSON.stringify(res[k]);
    if (a !== c) errs.push(`números mudaram em "${k}":\n  antes: ${a}\n  agora: ${c}`); else console.log('✓ igual à referência:', k);
  }
}
await b.close();
console.log(`\n${errs.length} problemas`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
