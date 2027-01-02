/* «Водоспад» на головній сторінці: по горизонталі частота, по вертикалі час, колір показує рівень сигналу.
   Емблеми курсів накреслено в спектрі, як на екрані SDR-приймача. Це малюнок, а не запис ефіру. */
(()=>{
'use strict';
const CELL=2,TRACE=42,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const seeded=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
/* 256 кольорів від шуму до найсильнішого сигналу; c – колір курсу */
const colours=c=>{
 const C=rgb(c),P=[[0,rgb('#0a1238')],[.3,rgb('#17288a')],[.42,rgb('#2447cf')],[.5,C.map((v,i)=>v*.5+[12,20,70][i]*.5)],[.62,C.map(v=>v*.66)],[.84,C],[1,C.map(v=>v+(255-v)*.72)]],o=new Uint8ClampedArray(1024);
 for(let i=0;i<256;i++){const x=i/255;let k=1;while(P[k][0]<x)k++;const[a,A]=P[k-1],[b,B]=P[k],t=(x-a)/(b-a);for(let j=0;j<3;j++)o[i*4+j]=A[j]+(B[j]-A[j])*t;o[i*4+3]=255}
 return o};
/* емблема → рівні сигналу n×n; темніші за cut частини лишаються шумом */
const emblem=(im,n,cut)=>{
 const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,n,n);
 const d=g.getImageData(0,0,n,n).data,o=new Float32Array(n*n);let lo=255,hi=0;
 const lum=i=>.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];
 for(let i=0;i<n*n;i++)if(d[i*4+3]>200&&lum(i)>=cut){lo=Math.min(lo,lum(i));hi=Math.max(hi,lum(i))}
 for(let i=0;i<n*n;i++){const l=lum(i);if(l>=cut)o[i]=d[i*4+3]/255*(.66+.28*(l-lo)/(hi-lo||1))}
 /* data-own: емблема лишається у власних кольорах; пари «було → стало» роблять темні барви видимими на темному тлі */
 const P=(im.dataset.own||'').trim().split(/\s+/).map(rgb),own=im.dataset.own!==undefined&&new Uint8ClampedArray(n*n*4);
 if(own)for(let i=0;i<n*n;i++){let c=[d[i*4],d[i*4+1],d[i*4+2]],s=[0,0,0],q=0;
  for(let k=0;k+1<P.length;k+=2){const w=1/(1+(c[0]-P[k][0])**2+(c[1]-P[k][1])**2+(c[2]-P[k][2])**2)**2;for(let j=0;j<3;j++)s[j]+=w*(P[k+1][j]-P[k][j]);q+=w}
  const near=Math.min(1,q*4e5);for(let j=0;j<3;j++)own[i*4+j]=c[j]+(q?s[j]/q*near:0);own[i*4+3]=d[i*4+3]}
 return [o,own]};
/* ТБЗЗ: справжні форми сигналів – несуча, Wi-Fi, LoRa і стрибки Bluetooth */
const signals=(w,h,put,r)=>{
 const wifi=[.17*w|0,.47*w|0],mid=(wifi[0]+wifi[1])/2;
 for(let y=0;y<h;){const on=2+r()*11|0,off=2+r()*9|0,lvl=.52+.2*r();for(let k=0;k<on&&y+k<h;k++)for(let x=wifi[0];x<wifi[1];x++)put(x,y+k,Math.abs(x-mid)<1?.2:lvl+.16*r());y+=on+off}
 for(let y=0;y<h;y++){put(.07*w|0,y,.8);put((.07*w|0)+1,y,.62)}
 const L=.58*w|0,B=Math.max(14,.2*w|0),T=13;
 for(let y=0;y<h;y++){const s=y/T|0,j=s%9===8?.5:0,x=(1-(y%T)/T+j)%1*B;for(let k=0;k<3;k++)put(L+(x+k)%B|0,y,k===1?.98:.7)}
 for(let y=1;y<h-1;y+=2+r()*3|0){const x=.83*w+r()*.14*w|0;for(let k=0;k<3;k++){put(x+k,y,.9);put(x+k,y+1,.84)}}};
function channel(sec,i){
 const cv=sec.querySelector('canvas'),im=sec.querySelector('img'),W=cv.clientWidth,H=cv.clientHeight,dpr=Math.min(devicePixelRatio||1,3);
 const w=Math.ceil(W/CELL),h=Math.ceil((H-TRACE)/CELL),r=seeded(41+i*7),a=new Float32Array(w*h*2);
 /* шум приймача: зернистість і ледь помітні смуги */
 const bias=Array.from({length:w},()=>.05*r());
 for(let y=0;y<h*2;y++){const row=.03*r();for(let x=0;x<w;x++)a[y*w+x]=bias[x]+row+.2*r()*r()+.03}
 const put=(x,y,v)=>{if(x>=0&&x<w&&y>=0&&y<h)a[y*w+x]=Math.max(a[y*w+x],v*(.86+.14*r()))};
 if(sec.dataset.sign==='signals')signals(w,h,put,r);
 let mark=null;
 if(sec.dataset.sign!=='signals'){const n=Math.round(Math.min(w*.84,h*.9)),[m,own]=emblem(im,n,+(im.dataset.cut||0)),x0=(w-n)/2|0,y0=(h-n)/2|0;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y*n+x]>.1)put(x0+x,y0+y,m[y*n+x]);if(own)mark={n,own,x0,y0}}
 const P=colours(getComputedStyle(sec).getPropertyValue('--c').trim()),strip=document.createElement('canvas');strip.width=w;strip.height=h*2;
 const g=strip.getContext('2d'),D=g.createImageData(w,h*2);for(let k=0;k<a.length;k++){const q=Math.min(255,a[k]*255|0)*4;D.data.set(P.subarray(q,q+4),k*4)}
 if(mark)for(let y=0;y<mark.n;y++)for(let x=0;x<mark.n;x++){const i=(y*mark.n+x)*4,f=mark.own[i+3]/255;if(f<.06||mark.y0+y<0||mark.x0+x<0)continue;const k=((mark.y0+y)*w+mark.x0+x)*4,t=.84+.2*r();for(let j=0;j<3;j++)D.data[k+j]=D.data[k+j]*(1-f)+mark.own[i+j]*t*f}
 g.putImageData(D,0,0);
 /* суми по стовпцях – для лінії спектра над водоспадом */
 const S=new Float32Array((h*2+1)*w);for(let y=0;y<h*2;y++)for(let x=0;x<w;x++)S[(y+1)*w+x]=S[y*w+x]+a[y*w+x];
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);const c=cv.getContext('2d');c.scale(dpr,dpr);c.imageSmoothingEnabled=false;
 const line=getComputedStyle(sec).getPropertyValue('--c').trim();
 return o=>{
  c.clearRect(0,0,W,H);c.drawImage(strip,0,o,w,h,0,TRACE,w*CELL,h*CELL);
  c.beginPath();for(let x=0;x<w;x++){const v=(S[(o+h)*w+x]-S[o*w+x])/h;c.lineTo((x+.5)*W/w,TRACE-5-Math.max(0,v-.1)*(TRACE-8)*1.35)}
  c.strokeStyle=line;c.lineWidth=1.6;c.lineJoin='round';c.stroke()};
}
const secs=[...document.querySelectorAll('[data-sign]')],size=()=>secs.map(s=>{const c=s.querySelector('canvas');return c.clientWidth+'×'+c.clientHeight}).join();let drawn='',run=0;
function start(move){
 drawn=size();
 const draw=secs.map((s,i)=>{try{const f=channel(s,i);s.classList.add('live');return f}catch{return()=>{}}}),rows=secs.map(s=>Math.ceil((s.querySelector('canvas').clientHeight-TRACE)/CELL)),id=++run;
 if(!move)return draw.forEach(f=>f(0));
 const t0=performance.now(),step=t=>{if(id!==run)return;let busy=false;draw.forEach((f,i)=>{const k=Math.min(1,Math.max(0,(t-t0-i*260)/3200)),e=1-(1-k)**2.2;f(Math.round(rows[i]*(1-e)));if(k<1)busy=true});if(busy)requestAnimationFrame(step)};
 requestAnimationFrame(step)}
Promise.all(secs.map(s=>{const im=s.querySelector('img');return im&&im.decode().catch(()=>{})})).then(()=>{
 start(!still);
 /* інша ширина чи висота вікна – малюємо наново, щоб емблеми не розтягувало */
 let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{if(size()!==drawn)start(false)},120)})});
})();
