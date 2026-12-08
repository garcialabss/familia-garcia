(function(){const store={},subs=[];let user=null,authCb=null;
const cl=v=>JSON.parse(JSON.stringify(v));
const snapDoc=p=>({exists:p in store,id:p.split('/').pop(),data:()=>cl(store[p]),metadata:{hasPendingWrites:false}});
const fire=()=>subs.forEach(s=>s());
const doc=p=>({get:async()=>snapDoc(p),set:async(v,o)=>{store[p]=o&&o.merge&&store[p]?{...store[p],...cl(v)}:cl(v);setTimeout(fire,10)},onSnapshot:(a,b)=>{const cb=typeof a==='function'?a:b;const f=()=>cb(snapDoc(p));subs.push(f);setTimeout(f,10)}});
const q=(c,ob,dir,lim)=>({orderBy:(f,d)=>q(c,f,d,lim),limit:n=>q(c,ob,dir,n),get:async()=>{let ds=Object.keys(store).filter(k=>k.startsWith(c+'/')&&k.split('/').length===2).map(snapDoc);if(ob)ds.sort((x,y)=>(x.data()[ob]-y.data()[ob])*(dir==='desc'?-1:1));if(lim)ds=ds.slice(0,lim);return{docs:ds}},
 doc:id=>doc(c+'/'+id),onSnapshot:(o,cb)=>{if(typeof o==='function')cb=o;const f=()=>cb({metadata:{fromCache:false},docs:Object.keys(store).filter(k=>k.startsWith(c+'/')&&k.split('/').length===2).map(snapDoc)});subs.push(f);setTimeout(f,10)}});
window.__mockStore=store;window.__mockFire=fire;
window.firebase={initializeApp(){},auth(){return{onAuthStateChanged(cb){authCb=cb;setTimeout(()=>cb(user),30)},async signInWithEmailAndPassword(e,p){if(p!=='certa'){throw{code:'auth/invalid-credential'}}user={uid:'U1'};authCb(user)},async signOut(){user=null},async sendPasswordResetEmail(){}}},
 firestore(){return{enablePersistence:async()=>{},doc,collection:c=>q(c)}}};})();
