// Ícones ilustrados das contas (duotone, traço branco sobre mosaico em gradiente).
(function(){
const S=(id,body)=>`<symbol id="x-${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</symbol>`;
const F='style="fill:var(--f)"',W='fill="#fff" stroke="none"';
const flame='<path '+F+' d="M12 3c3 3.5 6 6.5 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4.3 2.5-5.5.2 1.6 1 2.7 2 3.2C10 9 11 6 12 3Z"/><path d="M12 21a2.5 2.5 0 0 1-2.5-2.5c0-1.6 1.3-2.6 2.5-4 1.2 1.4 2.5 2.4 2.5 4A2.5 2.5 0 0 1 12 21Z"/>';
const drop='<path '+F+' d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/><path d="M9.3 14.3a2.7 2.7 0 0 0 2.7 2.7"/>';
const shield='<path '+F+' d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"/>';
const doc='<path '+F+' d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14 3v4h4"/>';
const ICONS={
 house:'<path '+F+' d="M5.5 9.8V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.8"/><path d="M3.5 11 12 4l8.5 7"/><path d="M10 20v-5h4v5"/><path d="M16 5.5V8"/>',
 bolt:'<path '+F+' d="M13 2 5 13.5h6L10 22l9-12.5h-6L13 2Z"/>',
 flame,drop,
 gasagua:'<g transform="translate(-2.2 1.6) scale(.78)">'+flame+'</g><g transform="translate(9.8 6.2) scale(.62)" stroke-width="2.6">'+drop+'</g>',
 tv:'<rect '+F+' x="3" y="8" width="18" height="11" rx="2.2"/><path d="M8.6 4.8a4.8 4.8 0 0 1 6.8 0M10.4 6.5a2.2 2.2 0 0 1 3.2 0"/><path d="M9 21.5h6"/>',
 car:'<path '+F+' d="M4 16.5v-3.7l1.7-4.3A2 2 0 0 1 7.6 7h8.8a2 2 0 0 1 1.9 1.5L20 12.8v3.7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/><path d="M4.5 12.5h15"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
 moto:'<circle '+F+' cx="5.5" cy="16" r="3.2"/><circle '+F+' cx="18.5" cy="16" r="3.2"/><path d="M5.5 16 9 10h5.5l4 6"/><path d="M9 10 8 7.5H6M14.5 10l1.8-3h2.4"/><path d="M10 12.5h4"/>',
 shieldm:shield+'<circle cx="9.6" cy="13.8" r="1.3"/><circle cx="14.4" cy="13.8" r="1.3"/><path d="M9.6 13.8 11 11h2l1.4 2.8"/>',
 shieldc:shield+'<path d="M8.3 14.6v-1.5l.8-1.8h5.8l.8 1.8v1.5Z"/><path d="M8.8 14.6v.8M15.2 14.6v.8"/>',
 train:'<rect '+F+' x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14M10 6h4"/><circle cx="8.6" cy="13.6" r=".9" '+W+'/><circle cx="15.4" cy="13.6" r=".9" '+W+'/><path d="m8 17-2 4M16 17l2 4M7 19.5h10"/>',
 fuel:'<rect '+F+' x="4" y="4" width="10" height="17" rx="1.6"/><rect x="6.4" y="6.5" width="5.2" height="4" rx=".6"/><path d="M14 9.5h1.6a1.9 1.9 0 0 1 1.9 1.9v5.4a1.5 1.5 0 0 0 3 0V8.4l-3-3"/><path d="M3 21h12"/>',
 bottle:'<path d="M10.5 2.5h3l.4 2.5h-3.8Z"/><rect x="8.5" y="5" width="7" height="2.6" rx="1"/><path '+F+' d="M9 7.6h6v11a2.5 2.5 0 0 1-2.5 2.5h-1A2.5 2.5 0 0 1 9 18.6Z"/><path d="M9 11.5h2.5M9 14.5h2.5"/>',
 cap:'<path '+F+' d="M2.5 9 12 4.5 21.5 9 12 13.5Z"/><path d="M6.5 11v4.5c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3V11"/><path d="M21.5 9v5.5"/>',
 cart:'<path '+F+' d="M6.3 7h13.9l-2 8H7.7Z"/><path d="M3 4h2.3l2.4 11h10.5"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
 bag:'<path '+F+' d="M5 8.5h14l-1 11.7a1 1 0 0 1-1 .8H7a1 1 0 0 1-1-.8Z"/><path d="M9 11V7.5a3 3 0 0 1 6 0V11"/>',
 bank:'<path '+F+' d="M3 9.5 12 4l9 5.5Z"/><path d="M5.5 11.5v5.5M10 11.5v5.5M14 11.5v5.5M18.5 11.5v5.5M4 19.5h16"/>',
 doceuro:doc+'<path d="M14.6 12.4a2.7 2.7 0 1 0 0 4.6"/><path d="M9.2 14h3.6M9.2 15.5h3.6"/>',
 contract:doc+'<path d="m9 14.5 2 2 4-4.5"/>',
 umbrella:'<path '+F+' d="M3.5 11.5a8.5 8.5 0 0 1 17 0Z"/><path d="M12 3v.5M12 11.5v6.5a2 2 0 0 1-4 0"/>',
 phone:'<rect '+F+' x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.6 5.2h2.8"/><circle cx="12" cy="18.3" r=".9" '+W+'/>',
 gem:'<path '+F+' d="M6.5 4h11l3.5 5-9 11L3 9Z"/><path d="M3 9h18M9.5 4 12 9l2.5-5M9 9l3 11 3-11"/>',
 wallet:'<path d="M5 7.5V6.5A2 2 0 0 1 7 4.5h10v3"/><rect '+F+' x="3" y="7.5" width="18" height="12.5" rx="2.6"/><path d="M16 12h5v3.6h-5a1.8 1.8 0 0 1 0-3.6Z"/>',
 play:'<rect '+F+' x="3" y="5" width="18" height="13" rx="2.6"/><path d="m10 8.8 5 2.7-5 2.7Z" '+W+'/><path d="M9 21h6"/>',
 chat:'<path '+F+' d="M4 4.5h10a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H8.5L5 15.5V13H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z"/><path d="M17.5 9H20a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-1V20l-3.5-2.5h-3a1 1 0 0 1-1-1V15.5"/><path d="M6.6 11 8.5 6.6l1.9 4.4M7.2 9.6h2.6"/>',
 card:'<rect '+F+' x="2.5" y="5.5" width="19" height="13" rx="2.6"/><path d="M2.5 9.5h19"/><rect x="5" y="12.5" width="4" height="3" rx=".7"/><path d="M14 15h4"/>',
 brief:'<rect '+F+' x="3" y="7.5" width="18" height="12.5" rx="2.6"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3 12.5h18"/><rect x="10.8" y="11.3" width="2.4" height="2.6" rx=".5"/>',
 food:'<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10"/><path '+F+' d="M17 3c-1.8 1.3-2.7 3.6-2.7 6.6 0 1.5.9 2.4 2.7 2.4Z"/><path d="M17 3v18"/>',
 heart:'<path '+F+' d="M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4Z"/><circle cx="12" cy="11" r="1.5"/><path d="M9.8 15.8a2.2 2.2 0 0 1 4.4 0"/>',
 sun:'<circle '+F+' cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
 gift:'<rect '+F+' x="3.5" y="9" width="17" height="4" rx="1"/><path d="M5 13v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7M12 9v12"/><path d="M12 9C10.4 6 7 5.6 7 7.6S10 9 12 9Zm0 0c1.6-3 5-3.4 5-1.4S14 9 12 9Z"/>',
 receipt:'<path '+F+' d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21Z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
 coin:'<circle '+F+' cx="12" cy="12" r="8.5"/><path d="M15 8.9a3.6 3.6 0 1 0 0 6.2"/><path d="M8 11h5M8 13h5"/>',
 pill:'<path '+F+' d="M10 3.5h4v6.5h6.5v4H14v6.5h-4V14H3.5v-4H10Z"/>',
 swim:'<circle cx="16" cy="6" r="1.7"/><path d="m5.5 13.5 4.5-4 3 2.5 3.5-3"/><path d="M3 17c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0M3 20.5c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/>',
 piggy:'<path '+F+' d="M5 11.5a6.2 5.2 0 0 1 11-3h2.5l-.5 2.6 1.5 1v3l-2 .6-1 2.3h-2V16.5h-4V18H8l-1-2.4a5 5 0 0 1-2-4.1Z"/><circle cx="15.6" cy="11.4" r=".8" '+W+'/><path d="M9.5 8h3"/>'
};
const TONE={house:['#6aa0ff','#1e4fd6'],bolt:['#ffd75e','#f08c00'],flame:['#ffa25e','#e8451e'],drop:['#62d8ff','#0377c9'],gasagua:['#4fd8c9','#0b6d8c'],tv:['#9b97ff','#4f46e5'],car:['#62a0ff','#1e3fa8'],moto:['#ffbe55','#c2410c'],shieldm:['#a3b1c6','#465569'],shieldc:['#a3b1c6','#465569'],train:['#44e3d0','#0d7269'],fuel:['#ffc960','#b45309'],bottle:['#fbb0d6','#d6286f'],cap:['#bf9bff','#6526d4'],cart:['#4be69e','#05916a'],bag:['#76eab9','#047857'],bank:['#ff8f93','#b91c1c'],doceuro:['#adb9ff','#4338ca'],contract:['#ffc07e','#c2410c'],umbrella:['#9cc8ff','#2457e8'],phone:['#6dedff','#0e7490'],gem:['#f3b3ff','#a21caf'],wallet:['#ffd65c','#b45309'],play:['#ff7373','#b31b1b'],chat:['#85d7ff','#1d4ed8'],card:['#ffa060','#e2570b'],brief:['#4be69e','#047857'],food:['#b4ec51','#4d7c0f'],heart:['#ffadba','#e11d48'],sun:['#ffe45c','#f97316'],gift:['#ffadad','#dc2626'],receipt:['#cfd8e3','#5f6f86'],coin:['#4be69e','#05916a'],pill:['#8ff0b1','#15a34a'],swim:['#6dedff','#0891b2'],piggy:['#fbb0d6','#be185d']};
const CARD={wizink:['#ff63a6','#b8125b'],auchan:['#7fdc8e','#13803a'],ikea:['#5a92ff','#1a3a92'],santander:['#ff6a6a','#b31313']};
const CAT={'Casa':'house','Filhos':'bottle','Transporte':'car','Dívidas':'bank','Cartões':'card','Dia a dia':'wallet','Poupança':'piggy'};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function pick(id,name,cat,inc){const t=norm(id+' '+name),has=(...w)=>w.some(x=>t.includes(x));let k,tone;
 if(inc){k=has('ordenado','salario')?'brief':has('refeicao')?'food':has('abono')?'heart':has('ferias')?'sun':has('natal')?'gift':'coin'}
 else if(has('renda'))k='house';
 else if(has('luz'))k='bolt';
 else if(has('gas/agua','gas-agua'))k='gasagua';
 else if(has('agua'))k='drop';
 else if(has('gas'))k='flame';
 else if(has('meo','internet','fibra'))k='tv';
 else if(has('combust','gasolina','gasoleo'))k='fuel';
 else if(has('seguro')&&has('moto'))k='shieldm';
 else if(has('seguro')&&has('carro'))k='shieldc';
 else if(has('seguro','saude'))k='shieldc';
 else if(has('moto'))k='moto';
 else if(has('carro'))k='car';
 else if(has('navegante','fertagus','passe','comboio','metro'))k='train';
 else if(has('combust','gasolina','gasoleo'))k='fuel';
 else if(has('fralda','crianca','fruta','bebe'))k='bottle';
 else if(has('escola','creche','colegio'))k='cap';
 else if(has('supermercado')&&has('alem'))k='cart';
 else if(has('supermercado')&&has('cartao'))k='bag';
 else if(has('supermercado','mercado','compras'))k='cart';
 else if(has('persi','acordo'))k='contract';
 else if(has('emprestimo','credito'))k='bank';
 else if(has('financas','irs','imposto'))k='doceuro';
 else if(has('seguranca social'))k='umbrella';
 else if(has('telemovel','telefone'))k='phone';
 else if(has('mae','joia'))k='gem';
 else if(has('saquinho','variaveis'))k='wallet';
 else if(has('netflix','assinatura','spotify','streaming'))k='play';
 else if(has('ingles','aula','curso'))k='chat';
 else if(has('farmacia','medic','saude'))k='pill';
 else if(has('piscina','natacao','ginasio','academia'))k='swim';
 else if(has('prenda','presente','natal'))k='gift';
 else if(has('restaurante','jantar','almoco','cafe'))k='food';
 else if(has('cartao','wizink','oney','santander')){k='card';tone=has('wizink')?CARD.wizink:has('auchan')?CARD.auchan:has('ikea')?CARD.ikea:has('santander')?CARD.santander:null}
 else if(String(id).startsWith('x:'))k='receipt';
 else k=CAT[cat]||'receipt';
 return{k,tone:tone||TONE[k]}}
window.__icTile=(id,name,cat,inc,size)=>{const{k,tone}=pick(id,name,cat,inc);const s=size||42;
 return `<span class="ic xic" style="--c1:${tone[0]};--c2:${tone[1]};width:${s}px;height:${s}px;border-radius:${Math.round(s/3)}px"><svg style="width:${Math.round(s*.56)}px;height:${Math.round(s*.56)}px"><use href="#x-${k}"/></svg></span>`};
const DEBT={c:'card',carro:'car',emp:'bank',tel:'phone',fin:'doceuro',moto:'moto',mae:'gem',ss:'umbrella'};
window.__icDebt=id=>`<span class="dic"><svg><use href="#x-${DEBT[id]||'bank'}"/></svg></span>`;
// injeta símbolos e estilos
const wrap=document.createElementNS('http://www.w3.org/2000/svg','svg');wrap.setAttribute('width','0');wrap.setAttribute('height','0');wrap.style.position='absolute';wrap.setAttribute('aria-hidden','true');
wrap.innerHTML='<defs>'+Object.entries(ICONS).map(([k,b])=>S(k,b)).join('')+'</defs>';
const put=()=>document.body.prepend(wrap);document.body?put():addEventListener('DOMContentLoaded',put);
const st=document.createElement('style');st.textContent=`
.xic{position:relative;display:grid;place-items:center;flex:none;background:linear-gradient(145deg,var(--c1),var(--c2));
 box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -3px 8px rgba(0,0,0,.18),0 8px 16px -8px var(--c2);overflow:hidden}
.xic::before{content:"";position:absolute;left:2px;right:2px;top:2px;height:48%;border-radius:inherit;background:linear-gradient(rgba(255,255,255,.32),rgba(255,255,255,0));pointer-events:none}
.xic::after{content:"";position:absolute;width:70%;height:70%;right:-28%;bottom:-28%;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.18),transparent 70%)}
.xic svg{position:relative;z-index:1;color:#fff;--f:rgba(255,255,255,.24);filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.28))}
.mvi{position:relative;display:inline-block;width:36px;height:36px}
.mvi .who{position:absolute;right:-5px;bottom:-5px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:calc(10*var(--px));font-weight:700;font-style:normal;color:#fff;border:2px solid var(--card);z-index:2}
.dt{display:flex;gap:10px;align-items:center}
.dic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25);box-shadow:inset 0 1px 0 rgba(255,255,255,.3);backdrop-filter:blur(6px)}
.dic svg{width:21px;height:21px;color:#fff;--f:rgba(255,255,255,.22)}
`;document.head.appendChild(st);
})();
