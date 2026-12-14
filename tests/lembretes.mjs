// Lembretes (functions/dados.js): lidos do formato novo têm de dar EXATAMENTE as mesmas mensagens que lidos do antigo,
// para todos os meses e dias do plano de exemplo, com pagamentos e lançamentos ao acaso; e se o formato novo faltar
// ou estiver incompleto, usam o antigo. Corre sem rede: o Firestore é simulado em memória.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { usaNovo, lerMeses, lerEstado, mensagensDiarias, movimentos, novoParaMes, novoParaEstado } from '../functions/dados.js';

// o mesmo código de conversão que a app usa para gravar o formato novo
globalThis.window = globalThis;
await import('../repositorios.js');
const { planoParaNovo, estadoParaNovo } = globalThis.__REPO.puro;

const D = JSON.parse(readFileSync(new URL('./plano-exemplo.json', import.meta.url), 'utf8'));
let semente = 7; const acaso = () => (semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648;

function fakeDb(docs) {
  const snap = (id, d) => ({ id, exists: d !== undefined, data: () => (d === undefined ? undefined : JSON.parse(JSON.stringify(d))) });
  return {
    doc: p => ({ get: async () => snap(p.split('/').pop(), docs[p]) }),
    collection: c => ({ get: async () => ({ docs: Object.keys(docs).filter(p => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/')).map(p => snap(p.slice(c.length + 1), docs[p])) }) }),
  };
}

// estados dos meses ao acaso: contas pagas (com e sem valor diferente) e lançamentos extra
const estados = {}, dias = {};
for (const m of D.months) {
  const i = {}, x = [];
  for (const c of m.c) { const r = acaso(); if (r < 0.3) i[c[0]] = { ok: true, by: 'U1', t: 1 }; else if (r < 0.4) i[c[0]] = { ok: true, v: Math.round(acaso() * 50000) / 100, by: 'U2', t: 2 }; else if (r < 0.5) i[c[0]] = { ok: false, v: Math.round(acaso() * 9000) / 100 }; dias[c[0]] = 1 + Math.floor(acaso() * 31); }
  for (const e of m.e) if (acaso() < 0.5) i[e[0]] = { ok: true, by: 'U1', t: 3 };
  const n = Math.floor(acaso() * 4); for (let j = 0; j < n; j++) x.push({ id: 'x' + m.k + j, t: 'c', n: 'extra ' + j, v: Math.round(acaso() * 10000) / 100, c: 'Dia a dia', ok: acaso() < 0.5, by: 'U1', ts: 5 });
  estados[m.k] = { i, x };
}

const antigo = { 'config/plano': { json: JSON.stringify(D) }, 'config/dias': { d: dias } };
for (const [k, s] of Object.entries(estados)) antigo['meses/' + k] = s;
const N = planoParaNovo(D), novo = { 'plano/geral': N.geral, 'config/app': { lerNovo: true } };
for (const [k, m] of Object.entries(N.meses)) { const s = estadoParaNovo(estados[k]); novo['plano/geral/meses/' + k] = { ...m, i: s.i, x: s.x }; }
for (const [id, d] of Object.entries(N.dividas)) novo['dividas/' + id] = d;

let ok = 0; const passo = async (nome, f) => { await f(); ok++; console.log('✓', nome); };

const dbA = fakeDb(antigo), dbN = fakeDb({ ...antigo, ...novo });
await passo('o interruptor lerNovo é respeitado', async () => {
  assert.equal(await usaNovo(dbA), false); assert.equal(await usaNovo(dbN), true);
  assert.equal((await lerMeses(dbN, false)).fonte, 'antigo');
});
const A = await lerMeses(dbA, false), B = await lerMeses(dbN, true);
await passo('o plano lido do formato novo é igual ao antigo', async () => {
  assert.equal(B.fonte, 'novo');
  assert.deepEqual(B.meses.map(m => ({ k: m.k, n: m.n, e: m.e, c: m.c })), A.meses.map(m => ({ k: m.k, n: m.n, e: m.e, c: m.c })));
});
await passo('o estado de cada mês lido do formato novo é igual ao antigo', async () => {
  for (const m of D.months) assert.deepEqual(await lerEstado(dbN, m.k, true), await lerEstado(dbA, m.k, false), m.k);
});
let total = 0;
await passo('lembretes das 9h iguais em todos os dias de todos os meses', async () => {
  for (const m of D.months) {
    const [y, mo] = m.k.split('-').map(Number), ult = new Date(y, mo, 0).getDate();
    const sA = await lerEstado(dbA, m.k, false), sN = await lerEstado(dbN, m.k, true);
    const mA = A.meses.find(q => q.k === m.k), mN = B.meses.find(q => q.k === m.k);
    for (let day = 1; day <= ult; day++) { const a = mensagensDiarias(mA, sA, dias, day, ult); assert.deepEqual(mensagensDiarias(mN, sN, dias, day, ult), a, m.k + ' dia ' + day); total += a.length; }
  }
  assert.ok(total > 20, 'o teste quase não gerou lembretes (' + total + ')');
  console.log('   ' + total + ' lembretes comparados');
});
await passo('avisos de movimento iguais (pagar, receber, lançar)', async () => {
  const agora = 10_000_000;
  for (const m of D.months) {
    const depois = { i: {}, x: [{ id: 'nx', n: 'café', v: 1.2, by: 'U2', ts: agora - 1000 }] };
    m.c.slice(0, 3).forEach((c, j) => { depois.i[c[0]] = { ok: true, by: 'U1', t: agora - 500, ...(j === 1 ? { v: 9.99 } : {}) }; });
    if (m.e[0]) depois.i[m.e[0][0]] = { ok: true, by: 'U2', t: agora - 100 };
    const a = movimentos(A.meses.find(q => q.k === m.k), { i: {}, x: [] }, depois, agora);
    assert.deepEqual(movimentos(B.meses.find(q => q.k === m.k), { i: {}, x: [] }, depois, agora), a, m.k);
    assert.ok(a.length >= 2);
  }
});
await passo('aviso de movimento acionado pelo formato novo = acionado pelo antigo', async () => {
  // o avisoMovimentoNovo recebe os documentos de plano/geral/meses/{k} (antes e depois) tal como a app os grava
  const agora = 20_000_000;
  for (const m of D.months) {
    const antesOld = estados[m.k], depoisOld = JSON.parse(JSON.stringify(antesOld));
    m.c.forEach((c, j) => { if (j % 3 === 0 && !(depoisOld.i[c[0]] || {}).ok) depoisOld.i[c[0]] = { ok: true, by: j % 2 ? 'U1' : 'U2', t: agora - 1000, ...(j % 4 === 0 ? { v: 12.5 } : {}) }; });
    if (m.e[0]) depoisOld.i[m.e[0][0]] = { ok: true, by: 'U2', t: agora - 50 };
    depoisOld.x.push({ id: 'novo-' + m.k, t: 'c', n: 'mercado', v: 23.4, c: 'Dia a dia', ok: true, by: 'U1', ts: agora - 10 });
    const planoMes = N.meses[m.k];
    const docAntes = { ...planoMes, ...estadoParaNovo(antesOld) }, docDepois = { ...planoMes, ...estadoParaNovo(depoisOld) };
    const velho = movimentos(A.meses.find(q => q.k === m.k), antesOld, depoisOld, agora);
    const novoEvs = movimentos(novoParaMes(docDepois), novoParaEstado(docAntes), novoParaEstado(docDepois), agora);
    assert.deepEqual(novoEvs, velho, m.k);
    assert.ok(velho.length >= 2, m.k + ': poucos movimentos no teste');
    // um ajuste ao plano do mês (sem pagamentos) não gera avisos
    assert.equal(JSON.stringify(novoParaEstado(docAntes)), JSON.stringify(novoParaEstado({ ...docAntes, n: 'outro nome' })));
  }
});
await passo('formato novo incompleto (falta um mês) → usa o antigo', async () => {
  const k = D.months[3].k, sem = { ...antigo, ...novo }; delete sem['plano/geral/meses/' + k];
  const r = await lerMeses(fakeDb(sem), true); assert.equal(r.fonte, 'antigo'); assert.deepEqual(r.meses, A.meses);
  assert.deepEqual(await lerEstado(fakeDb(sem), k, true), estados[k]);
});
await passo('sem plano/geral → usa o antigo', async () => {
  const sem = { ...antigo, 'config/app': { lerNovo: true } };
  assert.equal((await lerMeses(fakeDb(sem), true)).fonte, 'antigo');
});
console.log(`\n${ok} passos ok, 0 problemas`);
