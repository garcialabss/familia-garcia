// Fundo vivo: mapa do Atlântico em pontos, rota Lisboa → Sorocaba com o progresso real, aurora com o humor do mês.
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
document.readyState==='loading'?addEventListener('DOMContentLoaded',put):put();

// Contornos aproximados (longitude, latitude)
const LAND=[
 [[-79,9],[-75,11],[-71,12],[-62,10.5],[-58,7],[-52,5],[-50,0],[-44,-2.5],[-35,-5],[-35,-9],[-39,-15],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-62,-39],[-65,-42],[-67,-46],[-68,-52],[-71,-53],[-73,-50],[-74,-44],[-72,-36],[-71,-30],[-70,-18],[-76,-14],[-81,-6],[-80,-2],[-78,2]],
 [[-17,21],[-17,15],[-12,8],[-8,4.5],[0,5],[9,4],[9,1],[12,-5],[13,-12],[12,-18],[15,-27],[18,-34],[25,-34],[33,-28],[40,-15],[40,-10],[43,0],[51,11],[43,12],[37,21],[33,31],[25,32],[20,31],[10,34],[10,37],[0,36],[-6,36],[-10,30],[-13,27]],
 [[-9.5,43.5],[-8.9,37],[-6,36],[-2,36.7],[.5,39],[3.3,42],[4,43.4],[7,43.7],[10,44],[13,43],[18,40],[30,40],[30,62],[10,58],[8,57],[8,54],[5,53],[2,51],[-2,49],[-4.5,48.5],[-1.5,46],[-1.8,43.4]],
 [[-5.5,50],[1.5,51],[0,53],[-3,56],[-5,58.5],[-6,56],[-3,54],[-4.5,52]],
 [[-10,52],[-6,52],[-6,55],[-8,55],[-10,53.5]],
 [[-95,62],[-95,28],[-82,30],[-80,25],[-81,31],[-75,35],[-74,40],[-70,42],[-66,44],[-60,46],[-55,47],[-56,52],[-60,55],[-65,60]],
 [[-24,64],[-13,64],[-14,66],[-22,66.5]]
];
const inPoly=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const LIS=[-9.14,38.72],SOR=[-47.45,-23.5];

let W=0,H=0,dpr=1,s=1,cx=-25,cy=8,dots=null,map=null,pct=+(localStorage.getItem('fg_logo_pct')||0),mood=1,moodT=1,last=0,run=true,scroll=0;
const k=Math.cos(18*Math.PI/180);
const proj=([lo,la])=>[W/2+(lo-cx)*s*k,H*0.52-(la-cy)*s];
function resize(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;
 s=Math.max(H/100,W/(80*k));cx=W>700?-20:-27;
 // camada de pontos pré-desenhada
 map=document.createElement('canvas');map.width=cv.width;map.height=cv.height;const g=map.getContext('2d');g.scale(dpr,dpr);
 const step=W>700?11:9,light=document.documentElement.dataset.theme==='light';dots=[];
 for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step){const lo=cx+(x-W/2)/(s*k),la=cy-(y-H*0.52)/s;if(LAND.some(p=>inPoly(lo,la,p))){dots.push([x,y]);
  const near=Math.hypot(lo-LIS[0],la-LIS[1])<4.5||Math.hypot(lo-SOR[0],la-SOR[1])<6;
  g.fillStyle=light?(near?'rgba(30,64,175,.4)':'rgba(15,23,42,.16)'):(near?'rgba(140,175,255,.5)':'rgba(160,185,255,.22)');g.beginPath();g.arc(x,y,near?1.4:1.15,0,7);g.fill()}}}
addEventListener('resize',()=>{resize();if(RM)frame(0)});
addEventListener('scroll',()=>{scroll=scrollY},{passive:true});
document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run)loop()});
new MutationObserver(()=>resize()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

// curva de Bézier Lisboa → Sorocaba
function curve(){const a=proj(LIS),b=proj(SOR),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
 return[a,[mx-dy/L*L*.28,my+dx/L*L*.28],b]}
const bz=(c,t)=>{const[a,m,b]=c,u=1-t;return[u*u*a[0]+2*u*t*m[0]+t*t*b[0],u*u*a[1]+2*u*t*m[1]+t*t*b[1]]};
const tan=(c,t)=>{const[a,m,b]=c;return[2*(1-t)*(m[0]-a[0])+2*t*(b[0]-m[0]),2*(1-t)*(m[1]-a[1])+2*t*(b[1]-m[1])]};

const P=[...Array(26)].map(()=>({x:Math.random(),y:Math.random(),v:.004+Math.random()*.01,r:.6+Math.random()*1.4,p:Math.random()*6}));
function frame(t){const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);const light=document.documentElement.dataset.theme==='light';
 mood+=(moodT-mood)*.03;const sec=t/1000,par=Math.min(60,scroll*.08);
 // aurora (azul/verde quando sobra, âmbar quando falta)
 const good=[[61,123,255],[33,199,122],[106,160,255]],bad=[[61,123,255],[255,120,60],[255,170,70]],mix=(a,b)=>a.map((v,i)=>Math.round(b[i]+(v-b[i])*Math.max(0,Math.min(1,mood))));
 [[.2,.12,.0],[.85,.3,2.1],[.5,.85,4.2]].forEach(([ox,oy,ph],i)=>{const px=W*(ox+.08*Math.sin(sec*.11+ph)),py=H*(oy+.06*Math.cos(sec*.09+ph))-par,R=Math.max(W,H)*.62,c=mix(good[i],bad[i]),gr=x.createRadialGradient(px,py,0,px,py,R);
  gr.addColorStop(0,`rgba(${c},${light?.09:(i===1&&mood<.5?.14:.18)})`);gr.addColorStop(1,`rgba(${c},0)`);x.fillStyle=gr;x.fillRect(0,0,W,H)});
 // mapa
 x.save();x.translate(0,-par*.5);x.drawImage(map,0,0,W,H);
 const c=curve(),A=c[0],B=c[2];
 // rota pontilhada
 x.setLineDash([2,6]);x.lineWidth=1.2;x.strokeStyle=light?'rgba(30,64,175,.35)':'rgba(170,195,255,.35)';x.beginPath();x.moveTo(A[0],A[1]);x.quadraticCurveTo(c[1][0],c[1][1],B[0],B[1]);x.stroke();x.setLineDash([]);
 // troço já percorrido, a dourado
 const pr=Math.max(0,Math.min(1,pct/100));if(pr>0){x.lineWidth=2;x.strokeStyle='rgba(233,189,98,.75)';x.beginPath();for(let i=0;i<=40;i++){const q=bz(c,pr*i/40);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])}x.stroke()}
 // pulsos nas duas cidades
 const ring=(p,col,ph)=>{for(let j=0;j<2;j++){const f=((sec*.35+ph+j*.5)%1);x.strokeStyle=`rgba(${col},${(1-f)*.5})`;x.lineWidth=1.2;x.beginPath();x.arc(p[0],p[1],4+f*26,0,7);x.stroke()}
  x.fillStyle=`rgba(${col},.95)`;x.beginPath();x.arc(p[0],p[1],3,0,7);x.fill()};
 ring(A,light?'30,64,175':'120,165,255',0);ring(B,'255,194,61',.25);
 // cometa a percorrer a rota
 if(!RM){const tt=(sec/7)%1;for(let j=0;j<14;j++){const q=bz(c,Math.max(0,tt-j*.012));x.fillStyle=`rgba(255,255,255,${(1-j/14)*.55})`;x.beginPath();x.arc(q[0],q[1],1.8*(1-j/16),0,7);x.fill()}}
 // avião no ponto do progresso
 const pp=bz(c,pr),tv=tan(c,Math.max(.01,pr)),ang=Math.atan2(tv[1],tv[0]);
 x.save();x.translate(pp[0],pp[1]);x.rotate(ang+Math.PI/2);x.shadowColor='rgba(255,213,74,.9)';x.shadowBlur=12;x.fillStyle=light?'#b7791f':'#ffe7a3';
 x.beginPath();x.moveTo(0,-8);x.lineTo(1.6,-2.5);x.lineTo(7,1.5);x.lineTo(7,3);x.lineTo(1.6,1.2);x.lineTo(1.2,5.5);x.lineTo(3,7);x.lineTo(3,8);x.lineTo(0,7.2);x.lineTo(-3,8);x.lineTo(-3,7);x.lineTo(-1.2,5.5);x.lineTo(-1.6,1.2);x.lineTo(-7,3);x.lineTo(-7,1.5);x.lineTo(-1.6,-2.5);x.closePath();x.fill();x.restore();
 // etiquetas
 x.font='600 10px Inter,system-ui,sans-serif';x.fillStyle=light?'rgba(15,23,42,.45)':'rgba(220,230,255,.45)';x.fillText('LISBOA',A[0]+8,A[1]-6);x.fillText('SOROCABA',B[0]+8,B[1]+14);
 x.restore();
 // poeira a subir
 P.forEach(p=>{p.y-=p.v*.016*(RM?0:1);if(p.y<-.02){p.y=1.02;p.x=Math.random()}const a=.18+.12*Math.sin(sec*1.3+p.p);x.fillStyle=light?`rgba(30,64,175,${a*.6})`:`rgba(200,215,255,${a})`;x.beginPath();x.arc(p.x*W,p.y*H,p.r,0,7);x.fill()})}
function loop(){if(RM){frame(0);return}const f=t=>{if(!run)return;if(t-last>33){last=t;frame(t)}requestAnimationFrame(f)};requestAnimationFrame(f)}
window.__bgProgress=v=>{pct=+v||0};
window.__bgMood=prev=>{moodT=prev>=0?1:0};
})();
