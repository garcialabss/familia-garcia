// Firebase com o SDK modular (v11), exposto com a mesma forma do antigo SDK "compat" que a app usa
// (window.firebase.auth(), .firestore().doc(...).set(...), etc.). Assim o código da app não muda e os
// testes continuam a poder trocar window.firebase pelo Firebase simulado (tests/mock.js).
// Só está implementado o que a app usa; ver docs/roadmap-8-troca.md.
import { initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from 'firebase/app-check';
import {
  getAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
  type Auth, type User,
} from 'firebase/auth';
import {
  collection, deleteField, doc, FieldPath, getDoc, getDocs, initializeFirestore, limit, onSnapshot,
  orderBy, persistentLocalCache, persistentMultipleTabManager, query, serverTimestamp, setDoc, writeBatch,
  type DocumentReference, type DocumentSnapshot, type Firestore, type OrderByDirection, type Query,
  type QueryConstraint, type QuerySnapshot, type SetOptions, type SnapshotListenOptions, type WriteBatch,
} from 'firebase/firestore';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

type Dados = Record<string, unknown>;
type Erro = (e: unknown) => void;

/** Snapshot de um documento, como no compat: `exists` é uma propriedade, não uma função. */
export function snapDoc(s: DocumentSnapshot) {
  return { exists: s.exists(), id: s.id, data: () => s.data(), metadata: s.metadata };
}

function snapQuery(q: QuerySnapshot) {
  const docs = q.docs.map(snapDoc);
  return { docs, empty: q.empty, size: q.size, metadata: q.metadata, forEach: (f: (d: ReturnType<typeof snapDoc>) => void) => docs.forEach(f) };
}

// onSnapshot(cb, erro) ou onSnapshot(opções, cb, erro), como no compat
function ouvir<S, R>(
  alvo: (o: SnapshotListenOptions, cb: (s: S) => void, er?: Erro) => () => void,
  conv: (s: S) => R, a: unknown, b?: unknown, c?: unknown,
) {
  const [o, cb, er] = typeof a === 'function' ? [{}, a, b] : [a ?? {}, b, c];
  return alvo(o as SnapshotListenOptions, s => (cb as (r: R) => void)(conv(s)), er as Erro | undefined);
}

export class Documento {
  constructor(readonly ref: DocumentReference) {}
  get path() { return this.ref.path; }
  get id() { return this.ref.id; }
  get() { return getDoc(this.ref).then(snapDoc); }
  set(d: Dados, o?: SetOptions) { return o ? setDoc(this.ref, d, o) : setDoc(this.ref, d); }
  onSnapshot(a: unknown, b?: unknown, c?: unknown) {
    return ouvir<DocumentSnapshot, ReturnType<typeof snapDoc>>((o, cb, er) => onSnapshot(this.ref, o, cb, er), snapDoc, a, b, c);
  }
}

export class Consulta {
  constructor(private readonly db: Firestore, readonly path: string, private readonly regras: QueryConstraint[] = []) {}
  private q(): Query { return query(collection(this.db, this.path), ...this.regras); }
  doc(id: string) { return new Documento(doc(this.db, this.path, id)); }
  orderBy(campo: string, dir?: OrderByDirection) { return new Consulta(this.db, this.path, [...this.regras, orderBy(campo, dir)]); }
  limit(n: number) { return new Consulta(this.db, this.path, [...this.regras, limit(n)]); }
  get() { return getDocs(this.q()).then(snapQuery); }
  onSnapshot(a: unknown, b?: unknown, c?: unknown) {
    return ouvir<QuerySnapshot, ReturnType<typeof snapQuery>>((o, cb, er) => onSnapshot(this.q(), o, cb, er), snapQuery, a, b, c);
  }
}

export class Lote {
  constructor(private readonly b: WriteBatch) {}
  set(d: Documento, dados: Dados, o?: SetOptions) { if (o) this.b.set(d.ref, dados, o); else this.b.set(d.ref, dados); return this; }
  commit() { return this.b.commit(); }
}

export function bd(db: Firestore) {
  return {
    // a persistência offline (com várias abas) é ligada ao criar o Firestore; isto fica só por compatibilidade
    enablePersistence: () => Promise.resolve(),
    doc: (p: string) => new Documento(doc(db, p)),
    collection: (p: string) => new Consulta(db, p),
    batch: () => new Lote(writeBatch(db)),
  };
}

/** Cria o objeto `firebase` com a forma do compat, por cima do SDK modular. */
export function criarFirebase() {
  let app: FirebaseApp | undefined, auth: Auth | undefined, fs: ReturnType<typeof bd> | undefined, ac: AppCheck | undefined;
  const aApp = () => { if (!app) throw new Error('firebase.initializeApp() ainda não foi chamado'); return app; };
  const umaAuth = () => (auth ??= getAuth(aApp()));

  const firestore = Object.assign(
    () => (fs ??= bd(initializeFirestore(aApp(), { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }))),
    { FieldValue: { serverTimestamp, delete: deleteField }, FieldPath },
  );
  const appCheck = Object.assign(
    () => ({
      activate: (provider: ReCaptchaEnterpriseProvider, autoRefresh?: boolean) => {
        ac ??= initializeAppCheck(aApp(), { provider, isTokenAutoRefreshEnabled: !!autoRefresh });
      },
    }),
    { ReCaptchaEnterpriseProvider },
  );

  return {
    SDK_VERSION: '11 (modular)',
    initializeApp(o: FirebaseOptions) { app ??= initializeApp(o); return app; },
    appCheck,
    auth: () => {
      const a = umaAuth();
      return {
        get currentUser(): User | null { return a.currentUser; },
        onAuthStateChanged: (cb: (u: User | null) => void, er?: Erro) => onAuthStateChanged(a, cb, er),
        signInWithEmailAndPassword: (e: string, p: string) => signInWithEmailAndPassword(a, e, p),
        signOut: () => signOut(a),
        sendPasswordResetEmail: (e: string) => sendPasswordResetEmail(a, e),
      };
    },
    firestore,
    messaging: () => ({
      getToken: async (o: { vapidKey?: string; serviceWorkerRegistration?: ServiceWorkerRegistration }) => {
        if (!(await isSupported())) throw new Error('Este navegador não suporta notificações');
        return getToken(getMessaging(aApp()), o);
      },
    }),
  };
}
