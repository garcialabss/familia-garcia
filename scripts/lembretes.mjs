// Envia os lembretes da app Família Garcia (corre no GitHub a cada 15 minutos).
// - às 9h (Lisboa): contas que vencem daqui a 2 dias ou hoje; no dia 1, o resumo do mês
// - a qualquer hora: avisa quando o outro paga ou lança alguma coisa
// No GitHub autentica-se sem chave (Workload Identity); em último caso aceita o segredo FIREBASE_SA.
import admin from 'firebase-admin';
const SA = process.env.FIREBASE_SA;
admin.initializeApp(SA ? { credential: admin.credential.cert(JSON.parse(SA)) } : { credential: admin.credential.applicationDefault(), projectId: 'familia-garcia-9fc6a' });
const db = admin.firestore(), fcm = admin.messaging();
const URL_APP = 'https://garcialabss.github.io/familia-garcia/';
const fmt = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const now = Date.now();
const P = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now)).map(x => [x.type, x.value]));
const today = `${P.year}-${P.month}-${P.day}`, hour = +P.hour, day = +P.day, mk = `${P.year}-${P.month}`;
const pm = (() => { let y = +P.year, m = +P.month - 1; if (!m) { m = 12; y-- } return `${y}-${String(m).padStart(2, '0')}` })();

const est = (await db.doc('avisos/_estado').get()).data() || {};
const desde = est.ultimo || now - 15 * 60 * 1000;
const users = {}; (await db.collection('avisos').get()).docs.forEach(d => { if (d.id !== '_estado') { const v = d.data(); if (v.ativo !== false && (v.tokens || []).length) users[d.id] = v } });
const nomes = {}; (await db.collection('pessoas').get()).docs.forEach(d => nomes[d.id] = d.data().nome || 'Alguém');
const plano = JSON.parse((await db.doc('config/plano').get()).data().json);
const dias = ((await db.doc('config/dias').get()).data() || {}).d || {};
const caixa = {}; const add = (uid, m) => (caixa[uid] = caixa[uid] || []).push(m);

// 1) o que o outro fez desde a última volta
for (const k of [pm, mk]) {
  const m = plano.months.find(q => q.k === k), s = (await db.doc('meses/' + k).get()).data(); if (!m || !s) continue;
  const ev = [];
  for (const [id, o] of Object.entries(s.i || {})) if (o.ok && o.by && +o.t > desde) { const c = m.c.find(q => q[0] === id), e = m.e.find(q => q[0] === id); if (c || e) ev.push({ by: o.by, t: `${e ? 'recebeu' : 'pagou'} ${c ? c[2] : e[1]}`, v: o.v != null && o.v !== '' ? +o.v : (c ? c[4] : e[3]) }) }
  for (const x of s.x || []) if (x.by && +x.ts > desde && +x.ts <= now) ev.push({ by: x.by, t: `lançou "${x.n}"`, v: +x.v });
  for (const uid of Object.keys(users)) { const mine = ev.filter(e => e.by !== uid); const by = [...new Set(mine.map(e => e.by))];
    for (const b of by) { const L = mine.filter(e => e.by === b); const n = nomes[b] || 'Alguém';
      add(uid, L.length === 1 ? { title: `${n} ${L[0].t} ✓`, body: fmt(L[0].v), tag: 'mov' } : { title: `${n} fez ${L.length} movimentos`, body: L.map(e => `${e.t} · ${fmt(e.v)}`).join('\n'), tag: 'mov' }) } }
}

// 2) lembretes do dia (uma vez por dia, a partir das 9h)
let diario = est.diario || '';
if (hour >= 9 && diario !== today) {
  // meses antes do início do plano (ex.: dez 2026) usam as contas do primeiro mês do plano
  diario = today; const m = plano.months.find(q => q.k === mk) || (mk < plano.months[0].k ? plano.months[0] : null);
  if (m) { const s = (await db.doc('meses/' + mk).get()).data() || { i: {}, x: [] }; const val = c => { const o = (s.i || {})[c[0]]; return o && o.v != null && o.v !== '' ? +o.v : c[4] };
    const open = m.c.filter(c => !((s.i || {})[c[0]] || {}).ok);
    const ult = new Date(+P.year, +P.month, 0).getDate();
    const hoje = open.filter(c => dias[c[0]] === day || (day === ult && dias[c[0]] > ult)), dois = open.filter(c => dias[c[0]] === day + 2);
    const msgs = [];
    if (day === 1) { const tot = open.reduce((a, c) => a + val(c), 0); msgs.push({ title: `Começou ${m.n || mk} 📅`, body: `Este mês há ${open.length} contas para pagar, no total de ${fmt(tot)}.`, tag: 'mes' }) }
    if (hoje.length) msgs.push({ title: hoje.length === 1 ? `Hoje vence ${hoje[0][2]}` : `Hoje vencem ${hoje.length} contas`, body: hoje.map(c => `${c[2]} · ${fmt(val(c))}`).join('\n'), tag: 'hoje' });
    if (dois.length) msgs.push({ title: dois.length === 1 ? `Daqui a 2 dias vence ${dois[0][2]}` : `Daqui a 2 dias vencem ${dois.length} contas`, body: dois.map(c => `${c[2]} · ${fmt(val(c))}`).join('\n'), tag: 'breve' });
    for (const uid of Object.keys(users)) msgs.forEach(x => add(uid, x)) }
}

// 3) enviar
let env = 0, fal = 0;
for (const [uid, L] of Object.entries(caixa)) for (const x of L) {
  const r = await fcm.sendEachForMulticast({ tokens: users[uid].tokens, data: { title: x.title, body: x.body, tag: x.tag, url: './' }, webpush: { headers: { Urgency: 'high', TTL: '86400' }, fcmOptions: { link: URL_APP } } });
  env += r.successCount; fal += r.failureCount;
}
await db.doc('avisos/_estado').set({ ultimo: now, diario }, { merge: true });
console.log(`Enviados: ${env} · falharam: ${fal}`);
