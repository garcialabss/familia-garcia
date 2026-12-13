// Família Garcia · módulos extra: novidades, erros, Face ID, histórico e desfazer,
// cópias de segurança, relatório do mês, Brasil em reais, importar extrato e lembretes.
(function(){
'use strict';
const VER='3.0';
const NOVIDADES=[
 ['🔔','Lembretes no telemóvel','Aviso antes de uma conta vencer e quando o outro paga alguma coisa. Ative em Ajustes.'],
 ['🙂','Face ID / impressão digital','Abra a app com o rosto ou o dedo, como no banco. Ative em Ajustes.'],
 ['↩️','Histórico e desfazer','Veja quem mudou o quê e desfaça um engano com um toque.'],
 ['🛟','Cópias de segurança','Uma cópia de tudo é guardada todas as semanas. Pode descarregar ou restaurar.'],
 ['📄','Relatório do mês','Resumo bonito do mês, pronto a guardar em PDF.'],
 ['🇧🇷','Brasil em reais','O dinheiro do Brasil também em reais, com o câmbio do dia, e a previsão de quando chegam à meta.'],
 ['🏦','Importar extrato do banco','Leia o ficheiro CSV do banco e lance as despesas de uma vez.'],
 ['📅','Dia de vencimento','Abra uma conta e diga em que dia vence. A app avisa quando está perto.']];
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=()=>window.__APP;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let uq=0;const uniq=svg=>{const k='u'+(++uq)+'_';return svg.replace(/id="([^"]+)"/g,'id="'+k+'$1"').replace(/url\(#([^)]+)\)/g,'url(#'+k+'$1)').replace(/href="#([^"]+)"/g,'href="#'+k+'$1"')};
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

// ---------- estilos ----------
const css=document.createElement('style');css.textContent=`
.due{color:var(--yd);font-weight:600}.due.late{color:var(--r)}
.pin.nopin .dots,.pin.nopin .pad{display:none}
#pinBio{display:flex;align-items:center;gap:10px;margin:6px auto 0;padding:12px 20px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:inherit;font:600 calc(15*var(--px)) Inter,system-ui,sans-serif;cursor:pointer}
#pinBio svg{width:22px;height:22px}
.nv{display:grid;gap:12px;margin:14px 0}.nv>div{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start}.nv i{font-style:normal;font-size:calc(22*var(--px));line-height:1.2}.nv b{display:block}.nv span{color:var(--mut);font-size:calc(13*var(--px))}
.hl{display:grid;gap:2px}.hl>div{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}.hl>div:last-child{border:0}
.hl small{color:var(--mut);display:block;font-size:calc(12*var(--px))}.hl .b{min-height:34px;padding:0 12px;font-size:calc(13*var(--px))}
.bk{display:flex;gap:6px}
.brl{margin-top:14px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.08);display:grid;gap:4px;font-size:calc(13*var(--px))}
.brl b.big2{font-size:calc(20*var(--px))}.brl .mut{color:rgba(255,255,255,.7)}
.splashL{width:92px;height:92px;margin:0 auto 8px;animation:spl 1.6s ease-in-out infinite}
@keyframes spl{0%,100%{transform:scale(1);filter:drop-shadow(0 0 0 rgba(245,196,81,0))}50%{transform:scale(1.05);filter:drop-shadow(0 0 18px rgba(245,196,81,.45))}}
.imp{max-height:46vh;overflow:auto;margin:10px 0;border:1px solid var(--line);border-radius:14px}
.imp label{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:center;padding:9px 10px;border-bottom:1px solid var(--line);font-size:calc(13*var(--px))}
.imp label:last-child{border:0}.imp small{color:var(--mut);display:block}.imp select{font-size:calc(12*var(--px));padding:4px;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit;margin-top:3px}
#rep{position:fixed;inset:0;z-index:80;background:#e9edf3;overflow:auto;display:none;color:#0f172a}
#rep.on{display:block}
#rep .rbar{position:sticky;top:0;display:flex;gap:8px;justify-content:space-between;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;background:#0b1220;color:#fff;z-index:2}
#rep .rbar button{border:0;border-radius:12px;padding:10px 14px;font:600 calc(14*var(--px)) Inter,system-ui,sans-serif;cursor:pointer}
#rep .rbar .p{background:var(--accent);color:#fff}#rep .rbar .c{background:rgba(255,255,255,.12);color:#fff}
.rpage{max-width:780px;margin:14px auto 40px;background:#fff;border-radius:18px;padding:30px 30px 24px;box-shadow:0 10px 40px rgba(15,23,42,.12);font:calc(14*var(--px))/1.45 Inter,system-ui,sans-serif}
.rpage h1{font-size:calc(24*var(--px));margin:0}.rpage h2{font-size:calc(14*var(--px));text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin:26px 0 8px}
.rhead{display:flex;gap:14px;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:14px}.rhead svg{width:54px;height:54px;flex:none}
.rhead .m{color:#64748b;font-size:calc(13*var(--px))}
.rk{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:16px}.rk div{background:#f1f5f9;border-radius:12px;padding:10px 12px}.rk small{display:block;color:#64748b;font-size:calc(11*var(--px))}.rk b{font-size:calc(16*var(--px))}
.rpage table{width:100%;border-collapse:collapse;font-size:calc(13*var(--px))}.rpage td,.rpage th{padding:7px 6px;border-bottom:1px solid #e2e8f0;text-align:left}.rpage th{color:#64748b;font-weight:600;font-size:calc(11*var(--px));text-transform:uppercase}
.rpage td.n,.rpage th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.rbarh{height:8px;border-radius:6px;background:#e2e8f0;overflow:hidden}.rbarh i{display:block;height:100%;border-radius:6px}
.rpos{color:#059669}.rneg{color:#dc2626}.rfoot{margin-top:24px;color:#94a3b8;font-size:calc(11*var(--px));display:flex;justify-content:space-between}
.rnote{background:#f8fafc;border-left:3px solid #3d7bff;padding:10px 12px;border-radius:8px;margin-top:14px}
@media (max-width:560px){.rpage{margin:0;border-radius:0;padding:20px 16px}.rk{grid-template-columns:1fr 1fr}}
@media print{body>*:not(#rep){display:none!important}#rep{position:static;display:block!important;background:#fff;overflow:visible}#rep .rbar{display:none}.rpage{box-shadow:none;margin:0;max-width:none;border-radius:0;padding:0}canvas#bg{display:none!important}
 @page{size:A4;margin:14mm}#rep,#rep *{-webkit-print-color-adjust:exact;print-color-adjust:exact}.rpage h2{break-after:avoid}.rpage tr,.rk,.rnote{break-inside:avoid}}
`;document.head.appendChild(css);

// ---------- ecrã de arranque ----------
try{const gl=$('g-load');if(gl&&window.__logoSVG){gl.innerHTML=`<div class="splashL">${uniq(window.__logoSVG(+LS.get('fg_logo_pct',0),92,22))}</div><p>A abrir…</p>`;
 const gb=document.querySelector('.gbox > svg.logo');if(gb)gb.style.display='none'}}catch(e){}

// ---------- botão Face ID no ecrã de bloqueio ----------
{const p=$('pin');if(p&&!$('pinBio')){const b=document.createElement('button');b.id='pinBio';b.hidden=true;b.type='button';
 b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M7 21H5a2 2 0 0 1-2-2v-2M17 21h2a2 2 0 0 0 2-2v-2M9 9v1M15 9v1M12 9v4h-1M9 16c1.6 1.3 4.4 1.3 6 0"/></svg>${isIOS?'Usar Face ID':'Usar impressão digital'}`;
 p.insertBefore(b,$('pinForgot'))}}

// ---------- registo de erros ----------
let nErr=0;const errQ=[];
function logErr(msg,src,line){if(nErr>=5)return;nErr++;const e={ts:Date.now(),msg:String(msg).slice(0,400),src:String(src||'').slice(0,200),line:line||0,ver:VER,ua:navigator.userAgent.slice(0,160),by:window.__UID||'',ecra:location.hash||''};
 if(window.__DB)window.__DB.collection('erros').doc(e.ts+'-'+Math.random().toString(36).slice(2,6)).set(e).catch(()=>{});else errQ.push(e)}
addEventListener('error',e=>{if(e.message)logErr(e.message,e.filename,e.lineno)});
addEventListener('unhandledrejection',e=>{const r=e.reason;const m=r&&(r.message||r.code)||String(r);if(/permission|network|offline|unavailable/i.test(m))return;logErr('Promise: '+m,'',0)});

// ---------- biometria (WebAuthn, só neste telemóvel) ----------
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
async function bioOK(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}}
async function bioRegister(){const ap=A();const id=new TextEncoder().encode(ap.ME);
 const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Família Garcia'},user:{id,name:(ap.myName||'familia')+'@familia-garcia',displayName:ap.myName||'Família Garcia'},
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
 return b64(c.rawId)}
let bioBusy=false;
window.__bioCheck=async id=>{if(bioBusy)return false;bioBusy=true;try{const r=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:unb64(id)}],userVerification:'required',timeout:60000}});return !!r}catch(e){return false}finally{bioBusy=false}};

// ---------- histórico e desfazer ----------
const nm=(k,id)=>{const ap=A(),m=ap.M.find(q=>q.k===k);if(!m)return id;const c=m.c.find(q=>q[0]===id);if(c)return c[2];const e=m.e.find(q=>q[0]===id);return e?e[1]:id};
const isInc=(k,id)=>{const m=A().M.find(q=>q.k===k);return !!(m&&m.e.find(q=>q[0]===id))};
function describe(doc,b,a){const ap=A(),fmt=ap.fmt,out=[];b=b||{};
 if(doc.startsWith('meses/')){const k=doc.slice(6),ml=ap.MESL[+k.slice(5)-1]+' '+k.slice(0,4);const bi=b.i||{},ai=a.i||{};
  for(const id of new Set([...Object.keys(bi),...Object.keys(ai)])){const p=bi[id]||{},n=ai[id]||{};const inc=isInc(k,id);
   if(!!p.ok!==!!n.ok)out.push((n.ok?(inc?'recebeu ':'pagou '):'desmarcou ')+nm(k,id));
   else if((p.v??null)!==(n.v??null))out.push('mudou o valor de '+nm(k,id)+(n.v!=null&&n.v!==''?' para '+fmt(+n.v):' para o previsto'))}
  const bx=b.x||[],ax=a.x||[];
  ax.forEach(x=>{const o=bx.find(q=>q.id===x.id);if(!o)out.push('lançou "'+x.n+'" ('+fmt(+x.v)+')');else if(!!o.ok!==!!x.ok)out.push((x.ok?'marcou como pago ':'desmarcou ')+'"'+x.n+'"')});
  bx.forEach(x=>{if(!ax.find(q=>q.id===x.id))out.push('removeu "'+x.n+'"')});
  return out.length?out.join(', ')+' · '+ml:'alterou '+ml}
 if(doc==='brasil/fundo'){const bl=b.l||[],al=a.l||[];if(al.length>bl.length){const x=al[al.length-1];return 'juntou '+fmt(+x.v)+' ao Brasil ("'+x.d+'")'}if(al.length<bl.length){const x=bl.find(q=>!al.some(r=>r.d===q.d&&+r.v===+q.v&&+r.m===+q.m));return 'removeu '+(x?'"'+x.d+'" ('+fmt(+x.v)+')':'um valor')+' do Brasil'}return 'alterou o dinheiro do Brasil'}
 if(doc==='plano/acoes'){const bd=b.d||{},ad=a.d||{};const all=ap.D.ACT.flatMap(p=>p[1]);for(const[id,t]of all.map(x=>[x[0],x[1]]))if(!!bd[id]!==!!ad[id])return (ad[id]?'concluiu ':'reabriu ')+'"'+t+'"';return 'alterou o plano de ação'}
 return 'alterou '+doc}
window.__logChange=(doc,before,after)=>{const ap=A();if(!ap)return;const a=JSON.parse(JSON.stringify(after));if(JSON.stringify(before||null)===JSON.stringify(a))return;
 const ts=Date.now();ap.db.collection('historico').doc(ts+'-'+ap.ME.slice(0,6)).set({ts,by:ap.ME,doc,desc:describe(doc,before,a),antes:JSON.stringify(before||null),depois:JSON.stringify(a)}).catch(()=>{})};
// modelo novo (roadmap #7): desfazer e restaurar também atualizam a cópia em paralelo (falhas ignoradas)
function espelhoDesfazer(doc,now,b){const R=window.__REPO;if(!R)return;try{if(doc.startsWith('meses/'))R.espelharMesCompleto(doc.slice(6),b);else if(doc==='plano/acoes')R.espelharAcoes(now&&now.d,b.d)}catch(e){}}
async function histSheet(){const ap=A();ap.openSheet('<h3>Histórico</h3><div class="mut">A carregar…</div>');
 let q;try{q=await ap.db.collection('historico').orderBy('ts','desc').limit(40).get()}catch(e){ap.openSheet('<h3>Histórico</h3><div class="mut">Sem ligação. Tente de novo.</div>');return}
 const L=q.docs.map(d=>({id:d.id,...d.data()}));const seen=new Set();
 const t=ts=>{const d=new Date(ts),h=new Date();const hm=d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===h.toDateString()?'Hoje '+hm:d.getDate()+' '+ap.MES[d.getMonth()]+' '+hm};
 ap.openSheet(`<h3>Histórico</h3><div class="mut">As últimas alterações. Pode desfazer a mais recente de cada mês ou secção.</div><div class="hl" id="hl">${L.length?L.map(h=>{const can=!seen.has(h.doc)&&!h.desfeita;seen.add(h.doc);
  return `<div><div><b>${esc(ap.NAMES[h.by]||'Alguém')}</b> ${esc(h.desc)}<small>${t(h.ts)}${h.desfeita?' · desfeito':''}</small></div>${can?`<button class="b o" data-u="${esc(h.id)}">Desfazer</button>`:'<span></span>'}</div>`}).join(''):'<div class="mut" style="padding:12px 0">Ainda sem alterações registadas.</div>'}</div>`);
 $('hl').onclick=async e=>{const b=e.target.closest('[data-u]');if(!b)return;const h=L.find(x=>x.id===b.dataset.u);if(!h)return;
  ap.openSheet(`<h3>Desfazer?</h3><div class="mut">${esc(ap.NAMES[h.by]||'Alguém')} ${esc(h.desc)}.<br><br>Volta a ficar como estava antes desta alteração.</div><div class="row2"><button class="b o" id="ux">Cancelar</button><button class="b bl" id="uy">Desfazer</button></div>`);
  $('ux').onclick=ap.close;$('uy').onclick=async()=>{try{const before=JSON.parse(h.antes);const empty=h.doc.startsWith('meses/')?{i:{},x:[]}:h.doc==='brasil/fundo'?{l:[]}:{d:{}};
   const now=JSON.parse(h.depois);await ap.db.doc(h.doc).set(before||empty);espelhoDesfazer(h.doc,now,before||empty);
   const ts=Date.now();await ap.db.collection('historico').doc(ts+'-'+ap.ME.slice(0,6)).set({ts,by:ap.ME,doc:h.doc,desc:'desfez: '+h.desc,antes:JSON.stringify(now),depois:JSON.stringify(before||empty)});
   await ap.db.collection('historico').doc(h.id).set({desfeita:true},{merge:true});ap.close();ap.toast('Desfeito ↩️');ap.buzz(15)}catch(x){ap.toast('Não consegui desfazer. Tente de novo.')}}}}

// ---------- cópias de segurança ----------
const wk=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y=t.getUTCFullYear();const w=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7);return y+'-S'+String(w).padStart(2,'0')};
async function snapshot(){const ap=A();const p=await ap.db.doc('config/plano').get();const meses={};Object.entries(ap.S).forEach(([k,v])=>meses[k]=JSON.parse(JSON.stringify(v)));
 return{_tipo:'familia-garcia-copia',ver:VER,em:Date.now(),por:ap.ME,nome:ap.myName,meses,fundo:JSON.parse(JSON.stringify(ap.FL)),acoes:JSON.parse(JSON.stringify(ap.A)),dias:JSON.parse(JSON.stringify(ap.DIAS)),plano:p.exists?p.data().json:null}}
async function makeCopy(id){const ap=A();const s=await snapshot();await ap.db.collection('copias').doc(id).set(s);return s}
let autoDone=false;
async function autoCopy(){if(autoDone)return;autoDone=true;const ap=A();const id=wk(new Date());try{const d=await ap.db.collection('copias').doc(id).get();if(!d.exists)await makeCopy(id)}catch(e){}}
// cópias descarregadas saem cifradas com uma palavra-passe (AES-GCM + PBKDF2), para não ficarem legíveis se o ficheiro for parar a outras mãos
const B64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),UB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function chave(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function cifrar(obj,pw){const salt=rnd(16),iv=rnd(12);const k=await chave(pw,salt);const d=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj)));return{_tipo:'familia-garcia-copia-cifrada',v:1,em:obj.em||Date.now(),salt:B64(salt),iv:B64(iv),data:B64(d)}}
async function decifrar(c,pw){const k=await chave(pw,UB64(c.salt));const d=await crypto.subtle.decrypt({name:'AES-GCM',iv:UB64(c.iv)},k,UB64(c.data));return JSON.parse(new TextDecoder().decode(d))}
function pedirPw(novo,cb){const ap=A();ap.openSheet(`<h3>${novo?'Proteger a cópia':'Abrir a cópia'}</h3><div class="mut">${novo?'Escolha uma palavra-passe para esta cópia (mínimo 8 caracteres). Sem ela ninguém consegue ler o ficheiro, nem vocês, por isso guardem-na bem.':'Escreva a palavra-passe usada quando a cópia foi descarregada.'}</div>
 <label class="fld" for="pw1">Palavra-passe</label><input class="inp" id="pw1" type="password" autocomplete="new-password">${novo?'<label class="fld" for="pw2">Repetir</label><input class="inp" id="pw2" type="password" autocomplete="new-password">':''}<p id="pwE" style="color:var(--r);min-height:1em;margin:6px 0"></p>
 <button class="b bl" id="pwOk" style="width:100%">${novo?'Cifrar e descarregar':'Abrir'}</button>`);
 $('pwOk').onclick=async()=>{const a=$('pw1').value,b=novo?$('pw2').value:a;if(novo&&a.length<8){$('pwE').textContent='Use pelo menos 8 caracteres.';return}if(a!==b){$('pwE').textContent='As duas não são iguais.';return}$('pwOk').disabled=true;try{await cb(a)}catch(e){$('pwOk').disabled=false;$('pwE').textContent=novo?'Não consegui cifrar a cópia.':'Palavra-passe errada ou ficheiro danificado.'}}}
function downloadSafe(obj,name){pedirPw(true,async pw=>{const c=await cifrar(obj,pw);download(c,name.replace(/\.json$/,'')+'-cifrada.json');A().close();A().toast('Cópia cifrada descarregada 🔒')})}
function download(obj,name){const blob=new Blob([JSON.stringify(obj,null,1)],{type:'application/json'});const f=new File([blob],name,{type:'application/json'});
 const link=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)};
 if(navigator.canShare&&navigator.canShare({files:[f]})&&isIOS){navigator.share({files:[f],title:name}).catch(e=>{if(e&&e.name!=='AbortError')link()});return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
async function restore(c){const ap=A();await makeCopy('antes-de-restaurar-'+Date.now());const w=[];
 const ks=new Set([...Object.keys(c.meses||{}),...Object.keys(ap.S)]);ks.forEach(k=>w.push(ap.db.doc('meses/'+k).set((c.meses||{})[k]||{i:{},x:[]})));
 w.push(ap.db.doc('brasil/fundo').set({l:c.fundo||[]}),ap.db.doc('plano/acoes').set({d:c.acoes||{}}),ap.db.doc('config/dias').set({d:c.dias||{}}));const A0=JSON.parse(JSON.stringify(ap.A||{}));await Promise.all(w);
 {const R=window.__REPO;if(R)try{ks.forEach(k=>R.espelharMesCompleto(k,(c.meses||{})[k]||{i:{},x:[]}));R.espelharAcoes(A0,c.acoes||{})}catch(e){}}
 const ts=Date.now();ap.db.collection('historico').doc(ts+'-'+ap.ME.slice(0,6)).set({ts,by:ap.ME,doc:'copias',desc:'restaurou a cópia de '+new Date(c.em).toLocaleDateString('pt-PT'),antes:'null',depois:'null',desfeita:true}).catch(()=>{})}
async function copiesSheet(){const ap=A();ap.openSheet('<h3>Cópias de segurança</h3><div class="mut">A carregar…</div>');
 let L=[];try{const q=await ap.db.collection('copias').orderBy('em','desc').limit(12).get();L=q.docs.map(d=>({id:d.id,...d.data()}))}catch(e){}
 ap.openSheet(`<h3>Cópias de segurança</h3><div class="mut">Todas as semanas a app guarda sozinha uma cópia de tudo: pagamentos, lançamentos, Brasil e plano.</div>
 <div style="display:grid;gap:8px;margin:14px 0"><button class="b bl" id="cNow">Fazer uma cópia agora</button><button class="b o" id="cDl">Descarregar cópia cifrada 🔒</button><label class="b o" style="display:flex;align-items:center;justify-content:center;cursor:pointer">Restaurar de um ficheiro<input type="file" id="cUp" accept=".json,application/json" hidden></label></div>
 <div class="hl" id="cl">${L.length?L.map(c=>`<div><div><b>${new Date(c.em).toLocaleDateString('pt-PT',{day:'numeric',month:'long',year:'numeric'})}</b><small>${new Date(c.em).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})} · ${esc(ap.NAMES[c.por]||c.nome||'')}${c.id.startsWith('antes')?' · antes de restaurar':''}</small></div><div class="bk"><button class="b o" data-d="${esc(c.id)}">⬇︎</button><button class="b o" data-r="${esc(c.id)}">Restaurar</button></div></div>`).join(''):'<div class="mut" style="padding:12px 0">A primeira cópia é feita hoje.</div>'}</div>`);
 $('cNow').onclick=async()=>{try{await makeCopy(new Date().toISOString().slice(0,16).replace(/[:T]/g,'-'));ap.toast('Cópia feita ✓');copiesSheet()}catch(e){ap.toast('Sem ligação. Tente de novo.')}};
 $('cDl').onclick=async()=>{try{downloadSafe(await snapshot(),'familia-garcia-copia-'+new Date().toISOString().slice(0,10)+'.json')}catch(e){ap.toast('Não consegui criar a cópia.')}};
 const ask=(c)=>{ap.openSheet(`<h3>Restaurar esta cópia?</h3><div class="mut">Tudo volta a ficar como estava a ${new Date(c.em).toLocaleString('pt-PT',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}, nos dois telemóveis.<br><br>Antes de restaurar, a app guarda uma cópia do estado atual, por isso pode voltar atrás.</div><div class="row2"><button class="b o" id="rx">Cancelar</button><button class="b" id="ry" style="background:var(--r);color:#fff">Restaurar</button></div>`);
  $('rx').onclick=ap.close;$('ry').onclick=async()=>{$('ry').disabled=true;try{await restore(c);ap.close();ap.toast('Cópia restaurada ✓')}catch(e){ap.toast('Não consegui restaurar. Tente de novo.');$('ry').disabled=false}}};
 $('cUp').onchange=async e=>{const f=e.target.files[0];if(!f)return;let c;try{c=JSON.parse(await f.text())}catch(x){ap.toast('Este ficheiro não é uma cópia da app.');return}
  if(c._tipo==='familia-garcia-copia-cifrada'){pedirPw(false,async pw=>{const d=await decifrar(c,pw);if(d._tipo!=='familia-garcia-copia')throw 0;ask(d)});return}
  if(c._tipo==='familia-garcia-copia')ask(c);else ap.toast('Este ficheiro não é uma cópia da app.')};
 $('cl').onclick=async e=>{const d=e.target.closest('[data-d]'),r=e.target.closest('[data-r]');const id=(d||r)&&(d||r).dataset[d?'d':'r'];if(!id)return;
  const doc=await ap.db.collection('copias').doc(id).get();if(!doc.exists)return;const c=doc.data();if(d)downloadSafe(c,'familia-garcia-copia-'+id+'.json');else ask(c)}}

// ---------- relatório do mês ----------
// somas em cêntimos inteiros (dinheiro.js); só se volta a € para mostrar
const {cent,eur,somaC}=window.__DIN;
function report(){const ap=A(),m=ap.M[ap.cur],s=ap.st(m.k),c=ap.calc(m),fmt=ap.fmt;const i=ap.cur,pm=i>0?ap.M[i-1]:null,pc=pm?ap.calc(pm):null;
 const ml=ap.mlabel(m),prev=eur(cent(c.E)-cent(c.C)),pago=c.C?Math.round(c.CP/c.C*100):0;
 const catC=(mm,ss)=>{const o={};mm.c.forEach(q=>o[q[1]]=(o[q[1]]||0)+cent(ap.val(q[4],ss.i[q[0]])));ss.x.forEach(x=>{if(ap.typ(x)==='c')o[x.c]=(o[x.c]||0)+cent(x.v)});Object.keys(o).forEach(k=>o[k]=eur(o[k]));return o};
 const cat=catC(m,s);const tot=eur(somaC(Object.values(cat)))||1;const cats=Object.entries(cat).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]);
 const pcat=pm?catC(pm,ap.st(pm.k)):{};
 const rows=m.c.map(q=>{const x=s.i[q[0]],ok=x&&x.ok;return[q[2],q[1],ap.val(q[4],x),ok,ok&&x.by?ap.NAMES[x.by]||'':'']}).concat(s.x.filter(x=>ap.typ(x)==='c').map(x=>[x.n+' (extra)',x.c,+x.v,x.ok,x.ok&&x.by?ap.NAMES[x.by]||'':'']));
 const ent=m.e.map(q=>{const x=s.i[q[0]];return[q[1],ap.val(q[3],x),x&&x.ok]}).concat(s.x.filter(x=>ap.typ(x)==='e').map(x=>[x.n+' (extra)',+x.v,x.ok]));
 const dp=ap.debtPaid();const debts=ap.DEB.map(d=>{const p=dp[d[0]]||0,f=eur(Math.max(0,cent(d[2])-cent(p)));return[d[1],d[2],f,Math.min(100,p/d[2]*100)]});
 const dT=eur(somaC(debts,d=>d[2])),dA=eur(somaC(debts,d=>d[1]));const br=eur(somaC(ap.FL,f=>f.v));
 const pend=rows.filter(r=>!r[3]);const logo=window.__logoSVG?uniq(window.__logoSVG(+LS.get('fg_logo_pct',0),54,14)):'';
 const diff=(k)=>pm&&pcat[k]!=null?(()=>{const d=eur(cent(cat[k]||0)-cent(pcat[k]));return Math.abs(d)<1?'<span style="color:#94a3b8">=</span>':`<span class="${d>0?'rneg':'rpos'}">${d>0?'+':''}${fmt(d)}</span>`})():'';
 let note=prev>=0?`Este mês sobram <b>${fmt(prev)}</b>.`:`Este mês faltam <b>${fmt(-prev)}</b>.`;if(pc){const d=eur(cent(prev)-(cent(pc.E)-cent(pc.C)));note+=` Em relação a ${ap.MESL[+pm.k.slice(5)-1].toLowerCase()}, ${d>=0?'ficam melhor':'ficam pior'} em <b>${fmt(Math.abs(d))}</b>.`}
 if(pend.length)note+=` Ainda há <b>${pend.length}</b> ${pend.length===1?'conta':'contas'} por pagar (${fmt(eur(somaC(pend,r=>r[2])))}).`;else note+=' Todas as contas estão pagas. ✓';
 let r=$('rep');if(!r){r=document.createElement('div');r.id='rep';document.body.appendChild(r)}
 r.innerHTML=`<div class="rbar"><button class="c" id="rC">Fechar</button><b>Relatório</b><button class="p" id="rP">Guardar PDF</button></div>
 <div class="rpage"><div class="rhead">${logo}<div><h1>Relatório de ${esc(ml)}</h1><div class="m">Família Garcia · Controle financeiro · gerado a ${new Date().toLocaleDateString('pt-PT',{day:'numeric',month:'long',year:'numeric'})}</div></div></div>
 <div class="rk"><div><small>Entradas</small><b>${fmt(c.E)}</b></div><div><small>Saídas</small><b>${fmt(c.C)}</b></div><div><small>Saldo previsto</small><b class="${prev<0?'rneg':'rpos'}">${fmt(prev)}</b></div><div><small>Contas pagas</small><b>${pago}%</b></div></div>
 <div class="rnote">${note}</div>
 <h2>Para onde foi o dinheiro</h2><table><tr><th>Categoria</th><th style="width:38%"></th><th class="n">Valor</th><th class="n">%</th>${pm?`<th class="n">vs ${ap.MES[+pm.k.slice(5)-1]}</th>`:''}</tr>${cats.map(([k,v])=>`<tr><td>${esc(k)}</td><td><div class="rbarh"><i style="width:${v/cats[0][1]*100}%;background:${ap.CC[k]||'#3d7bff'}"></i></div></td><td class="n">${fmt(v)}</td><td class="n">${Math.round(v/tot*100)}%</td>${pm?`<td class="n">${diff(k)}</td>`:''}</tr>`).join('')}</table>
 <h2>Entradas</h2><table><tr><th>Descrição</th><th class="n">Valor</th><th class="n">Estado</th></tr>${ent.map(e=>`<tr><td>${esc(e[0])}</td><td class="n">${fmt(e[1])}</td><td class="n">${e[2]?'<span class="rpos">Recebido</span>':'Previsto'}</td></tr>`).join('')}</table>
 <h2>Contas do mês</h2><table><tr><th>Conta</th><th>Categoria</th><th class="n">Valor</th><th class="n">Estado</th></tr>${rows.map(q=>`<tr><td>${esc(q[0])}</td><td>${esc(q[1])}</td><td class="n">${fmt(q[2])}</td><td class="n">${q[3]?`<span class="rpos">Pago${q[4]?' · '+esc(q[4]):''}</span>`:'<span class="rneg">Pendente</span>'}</td></tr>`).join('')}</table>
 <h2>Dívidas</h2><table><tr><th>Dívida</th><th style="width:34%"></th><th class="n">Falta</th></tr>${debts.map(d=>`<tr><td>${esc(d[0])}</td><td><div class="rbarh"><i style="width:${d[3]}%;background:#10b981"></i></div></td><td class="n">${d[2]<=0?'<span class="rpos">Paga ✓</span>':fmt(d[2])}</td></tr>`).join('')}<tr><td><b>Total</b></td><td>${dA?Math.round((dA-dT)/dA*100):0}% já pago</td><td class="n"><b>${fmt(dT)}</b></td></tr></table>
 <h2>Brasil</h2><table><tr><td>Dinheiro extra juntado</td><td class="n"><b>${fmt(br)}</b>${BRL.rate?` · ≈ R$ ${(br*BRL.rate).toLocaleString('pt-BR',{maximumFractionDigits:0})}`:''}</td></tr>${BI?`<tr><td>Caminho feito até ao Brasil</td><td class="n"><b>${Math.round(BI.pc)}%</b></td></tr>`:''}</table>
 <div class="rfoot"><span>Família Garcia</span><span>${esc(ml)}</span></div></div>`;
 r.classList.add('on');r.scrollTop=0;$('rC').onclick=()=>r.classList.remove('on');$('rP').onclick=()=>{const t=document.title;document.title='Relatório '+ml+' - Família Garcia';window.print();setTimeout(()=>document.title=t,1000)}}
window.__report=report;

// ---------- Brasil em reais e previsão ----------
const BRL={rate:+LS.get('fg_brl',0)||0,day:LS.get('fg_brl_d','')};let BI=null;
async function getRate(){const today=new Date().toISOString().slice(0,10);if(BRL.rate&&BRL.day===today)return;
 for(const u of['https://api.frankfurter.dev/v1/latest?base=EUR&symbols=BRL','https://api.frankfurter.app/latest?from=EUR&to=BRL']){try{const j=await fetch(u).then(r=>r.json());const v=j&&j.rates&&j.rates.BRL;if(v){BRL.rate=v;BRL.day=today;BRL.date=j.date;LS.set('fg_brl',v);LS.set('fg_brl_d',today);paintBR();return}}catch(e){}}}
const R$=v=>'R$ '+Math.round(v).toLocaleString('pt-BR');
function paintBR(){const ap=A();if(!ap||!BI)return;let el=$('brl');if(!el){const h=document.querySelector('#v-brasil .bhero');if(!h)return;el=document.createElement('div');el.id='brl';el.className='brl';h.appendChild(el)}
 const now=new Date(),idx=(now.getFullYear()-2027)*12+now.getMonth();let prev='';
 const fC=cent(BI.feito),aC=cent(BI.alvo);
 if(fC>=aC)prev='Meta atingida! 🎉';else if(idx<1||fC<=0)prev='A previsão aparece quando houver um mês de plano registado.';
 else{const rate=fC/(idx+1);const left=Math.ceil((aC-fC)/rate);const t=idx+left;prev=left>120?'A este ritmo ainda falta muito: cada extra ajuda.':`A este ritmo chegam à meta em <b>${ap.MESL[t%12]} ${2027+Math.floor(t/12)}</b>.`}
 const r=BRL.rate;el.innerHTML=r?`<div class="mut">Em reais, com o câmbio de hoje</div><div><b class="big2 num mask">${R$(BI.extra*r)}</b> <span class="mut">juntados · meta ${R$(BI.mt*r)}</span></div><div class="mut">1 € = R$ ${r.toFixed(2).replace('.',',')}</div><div>${prev}</div>`:`<div>${prev}</div>`}
window.__brasilInfo=i=>{BI=i;paintBR()};

// ---------- importar extrato (CSV) ----------
const KW=[['Casa',/renda|condom|edp|endesa|goldenergy|iberdrola|epal|agua|água|meo|nos |vodafone|nowo|digi|seguro casa|ikea|leroy/i],['Transporte',/combust|galp|bp |repsol|cepsa|prio|portagem|via verde|fertagus|cp |metro|carris|navegante|uber|bolt|oficina|parque|estaciona/i],
 ['Filhos',/escola|creche|colegio|colégio|pediatr|brinquedo|kiabi|zippy|primark kids|farm.*infantil/i],['Dia a dia',/continente|pingo|lidl|aldi|mercadona|minipre|intermarch|auchan|el corte|farm|restaur|cafe|café|padaria|mcdonald|burger|glovo|uber eats|bolt food|cabeleir|worten|fnac|amazon|primark|zara|decathlon/i],
 ['Cartões',/cartao|cartão|cofidis|cetelem|unicre|wizink|universo|oney|american express/i],['Dívidas',/prestac|prestaç|credito|crédito|emprest|empréstim|financ/i],['Poupança',/poupan|deposito a prazo|depósito a prazo|ppr|cert.*aforro/i]];
const guess=d=>{for(const[c,r]of KW)if(r.test(d))return c;return'Dia a dia'};
function parseNum(s){s=String(s||'').trim().replace(/[€\s]|EUR/gi,'');if(!s)return NaN;if(/[\/:]|[a-z]/i.test(s))return NaN;const neg=/^\(.*\)$/.test(s)||/-$/.test(s);s=s.replace(/[()]/g,'').replace(/-$/,'');
 if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');const v=parseFloat(s);return neg?-Math.abs(v):v}
function parseDate(s){s=String(s||'').trim();let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);if(m){let y=+m[3];if(y<100)y+=2000;return new Date(y,+m[2]-1,+m[1])}m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(+m[1],+m[2]-1,+m[3]);return null}
function splitLine(l,sep){const o=[];let c='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(ch==='"'){if(q&&l[i+1]==='"'){c+='"';i++}else q=!q}else if(ch===sep&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o.map(x=>x.trim())}
function parseCSV(txt){const lines=txt.replace(/\r/g,'').split('\n').filter(l=>l.trim());if(lines.length<2)return[];const sep=[';','\t',','].map(s=>[s,(lines.slice(0,8).join('\n').match(new RegExp(s==='\t'?'\\t':s,'g'))||[]).length]).sort((a,b)=>b[1]-a[1])[0][0];
 const rows=lines.map(l=>splitLine(l,sep));let hi=rows.findIndex(r=>r.some(c=>/data|date/i.test(c))&&r.some(c=>/descri|movimento|detalhe|concept|description|designa/i.test(c)));
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');let H=hi>=0?rows[hi].map(norm):null;
 const col=re=>H?H.findIndex(h=>re.test(h)):-1;
 let cD=col(/data (mov|lanc|oper)|^data$|date|data/),cT=col(/descri|movimento|detalhe|concept|description|designa/),cV=H?H.findIndex(h=>/montante|valor|amount|importancia/.test(h)&&!/data|date|saldo/.test(h)):-1,cDeb=col(/debito|debit|saida/),cCred=col(/credito|credit|entrada/);
 const out=[];rows.slice(hi+1).forEach(r=>{if(hi<0){// sem cabeçalho: adivinhar
   const di=r.findIndex(c=>parseDate(c)),vi=r.map((c,i)=>[i,parseNum(c)]).filter(([i,v])=>!isNaN(v)&&i!==di).map(x=>x[0]);const ti=r.findIndex((c,i)=>i!==di&&isNaN(parseNum(c))&&c.length>2);
   if(di<0||ti<0||!vi.length)return;cD=di;cT=ti;cV=vi[0]}
  const d=parseDate(r[cD]);if(!d)return;let v=cV>=0?parseNum(r[cV]):NaN;if(isNaN(v)){const a=parseNum(r[cDeb]),b=parseNum(r[cCred]);if(!isNaN(a)&&a)v=-Math.abs(a);else if(!isNaN(b)&&b)v=Math.abs(b)}
  if(isNaN(v)||!v)return;const t=(r[cT]||'').replace(/\s+/g,' ').trim();out.push({d,t,v})});return out}
function importSheet(){const ap=A();ap.openSheet(`<h3>Importar extrato do banco</h3><div class="mut">No site ou na app do banco, exporte os movimentos em <b>CSV</b> (ou Excel guardado como CSV) e escolha o ficheiro aqui. A app sugere a categoria de cada movimento e não importa o mesmo duas vezes.</div>
 <label class="b bl" style="display:flex;align-items:center;justify-content:center;cursor:pointer;margin-top:14px">Escolher ficheiro CSV<input type="file" id="iC" accept=".csv,text/csv,.txt" hidden></label><div id="iR"></div>`);
 $('iC').onchange=async e=>{const f=e.target.files[0];if(!f)return;let txt;const buf=await f.arrayBuffer();txt=new TextDecoder('utf-8').decode(buf);if(/�/.test(txt))txt=new TextDecoder('windows-1252').decode(buf);
  const L=parseCSV(txt);const ok=L.map(x=>{const k=x.d.getFullYear()+'-'+String(x.d.getMonth()+1).padStart(2,'0');const imp=(x.d.toISOString().slice(0,10)+'|'+x.t+'|'+x.v).slice(0,120);const s=ap.S[k];
   const dup=!!(s&&(s.x||[]).some(q=>q.imp===imp));return{...x,k,imp,dup,inPlan:!!ap.M.find(m=>m.k===k),c:x.v>0?'Entradas':guess(x.t)}});
  if(!ok.length){$('iR').innerHTML='<p class="gerr" style="color:var(--r);margin-top:12px">Não encontrei movimentos neste ficheiro. Confirme que é o CSV dos movimentos.</p>';return}
  const cats=ap.ORD;$('iR').innerHTML=`<div class="mut" style="margin-top:12px">${ok.length} movimentos encontrados. Desmarque os que não quer lançar (por exemplo, contas que já estão no plano).</div>
  <div class="imp" id="iL">${ok.map((x,j)=>`<label><input type="checkbox" data-j="${j}" ${x.dup||!x.inPlan?'disabled':'checked'}><div>${esc(x.t||'Sem descrição')}<small>${x.d.toLocaleDateString('pt-PT')}${x.dup?' · já importado':!x.inPlan?' · mês fora do plano':''}</small>${x.v<0&&!x.dup&&x.inPlan?`<select data-c="${j}">${cats.map(c=>`<option${c===x.c?' selected':''}>${c}</option>`).join('')}</select>`:''}</div><b class="num" style="color:${x.v>0?'var(--gd)':'inherit'}">${x.v>0?'+':''}${ap.fmt(x.v)}</b></label>`).join('')}</div>
  <button class="b bl" id="iGo" style="width:100%">Lançar selecionados</button>`;
  $('iL').onchange=e=>{const s=e.target.closest('[data-c]');if(s)ok[+s.dataset.c].c=s.value};
  $('iGo').onclick=()=>{const sel=[...document.querySelectorAll('#iL input[data-j]:checked')].map(c=>ok[+c.dataset.j]);if(!sel.length){ap.toast('Nada selecionado');return}
   const ks=new Set();sel.forEach((x,n)=>{const s=ap.st(x.k);s.x.push({id:(Date.now()+n).toString(36),t:x.v>0?'e':'c',n:x.t.slice(0,60)||'Movimento',v:eur(Math.abs(cent(x.v))),c:x.v>0?'Entradas':x.c,w:'Casal',ok:true,by:ap.ME,ts:x.d.getTime()+43200000,imp:x.imp});ks.add(x.k)});
   ks.forEach(k=>ap.save(k));ap.close();ap.all();ap.toast(sel.length+' movimentos lançados ✓');ap.buzz(15)}}}

// ---------- lembretes (notificações) ----------
async function pushSheet(){const ap=A();const V=window.FCM_VAPID;const on=LS.get('fg_push_'+ap.ME,'')==='1';
 let msg='';if(isIOS&&!standalone)msg='No iPhone, os lembretes só funcionam com a app adicionada ao ecrã principal: no Safari, botão partilhar → "Adicionar ao ecrã principal". Depois abra a app a partir desse ícone e volte aqui.';
 else if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))msg='Este telemóvel ou navegador não suporta notificações. No iPhone é preciso iOS 16.4 ou mais recente.';
 else if(!V)msg='Os lembretes estão quase prontos: falta só ligar o envio do lado do servidor. Assim que estiver, este botão ativa-os.';
 ap.openSheet(`<h3>Lembretes no telemóvel</h3><div class="mut">Receba um aviso:<br>• 2 dias antes e no dia em que uma conta vence (se a conta tiver o dia preenchido)<br>• no início de cada mês, com o resumo do mês<br>• quando o outro paga ou lança alguma coisa</div><div class="mut" style="margin-top:6px">Para os avisos de vencimento, preencha os dias em Ajustes → 📅 Dias de vencimento.</div>
 ${msg?`<p class="rnote" style="color:inherit;background:rgba(61,123,255,.1)">${msg}</p>`:`<div style="display:grid;gap:8px;margin-top:14px"><button class="b ${on?'o':'bl'}" id="pOn">${on?'Voltar a ligar neste telemóvel':'Ativar lembretes'}</button>${on?'<button class="b o" id="pOff">Desligar neste telemóvel</button>':''}</div>`}`);
 if(msg)return;
 $('pOn').onclick=async()=>{const b=$('pOn');b.disabled=true;b.textContent='A ativar…';try{const tok=await pushEnable(V);const ref=ap.db.collection('avisos').doc(ap.ME);const d=await ref.get();const tk=new Set((d.exists&&d.data().tokens)||[]);tk.add(tok);
   await ref.set({tokens:[...tk],nome:ap.myName,ativo:true,em:Date.now()},{merge:true});LS.set('fg_push_'+ap.ME,'1');ap.close();ap.toast('Lembretes ligados 🔔')}catch(e){b.disabled=false;b.textContent='Ativar lembretes';ap.toast(e&&e.message==='negado'?'As notificações estão bloqueadas nos ajustes do telemóvel.':'Não consegui ativar. Tente de novo.')}};
 if($('pOff'))$('pOff').onclick=async()=>{try{await ap.db.collection('avisos').doc(ap.ME).set({ativo:false},{merge:true});LS.set('fg_push_'+ap.ME,'0');ap.close();ap.toast('Lembretes desligados neste telemóvel')}catch(e){ap.toast('Sem ligação. Tente de novo.')}}}
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const s=document.createElement('script');s.src=src;const I={'firebase-messaging-compat.js':'sha384-XtSlZdmg0Ad5zf0AX4W9TGdm+dGjaNK4KG3lNFjfgbnxkCEuT9ugWXkLExgQTJ+6'}[src.split('/').pop()];if(I){s.integrity=I;s.crossOrigin='anonymous'}s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function pushEnable(V){const p=await Notification.requestPermission();if(p!=='granted')throw new Error('negado');
 if(!firebase.messaging)await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');/* no build do Vite o messaging já vem incluído */const reg=await navigator.serviceWorker.ready;
 return await firebase.messaging().getToken({vapidKey:V,serviceWorkerRegistration:reg})}

// ---------- dias de vencimento (todos de uma vez) ----------
function diasSheet(){const ap=A();const m=ap.M[ap.cur];const D=ap.DIAS;const seen=new Set();const L=[];ap.M.forEach(mm=>mm.c.forEach(c=>{if(!seen.has(c[0])){seen.add(c[0]);L.push(c)}}));
 const cats=ap.ORD.filter(c=>L.some(x=>x[1]===c));
 ap.openSheet(`<h3>Dias de vencimento</h3><div class="mut">Escreva o dia do mês em que cada conta vence. Basta uma vez: repete-se todos os meses e serve para os avisos. Deixe vazio as que não têm dia certo.</div>
 <div id="dvL" style="margin-top:10px">${cats.map(cat=>`<div class="grp" style="margin:12px 0 4px"><span>${esc(cat)}</span></div>${L.filter(c=>c[1]===cat).map(c=>`<label style="display:grid;grid-template-columns:1fr 74px;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(c[2])}</span><input class="inp" style="margin:0;text-align:center" type="number" min="1" max="31" inputmode="numeric" data-dv="${esc(c[0])}" value="${D[c[0]]||''}" placeholder="dia"></label>`).join('')}`).join('')}</div>
 <button class="b bl" id="dvS" style="width:100%;margin-top:14px">Guardar</button>`);
 $('dvS').onclick=async()=>{const d={};document.querySelectorAll('[data-dv]').forEach(i=>{const v=parseInt(i.value);if(v>=1&&v<=31)d[i.dataset.dv]=v});
  try{await ap.db.doc('config/dias').set({d});ap.close();ap.toast(Object.keys(d).length+' dias guardados 📅')}catch(e){ap.toast('Sem ligação. Tente de novo.')}}}

// ---------- mudar a palavra-passe ----------
function pwSheet(){const ap=A();const u=firebase.auth().currentUser;const em=u&&u.email||'';const mask=em.replace(/^(.{2}).*(@.*)$/,'$1•••$2');
 ap.openSheet(`<h3>Mudar a palavra-passe</h3><div class="mut">Por segurança, a mudança faz-se por email: enviamos um link para <b>${esc(mask)}</b>. Abra-o e escolha a nova palavra-passe.</div>
 <div class="rnote" style="color:inherit;background:rgba(61,123,255,.1);margin-top:12px">Uma boa palavra-passe tem <b>12 ou mais caracteres</b>, mistura palavras, números e símbolos, e <b>não é usada em mais nenhum site</b>. Ex.: três palavras soltas + um número + um símbolo.</div>
 <button class="b bl" id="pwSend" style="width:100%;margin-top:12px">Enviar link para o email</button>`);
 $('pwSend').onclick=async()=>{$('pwSend').disabled=true;try{await firebase.auth().sendPasswordResetEmail(em);ap.close();ap.toast('Link enviado. Veja o email ✉️')}catch(e){$('pwSend').disabled=false;ap.toast('Não consegui enviar. Tente de novo.')}}}

// ---------- novidades ----------
function whatsNew(force){const ap=A();if(!force&&LS.get('fg_ver','')===VER)return;LS.set('fg_ver',VER);
 ap.openSheet(`<h3>O que há de novo ✨</h3><div class="mut">Versão ${VER}</div><div class="nv">${NOVIDADES.map(n=>`<div><i>${n[0]}</i><div><b>${esc(n[1])}</b><span>${esc(n[2])}</span></div></div>`).join('')}</div><button class="b bl" id="nvOk" style="width:100%">Fixe!</button>`);$('nvOk').onclick=ap.close}

// ---------- diagnóstico ----------
async function diagSheet(){const ap=A();let L=[];try{const q=await ap.db.collection('erros').orderBy('ts','desc').limit(15).get();L=q.docs.map(d=>d.data())}catch(e){}
 ap.openSheet(`<h3>Diagnóstico</h3><div class="mut">Versão ${VER} · ${standalone?'app instalada':'navegador'} · ${navigator.onLine?'com rede':'sem rede'}</div><div class="hl" style="margin-top:10px">${L.length?L.map(e=>`<div><div>${esc(e.msg)}<small>${new Date(e.ts).toLocaleString('pt-PT')} · ${esc(ap.NAMES[e.by]||'')} · v${esc(e.ver)}</small></div><span></span></div>`).join(''):'<div class="mut" style="padding:12px 0">Sem erros registados. ✓</div>'}</div>`)}

// ---------- ajustes ----------
window.__settingsMore=async box=>{const ap=A();const bk=window.__bioKey(ap.ME),hasBio=!!LS.get(bk,'');const can=await bioOK();const lbl=isIOS?'Face ID':'impressão digital';
 box.innerHTML=`${can||hasBio?`<button class="b o" id="aBio">${hasBio?'Desligar '+lbl:'Desbloquear com '+lbl}</button>`:''}
  <button class="b o" id="aPush">🔔 Lembretes no telemóvel</button>
  <button class="b o" id="aDias">📅 Dias de vencimento</button>
  <button class="b o" id="aRep">📄 Relatório do mês</button>
  <button class="b o" id="aHist">↩️ Histórico e desfazer</button>
  <button class="b o" id="aCop">🛟 Cópias de segurança</button>
  <button class="b o" id="aImp">🏦 Importar extrato do banco</button>
  <button class="b o" id="aNew">✨ O que há de novo</button>
  <button class="b o" id="aPw">🔑 Mudar a palavra-passe</button>
  <button class="b o" id="aDiag" style="opacity:.7">Diagnóstico</button>`;
 const go=f=>()=>{ap.close();setTimeout(f,320)};
 if($('aBio'))$('aBio').onclick=async()=>{if(hasBio){localStorage.removeItem(bk);ap.close();ap.toast(lbl+' desligado');return}
  try{const id=await bioRegister();if(!(await window.__bioCheck(id)))throw 0;LS.set(bk,id);ap.close();ap.toast(lbl+' ligado neste telemóvel 🔒')}catch(e){ap.toast('Não foi possível ligar o '+lbl+'.')}};
 $('aPush').onclick=go(pushSheet);$('aDias').onclick=go(diasSheet);$('aRep').onclick=go(report);$('aHist').onclick=go(histSheet);$('aCop').onclick=go(copiesSheet);$('aImp').onclick=go(importSheet);$('aNew').onclick=go(()=>whatsNew(true));$('aDiag').onclick=go(diagSheet);$('aPw').onclick=go(pwSheet)};

// ---------- quando os dados chegam ----------
let started=false;
window.__onData=()=>{if(started)return;started=true;const ap=A();
 errQ.splice(0).forEach(e=>{e.by=ap.ME;ap.db.collection('erros').doc(e.ts+'-x').set(e).catch(()=>{})});
 /* o que a guarda do arranque (arranque-guarda.js) viu da última vez que a app ficou presa a abrir */
 try{const ge=JSON.parse(localStorage.getItem('fg_guarda_erros')||'null');sessionStorage.removeItem('fg_guarda');if(ge&&ge.length){localStorage.removeItem('fg_guarda_erros');logErr('Arranque preso: '+ge.join(' · '),'arranque-guarda.js',0)}}catch(e){}
 setTimeout(()=>{if(!$('sh').classList.contains('on')&&$('pin').hidden)whatsNew(false)},1200);
 setTimeout(autoCopy,4000);getRate();
 // botão do relatório no cartão "O ano"
 const yt=$('yTit');if(yt&&!$('repBtn')){const b=document.createElement('button');b.className='lk';b.id='repBtn';b.textContent='Relatório';b.onclick=report;const sp=yt.parentElement.querySelector('.mut');if(sp)sp.replaceWith(b);else yt.parentElement.appendChild(b)}};
})();
