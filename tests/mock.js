(function(){if(window.__mockStore)return;// já instalado (por addInitScript e pelo pedido ao gstatic)
// opções (só para tests/arranque.mjs): __mockManterSessao guarda sessão e dados entre recarregamentos (como o Firebase
// verdadeiro); __mockAtrasoAuth atrasa a resposta do login (como a rede do telemóvel)
const MS=window.__mockManterSessao,ler=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch(e){return null}};
const store=(MS&&ler('mockStore'))||(window.__mockInicial?JSON.parse(JSON.stringify(window.__mockInicial)):{}),subs=[];let user=MS?ler('mockUser'):null,authCb=null;
const guardar=()=>{if(MS)try{sessionStorage.setItem('mockStore',JSON.stringify(store));sessionStorage.setItem('mockUser',JSON.stringify(user))}catch(e){}};
const cl=v=>JSON.parse(JSON.stringify(v));
// valores especiais (serverTimestamp, delete) e FieldPath, como no SDK verdadeiro
const TS={__ts:1},DEL={__del:1};function FieldPath(...s){this.s=s}
const segs=f=>f instanceof FieldPath?f.s:String(f).split('.');
const res=v=>v===TS?Date.now():v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([,x])=>x!==DEL).map(([k,x])=>[k,res(x)])):v;
const getP=(o,s)=>s.reduce((a,k)=>a==null?undefined:a[k],o);
const setP=(o,s,v)=>{let a=o;for(let i=0;i<s.length-1;i++){if(!a[s[i]]||typeof a[s[i]]!=='object')a[s[i]]={};a=a[s[i]]}if(v===DEL)delete a[s[s.length-1]];else a[s[s.length-1]]=cl(res(v))};
// window.__mockNegar = /regex/ de caminhos que as "regras" recusam (para simular coleções ainda fechadas)
const negado=p=>window.__mockNegar&&window.__mockNegar.test(p)&&((window.__mockNegados=(window.__mockNegados||0)+1),true);
const aplicar=(p,v,o)=>{if(o&&o.mergeFields){const n=store[p]?cl(store[p]):{};o.mergeFields.forEach(f=>setP(n,segs(f),getP(v,segs(f))));store[p]=n}else store[p]=o&&o.merge&&store[p]?{...store[p],...cl(res(v))}:cl(res(v))};
const snapDoc=p=>({exists:p in store,id:p.split('/').pop(),data:()=>p in store?cl(store[p]):undefined,metadata:{hasPendingWrites:false}});
const fire=()=>{guardar();subs.forEach(s=>s())};
const doc=p=>({path:p,get:async()=>snapDoc(p),set:async(v,o)=>{if(negado(p))throw{code:'permission-denied',message:'Missing or insufficient permissions.'};aplicar(p,v,o);setTimeout(fire,10)},onSnapshot:(a,b)=>{const cb=typeof a==='function'?a:b;const f=()=>cb(snapDoc(p));subs.push(f);setTimeout(f,10)}});
const filhos=c=>Object.keys(store).filter(k=>k.startsWith(c+'/')&&k.split('/').length===c.split('/').length+1).map(snapDoc);
const q=(c,ob,dir,lim)=>({orderBy:(f,d)=>q(c,f,d,lim),limit:n=>q(c,ob,dir,n),get:async()=>{let ds=filhos(c);if(ob)ds.sort((x,y)=>(x.data()[ob]-y.data()[ob])*(dir==='desc'?-1:1));if(lim)ds=ds.slice(0,lim);return{docs:ds}},
 doc:id=>doc(c+'/'+id),onSnapshot:(o,cb,er)=>{if(typeof o==='function'){er=cb;cb=o}const f=()=>cb({metadata:{fromCache:false},docs:filhos(c)});subs.push(f);setTimeout(f,10)}});
const batch=()=>{const ops=[];return{set(r,v,o){ops.push([r.path,v,o])},async commit(){if(ops.some(([p])=>negado(p)))throw{code:'permission-denied'};ops.forEach(([p,v,o])=>aplicar(p,v,o));setTimeout(fire,10)}}};
window.__mockStore=store;window.__mockFire=fire;
const firestore=function(){return{enablePersistence:async()=>{},doc,collection:c=>q(c),batch}};
firestore.FieldValue={serverTimestamp:()=>TS,delete:()=>DEL};firestore.FieldPath=FieldPath;
window.firebase={initializeApp(){},auth(){return{onAuthStateChanged(cb){authCb=cb;setTimeout(()=>cb(user),window.__mockAtrasoAuth||30)},async signInWithEmailAndPassword(e,p){if(p!=='certa'){throw{code:'auth/invalid-credential'}}user={uid:'U1'};guardar();authCb(user)},async signOut(){user=null;guardar()},async sendPasswordResetEmail(){}}},
 firestore};})();
