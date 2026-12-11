// Ajustes do plano: mudar valores fixos, acrescentar ou tirar despesas, cópia e carregar plano.
(function(){
const MESL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const ALLOC=c=>c==='Cartões'||c==='Poupança';
const CATS=['Casa','Filhos','Transporte','Dívidas','Cartões','Dia a dia','Poupança'];
// valores em € normalizados a cêntimos (dinheiro.js); somas feitas em cêntimos inteiros
const {cent,eur}=window.__DIN;const r2=v=>eur(cent(v));const addE=(a,b)=>eur(cent(a)+cent(b)),subE=(a,b)=>eur(cent(a)-cent(b));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>r2(v).toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const $=id=>document.getElementById(id);
const lab=k=>MESL[+k.slice(5)-1]+' '+k.slice(0,4);
let db,em=null,busy=false;
{const st=document.createElement('style');st.textContent='.b.bl{display:block;font-size:inherit;margin-top:0;text-align:center;color:#fff}';document.head.appendChild(st)}

function toast(t){const e=$('toast');if(!e)return;e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),3200)}
function sheet(h){$('shc').innerHTML=h;$('sh').classList.add('on')}
function close(){$('sh').classList.remove('on')}
const copy=o=>JSON.parse(JSON.stringify(o));
const curIdx=()=>{const t=$('mname').textContent;const i=window.__D.months.findIndex(m=>lab(m.k)===t);return i<0?0:i};

// Lista de itens únicos (o nome e o valor vêm do mês escolhido, ou do último em que existem)
function items(D){const map=new Map();D.months.forEach(m=>{m.e.forEach(e=>map.set(e[0],{id:e[0],cat:'Entradas',name:e[1],inc:true}));m.c.forEach(c=>map.set(c[0],{id:c[0],cat:c[1],name:c[2],inc:false}))});
 return [...map.values()].sort((a,b)=>(a.inc?-1:0)-(b.inc?-1:0)||CATS.indexOf(a.cat)-CATS.indexOf(b.cat)||a.name.localeCompare(b.name))}
function valAt(D,id,i){const m=D.months[i];if(!m)return null;const e=m.e.find(x=>x[0]===id);if(e)return e[3];const c=m.c.find(x=>x[0]===id);return c?c[4]:null}
const N=D=>D.months.length,LAST=D=>D.months.length-1;

// ---- operações sobre o plano ----
function setVal(D,id,from,v){let last=null;
 for(let i=from;i<N(D);i++){const m=D.months[i];const e=m.e.find(x=>x[0]===id);if(e){const d=subE(v,e[3]);e[3]=v;D.I[i]=addE(D.I[i],d);if(i===LAST(D))last=['I',d];continue}
  const c=m.c.find(x=>x[0]===id);if(c){const d=subE(v,c[4]);c[4]=v;if(!ALLOC(c[1]))D.L[i]=addE(D.L[i],d);if(i===LAST(D)&&!ALLOC(c[1]))last=['L',d]}}
 if(last)for(let i=N(D);i<D.L.length;i++)D[last[0]][i]=addE(D[last[0]][i],last[1])}
function addItem(D,o){const id='u-'+Date.now().toString(36);const to=o.to<0?LAST(D):o.to;
 for(let i=o.from;i<=to;i++){D.months[i].c.push([id,o.cat,o.name,o.who,o.v,'Acrescentado nos ajustes']);if(!ALLOC(o.cat))D.L[i]=addE(D.L[i],o.v)}
 if(o.to<0&&!ALLOC(o.cat))for(let i=N(D);i<D.L.length;i++)D.L[i]=addE(D.L[i],o.v)}
function removeItem(D,id,from){let last=null;
 for(let i=from;i<N(D);i++){const m=D.months[i];let j=m.e.findIndex(x=>x[0]===id);if(j>=0){const v=m.e[j][3];D.I[i]=subE(D.I[i],v);m.e.splice(j,1);if(i===LAST(D))last=['I',v];continue}
  j=m.c.findIndex(x=>x[0]===id);if(j>=0){const c=m.c[j];if(!ALLOC(c[1])){D.L[i]=subE(D.L[i],c[4]);if(i===LAST(D))last=['L',c[4]]}m.c.splice(j,1)}}
 if(last)for(let i=N(D);i<D.L.length;i++)D[last[0]][i]=subE(D[last[0]][i],last[1])}

async function save(D,msg){if(busy)return;busy=true;
 try{const old=await db.doc('config/plano').get();if(old.exists)await db.doc('config/plano_anterior').set(old.data());
  em=Date.now();await db.doc('config/plano').set({json:JSON.stringify(D),em,por:window.__UID||null,msg});
  // modelo novo (roadmap #7): grava em paralelo só o que mudou; espera no máximo 3 s e nunca falha a gravação
  if(window.__REPO)await Promise.race([window.__REPO.espelharPlano(window.__D,D),new Promise(r=>setTimeout(r,3000))]);
  close();toast(msg+' ✓');setTimeout(()=>location.reload(),900)}
 catch(e){toast('Não consegui guardar: '+(e.code||e.message));busy=false}}

const monthOpts=(D,sel)=>D.months.map((m,i)=>`<option value="${i}"${i===sel?' selected':''}>${lab(m.k)}</option>`).join('');
const itemOpts=D=>{let g='',h='';items(D).forEach(t=>{if(t.cat!==g){if(g)h+='</optgroup>';h+=`<optgroup label="${esc(t.cat)}">`;g=t.cat}h+=`<option value="${esc(t.id)}">${esc(t.name)}</option>`});return h+'</optgroup>'};

// ---- ecrãs ----
function menu(){sheet(`<h3>Ajustes do plano</h3><div class="mut">As mudanças aparecem logo nos dois telemóveis.</div>
 <div style="display:grid;gap:8px;margin-top:14px">
 <button class="b bl" data-a="val">Mudar um valor fixo</button>
 <button class="b o" data-a="add">Acrescentar despesa fixa</button>
 <button class="b o" data-a="del">Tirar uma despesa</button>
 <button class="b o" data-a="undo">Desfazer a última alteração</button>
 <button class="b o" data-a="exp">Guardar cópia do plano (ficheiro)</button>
 <button class="b o" data-a="imp">Carregar plano de um ficheiro</button>
 </div>`);
 $('shc').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;({val:fVal,add:fAdd,del:fDel,undo:fUndo,exp:fExp,imp:fImp})[b.dataset.a]()}}

function fVal(){const D=window.__D,ci=curIdx();
 sheet(`<h3>Mudar um valor fixo</h3><div class="mut">Ex.: a renda passa a 750 € a partir de março.</div>
 <label class="fld" for="pi">Conta</label><select class="inp" id="pi">${itemOpts(D)}</select>
 <label class="fld" for="pm">A partir de</label><select class="inp" id="pm">${monthOpts(D,ci)}</select>
 <label class="fld" for="pv">Novo valor (€)</label><input class="inp" id="pv" type="number" step="0.01" min="0" inputmode="decimal">
 <div class="mut" id="pnow" style="margin-top:6px"></div>
 <div class="row2"><button class="b o" id="px">Cancelar</button><button class="b bl" id="pok">Guardar</button></div>`);
 $('shc').onclick=null;
 const upd=()=>{const v=valAt(D,$('pi').value,+$('pm').value);$('pnow').textContent=v==null?'Esta conta não existe nesse mês.':'Valor atual nesse mês: '+fmt(v);if(v!=null&&$('pv').value==='')$('pv').placeholder=v};
 $('pi').onchange=()=>{$('pv').value='';upd()};$('pm').onchange=upd;upd();$('px').onclick=close;
 $('pok').onclick=()=>{const v=$('pv').value;if(v===''||isNaN(+v)){$('pnow').textContent='Escreva o novo valor.';return}
  const D2=copy(D),id=$('pi').value,from=+$('pm').value,nm=items(D).find(t=>t.id===id).name;setVal(D2,id,from,r2(+v));
  save(D2,`${nm}: ${fmt(+v)} desde ${lab(D.months[from].k)}`)}}

function fAdd(){const D=window.__D,ci=curIdx(),W=D.who||[];
 sheet(`<h3>Acrescentar despesa fixa</h3>
 <label class="fld" for="an">Descrição</label><input class="inp" id="an" placeholder="Ex.: ginásio, explicações…">
 <label class="fld" for="av">Valor por mês (€)</label><input class="inp" id="av" type="number" step="0.01" min="0" inputmode="decimal">
 <label class="fld" for="ac">Categoria</label><select class="inp" id="ac">${CATS.map(c=>`<option>${c}</option>`).join('')}</select>
 <label class="fld" for="aw">Quem paga</label><select class="inp" id="aw">${W.map(w=>`<option>${esc(w)}</option>`).join('')}<option>Casal</option></select>
 <label class="fld" for="af">A partir de</label><select class="inp" id="af">${monthOpts(D,ci)}</select>
 <label class="fld" for="at">Até</label><select class="inp" id="at"><option value="-1">Sem fim</option>${monthOpts(D,-1)}</select>
 <div class="mut" id="aerr" style="margin-top:6px"></div>
 <div class="row2"><button class="b o" id="ax">Cancelar</button><button class="b bl" id="aok">Guardar</button></div>`);
 $('shc').onclick=null;$('ax').onclick=close;
 $('aok').onclick=()=>{const n=$('an').value.trim(),v=+$('av').value,f=+$('af').value,t=+$('at').value;
  if(!n||!(v>0)){$('aerr').textContent='Escreva a descrição e o valor.';return}if(t>=0&&t<f){$('aerr').textContent='O mês final é antes do inicial.';return}
  const D2=copy(D);addItem(D2,{name:n,v:r2(v),cat:$('ac').value,who:$('aw').value,from:f,to:t});save(D2,`${n} acrescentado`)}}

function fDel(){const D=window.__D,ci=curIdx();
 sheet(`<h3>Tirar uma despesa</h3><div class="mut">Ex.: a prestação da moto acabou ou cancelaram um seguro.</div>
 <label class="fld" for="di">Conta</label><select class="inp" id="di">${itemOpts(D)}</select>
 <label class="fld" for="dm">Deixa de existir a partir de</label><select class="inp" id="dm">${monthOpts(D,ci)}</select>
 <div class="mut" style="margin-top:6px">Os pagamentos já marcados nos meses anteriores ficam como estão.</div>
 <div class="row2"><button class="b o" id="dx">Cancelar</button><button class="b x" id="dok" style="background:var(--r);color:#fff">Tirar</button></div>`);
 $('shc').onclick=null;$('dx').onclick=close;
 $('dok').onclick=()=>{const id=$('di').value,f=+$('dm').value,nm=items(D).find(t=>t.id===id).name,D2=copy(D);removeItem(D2,id,f);save(D2,`${nm} tirado desde ${lab(D.months[f].k)}`)}}

async function fUndo(){const a=await db.doc('config/plano_anterior').get().catch(()=>null);
 if(!a||!a.exists){sheet('<h3>Desfazer</h3><div class="mut">Ainda não há nenhuma alteração para desfazer.</div><div class="row2"><span></span><button class="b o" id="ux">Fechar</button></div>');$('shc').onclick=null;$('ux').onclick=close;return}
 const msg=a.data().msg;sheet(`<h3>Desfazer</h3><div class="mut">Volta ao plano como estava antes da última alteração${msg?'':''}.</div><div class="row2"><button class="b o" id="ux">Cancelar</button><button class="b bl" id="uok">Desfazer</button></div>`);
 $('shc').onclick=null;$('ux').onclick=close;$('uok').onclick=()=>save(JSON.parse(a.data().json),'Alteração desfeita')}

function fExp(){const D=window.__D,b=new Blob([JSON.stringify(D)],{type:'application/json'}),a=document.createElement('a'),d=new Date();
 a.href=URL.createObjectURL(b);a.download=`plano-familia-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;document.body.appendChild(a);a.click();a.remove();toast('Cópia guardada nas transferências')}

function fImp(){sheet(`<h3>Carregar plano de um ficheiro</h3><div class="mut">Substitui o plano atual pelo do ficheiro. O plano atual fica guardado e pode desfazer.</div>
 <label class="b bl" style="display:block;text-align:center;margin-top:14px;cursor:pointer">Escolher ficheiro<input type="file" id="if2" accept=".json,application/json" hidden></label>
 <div class="mut" id="ierr2" style="margin-top:6px"></div><div class="row2"><span></span><button class="b o" id="ix">Cancelar</button></div>`);
 $('shc').onclick=null;$('ix').onclick=close;
 $('if2').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d._tipo!=='familia-garcia-plano'||!d.months||!d.I||!d.L)throw 0;save(d,'Plano carregado')}catch(x){$('ierr2').textContent='Este não é o ficheiro do plano.'}}}

window.openPlanEditor=()=>menu();
// ---- arranque: espera a app abrir ----
const wait=setInterval(()=>{const app=$('app');if(!app||app.hidden||!window.__D||!window.__DB)return;clearInterval(wait);db=window.__DB;
 const out=$('logout');if(out&&!$('ajustes')&&!window.__V2){const b=document.createElement('button');b.id='ajustes';b.textContent='Ajustes';b.setAttribute('aria-label','Ajustes do plano');b.style.cssText=out.style.cssText+';margin-right:6px';out.parentNode.insertBefore(b,out);b.onclick=menu;
  const w=document.createElement('div');w.style.cssText='display:flex;align-items:center';out.parentNode.insertBefore(w,b);w.appendChild(b);w.appendChild(out)}
 // quando o outro telemóvel muda o plano, recarrega
 let first=true;db.doc('config/plano').onSnapshot(d=>{if(first){first=false;em=d.exists?d.data().em:null;return}
  if(!d.exists||d.metadata.hasPendingWrites)return;const e=d.data().em;if(e&&e!==em){em=e;toast((d.data().msg||'Plano atualizado')+' · a atualizar…');setTimeout(()=>location.reload(),1800)}},()=>{})},300);
})();
