// Logótipo G3 (cofre-G em grafite e ouro) com progresso: os riscos acendem ao longo do G.
(function(){
const P=(r,d)=>{const a=d*Math.PI/180;return[24+r*Math.sin(a),24-r*Math.cos(a)]};
const f=n=>n.toFixed(2);
// O progresso percorre o G: começa no topo-direito (52°) e segue para a esquerda, por baixo, até à barra (92°).
const START=52,SWEEP=320;
function svgInner(pct,p,rx){pct=Math.max(0,Math.min(100,+pct||0));const end=START-SWEEP*pct/100;
 const lit=a=>{let d=START-a;if(d<0)d+=360;return d<=SWEEP*pct/100+0.01};
 let t='';for(let i=0;i<48;i++){const ang=i*7.5;if(ang>START&&ang<92)continue;const L=i%4===0,[x1,y1]=P(13.4,ang),[x2,y2]=P(L?11.3:12.1,ang),on=pct>0&&lit(ang);
  t+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${on?'#e9bd62':'#fff'}" stroke-opacity="${on?1:.2}" stroke-width="${on?.9:.75}" stroke-linecap="round"/>`}
 const[sx,sy]=P(15.8,55),[dx,dy]=P(13.4,((end%360)+360)%360),done=pct>=100;
 return `<defs><linearGradient id="${p}T" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a3140"/><stop offset=".5" stop-color="#151a24"/><stop offset="1" stop-color="#07090d"/></linearGradient><radialGradient id="${p}L" cx=".2" cy=".1" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="${p}G" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffeab0"/><stop offset=".5" stop-color="#e2b35c"/><stop offset="1" stop-color="#a9772b"/></linearGradient><linearGradient id="${p}V" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#c98f2e"/></linearGradient></defs>`+
 `<rect width="48" height="48" rx="${rx}" fill="url(#${p}T)"/><rect width="48" height="48" rx="${rx}" fill="url(#${p}L)"/>`+(rx?`<rect x=".5" y=".5" width="47" height="47" rx="${rx-.5}" fill="none" stroke="#fff" stroke-opacity=".12"/>`:'')+
 `<path d="M${f(sx)} ${f(sy)}A15.8 15.8 0 1 0 39.8 24H32.2" fill="none" stroke="url(#${p}G)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`+t+
 (pct>0&&!done?`<circle cx="${f(dx)}" cy="${f(dy)}" r="2.8" fill="#ffc23d" fill-opacity=".25"/><circle cx="${f(dx)}" cy="${f(dy)}" r="1.5" fill="#ffe7a3"/>`:'')+
 `<g transform="translate(24 24.6) scale(.82) translate(-24 -24)"><path d="M16.2 22.8 24 16.4l7.8 6.4v8.2a1.3 1.3 0 0 1-1.3 1.3H17.5a1.3 1.3 0 0 1-1.3-1.3Z" fill="none" stroke="${done?'url(#'+p+'G)':'#fff'}" stroke-width="1.9" stroke-linejoin="round"/><rect x="19" y="27.2" width="2.2" height="3.4" rx=".6" fill="#fff" fill-opacity=".55"/><rect x="22.9" y="25.2" width="2.2" height="5.4" rx=".6" fill="#fff" fill-opacity=".8"/><rect x="26.8" y="22.6" width="2.2" height="8" rx=".6" fill="url(#${p}V)"/></g>`}
window.__logoSVG=(pct,size,rx)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size||48}" height="${size||48}">${svgInner(pct,'f',rx==null?11:rx)}</svg>`;
let n=0;
function draw(pct){document.querySelectorAll('svg.logo').forEach(el=>{el.setAttribute('viewBox','0 0 48 48');el.innerHTML=svgInner(pct,'lg'+(n++),11)});
 // ícone do separador
 try{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').drawImage(img,0,0,64,64);let l=document.querySelector('link[rel=icon]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l)}l.href=c.toDataURL('image/png')};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(window.__logoSVG(pct,64))}catch(e){}}
let last=-1;
window.__drawLogo=pct=>{pct=Math.round(Math.max(0,Math.min(100,+pct||0)));if(pct===last)return;last=pct;try{localStorage.setItem('fg_logo_pct',pct)}catch(e){}draw(pct)};
const start=()=>{let v=0;try{v=+localStorage.getItem('fg_logo_pct')||0}catch(e){}last=v;draw(v)};
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start();
})();
