// Família Garcia · leitura dos dados para os lembretes (roadmap #7).
// A app lê o formato novo quando config/app.lerNovo = true; os lembretes seguem o mesmo interruptor:
//   formato novo:   plano/geral (lista dos meses) + plano/geral/meses/{AAAA-MM} (plano do mês, i e x)
//   formato antigo: config/plano {json} + meses/{AAAA-MM} {i, x}   (continua a ser gravado e serve de reserva)
// Se o formato novo estiver incompleto ou falhar, usa o antigo e escreve no registo porquê.
// As conversões são as mesmas do repositorios.js da app (novoParaMes, novoParaEstado).

export const MESES = 'plano/geral/meses';

// ---------- conversão do formato novo (igual a repositorios.js) ----------
const BASE = { e: ['nome', 'quem', 'v', 'nota'], c: ['cat', 'nome', 'quem', 'v', 'nota'] };
const ordem = mp => Object.entries(mp || {}).sort((a, b) => ((a[1] && a[1].o) || 0) - ((b[1] && b[1].o) || 0) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
function itemParaTuplo(id, r, tipo) {
  const a = [id, ...BASE[tipo].map(f => (r[f] === undefined ? null : r[f]))];
  if (r.restoJ) a.push(...JSON.parse(r.restoJ));
  return a.slice(0, r.n == null ? a.length : r.n);
}
export function novoParaMes(d) {
  const m = { k: d.k };
  if ('n' in d) m.n = d.n;
  if ('note' in d) m.note = d.note;
  m.e = ordem(d.e).map(([id, r]) => itemParaTuplo(id, r, 'e'));
  m.c = ordem(d.c).map(([id, r]) => itemParaTuplo(id, r, 'c'));
  if (d.outrosJ) Object.assign(m, JSON.parse(d.outrosJ));
  return m;
}
export function novoParaEstado(d) {
  d = d || {};
  const x = Object.entries(d.x || {})
    .sort((a, b) => (a[1]._o || 0) - (b[1]._o || 0) || (a[0] < b[0] ? -1 : 1))
    .map(([, q]) => { const r = { ...q }; delete r._o; return r; });
  return { i: JSON.parse(JSON.stringify(d.i || {})), x };
}

// ---------- leitura ----------
export async function usaNovo(db) {
  try { const s = await db.doc('config/app').get(); return !!(s.exists && (s.data() || {}).lerNovo === true); } catch (e) { return false; }
}
async function planoAntigo(db) { return JSON.parse((await db.doc('config/plano').get()).data().json).months; }
async function planoNovo(db) {
  const g = await db.doc('plano/geral').get();
  if (!g.exists || !Array.isArray((g.data() || {}).meses)) throw new Error('plano/geral sem a lista dos meses');
  const q = await db.collection(MESES).get(), docs = {};
  q.docs.forEach(d => { docs[d.id] = d.data(); });
  return g.data().meses.map(k => { if (!docs[k] || !docs[k].e) throw new Error('falta o plano do mês ' + k); return novoParaMes(docs[k]); });
}
// meses do plano: [{k, n, e:[[id,nome,quem,v,…]], c:[[id,cat,nome,quem,v,…]]}]
export async function lerMeses(db, novo) {
  if (novo) { try { return { meses: await planoNovo(db), fonte: 'novo' }; } catch (e) { console.warn('formato novo incompleto, uso o antigo:', e.message); } }
  return { meses: await planoAntigo(db), fonte: 'antigo' };
}
// estado de um mês: {i:{id:{ok,v,by,t}}, x:[…]}
export async function lerEstado(db, k, novo) {
  if (novo) {
    try { const s = await db.doc(MESES + '/' + k).get(); if (s.exists && s.data().i) return novoParaEstado(s.data()); } catch (e) { console.warn('estado novo de ' + k + ' falhou, uso o antigo:', e.message); }
  }
  return (await db.doc('meses/' + k).get()).data() || { i: {}, x: [] };
}

// ---------- o que dizer (funções puras, testadas em tests/lembretes.mjs) ----------
export const fmt = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

// lembrete das 9h: m = mês do plano, s = estado do mês, dias = {id: dia}, day = dia de hoje, ult = último dia do mês
export function mensagensDiarias(m, s, dias, day, ult) {
  const val = c => { const o = (s.i || {})[c[0]]; return o && o.v != null && o.v !== '' ? +o.v : c[4]; };
  const open = m.c.filter(c => !((s.i || {})[c[0]] || {}).ok);
  const hoje = open.filter(c => dias[c[0]] === day || (day === ult && dias[c[0]] > ult));
  const dois = open.filter(c => dias[c[0]] === day + 2);
  const msgs = [];
  if (day === 1) { const tot = open.reduce((a, c) => a + val(c), 0); msgs.push({ title: `Começou ${m.n || 'o mês'} 📅`, body: `Este mês há ${open.length} contas para pagar, no total de ${fmt(tot)}.`, tag: 'mes' }); }
  if (hoje.length) msgs.push({ title: hoje.length === 1 ? `Hoje vence ${hoje[0][2]}` : `Hoje vencem ${hoje.length} contas`, body: hoje.map(c => `${c[2]} · ${fmt(val(c))}`).join('\n'), tag: 'hoje' });
  if (dois.length) msgs.push({ title: dois.length === 1 ? `Daqui a 2 dias vence ${dois[0][2]}` : `Daqui a 2 dias vencem ${dois.length} contas`, body: dois.map(c => `${c[2]} · ${fmt(val(c))}`).join('\n'), tag: 'breve' });
  return msgs;
}

// aviso de movimento: o que mudou entre dois estados do mesmo mês (só pagamentos e lançamentos dos últimos 10 min)
export function movimentos(m, antes, depois, agora) {
  const recente = t => +t > agora - 10 * 60 * 1000; // ignora restauros e importações antigas
  const evs = [];
  for (const [id, o] of Object.entries(depois.i || {})) {
    const p = (antes.i || {})[id] || {};
    if (o.ok && !p.ok && o.by && recente(o.t)) {
      const c = m.c.find(q => q[0] === id), e = m.e.find(q => q[0] === id); if (!c && !e) continue;
      evs.push({ by: o.by, t: `${e ? 'recebeu' : 'pagou'} ${c ? c[2] : e[1]}`, v: o.v != null && o.v !== '' ? +o.v : (c ? c[4] : e[3]) });
    }
  }
  const bx = new Set((antes.x || []).map(x => x.id));
  for (const x of depois.x || []) if (!bx.has(x.id) && x.by && recente(x.ts)) evs.push({ by: x.by, t: `lançou "${x.n}"`, v: +x.v });
  return evs;
}
