// Família Garcia · lembretes no Firebase
// - avisoMovimentoNovo: assim que alguém paga ou lança alguma coisa, o outro recebe aviso (segundos)
// - lembretesDiarios: todos os dias às 9h (Lisboa) avisa das contas que vencem hoje e daqui a 2 dias;
//   no dia 1, envia o resumo do mês
// Os dados vêm do formato novo quando config/app.lerNovo = true, com o antigo como reserva (ver dados.js).
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { setGlobalOptions } from 'firebase-functions/v2';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { usaNovo, lerMeses, lerEstado, mensagensDiarias, movimentos, novoParaMes, novoParaEstado, MESES, fmt } from './dados.js';

setGlobalOptions({ region: 'europe-west1', maxInstances: 2, memory: '256MiB' });
initializeApp();
const db = getFirestore(), fcm = getMessaging();
const URL_APP = 'https://garcialabss.github.io/familia-garcia/';

async function utilizadores() {
  const u = {}; (await db.collection('avisos').get()).docs.forEach(d => { if (d.id !== '_estado') { const v = d.data(); if (v.ativo !== false && (v.tokens || []).length) u[d.id] = v } });
  return u;
}
async function nomes() { const n = {}; (await db.collection('pessoas').get()).docs.forEach(d => n[d.id] = d.data().nome || 'Alguém'); return n }
async function enviar(tokens, x) {
  if (!tokens || !tokens.length) return;
  const r = await fcm.sendEachForMulticast({ tokens, data: { title: x.title, body: x.body, tag: x.tag || 'fg', url: './' }, webpush: { headers: { Urgency: 'high', TTL: '86400' }, fcmOptions: { link: URL_APP } } });
  console.log(`${x.title} → ok ${r.successCount}, falhou ${r.failureCount}`);
}

// ---------- 1) quando o outro paga ou lança ----------
// Acionado pelo formato novo (plano/geral/meses/{k}); substituiu o avisoMovimento, que era acionado por meses/{k}.
// O documento do mês traz o plano desse mês (e, c) e o estado (i, x); um mês sem plano usa o plano geral.
export const avisoMovimentoNovo = onDocumentWritten(MESES + '/{k}', async ev => {
  const dDepois = ev.data?.after?.exists ? ev.data.after.data() : null;
  if (!dDepois) return;
  const dAntes = ev.data?.before?.exists ? ev.data.before.data() : {};
  const antes = novoParaEstado(dAntes), depois = novoParaEstado(dDepois);
  if (JSON.stringify(antes) === JSON.stringify(depois)) return; // só mudou o plano do mês (ajustes), não há movimentos
  const k = ev.params.k;
  let m = dDepois.e && dDepois.c ? novoParaMes(dDepois) : null;
  if (!m) { const { meses } = await lerMeses(db, true); m = meses.find(q => q.k === k) || meses[0]; }
  const evs = movimentos(m, antes, depois, Date.now());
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
  const novo = await usaNovo(db);
  const { meses, fonte } = await lerMeses(db, novo);
  const m = meses.find(q => q.k === mk) || (mk < meses[0].k ? meses[0] : null); // antes do plano usa o 1.º mês
  if (!m) return;
  const dias = ((await db.doc('config/dias').get()).data() || {}).d || {};
  const s = await lerEstado(db, mk, fonte === 'novo');
  const msgs = mensagensDiarias(m, s, dias, day, ult);
  const U = await utilizadores();
  for (const u of Object.values(U)) for (const x of msgs) await enviar(u.tokens, x);
  await db.doc('avisos/_estado').set({ diario: `${P0.year}-${P0.month}-${P0.day}`, porFuncao: Date.now(), formato: fonte }, { merge: true });
});
