// Teste dos cálculos: abre a app com o plano de exemplo, corre o simulador com vários valores
// e compara com os números de referência (tests/referencia.json). Também verifica regras de bom senso,
// por exemplo: vender o carro mais caro nunca pode aumentar o que falta por mês.
// Inclui também os casos de dinheiro em cêntimos (0,1+0,2, 19,99×3, juros mensais) e a regra 'totais batem certo ao cêntimo'.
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
await pg.addInitScript(MOCK); // no build do Vite não há pedido ao gstatic: o Firebase simulado entra antes da app
await pg.goto(BASE + 'index.html');
await pg.fill('#le', 'a@b.pt'); await pg.fill('#lp', 'certa'); await pg.click('#g-login .gb'); await pg.waitForTimeout(400);
await pg.setInputFiles('#ifile', new URL('./plano-exemplo.json', import.meta.url).pathname); await pg.waitForTimeout(500);
await pg.click('#nwho button'); await pg.click('#g-name .gb'); await pg.waitForSelector('#app:not([hidden])', { timeout: 5000 }); await pg.waitForTimeout(1200);
// a app abre "O que há de novo" ~1,2 s depois de arrancar: espera por ela (até 4 s) e fecha-a, senão tapa os botões num computador lento
await pg.locator('#nvOk').click({ timeout: 4000 }).catch(() => {}); await pg.waitForFunction(() => !document.getElementById('sh')?.classList.contains('on'), null, { timeout: 4000 });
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

// dinheiro em cêntimos: valores que dão erro com números decimais
const din = await pg.evaluate(() => {
  const { cent, eur, somaC, arredBanc, juroC } = window.__DIN, a = window.__APP;
  // crédito do carro do plano de exemplo: 6620,10 € a 9%/ano, prestação 141,39 €, 24 meses
  // (valor esperado calculado à parte com aritmética decimal exata, juros arredondados ao cêntimo todos os meses)
  let b = cent(6620.10); for (let i = 0; i < 24; i++) b = b + juroC(b, 0.09 / 12) - cent(141.39);
  // lançamentos problemáticos num mês: 0,10 + 0,20 e 3 × 19,99
  const m = a.M[a.cur], s = a.st(m.k), antes = a.calc(m), n0 = s.x.length;
  s.x.push({ id: 't1', t: 'c', n: 'teste', v: 0.1, c: 'Dia a dia' }, { id: 't2', t: 'c', n: 'teste', v: 0.2, c: 'Dia a dia' });
  for (let i = 0; i < 3; i++) s.x.push({ id: 't3' + i, t: 'c', n: 'teste', v: 19.99, c: 'Dia a dia' });
  const depois = a.calc(m); s.x.splice(n0);
  return {
    soma01_02: eur(somaC([0.1, 0.2])), fmt01_02: a.fmt(0.1 + 0.2), vezes3: eur(cent(19.99) * 3),
    banc: [arredBanc(2.5), arredBanc(3.5), arredBanc(-2.5), arredBanc(2.4999), arredBanc(2.5001)],
    juroMes: juroC(cent(1234.5), 0.09 / 12), centRaros: [cent(12.345), cent(1.005), cent(-2.675), cent(''), cent('abc')], carro24: eur(b),
    difC: depois.C - antes.C, difCcent: cent(depois.C) - cent(antes.C), depoisC: depois.C, depoisNp: depois.np, voltou: JSON.stringify(a.calc(m)) === JSON.stringify(antes),
  };
});
regra('0,10 + 0,20 = 0,30 exatos', din.soma01_02 === 0.3 && din.fmt01_02 === '0,30 €');
regra('19,99 × 3 = 59,97 exatos', din.vezes3 === 59.97);
regra('arredondamento bancário (metade para o par)', JSON.stringify(din.banc) === '[2,4,-2,2,3]');
regra('juros mensais arredondados ao cêntimo (1234,50 € a 9%/ano = 9,26 €)', din.juroMes === 926);
regra('crédito do carro após 24 meses = 4217,55 € (juros ao cêntimo)', din.carro24 === 4217.55);
regra('lançamentos 0,10 + 0,20 + 3 × 19,99 somam 60,27 € no mês', din.difCcent === 6027);
regra('€ → cêntimos sem lixo de vírgula flutuante (12,345 → 1235; 1,005 → 101; -2,675 → -268)', JSON.stringify(din.centRaros) === '[1235,101,-268,0,0]');
regra('totais do mês sem lixo de vírgula flutuante', [din.depoisC, din.depoisNp].every(v => Number.isInteger(Math.round(v * 100)) && (String(v).split('.')[1] || '').length <= 2));

// importar extrato CSV com valores problemáticos (vírgula decimal, milhares e 3 casas decimais)
{
  const k = await pg.evaluate(() => { const a = window.__APP; return a.M[a.cur].k });
  const antes = await pg.evaluate(() => { const a = window.__APP; const c = a.calc(a.M[a.cur]); return { E: c.E, C: c.C, n: a.st(a.M[a.cur].k).x.length } });
  const [y, mm] = k.split('-'), d = n => `0${n}/${mm}/${y}`;
  const csv = ['Data;Descrição;Montante', `${d(5)};Café;-0,10`, `${d(5)};Pão;-0,20`, `${d(6)};Livro A;-19,99`, `${d(6)};Livro B;-19,99`, `${d(6)};Livro C;-19,99`, `${d(7)};Loja;-12.345`, `${d(8)};Reembolso;"1.234,56"`].join('\n');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); await pg.click('#gear'); await pg.waitForTimeout(400); await pg.click('#aImp'); await pg.waitForTimeout(500);
  await pg.setInputFiles('#iC', { name: 'extrato.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') }); await pg.waitForTimeout(500);
  await pg.click('#iGo'); await pg.waitForTimeout(400);
  const dep = await pg.evaluate(n0 => { const a = window.__APP; const m = a.M[a.cur], c = a.calc(m); return { E: c.E, C: c.C, v: a.st(m.k).x.slice(n0).map(x => x.v) } }, antes.n);
  const C = v => Math.round(v * 100);
  regra('CSV: valores guardados a 2 casas (0,10 0,20 19,99×3 12,35 1234,56)', JSON.stringify(dep.v) === '[0.1,0.2,19.99,19.99,19.99,12.35,1234.56]');
  regra('CSV: saídas do mês sobem exatamente 72,62 € e entradas 1234,56 €', C(dep.C) - C(antes.C) === 7262 && C(dep.E) - C(antes.E) === 123456);
}

// regra 'totais batem certo ao cêntimo': para cada mês, os totais da app são iguais à soma
// independente de cada linha em cêntimos, e cada total tem no máximo 2 casas decimais
const cents = await pg.evaluate(() => {
  const a = window.__APP, falhas = [];
  const C = v => Math.round((+v || 0) * 100), dec2 = v => !/\.\d{3,}/.test(String(v));
  const hasV = x => x && x.v != null && x.v !== '', val = (p, x) => hasV(x) ? +x.v : p;
  const paid = (p, x) => !x ? 0 : x.ok ? (hasV(x) ? +x.v : p) : (hasV(x) ? +x.v : 0);
  a.M.forEach(m => {
    const s = a.st(m.k), r = a.calc(m); let E = 0, ER = 0, Cc = 0, CP = 0;
    m.e.forEach(e => { E += C(val(e[3], s.i[e[0]])); ER += C(paid(e[3], s.i[e[0]])) });
    m.c.forEach(q => { Cc += C(val(q[4], s.i[q[0]])); CP += C(paid(q[4], s.i[q[0]])) });
    s.x.forEach(x => { const t = x.t === 'e' || x.t === 'c' ? x.t : (x.c === 'Entradas' ? 'e' : 'c'); if (t === 'e') { E += C(x.v); ER += x.ok ? C(x.v) : 0 } else { Cc += C(x.v); CP += x.ok ? C(x.v) : 0 } });
    const ok = C(r.E) === E && C(r.ER) === ER && C(r.C) === Cc && C(r.CP) === CP && ['E', 'ER', 'C', 'CP', 'np', 'd'].every(k => dec2(r[k]));
    if (!ok) falhas.push(m.k + ': ' + JSON.stringify(r));
  });
  return { meses: a.M.length, falhas };
});
regra(`totais batem certo ao cêntimo (${cents.meses} meses)`, cents.meses > 0 && cents.falhas.length === 0);
if (cents.falhas.length) errs.push('meses com totais errados: ' + cents.falhas.slice(0, 3).join(' | '));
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
