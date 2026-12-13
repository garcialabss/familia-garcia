// Família Garcia v2: entrada, PIN e app.
window.__arrancou=true; /* para a guarda do arranque (arranque-guarda.js) saber que a app começou a correr */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
window.__V2=true;

// ---------- números ----------
// dinheiro em cêntimos inteiros (ver dinheiro.js): cent = € → cêntimos, eur = cêntimos → €
const {cent,eur,somaC,juroC,eur2}=window.__DIN;
const grp=s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const partes=v=>{const c=cent(v),a=Math.abs(c);return[c<0&&a?'-':'',grp(String(Math.floor(a/100))),String(a%100).padStart(2,'0')]};
function fmt(v){const [n,i,d]=partes(v);return n+i+','+d+' €'}
function fmtBig(v){const [n,i,d]=partes(v);return n+i+'<small>,'+d+' €</small>'}
const fmt0=v=>grp(String(Math.round(+v||0)))+' €';
function anim(el,to,f=fmt,html=false){if(!el)return;const from=el._v??0;el._v=to;const put=x=>html?el.innerHTML=f(x):el.textContent=f(x);if(RM||Math.abs(to-from)<0.01){put(to);return}const t0=performance.now(),d=650;cancelAnimationFrame(el._r);const st=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);put(from+(to-from)*e);if(k<1)el._r=requestAnimationFrame(st)};el._r=requestAnimationFrame(st)}
let tT;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),3000)}
window.__toast=toast;
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
function confetti(){if(RM)return;const c=$('fx'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const P=[...Array(130)].map(()=>({x:innerWidth/2,y:innerHeight/2.6,vx:(Math.random()-.5)*13,vy:Math.random()*-13-4,r:Math.random()*6+3,c:['#21c77a','#3d7bff','#ffb547','#ff5a5f','#a78bfa','#ffd54a'][Math.random()*6|0],a:Math.random()*6}));let n=0;const f=()=>{x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.a+=.2;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/2,p.r,p.r*.6);x.restore()});if(++n<120)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height)};f()}

// ---------- tema e olho ----------
// tema: automático (segue o telemóvel) por omissão, ou claro/escuro escolhido nos Ajustes (roadmap #10)
const mqClaro=matchMedia('(prefers-color-scheme: light)');
function aplicarTema(){const t=LS.get('fg_theme','auto'),r=t==='light'||t==='dark'?t:(mqClaro.matches?'light':'dark');document.documentElement.dataset.theme=r;
 document.querySelectorAll('meta[name=theme-color]').forEach(m=>m.content=r==='light'?'#eef2f9':'#070b14')}
aplicarTema();try{mqClaro.addEventListener('change',aplicarTema)}catch(e){}
const setEye=()=>{const h=LS.get('fg_hide','0')==='1';document.body.classList.toggle('hide',h);$('eye').innerHTML=`<svg><use href="#i-${h?'eyeoff':'eye'}"/></svg>`};
$('eye').onclick=()=>{LS.set('fg_hide',LS.get('fg_hide','0')==='1'?'0':'1');setEye();buzz(8)};setEye();

// ---------- PIN ----------
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let pinCb=null,pinBuf='';
function pinPad(){const keys=['1','2','3','4','5','6','7','8','9','','0','⌫'];$('pad').innerHTML=keys.map(k=>k?`<button data-k="${k}" aria-label="${k==='⌫'?'Apagar':k}">${k}</button>`:'<span></span>').join('')}
function pinDots(){[...$('dots').children].forEach((d,i)=>d.classList.toggle('f',i<pinBuf.length))}
function askPin(title,cb,bio){pinBuf='';pinDots();$('pinT').textContent=title;$('pin').hidden=false;pinCb=cb;const B=$('pinBio');$('pin').classList.toggle('nopin',!cb);$('pinForgot').textContent=cb?'Esqueci o PIN':'Entrar com a palavra-passe';if(bio){B.hidden=false;B.onclick=bio;setTimeout(bio,250)}else{B.hidden=true;B.onclick=null}}
$('pad').onclick=async e=>{const b=e.target.closest('[data-k]');if(!b)return;buzz(6);const k=b.dataset.k;if(k==='⌫')pinBuf=pinBuf.slice(0,-1);else if(pinBuf.length<4)pinBuf+=k;pinDots();
 if(pinBuf.length===4){const v=pinBuf;setTimeout(async()=>{const ok=await pinCb(v);if(ok){$('pin').hidden=true}else{$('dots').classList.add('bad');buzz([40,40,40]);setTimeout(()=>{$('dots').classList.remove('bad');pinBuf='';pinDots()},420)}},120)}};
pinPad();
const lockKey=uid=>'fg_pin_'+uid;
const bioKey=uid=>'fg_bio_'+uid;window.__bioKey=bioKey;let locking=false;
function lockIfNeeded(uid){const h=LS.get(lockKey(uid),''),bio=LS.get(bioKey(uid),'');if((!h&&!bio)||locking)return Promise.resolve();locking=true;
 return new Promise(res=>{const done=()=>{locking=false;$('pin').hidden=true;res()};
  askPin(h?'Introduza o PIN':'App bloqueada',h?async v=>{if(await hash(v+uid)===h){locking=false;res();return true}return false}:null,
   bio&&window.__bioCheck?async()=>{if(await window.__bioCheck(bio))done()}:null)})}
let hiddenAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(window.__UID&&hiddenAt&&Date.now()-hiddenAt>60000&&(LS.get(lockKey(window.__UID),'')||LS.get(bioKey(window.__UID),'')))lockIfNeeded(window.__UID)});

// ---------- entrada (Firebase) ----------
const g=$;const show=id=>{['g-load','g-cfg','g-login','g-name','g-imp'].forEach(x=>g(x).hidden=x!==id)};
if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{}));const had=!!navigator.serviceWorker.controller;let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload()}})}
const C=window.FIREBASE_CONFIG||{};
if(!C.apiKey||/COLE/.test(C.apiKey)||typeof firebase==='undefined'){show('g-cfg');return}
firebase.initializeApp(C);try{if(firebase.appCheck)firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider('6Lf2SkUuAAAAAO5O1g3nm5tG5K5n_3TRYM5WNDEh'),true)}catch(e){console.warn('App Check',e)}const auth=firebase.auth(),db=firebase.firestore();
db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
const ERR={'auth/invalid-credential':'Email ou palavra-passe errados.','auth/wrong-password':'Email ou palavra-passe errados.','auth/user-not-found':'Email ou palavra-passe errados.','auth/too-many-requests':'Muitas tentativas. Espere uns minutos.','auth/network-request-failed':'Sem internet. Tente de novo.','auth/invalid-email':'Email inválido.'};
g('g-login').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.gb');b.disabled=true;g('lerr').textContent='';try{await auth.signInWithEmailAndPassword(g('le').value.trim(),g('lp').value)}catch(x){g('lerr').textContent=ERR[x.code]||'Não deu para entrar ('+x.code+').'}b.disabled=false};
g('lr').onclick=async()=>{const em=g('le').value.trim();if(!em){g('lerr').textContent='Escreva primeiro o seu email.';return}try{await auth.sendPasswordResetEmail(em);g('lerr').textContent='Enviámos um email para mudar a palavra-passe.'}catch(x){g('lerr').textContent=ERR[x.code]||x.code}};
const out=()=>{window.__semInst=true;LS.del('fg_arranque');if(window.__UID){LS.del(lockKey(window.__UID));LS.del('fg_bio_'+window.__UID)}auth.signOut().then(()=>location.reload())};
window.__logout=out;g('iout').onclick=out;g('logout').onclick=out;$('pinForgot').onclick=out;
let started=false;
// ---------- arranque rápido ----------
// O Firebase só diz quem está ligado depois de confirmar no servidor (1-2 s no telemóvel, e até lá nem a cache do
// Firestore responde). Por isso a app guarda neste aparelho um instantâneo do último arranque (plano, meses, ações,
// fundo) e abre logo com ele, depois do PIN. Quando o login é confirmado, os dados frescos substituem o instantâneo;
// se a sessão já não for válida (ou for outra conta), apaga o instantâneo e volta ao ecrã de entrada.
const INSTK='fg_arranque';let rapido=null,inst=null;
// apaga o instantâneo e impede que volte a ser gravado nesta página (senão o 'pagehide' grava-o de novo ao recarregar)
function apagarInst(){window.__semInst=true;LS.del(INSTK)}
try{inst=JSON.parse(LS.get(INSTK,'null'))}catch(e){inst=null}
if(inst&&inst.v===1&&inst.uid&&inst.D&&inst.D.months){rapido=inst.uid;started=true;
 // só depois de todos os scripts correrem (o extras.js cria partes do ecrã do PIN, ex. o botão da biometria)
 const quandoPronto=f=>document.readyState==='complete'?setTimeout(f,0):addEventListener('DOMContentLoaded',f,{once:true});
 quandoPronto(async()=>{try{const R=window.__REPO;if(R&&R.retomar)R.retomar(db,inst.uid,{lerNovo:inst.lerNovo,usandoNovo:inst.novo});
  window.__D=inst.D;window.__DB=db;window.__ME_NAME=inst.nome||'';window.__UID=inst.uid;window.__INST=inst;
  g('gate').hidden=true;await lockIfNeeded(inst.uid);g('app').hidden=false;startApp(inst.D,db,inst.uid,inst.nome||'')}
  catch(x){console.warn('arranque rápido falhou; arranque normal',x&&x.stack);apagarInst();location.reload()}})}
async function confirmar(u){// login confirmado depois do arranque rápido: confere o plano e o nome com o servidor
 try{const R=window.__REPO;let ps=await db.doc('config/plano').get();if(!ps.exists)return;let D=JSON.parse(ps.data().json),novo=false,lerNovo=false;
  if(R){try{await R.iniciar(db,u.uid);lerNovo=R.lerNovo();if(lerNovo){D=await R.lerPlano();novo=true}}catch(x){if(R.retomar)R.retomar(db,u.uid,{lerNovo:inst.lerNovo,usandoNovo:inst.novo});return}}
  const me=await db.doc('pessoas/'+u.uid).get(),nome=me.exists?me.data().nome:inst.nome;
  if(JSON.stringify(D)!==JSON.stringify(inst.D)||nome!==inst.nome||novo!==!!inst.novo){LS.set(INSTK,JSON.stringify({...inst,D,nome,novo,lerNovo}));let t=0;try{t=+sessionStorage.getItem('fg_rl')||0}catch(e){}if(Date.now()-t>60000){try{sessionStorage.setItem('fg_rl',String(Date.now()))}catch(e){}location.reload()}}
 }catch(x){if(x&&x.code==='permission-denied'){apagarInst();location.reload()}}}
window.__arranque=Object.assign(window.__arranque||{},{rapido:()=>rapido});
auth.onAuthStateChanged(async u=>{
 if(rapido){if(!u||u.uid!==rapido){apagarInst();location.reload();return}if(!window.__confirmado){window.__confirmado=true;confirmar(u)}return}
 if(!u){show('g-login');return}if(started)return;show('g-load');
 try{
  let ps=await db.doc('config/plano').get();
  if(!ps.exists){show('g-imp');await new Promise(res=>{g('ifile').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;g('ierr').textContent='';try{const d=JSON.parse(await f.text());if(d._tipo!=='familia-garcia-plano'||!d.months||!d.I||!d.L)throw new Error('ficheiro');await db.doc('config/plano').set({json:JSON.stringify(d),em:Date.now()});res()}catch(x){g('ierr').textContent=x.message==='ficheiro'?'Este não é o ficheiro do plano.':'Não consegui guardar: '+(x.code||x.message)}}});ps=await db.doc('config/plano').get();show('g-load')}
  let D=JSON.parse(ps.data().json);
  // modelo de dados novo (roadmap #7): só se lê de lá com config/app.lerNovo=true; se falhar, fica o antigo
  const R=window.__REPO;if(R){try{await R.iniciar(db,u.uid);if(R.lerNovo())D=await R.lerPlano()}catch(x){console.warn('modelo novo: a ler o antigo',x&&x.message)}}
  const me=await db.doc('pessoas/'+u.uid).get();let myName=me.exists?me.data().nome:'';
  if(!me.exists){show('g-name');g('nwho').innerHTML=(D.who||[]).map(w=>`<button type="button">${esc(w)}</button>`).join('');
   g('nwho').onclick=e=>{const b=e.target.closest('button');if(!b)return;g('nwho').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));g('nme').value=b.textContent};
   await new Promise(res=>{g('g-name').onsubmit=async e=>{e.preventDefault();myName=g('nme').value.trim();await db.doc('pessoas/'+u.uid).set({nome:myName});res()}})}
  window.__D=D;window.__DB=db;window.__ME_NAME=myName;window.__UID=u.uid;started=true;
  g('gate').hidden=true;await lockIfNeeded(u.uid);g('app').hidden=false;startApp(D,db,u.uid,myName);
 }catch(x){show('g-imp');g('ierr').textContent=x.code==='permission-denied'?'Esta conta não tem acesso.':'Erro: '+(x.code||x.message)}
});

// =============================== APP ===============================
function startApp(D,db,ME,myName){
const M=D.months,K=D.K,WHO=D.who||[],GRP=D.GRP,DEB=D.DEB,ACT=D.ACT;
const MES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'],MESL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const CC={'Entradas':'#21c77a','Casa':'#3d7bff','Filhos':'#a78bfa','Transporte':'#ffb547','Dívidas':'#ff5a5f','Cartões':'#ff7a45','Dia a dia':'#22c5b5','Poupança':'#6a7bff'};
const ORD=['Casa','Filhos','Transporte','Dívidas','Cartões','Dia a dia','Poupança'];
const DCOL={c:'linear-gradient(135deg,#ff7a45,#c2410c)',carro:'linear-gradient(135deg,#3d7bff,#1e3a8a)',emp:'linear-gradient(135deg,#8b5cf6,#4c1d95)',tel:'linear-gradient(135deg,#14b8a6,#115e59)',fin:'linear-gradient(135deg,#64748b,#1e293b)',moto:'linear-gradient(135deg,#f59e0b,#92400e)',mae:'linear-gradient(135deg,#ec4899,#831843)',ss:'linear-gradient(135deg,#94a3b8,#334155)'};
const NAMES={};NAMES[ME]=myName;let DIAS={};const diaTxt=id=>{const d=DIAS[id];if(!d)return'';const m=M[cur],t=new Date(),[y,mm]=m.k.split('-').map(Number);if(t.getFullYear()===y&&t.getMonth()+1===mm){const r=d-t.getDate();if(r===0)return'vence hoje';if(r===1)return'vence amanhã';if(r<0)return'venceu dia '+d;if(r<=5)return'vence em '+r+' dias'}return'dia '+d};
$('hello').textContent='Olá, '+(myName||'')+' 👋';
let S={},A={},FL=[],cur=0,TT='c',F='all',W=null,last=[],ready=false;
{const v=LS.get('cf_m',null);if(v!=null)cur=Math.min(M.length-1,+v);else{const t=new Date(),k=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0');const i=M.findIndex(m=>m.k===k);if(i>=0)cur=i}}
const st=k=>S[k]||(S[k]={i:{},x:[]});
const hasV=x=>x&&x.v!=null&&x.v!=='';
const paid=(p,x)=>!x?0:x.ok?(hasV(x)?+x.v:p):(hasV(x)?+x.v:0);
const val=(p,x)=>hasV(x)?+x.v:p;
const ALLOC=c=>c==='Cartões'||c==='Poupança';
const typ=x=>x.t==='e'||x.t==='c'?x.t:(x.c==='Entradas'?'e':'c'); // lançamentos antigos guardavam a hora em "t"
const when=x=>x.ts||(typeof x.t==='number'?x.t:0);
// totais do mês: somas em cêntimos inteiros, devolvidos em € (mesmo formato de sempre)
function calc(m){const s=st(m.k);let E=0,ER=0,C=0,CP=0,EP=0,dC=0,n=0,np=0;
 m.e.forEach(e=>{const x=s.i[e[0]];EP+=cent(e[3]);E+=cent(val(e[3],x));ER+=cent(paid(e[3],x))});
 m.c.forEach(q=>{const x=s.i[q[0]],v=cent(val(q[4],x)),p=cent(paid(q[4],x));C+=v;CP+=p;if(!ALLOC(q[1]))dC+=v-cent(q[4]);if(!(x&&x.ok)){n++;np+=Math.max(0,v-p)}});
 s.x.forEach(x=>{const v=cent(x.v);if(typ(x)==='e'){E+=v;ER+=x.ok?v:0}else{C+=v;CP+=x.ok?v:0;if(!ALLOC(x.c))dC+=v;if(!x.ok){n++;np+=v}}});
 return{E:eur(E),ER:eur(ER),C:eur(C),CP:eur(CP),n,np:eur(np),d:eur((E-EP)-dC)}}
const SNAP={};const logC=(doc,now)=>{try{window.__logChange&&window.__logChange(doc,SNAP[doc],now)}catch(e){}};
const REPO=window.__REPO;// grava também no modelo novo, campo a campo; se falhar, não se nota nada
function save(k){const now=JSON.parse(JSON.stringify(st(k))),antes=SNAP['meses/'+k];logC('meses/'+k,now);db.doc('meses/'+k).set(now).catch(()=>toast('Não consegui guardar. Tente de novo.'));if(REPO)REPO.espelharMes(k,antes,now)}
function saveA(){const antes=SNAP['plano/acoes'];logC('plano/acoes',{d:A});db.doc('plano/acoes').set({d:A}).catch(()=>{});if(REPO)REPO.espelharAcoes(antes&&antes.d,A)}
function saveF(){logC('brasil/fundo',{l:FL});db.doc('brasil/fundo').set({l:FL}).catch(()=>{})}
const mlabel=m=>MESL[+m.k.slice(5)-1]+' '+m.k.slice(0,4);
const ini=s=>esc((s||'?').trim()[0].toUpperCase());
const avCol=id=>id===ME?'#3d7bff':'#21c77a';

// ---------- linhas (com deslizar para pagar) ----------
function rowHTML(id,cat,name,who,note,plan,x,inc){const ok=x&&x.ok,v=val(plan,x),part=!ok&&hasV(x)&&+x.v>0;
 const by=ok&&x&&x.by&&NAMES[x.by]?' · ✓ '+esc(NAMES[x.by]):'';
 return `<div class="sw${ok?' undo':''}"><div class="act">${ok?'Desmarcar':(inc?'Recebido ✓':'Pagar ✓')}</div><div class="row ${ok?'ok':''}" data-id="${esc(id)}" data-inc="${inc?1:0}">${window.__icTile(id,name,cat,inc)}<div><div class="n">${esc(name)}</div><div class="s">${esc(who)}${!ok&&!inc&&diaTxt(id)?' · <span class="due'+(/hoje|venceu|amanhã/.test(diaTxt(id))?' late':'')+'">'+diaTxt(id)+'</span>':''}${note?' · '+esc(note):''}${by}</div></div><div class="v"><b class="num mask" style="color:${inc?'var(--gd)':'inherit'}">${fmt(v)}</b><span class="st ${ok?'ok':part?'pa':'pe'}">${ok?(inc?'Recebido':'Pago'):part?'Em parte':'Pendente'}</span></div></div></div>`}
function find(id){const m=M[cur],s=st(m.k);if(id.startsWith('x:')){const x=s.x.find(q=>'x:'+q.id===id);return x&&{x:true,o:x,name:x.n,plan:+x.v,inc:typ(x)==='e'}}
 const e=m.e.find(q=>q[0]===id);if(e)return{o:s.i[id]||(s.i[id]={ok:false,v:null}),name:e[1],plan:e[3],inc:true};const c=m.c.find(q=>q[0]===id);return c&&{o:s.i[id]||(s.i[id]={ok:false,v:null}),name:c[2],plan:c[4],note:c[5],inc:false}}
function toggle(id,from){const f=find(id);if(!f)return;f.o.ok=!f.o.ok;f.o.by=ME;f.o.t=Date.now();if(f.x)f.o.ts=Date.now();save(M[cur].k);after(f,id,true)}
function after(f,id,tog){all();const el=document.querySelector(`.row[data-id="${CSS.escape(id)}"]`);if(el)el.classList.add('flash');
 if(tog&&f.o.ok){buzz(15);const c=calc(M[cur]);if(c.n===0&&!f.inc){toast('Mês todo pago! 🎉');confetti()}else toast(`${f.name} ✓`+(f.inc?'':` · faltam ${c.n} contas`))}}
function bindSwipe(root){root.querySelectorAll('.row').forEach(r=>{let x0=null,y0=0,dx=0,locked=null;const act=r.previousElementSibling;
 r.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;dx=0;locked=null});
 r.addEventListener('pointermove',e=>{if(x0==null)return;const mx=e.clientX-x0,my=e.clientY-y0;if(locked==null&&(Math.abs(mx)>8||Math.abs(my)>8))locked=Math.abs(mx)>Math.abs(my);if(!locked)return;dx=Math.min(0,mx);r.classList.add('drag');r.style.transform=`translateX(${dx}px)`;act.style.opacity=Math.min(1,-dx/90);try{r.setPointerCapture(e.pointerId)}catch(_){}});
 const end=()=>{if(x0==null)return;r.classList.remove('drag');const go=dx<-90;r.style.transform='';act.style.opacity=0;x0=null;if(go){r._sw=Date.now();toggle(r.dataset.id)}};
 r.addEventListener('pointerup',end);r.addEventListener('pointercancel',end);
 r.addEventListener('click',()=>{if(r._sw&&Date.now()-r._sw<400)return;if(locked)return;openItem(r.dataset.id)})})}

// ---------- INÍCIO ----------
function inicio(){const m=M[cur],c=calc(m),s=st(m.k);$('mname').textContent=mlabel(m);
 const now=c.ER-c.CP,prev=c.E-c.C;window.__bgMood&&window.__bgMood(prev);
 anim($('hSal'),now,fmtBig,true);$('hSal').classList.toggle('neg',now<0);
 anim($('hRec'),c.ER);anim($('hPor'),c.np);$('hPrev').textContent=fmt(prev);$('hPrev').className='num mask '+(prev<0?'neg':'pos');
 $('hNote').textContent=(prev<0?`Este mês vai faltar ${fmt(-prev)}`:`Este mês vão sobrar ${fmt(prev)}`)+(m.note?' · '+m.note:'');
 const pc=c.C?Math.min(100,c.CP/c.C*100):0;$('hBar').style.width=pc+'%';$('hPc').textContent=Math.round(pc)+'% pago';$('hN').textContent=c.n?`${c.n} contas por pagar`:'Tudo pago ✓';
 // próximas contas
 const pend=m.c.filter(q=>!(s.i[q[0]]||{}).ok).slice(0,4);
 $('next4').innerHTML=pend.length?pend.map(q=>rowHTML(q[0],q[1],q[2],q[3],q[5],q[4],s.i[q[0]],false)).join(''):'<div class="empty">Não há contas por pagar este mês. 🎉</div>';bindSwipe($('next4'));
 $('allC').textContent=c.n>4?`Ver todas (${c.n})`:'Ver todas';
 // movimentos
 const ev=[];Object.entries(s.i).forEach(([id,o])=>{if(o.ok&&o.t){const e=m.e.find(q=>q[0]===id),cc=m.c.find(q=>q[0]===id);if(e||cc)ev.push({t:o.t,by:o.by,n:e?e[1]:cc[2],v:val(e?e[3]:cc[4],o),inc:!!e,id,cat:e?'Entradas':cc[1]})}});
 s.x.forEach(x=>{const t=when(x);if(t)ev.push({t,by:x.by,n:x.n,v:+x.v,inc:typ(x)==='e',x:true,ok:x.ok,id:'x:'+x.id,cat:x.c})});
 ev.sort((a,b)=>b.t-a.t);const lab=t=>{const d=new Date(t),td=new Date();const y=new Date();y.setDate(td.getDate()-1);if(d.toDateString()===td.toDateString())return'Hoje';if(d.toDateString()===y.toDateString())return'Ontem';return d.getDate()+' '+MES[d.getMonth()]};
 let h='',lastL='';ev.slice(0,8).forEach(e=>{const L=lab(e.t);if(L!==lastL){h+=`<div class="day">${L}</div>`;lastL=L}const who=NAMES[e.by]||'Alguém';const verb=e.inc?'recebeu':e.x?(e.ok?'lançou':'previu'):'pagou';
  h+=`<div class="mv"><span class="mvi">${window.__icTile(e.id||'',e.n,e.cat||'',e.inc,36)}<i class="who" style="background:${avCol(e.by)}">${ini(who)}</i></span><div><div class="t"><b>${esc(who)}</b> ${verb} ${esc(e.n)}</div><div class="s">${new Date(e.t).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}</div></div><b class="num mask" style="color:${e.inc?'var(--gd)':'var(--ink)'}">${e.inc?'+':'-'}${fmt(e.v)}</b></div>`});
 $('mov').innerHTML=h||'<div class="empty">Ainda sem movimentos neste mês.<br>Quando alguém pagar ou receber, aparece aqui.</div>';$('mvN').textContent=ev.length?ev.length+' este mês':'';
 // donut
 const cat={};m.c.forEach(q=>cat[q[1]]=(cat[q[1]]||0)+cent(val(q[4],s.i[q[0]])));s.x.forEach(x=>{if(typ(x)==='c')cat[x.c]=(cat[x.c]||0)+cent(x.v)});
 Object.keys(cat).forEach(k=>cat[k]=eur(cat[k]));const tot=eur(somaC(Object.values(cat)))||1;let a0=-Math.PI/2,gg='';const R=48,cx=60,cy=60;const ent=Object.entries(cat).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]);
 ent.forEach(([k,v])=>{const a1=a0+v/tot*2*Math.PI-0.02,l=a1-a0>Math.PI?1:0;gg+=`<path pathLength="100" style="${RM?'':`stroke-dasharray:100;animation:draw .9s ease-out both ${(a0+Math.PI/2)/7}s`}" d="M${cx+R*Math.cos(a0)} ${cy+R*Math.sin(a0)} A${R} ${R} 0 ${l} 1 ${cx+R*Math.cos(a1)} ${cy+R*Math.sin(a1)}" fill="none" stroke="${CC[k]}" stroke-width="14" stroke-linecap="round"/>`;a0=a1+0.02});
 $('donut').innerHTML=gg+`<text x="60" y="56" text-anchor="middle" font-size="9" fill="currentColor" opacity=".6">Total</text><text x="60" y="71" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor" class="mask">${fmt0(tot)}</text>`;
 $('leg').innerHTML=ent.map(([k,v])=>`<div><i style="background:${CC[k]}"></i><span>${esc(k)} <span class="mut">${Math.round(v/tot*100)}%</span></span><b class="num mask">${fmt0(v)}</b></div>`).join('');
 // barras
 const y=m.k.slice(0,4),ms=M.map((q,i)=>[q,i]).filter(([q])=>q.k.startsWith(y));const cs=ms.map(([q])=>calc(q)),mx=Math.max(...cs.map(q=>Math.max(q.E,q.C)),1);
 $('yTit').textContent='O ano de '+y;$('bars').classList.toggle('anim',!RM);
 $('bars').innerHTML=ms.map(([q,i],j)=>`<div data-i="${i}" class="${i===cur?'on':''}"><span style="height:${cs[j].E/mx*100}%;background:var(--g)"></span><span style="height:${cs[j].C/mx*100}%;background:${cs[j].E-cs[j].C<0?'var(--r)':'rgba(255,90,95,.45)'}"></span></div>`).join('');
 $('bl').innerHTML=ms.map(([q])=>`<span>${MES[+q.k.slice(5)-1][0]}</span>`).join('')}

// ---------- CONTAS ----------
function contas(){const m=M[cur],s=st(m.k);const show=(ok,w)=>!(F==='open'&&ok)&&!(F==='done'&&!ok)&&!(W&&w!==W&&w!=='Casal');
 let h='',tot=0,done=0;
 if(TT==='e'){let rows='';m.e.forEach(e=>{const x=s.i[e[0]];tot+=cent(val(e[3],x));done+=cent(paid(e[3],x));if(show(x&&x.ok,e[2]))rows+=rowHTML(e[0],'Entradas',e[1],e[2],e[4],e[3],x,true)});
  s.x.filter(x=>typ(x)==='e').forEach(x=>{tot+=cent(x.v);done+=x.ok?cent(x.v):0;if(show(x.ok,x.w))rows+=rowHTML('x:'+x.id,'Entradas',x.n,x.w,'Ganho extra',+x.v,{ok:x.ok,by:x.by},true)});
  h=rows?`<div class="grp"><span>Entradas</span></div><div class="lst">${rows}</div>`:''}
 else ORD.forEach(cat=>{let rows='',sub=0;m.c.filter(c=>c[1]===cat).forEach(c=>{const x=s.i[c[0]];sub+=cent(val(c[4],x));done+=cent(paid(c[4],x));if(show(x&&x.ok,c[3]))rows+=rowHTML(c[0],cat,c[2],c[3],c[5],c[4],x,false)});
  s.x.filter(x=>typ(x)==='c'&&x.c===cat).forEach(x=>{sub+=cent(x.v);done+=x.ok?cent(x.v):0;if(show(x.ok,x.w||'Casal'))rows+=rowHTML('x:'+x.id,cat,x.n,x.w||'Casal','Lançamento extra',+x.v,{ok:x.ok,by:x.by},false)});
  tot+=sub;if(rows)h+=`<div class="grp"><span>${esc(cat)}</span><span class="num mask">${fmt(eur(sub))}</span></div><div class="lst">${rows}</div>`});
 $('lst').innerHTML=h||'<div class="empty">Nada a mostrar com este filtro.</div>';bindSwipe($('lst'));
 $('lt1').innerHTML=(TT==='e'?'Recebido ':'Pago ')+`<b class="num mask" style="color:var(--ink)">${fmt(eur(done))}</b>`;$('lt2').innerHTML=`Total <b class="num mask" style="color:var(--ink)">${fmt(eur(tot))}</b>`}

// ---------- DÍVIDAS ----------
function debtPaid(){const p={};M.forEach(m=>{const s=st(m.k);m.c.forEach(c=>{const g=GRP[c[0]];if(g)p[g]=(p[g]||0)+cent(paid(c[4],s.i[c[0]]))});s.x.forEach(x=>{if(typ(x)==='c'&&x.c==='Cartões'&&x.ok)p.c=(p.c||0)+cent(x.v)})});
 Object.keys(p).forEach(k=>p[k]=eur(p[k]));return p}
function dividas(){const p=debtPaid();let totC=0,allC=0;
 $('dlist').innerHTML=DEB.map(d=>{const pd=p[d[0]]||0,f=eur(Math.max(0,cent(d[2])-cent(pd)));totC+=cent(f);allC+=cent(d[2]);const pc=Math.min(100,pd/d[2]*100);
  return `<div class="dc" style="background:${DCOL[d[0]]||DCOL.fin}"><div class="h"><span class="dt">${window.__icDebt(d[0])}<span>${esc(d[1])}<small>${esc(d[4])}</small></span></span><span>${f<=0?'✓ Paga':Math.round(pc)+'%'}</span></div><div class="f num mask">${fmt(f)}</div><div class="pb"><i style="width:${pc}%"></i></div><div class="k"><span>Pago <b class="num mask">${fmt(pd)}</b></span><span>Prestação <b class="num">${fmt(d[3])}</b></span><span>Faltam ~<b>${Math.ceil(f/d[3])}</b></span></div></div>`}).join('');
 const tot=eur(totC),all=eur(allC);anim($('dTot'),tot);const pc=all?(all-tot)/all*100:0;$('dPc').textContent=Math.round(pc)+'%';$('dRing').style.strokeDashoffset=289*(1-pc/100);$('dSub').textContent=`De ${fmt(all)} no início do plano`}

// ---------- PLANO ----------
function plano(){let n=0,d=0;$('alist').innerHTML=ACT.map(([ph,it])=>`<div class="ph">${esc(ph)}</div><div class="lst">`+it.map(([id,t,gn])=>{n++;const ok=!!A[id];if(ok)d++;return `<div class="ac ${ok?'ok':''}" data-act="${id}"><span class="cb">${ok?'✓':''}</span><span>${esc(t)}</span><span class="gain">${esc(gn)}</span></div>`}).join('')+'</div>').join('');$('aT').textContent=`${d} de ${n} feitas`;$('aB').style.width=(d/n*100)+'%'}
$('alist').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;A[b.dataset.act]=!A[b.dataset.act];buzz(10);saveA();plano()};

// ---------- BRASIL ----------
function exitInfo(){const ida=+$('ida').value,mb=Math.max(0,+$('em').value||0),ex=ida-mb,mm=((ex%12)+12)%12+1,yr=2027+Math.floor(ex/12),base=K.base;
 const prop=Math.round(base*mm/12*3*0.8),yrs=Math.max(0,yr-(+$('ey').value||2024)-(mm<12?1:0)),comp=$('eacc').checked?Math.round(14/30*base*yrs):0;
 const ov=$('eov').value;return{ex,mb,prop,comp,yrs,tot:ov!==''?+ov:prop+comp,ov:ov!=='',nos:$('enos').checked,lab:MES[mm-1]+' '+yr}}
function lumpC(i){return somaC(FL.filter(f=>+f.m===i),f=>f.v)}
// simulador mês a mês, todo em cêntimos; juros mensais com arredondamento bancário (juroC)
function simTo(x,end,rq,th,atr){let debt=cent(K.debt),sav=0,free=null,goal=null;const pts=[],mt=cent(+$('mt').value||0),E=exitInfo();
 for(let i=0;i<=end;i++){let inc=cent(D.I[i])-cent(K.rq)+cent(rq)+cent(x)+(th?cent(K.th):0)+(th&&i===0?cent(atr):0)+lumpC(i)+(i===E.ex?cent(E.tot):0);
  if(E.nos&&i>E.ex&&i<=+$('ida').value)inc-=cent(K.sal)+(i%12===6||i%12===10?cent(K.sub):0);debt+=juroC(debt,K.rate/12);const pay=Math.min(debt,cent(i===0?K.pay0:K.pay));debt-=pay;let av=inc-cent(D.L[i])-pay+(M[i]?cent(calc(M[i]).d):0);
  if(av<0){const u=Math.min(sav,-av);sav-=u;av+=u;debt-=av}else{const y=Math.min(av,debt);debt-=y;av-=y;sav+=av}const lab=MES[i%12]+' '+(2027+Math.floor(i/12));if(debt<100&&free==null)free=[lab,i];if(sav>=mt&&goal==null)goal=[lab,i];pts.push([eur(debt),eur(sav)])}
 return{debt:eur(debt),sav:eur(sav),free,goal,pts}}
// saldo do crédito do carro ao fim de n meses (cêntimos, juros arredondados ao cêntimo)
const CR=K.carR/12;function carBal(n){let b=cent(K.car);for(let i=0;i<n;i++)b=b+juroC(b,CR)-cent(K.carP);return eur(Math.max(0,b))}
function fundo(){$('ft').textContent=fmt(eur(somaC(FL,f=>f.v)));
 $('fl').innerHTML=FL.length?FL.map((f,j)=>`<div class="mv" data-j="${j}" style="cursor:pointer"><span class="av" style="background:var(--g)">+</span><div><div class="t">${esc(f.d)}</div><div class="s">${esc(MES[f.m%12]+' '+(2027+Math.floor(f.m/12)))} · toque para remover</div></div><b class="num mask" style="color:var(--gd)">+${fmt(+f.v)}</b></div>`).join(''):'<div class="empty" style="padding:6px">Ainda nada registado.</div>'}
function brasil(){fundo();const x=+$('xin').value,rq=+$('rq').value||0,th=$('th').checked,atr=+$('atr').value||0,mt=+$('mt').value||0;$('xv').textContent=fmt(x);
 const r=simTo(x,D.I.length-1,rq,th,atr);last=r.pts;draw();
 const end=+$('ida').value,lab=MES[end%12]+' '+(2027+Math.floor(end/12));
 // anel e marcos
 const p=debtPaid(),cardsC=Math.min(cent(K.debt),cent(p.c||0)),extraC=somaC(FL,f=>f.v);let ganhosC=0;Object.values(S).forEach(s=>(s.x||[]).forEach(q=>{if(typ(q)==='e'&&q.ok)ganhosC+=cent(q.v)}));
 const feitoC=cardsC+extraC+ganhosC,alvoC=cent(K.debt)+cent(mt),extra=eur(extraC);
 const pc=Math.min(100,feitoC/alvoC*100);window.__brasilInfo&&window.__brasilInfo({feito:eur(feitoC),alvo:eur(alvoC),mt,extra,pc});$('bPc').textContent=Math.round(pc)+'%';window.__drawLogo&&window.__drawLogo(pc);window.__bgProgress&&window.__bgProgress(pc);$('bRing').style.strokeDashoffset=339.3*(1-pc/100);
 const now=new Date(),nowIdx=(now.getFullYear()-2027)*12+now.getMonth(),left=Math.max(0,end-Math.max(nowIdx,-1));
 $('bIda').textContent=lab;$('bLeft').textContent=left>0?`faltam ${left} meses`:'é já!';
 const E=exitInfo();
 $('ms').innerHTML=[['Cartões a zero',r.free?r.free[0]:'depois de 2031',r.free&&r.free[1]<=nowIdx],['Meta Brasil ('+fmt0(mt)+')',r.goal?r.goal[0]:'depois de 2031',r.goal&&r.goal[1]<=nowIdx],['Saída da empresa',E.lab,E.ex<=nowIdx],['Embarque 🇧🇷',lab,end<=nowIdx]].map(([a,b,dn])=>`<div class="${dn?'done':''}"><i>${dn?'✓':''}</i><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('');
 // saída da empresa
 $('eTxt').textContent=`Saída em ${E.lab} (${E.yrs} anos completos de casa). Estimativa líquida a receber:`;$('eVal').textContent=fmt(E.tot);$('eLoss').textContent=(E.ov?'':`Proporcionais ~${fmt(E.prop)}`+(E.comp?` + compensação ~${fmt(E.comp)}`:''))+(E.nos&&E.mb?` · Sem ordenado durante ${E.mb} meses: perdem ~${fmt(E.mb*K.sal)}`:'');
 // quanto falta por mês
 const vm=+$('vm').value||0,vc=+$('vc').value||0,cb=carBal(end+1),net=eur(cent(vc)-cent(cb)),goal=eur(Math.max(0,cent(mt)-cent(vm)-cent(net)));let need=0;
 while(need<5000){const q=simTo(x+need,end,rq,th,atr);if(q.debt<1&&q.sav>=goal)break;need+=5}
 LS.set('cf_p28',JSON.stringify({ida:$('ida').value,vm:$('vm').value,vc:$('vc').value}));
 $('nida').textContent=lab;const nv=need>=5000?'demasiado':fmt(need);$('nval').textContent=nv;$('nval2').textContent=nv;
 $('nsub').textContent=`Durante ${end+1} meses, além do extra que já puseram. `+(vc?(net>=0?`O carro deixa ${fmt(net)} depois de pagar o crédito.`:`O carro não chega para o crédito: faltam ${fmt(-net)}.`):`Na ida ainda faltam ~${fmt(cb)} do crédito do carro.`);
 let lf=cent(need);const mix=[];const add=(t,v)=>{if(lf<=0)return;const u=Math.min(lf,cent(v));mix.push([t,eur(u)]);lf-=u};
 if(!th)add(K.thTxt,K.th);if(rq<K.rqReal)add(K.rqTxt,eur(cent(K.rqReal)-cent(rq)));add('Freelance de informática',200);add('Entregas de moto ao fim de semana',200);add('Part-time ao sábado',250);add('Mais horas extra',9999);
 $('nmix').innerHTML=need?mix.map(([t,v])=>`<span>${esc(t)}</span><b class="num">+${fmt(v)}</b>`).join(''):'<span style="color:var(--gd)">Já chegam lá. Mantenham o plano. ✓</span>';
 const pre=end-6;$('ntl').innerHTML=[['Dezembro 2026','Arrumar a casa: débitos, seguros, cartões na gaveta.'],['Janeiro 2027',K.janTxt],['Todo 2027','Extras e subsídios vão para os cartões.'],[MES[((pre%12)+12)%12]+' '+(2027+Math.floor(pre/12)),'Avaliar carro e moto, liquidação do carro, documentos, escola e casa no Brasil.'],[lab,'Vender carro e moto, pagar o crédito do carro e embarcar.']].map(([a,b])=>`<div><b>${esc(a)}</b><br><span class="mut">${esc(b)}</span></div>`).join('')}
function draw(){const s=$('chart'),Wd=s.clientWidth,H=s.clientHeight;if(!Wd||!last.length)return;const mx=Math.max(...last.map(q=>Math.max(q[0],q[1])),1),X=i=>8+i*(Wd-16)/(last.length-1),Y=v=>H-22-(v/mx)*(H-34);
 let gg='';for(let y=0;y<5;y++)gg+=`<text x="${X(y*12)}" y="${H-6}" font-size="11" fill="currentColor" opacity=".55">${2027+y}</text>`;
 const ln=(j,c)=>{const pts=last.map((q,i)=>X(i).toFixed(1)+','+Y(q[j]).toFixed(1));return `<polygon fill="${c}" opacity=".12" points="${X(0)},${H-22} ${pts.join(' ')} ${X(last.length-1)},${H-22}"/><polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${pts.join(' ')}"/>`};
 s.innerHTML=gg+ln(0,'#ff5a5f')+ln(1,'#21c77a')}
new ResizeObserver(draw).observe($('chart'));

// ---------- navegação ----------
function all(){inicio();contas();dividas();plano();brasil()}
let view='inicio';
function go(v){view=v;document.querySelectorAll('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));document.querySelectorAll('.nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('mbar').style.display=(v==='inicio'||v==='contas')?'':'none';if(v==='brasil')setTimeout(draw,30);window.scrollTo(0,0);buzz(5)}
document.querySelectorAll('.nav [data-v]').forEach(b=>b.onclick=()=>go(b.dataset.v));
$('allC').onclick=()=>{TT='c';F='open';syncF();contas();go('contas')};$('qPay').onclick=$('allC').onclick;
$('qOut').onclick=()=>newSheet('c');$('qIn').onclick=()=>newSheet('e');$('qPlan').onclick=()=>go('plano');$('planBack').onclick=()=>go('inicio');
$('fab').onclick=()=>newSheet('c');
const setCur=i=>{const n=Math.max(0,Math.min(M.length-1,i));if(n===cur)return;const dir=n>cur?'l':'r';cur=n;const h=$('mname');h.classList.remove('l','r');void h.offsetWidth;h.classList.add(dir);LS.set('cf_m',cur);buzz(5);inicio();contas()};
$('prev').onclick=()=>setCur(cur-1);$('next').onclick=()=>setCur(cur+1);
$('bars').onclick=e=>{const d=e.target.closest('[data-i]');if(d)setCur(+d.dataset.i)};
{let sx=null;const el=$('hero');el.addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});el.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>60)setCur(cur+(dx<0?1:-1));sx=null})}
$('seg').onclick=e=>{const b=e.target.closest('button');if(!b)return;TT=b.dataset.t;document.querySelectorAll('#seg button').forEach(x=>x.classList.toggle('on',x===b));contas()};
$('chW').innerHTML=WHO.map(w=>`<button data-w="${esc(w)}">${esc(w)}</button>`).join('');
function syncF(){document.querySelectorAll('#fchips [data-f]').forEach(x=>x.classList.toggle('on',x.dataset.f===F));document.querySelectorAll('#fchips [data-w]').forEach(x=>x.classList.toggle('on',x.dataset.w===W));document.querySelectorAll('#seg button').forEach(x=>x.classList.toggle('on',x.dataset.t===TT))}
$('fchips').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.f)F=b.dataset.f;else W=W===b.dataset.w?null:b.dataset.w;syncF();contas()};

// ---------- folhas (arrastar para fechar) ----------
const sh=$('sh'),shc=$('shc');const close=()=>sh.classList.remove('on');
function openSheet(h){shc.innerHTML='<div class="grab"></div>'+h;sh.classList.add('on')}
sh.addEventListener('click',e=>{if(e.target===sh)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();$('sim').classList.remove('on')}});
{let y0=null,dy=0;shc.addEventListener('touchstart',e=>{if(shc.scrollTop>0&&!e.target.classList.contains('grab'))return;y0=e.touches[0].clientY;dy=0},{passive:true});
 shc.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);if(dy>0){shc.classList.add('drag');shc.style.transform=`translateY(${dy}px)`}},{passive:true});
 shc.addEventListener('touchend',()=>{if(y0==null)return;shc.classList.remove('drag');shc.style.transform='';if(dy>110)close();y0=null})}
window.__openSheet=openSheet;window.__closeSheet=close;
function openItem(id){const f=find(id);if(!f)return;const inc=f.inc;
 openSheet(`<h3>${esc(f.name)}</h3><div class="mut">Previsto: ${fmt(f.plan)}${f.note?' · '+esc(f.note):''}</div>${f.x?'':`<label class="fld" for="sv">Valor real (deixe vazio se foi o previsto)</label><input class="inp" id="sv" type="number" step="0.01" inputmode="decimal" value="${hasV(f.o)?esc(f.o.v):''}" placeholder="${f.plan.toFixed(2)}">${inc?'':`<label class="fld" for="sd">Dia em que vence (todos os meses)</label><input class="inp" id="sd" type="number" min="1" max="31" inputmode="numeric" value="${DIAS[id]||''}" placeholder="Ex.: 8 · serve para os lembretes">`}`}
 <div class="row2"><button class="b ${f.o.ok?'o':'g'}" id="sOk">${f.o.ok?'Desmarcar':(inc?'Recebido ✓':'Paguei ✓')}</button><button class="b bl" id="sSave">Guardar</button></div>${f.x?'<button class="b x" id="sDel" style="width:100%;margin-top:6px">Remover lançamento</button>':''}`);
 const apply=tog=>{if(!f.x){const v=$('sv').value;f.o.v=v===''?null:eur2(v);const sd=$('sd');if(sd){const d=Math.max(0,Math.min(31,parseInt(sd.value)||0));if((DIAS[id]||0)!==d){if(d)DIAS[id]=d;else delete DIAS[id];db.doc('config/dias').set({d:DIAS}).catch(()=>{})}}}if(tog)f.o.ok=!f.o.ok;f.o.by=ME;f.o.t=Date.now();if(f.x)f.o.ts=Date.now();save(M[cur].k);close();after(f,id,tog)};
 $('sOk').onclick=()=>apply(true);$('sSave').onclick=()=>apply(false);if(f.x)$('sDel').onclick=()=>{const s=st(M[cur].k);s.x=s.x.filter(q=>q!==f.o);save(M[cur].k);close();all();toast('Lançamento removido')}}
function newSheet(t0){let t=t0;
 openSheet(`<h3>Novo lançamento · ${esc(mlabel(M[cur]))}</h3>
 <div class="sheetseg" id="nt"><button type="button" class="${t==='c'?'on ':''}e" data-t="c">Despesa</button><button type="button" class="${t==='e'?'on ':''}r" data-t="e">Receita / ganho extra</button></div>
 <form id="nf"><label class="fld" for="nn">Descrição</label><input class="inp" id="nn" required placeholder="${t==='e'?'Ex.: trabalho de informática, venda no Vinted…':'Ex.: farmácia, prenda, reparação…'}">
 <label class="fld" for="nv">Valor (€)</label><input class="inp" id="nv" type="number" step="0.01" min="0" inputmode="decimal" required>
 <div id="ncw" style="${t==='e'?'display:none':''}"><label class="fld" for="nc">Categoria</label><select class="inp" id="nc">${ORD.map(c=>`<option>${c}</option>`).join('')}</select></div>
 <label class="fld" for="nw">Quem</label><select class="inp" id="nw">${WHO.map(w=>`<option${w===myName?' selected':''}>${esc(w)}</option>`).join('')}<option>Casal</option></select>
 <label class="ck"><input type="checkbox" id="nok" checked> Já está pago / recebido</label>
 <div class="row2"><button type="button" class="b o" id="nx">Cancelar</button><button class="b bl">Guardar</button></div></form>`);
 setTimeout(()=>$('nn')&&$('nn').focus(),300);
 $('nt').onclick=e=>{const b=e.target.closest('button');if(!b)return;t=b.dataset.t;document.querySelectorAll('#nt button').forEach(x=>x.classList.toggle('on',x===b));$('ncw').style.display=t==='e'?'none':''};
 $('nx').onclick=close;$('nf').onsubmit=e=>{e.preventDefault();const k=M[cur].k;st(k).x.push({id:Date.now().toString(36),t,n:$('nn').value.trim(),v:eur2($('nv').value),c:t==='c'?$('nc').value:'Entradas',w:$('nw').value,ok:$('nok').checked,by:ME,ts:Date.now()});save(k);close();all();buzz(15);toast(t==='e'?'Ganho lançado ✓':'Despesa lançada ✓')}}

// ---------- ajustes ----------
$('gear').onclick=()=>{const hasPin=!!LS.get(lockKey(ME),''),th=LS.get('fg_theme','auto'),TEMA={auto:'automático',light:'claro',dark:'escuro'},thN=th==='auto'?'light':th==='light'?'dark':'auto';
 openSheet(`<h3>Ajustes</h3><div class="mut">Sessão: ${esc(myName)}</div>
 <div style="display:grid;gap:8px;margin-top:14px">
  <button class="b bl" id="aPlan">Ajustes do plano (valores, despesas…)</button>
  <button class="b o" id="aPin">${hasPin?'Tirar o bloqueio com PIN':'Bloquear a app com PIN'}</button>
  <div id="aMore" style="display:contents"></div>
  <button class="b o" id="aTheme">Tema: ${TEMA[th]||'automático'} → ${TEMA[thN]}</button>
  
  <button class="b x" id="aOut">Sair da conta</button>
 </div>`);
 $('aPlan').onclick=()=>{close();setTimeout(()=>window.openPlanEditor&&window.openPlanEditor(),320)};
 $('aTheme').onclick=()=>{LS.set('fg_theme',thN);aplicarTema();close();toast('Tema '+TEMA[thN])};
 $('aOut').onclick=out;window.__settingsMore&&window.__settingsMore($('aMore'));
 $('aPin').onclick=()=>{close();if(hasPin){LS.del(lockKey(ME));toast('Bloqueio com PIN desligado');return}
  let first='';askPin('Escolha um PIN de 4 números',async v=>{if(!first){first=v;setTimeout(()=>askPin('Repita o PIN',async v2=>{if(v2!==first){toast('Os PIN não coincidem');first='';return true}LS.set(lockKey(ME),await hash(v2+ME));toast('PIN ativado neste telemóvel 🔒');return true}),150);return true}return true})}};

// ---------- puxar para atualizar ----------
{let y0=null,dy=0;const P=$('pull');addEventListener('touchstart',e=>{if(scrollY>0||sh.classList.contains('on')||$('sim').classList.contains('on'))return;y0=e.touches[0].clientY;dy=0},{passive:true});
 addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0)P.style.transform=`translate(-50%,${Math.min(80,dy*.5)-60}px) rotate(${dy*2}deg)`},{passive:true});
 addEventListener('touchend',()=>{if(y0==null)return;if(dy>130){P.classList.add('spin');P.style.transform='translate(-50%,24px)';buzz(10);setTimeout(()=>location.reload(),500)}else P.style.transform='';y0=null})}

// ---------- simulador ----------
$('openSim').onclick=$('openSim2').onclick=()=>{$('sim').classList.add('on');buzz(5)};$('simClose').onclick=()=>$('sim').classList.remove('on');
{const o=[];for(let i=12;i<36;i++)o.push(`<option value="${i}">${MESL[i%12]} ${2027+Math.floor(i/12)}</option>`);$('ida').innerHTML=o.join('');$('ida').value='23';
 try{const v=JSON.parse(LS.get('cf_p28','{}'));if(v.ida)$('ida').value=v.ida;if(v.vm)$('vm').value=v.vm;if(v.vc)$('vc').value=v.vc}catch(e){}}
$('rq').value=K.rq;$('atr').value=K.atr;$('thL').textContent=K.thLabel;$('rqL').textContent=K.rqLabel;$('simNote').textContent=K.simNote;
['xin','rq','th','atr','mt','ida','vm','vc','ey','em','eacc','enos','eov'].forEach(id=>$(id).addEventListener('input',brasil));
{const o=[];for(let i=0;i<36;i++)o.push(`<option value="${i}">${MES[i%12]} ${String(2027+Math.floor(i/12)).slice(2)}</option>`);$('fm').innerHTML=o.join('');$('fm').value=String(Math.min(cur,35))}
$('ff').onsubmit=e=>{e.preventDefault();FL.push({m:+$('fm').value,d:$('fd').value.trim(),v:eur2($('fv').value)});$('fd').value='';$('fv').value='';saveF();brasil();buzz(15);toast('Dinheiro extra registado ✓')};
$('fl').onclick=e=>{const r=e.target.closest('[data-j]');if(!r)return;const j=+r.dataset.j;openSheet(`<h3>Remover "${esc(FL[j].d)}"?</h3><div class="row2"><button class="b o" id="cx">Cancelar</button><button class="b" id="cy" style="background:var(--r);color:#fff">Remover</button></div>`);$('cx').onclick=close;$('cy').onclick=()=>{FL.splice(j,1);saveF();close();brasil()}};

// ---------- API para os módulos extra ----------
window.__APP={get S(){return S},get FL(){return FL},set FL(v){FL=v},get A(){return A},set A(v){A=v},get cur(){return cur},get DIAS(){return DIAS},get ready(){return ready},
 M,D,K,DEB,GRP,WHO,db,ME,myName,NAMES,MES,MESL,CC,ORD,calc,fmt,fmt0,st,save,saveF,saveA,all,brasil,openSheet,close,toast,typ,val,paid,hasV,mlabel,debtPaid,esc,buzz,go,setCur};
// ---------- arranque e tempo real ----------
document.querySelectorAll('.sk').forEach(e=>e.classList.add('sk'));
// arranque rápido: mostra já os últimos dados guardados neste aparelho (substituídos quando chegarem os do servidor)
{const I=window.__INST;if(I&&I.uid===ME){try{S=I.S||{};A=I.A||{};FL=I.FL||[];DIAS=I.DIAS||{};Object.assign(NAMES,I.NAMES||{});$('hSal').classList.remove('sk');$('sync').innerHTML='<span class="live off"></span>A ligar…'}catch(e){}}}
all();
// guarda o instantâneo para o próximo arranque (só com dados vindos do servidor)
let tInst=0;const guardarInst=()=>{if(!ready||window.__semInst)return;try{const R=window.__REPO;LS.set(INSTK,JSON.stringify({v:1,uid:ME,nome:myName,D,novo:NOVO,lerNovo:!!(R&&R.lerNovo&&R.lerNovo()),S,A,FL,DIAS,NAMES,em:Date.now()}))}catch(e){}};
const agendarInst=()=>{clearTimeout(tInst);tInst=setTimeout(guardarInst,1500)};
addEventListener('pagehide',guardarInst);document.addEventListener('visibilitychange',()=>{if(document.hidden)guardarInst()});
(window.__arranque=window.__arranque||{}).guardar=guardarInst;
db.collection('pessoas').onSnapshot(q=>{q.docs.forEach(d=>NAMES[d.id]=d.data().nome||'alguém');if(ready){inicio();contas()}},()=>{});
let first=true;
const NOVO=!!(REPO&&REPO.usandoNovo);// com config/app.lerNovo=true os meses e as ações vêm do modelo novo, com o mesmo formato
const ouvirMeses=(cb,er)=>NOVO?REPO.ouvirMeses(cb,er):db.collection('meses').onSnapshot({includeMetadataChanges:true},cb,er);
ouvirMeses(q=>{const n={};q.docs.forEach(d=>{const v=d.data();SNAP['meses/'+d.id]=JSON.parse(JSON.stringify(v));n[d.id]={i:{...(v.i||{})},x:(v.x||[]).map(o=>({...o}))}});
 if(!first){for(const[k,s]of Object.entries(n)){const old=S[k]||{i:{},x:[]},m=M.find(q=>q.k===k);if(!m)continue;
  for(const[id,o]of Object.entries(s.i)){const p=old.i[id];if(o.ok&&!(p&&p.ok)&&o.by&&o.by!==ME){const c=m.c.find(c=>c[0]===id),e=m.e.find(e=>e[0]===id);toast(`${NAMES[o.by]||'Alguém'} ${e?'recebeu':'pagou'} ${c?c[2]:e?e[1]:'uma conta'} ✓`);buzz(20);break}}
  s.x.forEach(o=>{if(o.by&&o.by!==ME&&!old.x.find(p=>p.id===o.id))toast(`${NAMES[o.by]||'Alguém'} lançou "${o.n}" · ${fmt(+o.v)}`)})}}
 first=false;S=n;ready=true;document.body.classList.add('ready');$('hSal').classList.remove('sk');
 if(!q.metadata.fromCache)agendarInst();window.__onData&&window.__onData();$('sync').innerHTML=q.metadata.fromCache?'<span class="live off"></span>Sem rede · sincroniza depois':'<span class="live"></span>Ao vivo · partilhado';all()},
 ()=>{$('sync').innerHTML='<span class="live off"></span>Sem permissão';});
db.doc('brasil/fundo').onSnapshot(d=>{SNAP['brasil/fundo']=d.exists?JSON.parse(JSON.stringify(d.data())):null;FL=d.exists?(d.data().l||[]).map(o=>({...o})):[];brasil()},()=>{});
db.doc('config/dias').onSnapshot(d=>{DIAS=d.exists?{...(d.data().d||{})}:{};if(ready){inicio();contas()}},()=>{});
(NOVO?(cb,er)=>REPO.ouvirAcoes(cb,er):(cb,er)=>db.doc('plano/acoes').onSnapshot(cb,er))(d=>{SNAP['plano/acoes']=d.exists?JSON.parse(JSON.stringify(d.data())):null;A=d.exists?{...(d.data().d||{})}:{};plano()},()=>{});
}
})();
