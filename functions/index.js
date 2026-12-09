// Família Garcia · lembretes no Firebase
// - avisoMovimento: assim que alguém paga ou lança alguma coisa, o outro recebe aviso (segundos)
// - lembretesDiarios: todos os dias às 9h (Lisboa) avisa das contas que vencem hoje e daqui a 2 dias;
//   no dia 1, envia o resumo do mês
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { setGlobalOptions } from 'firebase-functions/v2';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

setGlobalOptions({ region: 'europe-west1', maxInstances: 2, memory: '256MiB' });
initializeApp();
const db = getFirestore(), fcm = getMessaging();
const URL_APP = 'https://garcialabss.github.io/familia-garcia/';
const fmt = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

async function utilizadores() {
  const u = {}; (await db.collection('avisos').get()).docs.forEach(d => { if (d.id !== '_estado') { const v = d.data(); if (v.ativo !== false && (v.tokens || []).length) u[d.id] = v } });
  return u;
}
async function nomes() { const n = {}; (await db.collection('pessoas').get()).docs.forEach(d => n[d.id] = d.data().nome || 'Alguém'); return n }
async function plano() { return JSON.parse((await db.doc('config/plano').get()).data().json) }
async function enviar(tokens, x) {
  if (!tokens || !tokens.length) return;
  const r = await fcm.sendEachForMulticast({ tokens, data: { title: x.title, body: x.body, tag: x.tag || 'fg', url: './' }, webpush: { headers: { Urgency: 'high', TTL: '86400' }, fcmOptions: { link: URL_APP } } });
  console.log(`${x.title} → ok ${r.successCount}, falhou ${r.failureCount}`);
}

// ---------- 1) quando o outro paga ou lança ----------
export const avisoMovimento = onDocumentWritten('meses/{k}', async ev => {
  const antes = ev.data?.before?.exists ? ev.data.before.data() : { i: {}, x: [] };
  const depois = ev.data?.after?.exists ? ev.data.after.data() : null;
  if (!depois) return;
  const k = ev.params.k, agora = Date.now(), recente = t => +t > agora - 10 * 60 * 1000; // ignora restauros e importações antigas
  const P = await plano(); const m = P.months.find(q => q.k === k) || P.months[0];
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
  if (!evs.length) return;
  const [U, N] = await Promise.all([utilizadores(), nomes()]);
  for (const [uid, u] of Object.entries(U)) {
    const mine = evs.filter(e => e.by !== uid);
    for (const b of [...new Set(mine.map(e => e.by))]) {
      const L = mine.filter(e => e.by === b), n = N[b] || 'Alguém';
      await enviar(u.tokens, L.length === 1 ? { title: `${n} ${L[0].t} ✓`, body: fmt(L[0].v), tag: 'mov' } : { title: `${n} fez ${L.length} movimentos`, body: L.map(e => `${e.t} · ${fmt(e.v)}`).join('\n'), tag: 'mov' });
    }
  }
});

// ---------- 2) lembretes diários às 9h ----------
export const lembretesDiarios = onSchedule({ schedule: '0 9 * * *', timeZone: 'Europe/Lisbon' }, async () => {
  const P0 = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const day = +P0.day, mk = `${P0.year}-${P0.month}`, ult = new Date(+P0.year, +P0.month, 0).getDate();
  const P = await plano();
  const m = P.months.find(q => q.k === mk) || (mk < P.months[0].k ? P.months[0] : null); // antes do plano usa o 1.º mês
  if (!m) return;
  const dias = ((await db.doc('config/dias').get()).data() || {}).d || {};
  const s = (await db.doc('meses/' + mk).get()).data() || { i: {}, x: [] };
  const val = c => { const o = (s.i || {})[c[0]]; return o && o.v != null && o.v !== '' ? +o.v : c[4] };
  const open = m.c.filter(c => !((s.i || {})[c[0]] || {}).ok);
  const hoje = open.filter(c => dias[c[0]] === day || (day === ult && dias[c[0]] > ult));
  const dois = open.filter(c => dias[c[0]] === day + 2);
  const msgs = [];
  if (day === 1) { const tot = open.reduce((a, c) => a + val(c), 0); msgs.push({ title: `Começou ${m.n || 'o mês'} 📅`, body: `Este mês há ${open.length} contas para pagar, no total de ${fmt(tot)}.`, tag: 'mes' }) }
  if (hoje.length) msgs.push({ title: hoje.length === 1 ? `Hoje vence ${hoje[0][2]}` : `Hoje vencem ${hoje.length} contas`, body: hoje.map(c => `${c[2]} · ${fmt(val(c))}`).join('\n'), tag: 'hoje' });
  if (dois.length) msgs.push({ title: dois.length === 1 ? `Daqui a 2 dias vence ${dois[0][2]}` : `Daqui a 2 dias vencem ${dois.length} contas`, body: dois.map(c => `${c[2]} · ${fmt(val(c))}`).join('\n'), tag: 'breve' });
  const U = await utilizadores();
  for (const u of Object.values(U)) for (const x of msgs) await enviar(u.tokens, x);
  await db.doc('avisos/_estado').set({ diario: `${P0.year}-${P0.month}-${P0.day}`, porFuncao: Date.now() }, { merge: true });
});
