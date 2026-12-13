// Fundo vivo: curva de crescimento com metas, moedas de ouro a subir e brilhos. Ligado ao progresso real.
(function(){
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=document.createElement('canvas');cv.id='bg';cv.setAttribute('aria-hidden','true');
cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
const st=document.createElement('style');st.textContent=`
#app{position:relative;z-index:1}.app::before{display:none}
:root{--glassc:rgba(17,26,44,.62)}:root[data-theme=light]{--glassc:rgba(255,255,255,.66)}
.card,.lst,.seg,.mbar,.dhero{background:var(--glassc)!important;backdrop-filter:blur(16px) saturate(1.35);-webkit-backdrop-filter:blur(16px) saturate(1.35)}
.row{background:transparent}.qa span{background:var(--glassc);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}`;
const put=()=>{document.body.prepend(cv);document.head.appendChild(st);resize();loop()};
document.readyState==='loading'?addEventListener('DOMContentLoaded',put):queueMicrotask(put);// como módulo (build do Vite) corre já com a página carregada: espera pelo fim deste ficheiro

let W=0,H=0,dpr=1,pct=+(localStorage.getItem('fg_logo_pct')||0),shown=0,mood=1,moodT=1,last=0,run=true,scroll=0,pts=[];
const isLight=()=>document.documentElement.dataset.theme==='light';
// curva de crescimento (de baixo à esquerda até ao alvo em cima à direita), com pequenas oscilações realistas
function build(){pts=[];const N=120;for(let i=0;i<=N;i++){const t=i/N,base=Math.pow(t,1.35),wig=.035*Math.sin(t*19)+.02*Math.sin(t*41+1.3);
 pts.push([W*(.04+t*.86),H*(.9-.72*(base+wig*(1-t*.6)))])}}
function resize(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;build()}
addEventListener('resize',()=>{resize();if(RM)frame(0)});
addEventListener('scroll',()=>{scroll=scrollY},{passive:true});
document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run)loop()});
const at=t=>{const f=Math.max(0,Math.min(1,t))*(pts.length-1),i=Math.floor(f),r=f-i,a=pts[i],b=pts[Math.min(pts.length-1,i+1)];return[a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r]};

const coins=[...Array(14)].map(()=>({x:Math.random(),y:Math.random()*1.2,v:.012+Math.random()*.02,r:3.5+Math.random()*5,sp:.6+Math.random()*1.4,ph:Math.random()*6,sw:Math.random()*6}));
const spark=[...Array(10)].map(()=>({x:Math.random(),y:Math.random(),ph:Math.random()*10,sp:.25+Math.random()*.35,r:3+Math.random()*4}));
const MS=[.25,.5,.75];
function star(x,cx,cy,r,a){x.save();x.globalAlpha=a;x.translate(cx,cy);x.beginPath();for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.moveTo(0,0);x.quadraticCurveTo(r*.12,-r*.12,0,-r)}x.lineWidth=1.2;x.strokeStyle='#ffe7a3';x.stroke();x.restore()}
function frame(t){const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);const L=isLight(),sec=t/1000,par=Math.min(80,scroll*.1);
 mood+=(moodT-mood)*.03;shown+=(pct/100-shown)*.04;if(RM)shown=pct/100;const pr=Math.max(0,Math.min(1,shown));
 // aurora (azul/verde quando o mês sobra, toque âmbar quando falta)
 const good=[[61,123,255],[33,199,122],[106,160,255]],bad=[[61,123,255],[255,120,60],[255,170,70]],mix=(a,b)=>a.map((v,i)=>Math.round(b[i]+(v-b[i])*Math.max(0,Math.min(1,mood))));
 [[.15,.1,0],[.9,.35,2.1],[.45,.9,4.2]].forEach(([ox,oy,ph],i)=>{const px=W*(ox+.08*Math.sin(sec*.11+ph)),py=H*(oy+.06*Math.cos(sec*.09+ph))-par,R=Math.max(W,H)*.62,c=mix(good[i],bad[i]),g=x.createRadialGradient(px,py,0,px,py,R);
  g.addColorStop(0,`rgba(${c},${L?.09:.17})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(0,0,W,H)});
 x.save();x.translate(0,-par*.6);
 // grelha fina, como papel de gráfico
 x.strokeStyle=L?'rgba(15,23,42,.05)':'rgba(170,190,255,.05)';x.lineWidth=1;const gs=W>700?64:46;
 for(let gx=(-(sec*4)%gs);gx<W;gx+=gs){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,H+80);x.stroke()}
 for(let gy=0;gy<H+80;gy+=gs){x.beginPath();x.moveTo(0,gy);x.lineTo(W,gy);x.stroke()}
 // área por baixo da curva
 const ar=x.createLinearGradient(0,H*.15,0,H);ar.addColorStop(0,L?'rgba(16,185,129,.10)':'rgba(33,199,122,.13)');ar.addColorStop(1,'rgba(33,199,122,0)');
 x.beginPath();x.moveTo(pts[0][0],H+80);pts.forEach(p=>x.lineTo(p[0],p[1]));x.lineTo(pts[pts.length-1][0],H+80);x.closePath();x.fillStyle=ar;x.fill();
 // curva completa (o caminho), discreta
 x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=1.6;x.strokeStyle=L?'rgba(15,23,42,.14)':'rgba(200,215,255,.14)';x.setLineDash([3,6]);x.stroke();x.setLineDash([]);
 // troço já conquistado: verde a dourado, com brilho
 if(pr>0){const g=x.createLinearGradient(pts[0][0],0,Math.max(pts[0][0]+1,at(pr)[0]),0);g.addColorStop(0,'#21c77a');g.addColorStop(1,'#f5c451');
  x.beginPath();const n=Math.max(2,Math.round(pr*(pts.length-1)));for(let i=0;i<=n;i++){const p=at(pr*i/n);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}
  x.lineWidth=3;x.strokeStyle=g;x.shadowColor='rgba(245,196,81,.6)';x.shadowBlur=12;x.lineCap='round';x.stroke();x.shadowBlur=0}
 // brilho a correr ao longo da curva
 if(!RM){const tt=(sec/6)%1;for(let j=0;j<18;j++){if(tt-j*.008<0)break;const p=at(tt-j*.008);x.fillStyle=`rgba(255,236,170,${(1-j/18)*.5})`;x.beginPath();x.arc(p[0],p[1],2.2*(1-j/20),0,7);x.fill()}}
 // metas: 25, 50, 75 %
 MS.forEach((m,i)=>{const p=at(m),done=pr>=m,next=!done&&(i===0||pr>=MS[i-1]);
  if(next&&!RM){const f=(sec*.6)%1;x.strokeStyle=`rgba(245,196,81,${(1-f)*.55})`;x.lineWidth=1.3;x.beginPath();x.arc(p[0],p[1],7+f*18,0,7);x.stroke()}
  x.fillStyle=done?'#f5c451':(L?'rgba(255,255,255,.85)':'rgba(17,26,44,.85)');x.strokeStyle=done?'#ffe7a3':(L?'rgba(15,23,42,.35)':'rgba(200,215,255,.45)');x.lineWidth=1.5;
  x.beginPath();x.arc(p[0],p[1],7,0,7);x.fill();x.stroke();
  if(done){x.strokeStyle='#3b2a06';x.lineWidth=1.8;x.beginPath();x.moveTo(p[0]-3,p[1]);x.lineTo(p[0]-.8,p[1]+2.4);x.lineTo(p[0]+3.2,p[1]-2.4);x.stroke()}
  x.font='700 10px Inter,system-ui,sans-serif';x.textAlign='center';x.fillStyle=L?'rgba(15,23,42,.5)':'rgba(220,230,255,.5)';x.fillText(Math.round(m*100)+'%',p[0],p[1]+20)});
 // alvo final (a meta)
 const T=at(1),pulse=RM?0:(Math.sin(sec*1.6)+1)/2;
 [[22,.12],[15,.22],[8,.4]].forEach(([r,a],i)=>{x.strokeStyle=`rgba(245,196,81,${a+pulse*.1})`;x.lineWidth=i===2?2:1.4;x.beginPath();x.arc(T[0],T[1],r+pulse*1.5,0,7);x.stroke()});
 x.fillStyle=pr>=1?'#f5c451':'rgba(245,196,81,.75)';x.beginPath();x.arc(T[0],T[1],3.2,0,7);x.fill();
 x.font='700 10px Inter,system-ui,sans-serif';x.textAlign='center';x.fillStyle=L?'rgba(120,80,10,.75)':'rgba(255,225,150,.75)';x.fillText('META',T[0],T[1]-28);
 // ponto de progresso
 const P=at(pr),g2=x.createRadialGradient(P[0],P[1],0,P[0],P[1],26);g2.addColorStop(0,'rgba(255,231,163,.55)');g2.addColorStop(1,'rgba(255,231,163,0)');x.fillStyle=g2;x.beginPath();x.arc(P[0],P[1],26,0,7);x.fill();
 x.fillStyle='#fff6db';x.beginPath();x.arc(P[0],P[1],4.2,0,7);x.fill();x.strokeStyle='#f5c451';x.lineWidth=2;x.stroke();
 x.restore();
 // moedas de ouro a girar e a subir
 coins.forEach(c=>{if(!RM){c.y-=c.v*.016;if(c.y<-.08){c.y=1.08;c.x=Math.random()}}const cx=(c.x+.015*Math.sin(sec*.7+c.sw))*W,cy=c.y*H,w=Math.abs(Math.cos(sec*c.sp+c.ph)),a=Math.min(1,(1-c.y)*1.6,c.y*3)*(L?.55:.7);
  if(a<=0)return;x.save();x.globalAlpha=a;x.translate(cx,cy);const g=x.createLinearGradient(-c.r,-c.r,c.r,c.r);g.addColorStop(0,'#fff1c2');g.addColorStop(.5,'#f2bf4e');g.addColorStop(1,'#b07a1c');
  x.fillStyle=g;x.beginPath();x.ellipse(0,0,Math.max(.6,c.r*w),c.r,0,0,7);x.fill();
  if(w>.45){x.strokeStyle='rgba(120,80,10,.55)';x.lineWidth=.8;x.beginPath();x.ellipse(0,0,c.r*w*.66,c.r*.66,0,0,7);x.stroke();
   x.fillStyle='rgba(120,80,10,.6)';x.font=`700 ${Math.round(c.r*1.05)}px Inter,system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.save();x.scale(w,1);x.fillText('€',0,.5);x.restore()}
  x.restore()});
 // brilhos
 if(!RM)spark.forEach(s=>{const v=Math.sin(sec*s.sp+s.ph);if(v>.82)star(x,s.x*W,s.y*H,s.r*(v-.8)*5,(v-.82)*4.5)})}
function loop(){if(RM){frame(0);return}const f=t=>{if(!run)return;if(t-last>33){last=t;frame(t)}requestAnimationFrame(f)};requestAnimationFrame(f)}
window.__bgProgress=v=>{pct=+v||0};
window.__bgMood=prev=>{moodT=prev>=0?1:0};
})();
