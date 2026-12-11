// Testes às regras novas do roadmap #7 (firestore.novo.rules), corridos no emulador.
// Junto com tests/regras.test.mjs (corrido com REGRAS=firestore.novo.rules) provam que as regras novas
// mantêm tudo o que as atuais fazem e só abrem as coleções do modelo novo, com campos validados e sem apagar.
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

const FAM = 'yPq2QS6pAIhdwlz47oqUkCdF6r83', FAM2 = 'i9eynLgfRlekBVGxcsF1w9fdBLU2';
let env, a, b, x;
const c = (uid, o) => ({ ...o, updatedAt: serverTimestamp(), updatedBy: uid });
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-familia-novo', firestore: { rules: readFileSync('firestore.novo.rules', 'utf8'), host: '127.0.0.1', port: 8085 } });
  a = env.authenticatedContext(FAM).firestore();
  b = env.authenticatedContext(FAM2).firestore();
  x = env.authenticatedContext('estranho').firestore();
});
after(() => env.cleanup());

test('config/app: interruptor e versão, com carimbo', async () => {
  await assertSucceeds(setDoc(doc(a, 'config/app'), c(FAM, { schemaVersion: 2, lerNovo: false })));
  await assertSucceeds(setDoc(doc(b, 'config/app'), c(FAM2, { schemaVersion: 2, lerNovo: true, migradoEm: serverTimestamp() })));
  await assertFails(setDoc(doc(a, 'config/app'), { schemaVersion: 2, lerNovo: false }));
  await assertFails(setDoc(doc(a, 'config/app'), c(FAM2, { schemaVersion: 2, lerNovo: false })));
  await assertFails(setDoc(doc(a, 'config/app'), c(FAM, { schemaVersion: 2, lerNovo: 'sim' })));
  await assertFails(setDoc(doc(a, 'config/app'), c(FAM, { schemaVersion: 2, lerNovo: false, admin: true })));
  await assertFails(setDoc(doc(a, 'config/outro'), c(FAM, { a: 1 })));
});
test('plano/geral: campos conhecidos', async () => {
  await assertSucceeds(setDoc(doc(a, 'plano/geral'), c(FAM, { meses: ['2027-01'], dividas: ['c'], fases: [{ nome: 'F', ids: ['a1'] }], I: [1], L: [2], GRP: {}, who: ['A'], K: { rate: 0.1 }, _tipo: 'familia-garcia-plano' })));
  await assertFails(setDoc(doc(a, 'plano/geral'), c(FAM, { meses: ['2027-01'], estranho: 1 })));
  await assertFails(setDoc(doc(a, 'plano/geral'), c(FAM, { meses: 'nao' })));
  await assertFails(setDoc(doc(a, 'plano/outro'), c(FAM, { meses: [] })));
  await assertSucceeds(setDoc(doc(a, 'plano/acoes'), { d: { a1: true } }));
});
test('meses do plano: um documento por mês, gravação por campo', async () => {
  await assertSucceeds(setDoc(doc(a, 'plano/geral/meses/2027-01'), c(FAM, { k: '2027-01', n: 'Jan 2027', o: 0, e: {}, c: {}, i: {}, x: {} })));
  await assertSucceeds(updateDoc(doc(b, 'plano/geral/meses/2027-01'), { 'i.c1': { ok: true, v: null, by: FAM2, t: 1 }, updatedAt: serverTimestamp(), updatedBy: FAM2 }));
  await assertFails(updateDoc(doc(b, 'plano/geral/meses/2027-01'), { 'i.c1': { ok: false } }));
  await assertFails(setDoc(doc(a, 'plano/geral/meses/2027-02'), c(FAM, { k: '2027-03' })));
  await assertFails(setDoc(doc(a, 'plano/geral/meses/abc'), c(FAM, { k: 'abc' })));
  await assertFails(setDoc(doc(a, 'plano/geral/meses/2027-04'), c(FAM, { k: '2027-04', i: [] })));
  await assertFails(setDoc(doc(a, 'plano/outro/meses/2027-01'), c(FAM, { k: '2027-01' })));
});
test('dívidas e metas: tipos validados', async () => {
  await assertSucceeds(setDoc(doc(a, 'dividas/carro'), c(FAM, { nome: 'Carro', saldo: 1000.5, prestacao: 141.39, nota: null, o: 0, n: 5 })));
  await assertFails(setDoc(doc(a, 'dividas/carro'), c(FAM, { nome: 'Carro', saldo: 'mil' })));
  await assertSucceeds(setDoc(doc(a, 'metas/a1'), c(FAM, { fase: 'Fase 1', faseO: 0, o: 0, nome: 'Ação', ganho: '+10 €', feito: false, n: 3 })));
  await assertSucceeds(setDoc(doc(b, 'metas/a2'), c(FAM2, { feito: true })));
  await assertFails(setDoc(doc(a, 'metas/a1'), c(FAM, { feito: 'sim' })));
  await assertFails(setDoc(doc(a, 'metas/a1'), c(FAM, { feito: true, outro: 1 })));
});
test('modelo novo: nada se apaga e estranhos não entram', async () => {
  for (const p of ['config/app', 'plano/geral', 'plano/geral/meses/2027-01', 'dividas/carro', 'metas/a1']) {
    await assertFails(deleteDoc(doc(a, p)));
    await assertFails(getDoc(doc(x, p)));
  }
  await assertFails(setDoc(doc(x, 'metas/a9'), c('estranho', { feito: true })));
  await assertSucceeds(getDoc(doc(b, 'plano/geral/meses/2027-01')));
});
