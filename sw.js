// Família Garcia: guarda a app para abrir sem rede (ficheiros com hash da cache; o resto rede primeiro com limite de 3 s) e mostra os lembretes.
const V='fg-v10';
const SHELL=['./','index.html','config.js','dinheiro.js','repositorios.js','app.js','editor.js','extras.js','bg.js','logo.js','icons.js','manifest.webmanifest','arranque-guarda.js','icon-192.png','icon-512.png','apple-touch-icon.png'];
// a cache tem o nome do sítio onde a app está (a app e a prévia em /previa/ partilham o mesmo endereço):
// cada uma só apaga as suas versões antigas (e as antigas sem nome de sítio, se for a app principal)
const ESC=self.registration.scope,C=ESC+'#'+V,PRINCIPAL=!/\/previa\/$/.test(ESC);
// Enquanto publica, o GitHub Pages chega a responder "200" com ficheiros VAZIOS: uma resposta vazia nunca é guardada
// nem usada (conta como falha de rede). Se faltar algum ficheiro, a instalação falha e fica a versão anterior, completa,
// até à próxima tentativa: nunca se fica com uma cópia a meio.
const cheio=r=>!r?Promise.resolve(false):r.type==='opaque'?Promise.resolve(true):r.ok?r.clone().arrayBuffer().then(b=>b.byteLength>0,()=>false):Promise.resolve(false);
const soCheio=r=>cheio(r).then(ok=>{if(!ok)throw new Error('resposta vazia ou com erro');return r});
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>fetch(u,{cache:'reload'}).then(soCheio).then(r=>c.put(u,r))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&(k.startsWith(ESC+'#')||(PRINCIPAL&&!k.includes('#')))).map(k=>caches.delete(k)))));self.clients.claim()});
// Ficheiros com hash no nome (assets/…-HASH.js) nunca mudam: vêm logo da cache (sem esperar pela rede).
// O resto (index.html, manifest, …): rede primeiro, mas se a rede demorar mais de 3 s usa a cópia guardada.
const IMUTAVEL=/\/assets\/[^/]+-[\w-]{8,}\.\w+$/;
const guardar=(req,r)=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(req,c))}return r};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 const own=u.origin===location.origin,lib=u.hostname==='www.gstatic.com'||u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com');
 if(!own&&!lib)return;
 if(own&&IMUTAVEL.test(u.pathname)){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request,{cache:'reload'}).then(soCheio).then(r=>guardar(e.request,r))));return}
 e.respondWith(new Promise(res=>{let feito=false;const fim=r=>{if(!feito&&r){feito=true;res(r)}};
  const t=setTimeout(()=>caches.match(e.request).then(fim),3000);
  fetch(e.request,{cache:'no-cache'}).then(soCheio).then(r=>{clearTimeout(t);fim(guardar(e.request,r))})
   .catch(()=>{clearTimeout(t);caches.match(e.request).then(r=>r||caches.match('index.html')).then(r=>{if(r)fim(r);else if(!feito){feito=true;res(Response.error())}})})}))});
// lembretes (Firebase Cloud Messaging)
self.addEventListener('push',e=>{let p={};try{p=e.data?e.data.json():{}}catch(_){p={notification:{body:e.data&&e.data.text()}}}
 const n=p.notification||{},d=p.data||{};const title=n.title||d.title||'Família Garcia',body=n.body||d.body||'';
 e.waitUntil(self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||n.tag||undefined,data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if(c.url.startsWith(self.registration.scope)&&'focus' in c)return c.focus()}return clients.openWindow(url)}))});
