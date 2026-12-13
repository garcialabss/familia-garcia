// Repositórios: um único sítio que sabe onde e como os dados vivem no Firestore (roadmap #7).
//
// Formato antigo (é o que a app LÊ enquanto config/app.lerNovo não for true):
//   config/plano {json: "<plano inteiro em texto>"}   meses/{AAAA-MM} {i:{id:{ok,v,by,t}}, x:[...]}   plano/acoes {d:{id:true}}
// Formato novo (gravado em paralelo, campo a campo, para que duas gravações ao mesmo tempo não se apaguem):
//   plano/geral                 I, L, GRP, who, K, _tipo e as listas que dão a ordem (meses, dividas, fases)
//   plano/geral/meses/{AAAA-MM} k, n, note, o, e:{id:{...}}, c:{id:{...}}, i:{id:{ok,v,by,t}}, x:{id:{...}}
//   dividas/{id}                nome, saldo, prestacao, nota, o
//   metas/{id}                  fase, faseO, o, nome, ganho, feito
//   config/app                  schemaVersion, lerNovo, migradoEm
//   Todos levam updatedAt (serverTimestamp) e updatedBy (uid).
// Enquanto as regras do Firestore não aceitarem as coleções novas, a gravação nova falha em silêncio
// (à primeira recusa pára até a app voltar a abrir) e a app continua igual.
// Os valores ficam em euros com 2 casas, como no formato antigo (ver dinheiro.js).
(function(g){
'use strict';
const VERSAO=2;
const MESES='plano/geral/meses';
const cl=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
// texto canónico (chaves ordenadas) para comparar objetos vindos do servidor com os locais
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,q)=>(o[q]=x[q],o),{}):x);
const igual=(a,b)=>canon(a===undefined?null:a)===canon(b===undefined?null:b);
// o Firestore não guarda listas dentro de listas: esses valores vão como texto (campo terminado em J)
const temListaDentro=v=>Array.isArray(v)?v.some(x=>Array.isArray(x)||temListaDentro(x)):(v&&typeof v==='object'?Object.values(v).some(temListaDentro):false);
const pos=v=>v==null?null:v;

// =================== conversão (funções puras) ===================
const BASE={e:['nome','quem','v','nota'],c:['cat','nome','quem','v','nota'],d:['nome','saldo','prestacao','nota'],a:['nome','ganho']};
function tuploParaItem(t,tipo,o){const r={o,n:t.length},b=BASE[tipo];b.forEach((f,j)=>{r[f]=pos(t[j+1])});if(t.length>b.length+1)r.restoJ=JSON.stringify(t.slice(b.length+1));return r}
function itemParaTuplo(id,r,tipo){const a=[id,...BASE[tipo].map(f=>r[f]===undefined?null:r[f])];if(r.restoJ)a.push(...JSON.parse(r.restoJ));return a.slice(0,r.n==null?a.length:r.n)}
const ordem=mp=>Object.entries(mp||{}).sort((a,b)=>((a[1]&&a[1].o)||0)-((b[1]&&b[1].o)||0)||(a[0]<b[0]?-1:a[0]>b[0]?1:0));
const xId=(q,j)=>q&&q.id!=null&&q.id!==''?String(q.id):'sem-id-'+j;

// estado de um mês (meses/{k}) → campos i e x do formato novo
function estadoParaNovo(s){s=s||{};const x={};(s.x||[]).forEach((q,j)=>{x[xId(q,j)]={...cl(q),_o:j}});return{i:cl(s.i||{}),x}}
function novoParaEstado(d){d=d||{};const x=Object.entries(d.x||{}).sort((a,b)=>(a[1]._o||0)-(b[1]._o||0)||(a[0]<b[0]?-1:1)).map(([,q])=>{const r={...q};delete r._o;return r});return{i:cl(d.i||{}),x}}

// mês do plano → campos de plano do documento do mês
const CAMPOS_MES=['k','n','note','o','e','c','outrosJ'];
function mesParaNovo(m,o){const e={},c={};(m.e||[]).forEach((t,j)=>{e[t[0]]=tuploParaItem(t,'e',j)});(m.c||[]).forEach((t,j)=>{c[t[0]]=tuploParaItem(t,'c',j)});
 const d={k:m.k,o,e,c};if('n' in m)d.n=pos(m.n);if('note' in m)d.note=pos(m.note);
 const outros={};for(const[k,v]of Object.entries(m))if(!['k','n','note','e','c'].includes(k))outros[k]=v;if(Object.keys(outros).length)d.outrosJ=JSON.stringify(outros);return d}
function novoParaMes(d){const m={k:d.k};if('n' in d)m.n=d.n;if('note' in d)m.note=d.note;
 m.e=ordem(d.e).map(([id,r])=>itemParaTuplo(id,r,'e'));m.c=ordem(d.c).map(([id,r])=>itemParaTuplo(id,r,'c'));if(d.outrosJ)Object.assign(m,JSON.parse(d.outrosJ));return m}

// plano inteiro (o JSON de config/plano) → documentos novos
const GERAL=['_tipo','I','L','GRP','who','K'];
const CAMPOS_GERAL=['meses','dividas','fases','outrosJ',...GERAL.flatMap(k=>[k,k+'J'])],CAMPOS_DIV=['nome','saldo','prestacao','nota','o','n','restoJ'],CAMPOS_META=['fase','faseO','o','nome','ganho','n','restoJ'];
function planoParaNovo(D){const geral={meses:D.months.map(m=>m.k),dividas:(D.DEB||[]).map(t=>String(t[0])),fases:(D.ACT||[]).map(([f,it])=>({nome:f,ids:(it||[]).map(a=>String(a[0]))}))};
 GERAL.forEach(k=>{if(!(k in D))return;if(temListaDentro(D[k]))geral[k+'J']=JSON.stringify(D[k]);else geral[k]=cl(D[k])});
 const outros={};for(const[k,v]of Object.entries(D))if(![...GERAL,'months','DEB','ACT'].includes(k))outros[k]=v;if(Object.keys(outros).length)geral.outrosJ=JSON.stringify(outros);
 const meses={};D.months.forEach((m,o)=>{meses[m.k]=mesParaNovo(m,o)});
 const dividas={};(D.DEB||[]).forEach((t,o)=>{dividas[t[0]]=tuploParaItem(t,'d',o)});
 const metas={};(D.ACT||[]).forEach(([fase,it],fo)=>(it||[]).forEach((a,o)=>{metas[a[0]]={...tuploParaItem(a,'a',o),fase,faseO:fo}}));
 return{geral,meses,dividas,metas}}
function novoParaPlano(geral,meses,dividas,metas){if(!geral||!Array.isArray(geral.meses))throw new Error('plano novo incompleto');
 const D={};GERAL.forEach(k=>{if(geral[k+'J']!=null)D[k]=JSON.parse(geral[k+'J']);else if(k in geral)D[k]=cl(geral[k])});
 D.months=geral.meses.map(k=>{if(!meses[k]||!meses[k].e)throw new Error('falta o mês '+k);return novoParaMes(meses[k])});
 D.DEB=(geral.dividas||[]).map(id=>{if(!dividas[id])throw new Error('falta a dívida '+id);return itemParaTuplo(id,dividas[id],'d')});
 D.ACT=(geral.fases||[]).map(f=>[f.nome,(f.ids||[]).map(id=>{if(!metas[id])throw new Error('falta a meta '+id);return itemParaTuplo(id,metas[id],'a')})]);
 if(geral.outrosJ)Object.assign(D,JSON.parse(geral.outrosJ));return D}
// ações feitas (plano/acoes.d) ↔ metas.feito
const acoesDeMetas=metas=>{const A={};Object.entries(metas||{}).forEach(([id,m])=>{if(m&&m.feito)A[id]=true});return A};
const feitas=A=>Object.keys(A||{}).filter(k=>A[k]).sort();

// =================== acesso ao Firestore ===================
let db=null,uid=null,parado=false,cfg={lerNovo:false,schemaVersion:0},usandoNovo=false,falhas=0;
const FS=()=>g.firebase&&g.firebase.firestore;
const FV=()=>FS().FieldValue;
const FP=(...s)=>new (FS().FieldPath)(...s);
const carimbo=()=>({updatedAt:FV().serverTimestamp(),updatedBy:uid});
const espera=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r('tempo'),ms))]);
function falhou(e){falhas++;const c=String(e&&(e.code||e.message)||e);if(/permission/i.test(c))parado=true}
// prepara um set com mergeFields: só os campos indicados mudam (os que faltam nos dados são apagados do documento)
function preparar(data,campos){const d={...data,...carimbo()},mf=[...campos,'updatedAt','updatedBy'];
 for(const f of campos)if(typeof f==='string'&&!f.includes('.')&&d[f]===undefined)d[f]=FV().delete();return[d,mf]}
// gravação em paralelo: nunca lança erro nem mostra nada; devolve true/false
function espelho(fn){if(parado||!db||!uid||!FS())return Promise.resolve(false);try{return Promise.resolve(fn()).then(()=>true,e=>{falhou(e);return false})}catch(e){falhou(e);return Promise.resolve(false)}}
function gravar(path,data,campos){return espelho(()=>{const[d,mf]=preparar(data,campos);return db.doc(path).set(d,{mergeFields:mf})})}
function lote(ops){return espelho(async()=>{for(let i=0;i<ops.length;i+=400){const b=db.batch();ops.slice(i,i+400).forEach(([p,d,c])=>{const[dd,mf]=preparar(d,c);b.set(db.doc(p),dd,{mergeFields:mf})});await b.commit()}})}

async function iniciar(_db,_uid){db=_db;uid=_uid;parado=false;usandoNovo=false;
 try{const s=await espera(db.doc('config/app').get(),4000);if(s&&s!=='tempo'&&s.exists){const v=s.data()||{};cfg={lerNovo:v.lerNovo===true,schemaVersion:+v.schemaVersion||0}}}catch(e){}
 return cfg}

// arranque rápido: retoma o estado guardado do último arranque (sem ir à rede); o login é confirmado depois
function retomar(_db,_uid,est){db=_db;uid=_uid;parado=false;cfg={lerNovo:!!(est&&est.lerNovo),schemaVersion:cfg.schemaVersion};usandoNovo=!!(est&&est.usandoNovo);return cfg}

// um mês mudou (pagar, desmarcar, lançar, apagar lançamento): grava só os itens que mudaram
function espelharMes(k,antes,depois){if(!depois)return Promise.resolve(false);
 const A=estadoParaNovo(antes||{i:{},x:[]}),B=estadoParaNovo(depois),data={k,i:{},x:{}},campos=['k'];
 try{for(const parte of['i','x'])for(const id of new Set([...Object.keys(A[parte]),...Object.keys(B[parte])]))if(!igual(A[parte][id],B[parte][id])){data[parte][id]=id in B[parte]?B[parte][id]:FV().delete();campos.push(FP(parte,id))}}catch(e){return Promise.resolve(false)}
 if(campos.length===1)return Promise.resolve(true);return gravar(MESES+'/'+k,data,campos)}
// desfazer/restaurar: substitui o estado inteiro do mês
function espelharMesCompleto(k,s){const B=estadoParaNovo(s||{i:{},x:[]});return gravar(MESES+'/'+k,{k,i:B.i,x:B.x},['k','i','x'])}
// ações marcadas/desmarcadas
function espelharAcoes(antes,depois){const a=new Set(feitas(antes)),b=new Set(feitas(depois)),ops=[];
 new Set([...a,...b]).forEach(id=>{if(a.has(id)!==b.has(id))ops.push(['metas/'+id,{feito:b.has(id)},['feito']])});
 return ops.length?lote(ops):Promise.resolve(true)}
// o plano mudou (ajustes): grava o plano geral e só os meses/dívidas/metas que mudaram
function opsPlano(Dantes,Ddepois){const N=planoParaNovo(Ddepois),V=Dantes?planoParaNovo(Dantes):{geral:null,meses:{},dividas:{},metas:{}},ops=[];
 if(!igual(V.geral,N.geral))ops.push(['plano/geral',N.geral,CAMPOS_GERAL]);
 for(const[k,m]of Object.entries(N.meses))if(!igual(V.meses[k],m))ops.push([MESES+'/'+k,m,CAMPOS_MES]);
 for(const[id,d]of Object.entries(N.dividas))if(!igual(V.dividas[id],d))ops.push(['dividas/'+id,d,CAMPOS_DIV]);
 for(const[id,d]of Object.entries(N.metas))if(!igual(V.metas[id],d))ops.push(['metas/'+id,d,CAMPOS_META]);
 return ops}
function espelharPlano(Dantes,Ddepois){let ops;try{ops=opsPlano(Dantes,Ddepois)}catch(e){return Promise.resolve(false)}return ops.length?lote(ops):Promise.resolve(true)}

// =================== leitura do formato novo (só com config/app.lerNovo = true) ===================
const docsDe=async c=>{const q=await db.collection(c).get();const o={};q.docs.forEach(d=>{o[d.id]=d.data()});return o};
async function lerNovoTudo(){const[gs,meses,dividas,metas]=await Promise.all([db.doc('plano/geral').get(),docsDe(MESES),docsDe('dividas'),docsDe('metas')]);
 return{geral:gs.exists?gs.data():null,meses,dividas,metas}}
async function lerPlano(){const n=await lerNovoTudo();const D=novoParaPlano(n.geral,n.meses,n.dividas,n.metas);usandoNovo=true;return D}
// mesmos objetos que o onSnapshot de meses/ entrega à app, mas vindos de plano/geral/meses
function ouvirMeses(cb,erro){return db.collection(MESES).onSnapshot({includeMetadataChanges:true},q=>cb({metadata:q.metadata,docs:q.docs.map(d=>{const s=novoParaEstado(d.data());return{id:d.id,exists:true,data:()=>s}})}),erro)}
function ouvirAcoes(cb,erro){return db.collection('metas').onSnapshot(q=>{const m={};q.docs.forEach(d=>{m[d.id]=d.data()});const A=acoesDeMetas(m);cb({exists:true,data:()=>({d:A})})},erro)}

// =================== migração (passo 3) e troca da leitura (passo 4) ===================
// Só correm quando o dono autorizar, a partir da consola da app aberta: __REPO.migrar({simular:false}).
async function lerAntigoTudo(){const[ps,mq,ac]=await Promise.all([db.doc('config/plano').get(),db.collection('meses').get(),db.doc('plano/acoes').get()]);
 if(!ps.exists)throw new Error('não há config/plano');const meses={};mq.docs.forEach(d=>{const v=d.data()||{};meses[d.id]={i:v.i||{},x:v.x||[]}});
 return{D:JSON.parse(ps.data().json),meses,A:ac.exists?(ac.data().d||{}):{}}}
// documentos novos completos, calculados só a partir do formato antigo (por isso correr duas vezes dá o mesmo)
function alvoDaMigracao(old){const N=planoParaNovo(old.D),ops=[];
 ops.push(['plano/geral',N.geral,CAMPOS_GERAL]);
 const ks=new Set([...Object.keys(N.meses),...Object.keys(old.meses)]);
 ks.forEach(k=>{const m=N.meses[k]||{k},s=estadoParaNovo(old.meses[k]||{i:{},x:[]}),d={...m,i:s.i,x:s.x};ops.push([MESES+'/'+k,d,N.meses[k]?[...CAMPOS_MES,'i','x']:['k','i','x']])});
 const A=new Set(feitas(old.A));
 for(const[id,d]of Object.entries(N.dividas))ops.push(['dividas/'+id,d,CAMPOS_DIV]);
 for(const[id,d]of Object.entries(N.metas)){const x={...d,feito:A.has(id)};ops.push(['metas/'+id,x,[...CAMPOS_META,'feito']])}
 return ops}
async function migrar(op){op=op||{};const simular=op.simular!==false;if(!db)throw new Error('sem ligação');
 const old=await lerAntigoTudo(),ops=alvoDaMigracao(old),atual=await lerNovoTudo().catch(()=>null);
 const tem=p=>{if(!atual)return null;if(p==='plano/geral')return atual.geral;const[c,...r]=p.split('/');if(p.startsWith(MESES+'/'))return atual.meses[p.slice(MESES.length+1)];return(c==='dividas'?atual.dividas:atual.metas)[r.join('/')]};
 const limpa=d=>{if(!d)return null;const r={...d};delete r.updatedAt;delete r.updatedBy;return r};
 const diferentes=ops.filter(([p,d,c])=>{const a=limpa(tem(p));if(!a)return true;return c.some(f=>!igual(a[f],d[f]))}).map(o=>o[0]);
 const rel={simular,documentos:ops.length,diferentes:diferentes.length,quais:diferentes.slice(0,50),meses:ops.filter(o=>o[0].startsWith(MESES)).length};
 if(simular)return rel;
 for(let i=0;i<ops.length;i+=400){const b=db.batch();ops.slice(i,i+400).forEach(([p,d,c])=>{const[dd,mf]=preparar(d,c);b.set(db.doc(p),dd,{mergeFields:mf})});await b.commit()}
 const c={schemaVersion:VERSAO,lerNovo:cfg.lerNovo===true,migradoEm:FV().serverTimestamp(),...carimbo()};await db.doc('config/app').set(c,{merge:true});
 rel.escritos=ops.length;return rel}
// confirma que o formato novo, lido de volta, dá exatamente o mesmo que o antigo
async function verificar(){const old=await lerAntigoTudo(),n=await lerNovoTudo(),dif=[];
 try{const D=novoParaPlano(n.geral,n.meses,n.dividas,n.metas);if(!igual(D,old.D))dif.push('plano')}catch(e){dif.push('plano: '+e.message)}
 for(const k of new Set([...Object.keys(old.meses),...Object.keys(n.meses)])){const a=old.meses[k]||{i:{},x:[]},b=novoParaEstado(n.meses[k]);if(!igual({i:a.i||{},x:a.x||[]},b))dif.push('mês '+k)}
 if(!igual(feitas(old.A),feitas(acoesDeMetas(n.metas))))dif.push('ações');
 return{ok:!dif.length,diferencas:dif}}
async function ligarLeituraNova(){const m=await migrar({simular:false}),v=await verificar();if(!v.ok)throw new Error('verificação falhou: '+v.diferencas.join(', '));
 await db.doc('config/app').set({schemaVersion:VERSAO,lerNovo:true,...carimbo()},{merge:true});return{migracao:m,verificacao:v,lerNovo:true}}
async function desligarLeituraNova(){await db.doc('config/app').set({schemaVersion:VERSAO,lerNovo:false,...carimbo()},{merge:true});return{lerNovo:false}}

g.__REPO=Object.freeze({VERSAO,iniciar,retomar,lerNovo:()=>cfg.lerNovo,get usandoNovo(){return usandoNovo},get parado(){return parado},get falhas(){return falhas},
 espelharMes,espelharMesCompleto,espelharAcoes,espelharPlano,lerPlano,ouvirMeses,ouvirAcoes,migrar,verificar,ligarLeituraNova,desligarLeituraNova,
 puro:Object.freeze({planoParaNovo,novoParaPlano,estadoParaNovo,novoParaEstado,acoesDeMetas,feitas,canon,igual,alvoDaMigracao,opsPlano})});
})(typeof window!=='undefined'?window:globalThis);
