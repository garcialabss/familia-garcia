// Testes às regras do Firestore (firestore.rules), corridos no emulador pelo GitHub Actions.
// Confirmam que a família lê e grava o que a app precisa, e que nada pode ser apagado nem aberto a estranhos.
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const FAM = 'yPq2QS6pAIhdwlz47oqUkCdF6r83', FAM2 = 'i9eynLgfRlekBVGxcsF1w9fdBLU2';
let env, a, b, x, anon;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-familia', firestore: { rules: readFileSync(process.env.REGRAS || 'firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 } });
  await env.withSecurityRulesDisabled(async c => {
    const d = c.firestore();
    await setDoc(doc(d, 'historico/h1'), { t: 1, by: 'Pessoa1' });
    await setDoc(doc(d, 'avisos/_estado'), { ultimo: 1 });
  });
  a = env.authenticatedContext(FAM).firestore();
  b = env.authenticatedContext(FAM2).firestore();
  x = env.authenticatedContext('estranho').firestore();
  anon = env.unauthenticatedContext().firestore();
});
after(() => env.cleanup());

test('a família lê e grava o plano, os meses e o fundo', async () => {
  await assertSucceeds(setDoc(doc(a, 'config/plano'), { json: '{}' }));
  await assertSucceeds(getDoc(doc(b, 'config/plano')));
  await assertSucceeds(setDoc(doc(a, 'meses/2027-01'), { i: {} }));
  await assertSucceeds(setDoc(doc(b, 'brasil/fundo'), { l: [] }));
  await assertSucceeds(setDoc(doc(a, 'plano/acoes'), { d: {} }));
});
test('estranhos e anónimos não leem nem gravam', async () => {
  await assertFails(getDoc(doc(x, 'config/plano')));
  await assertFails(getDoc(doc(anon, 'meses/2027-01')));
  await assertFails(setDoc(doc(x, 'meses/2027-02'), { i: {} }));
});
test('nada pode ser apagado', async () => {
  await assertFails(deleteDoc(doc(a, 'meses/2027-01')));
  await assertFails(deleteDoc(doc(a, 'historico/h1')));
  await assertFails(deleteDoc(doc(a, 'config/plano')));
});
test('coleções e ids fora da lista ficam fechados', async () => {
  await assertFails(setDoc(doc(a, 'teste/x'), { a: 1 }));
  await assertFails(setDoc(doc(a, 'config/outro'), { a: 1 }));
  await assertFails(setDoc(doc(a, 'meses/abc'), { i: {} }));
});
test('histórico: só acrescentar ou marcar como desfeita', async () => {
  await assertSucceeds(setDoc(doc(a, 'historico/h2'), { t: 2 }));
  await assertSucceeds(updateDoc(doc(a, 'historico/h1'), { desfeita: true }));
  await assertFails(updateDoc(doc(a, 'historico/h1'), { by: 'outro' }));
});
test('nome de cada pessoa só pelo próprio', async () => {
  await assertSucceeds(setDoc(doc(a, `pessoas/${FAM}`), { nome: 'Pessoa1' }));
  await assertFails(setDoc(doc(a, `pessoas/${FAM2}`), { nome: 'X' }));
  await assertFails(setDoc(doc(a, `pessoas/${FAM}`), { nome: 'Pessoa1', admin: true }));
});
test('erros: campos fixos e tamanho limitado', async () => {
  await assertSucceeds(setDoc(doc(a, 'erros/e1'), { ts: 1, msg: 'falhou', src: 'app.js', line: 1, ver: '3', ua: 'x', by: 'S', ecra: 'inicio' }));
  await assertFails(setDoc(doc(a, 'erros/e2'), { ts: 1, msg: 'x'.repeat(401) }));
  await assertFails(setDoc(doc(a, 'erros/e3'), { ts: 1, msg: 'x', outro: 1 }));
  await assertFails(updateDoc(doc(a, 'erros/e1'), { msg: 'mudado' }));
});
test('avisos: cada um o seu; estado interno fechado', async () => {
  await assertSucceeds(setDoc(doc(a, 'avisos/Pessoa1'), { tokens: [], ativo: true }));
  await assertFails(getDoc(doc(a, 'avisos/_estado')));
  await assertFails(setDoc(doc(a, 'avisos/_estado'), { ultimo: 2 }));
});
