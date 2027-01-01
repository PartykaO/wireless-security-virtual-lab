/* Стенд ТБЗЗ: спільні інструменти. Працює в браузері та в Node (математика й формат чисел). */
(function(root){
'use strict';
const K={};

/* ---------- випадкові числа, що залежать лише від варіанта ---------- */
K.rng=seed=>{let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
K.gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
K.pick=(r,a)=>a[Math.floor(r()*a.length)];
K.int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
K.shuffle=(r,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- числа ---------- */
K.clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
K.fmt=(x,d=1)=>Number.isFinite(x)?(Object.is(+x.toFixed(d),-0)?(0).toFixed(d):x.toFixed(d)).replace('.',',').replace('-','−'):'–';
K.group=x=>String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f').replace('-','−');
/* число з поля: кома або крапка, будь-який мінус, пробіли в тисячах; одиницю після числа («12,5 дБ», «30 %») відкидаємо */
K.num=s=>{const t=String(s??'').replace(/[\s\u202f\u00a0]/g,'').replace(/^[≈~=]+/,'').replace(/[−–—]/g,'-').replace(',','.').replace(/\.$/,''),m=/^([-+]?(?:\d+(?:\.\d+)?|\.\d+))[a-zа-яіїєґ%°²\/]*$/i.exec(t);return m?+m[1]:NaN};
K.median=a=>{const b=a.slice().sort((x,y)=>x-y),n=b.length;return n?n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2:NaN};
K.mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
K.near=(a,b,t)=>Math.abs(a-b)<=t+1e-9;
K.pad=(n,w=2)=>String(n).padStart(w,'0');
K.hex=(n,w=2)=>(n>>>0).toString(16).toUpperCase().padStart(w,'0');
K.lin=db=>10**(db/10);
K.dB=p=>10*Math.log10(Math.max(p,1e-30));
/* лише цифри тексту: за ними запис однієї мови впізнають у версії іншою */
K.sig=s=>String(s??'').replace(/[^0-9]+/g,' ').trim();
K.plural=(n,a,b,c)=>{const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k===1?a:k>1&&k<5?b:c};
/* метод найменших квадратів: y = a + b·x */
K.fit=(x,y)=>{const n=x.length,mx=K.mean(x),my=K.mean(y);let sxy=0,sxx=0;for(let i=0;i<n;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)**2}const b=sxx?sxy/sxx:NaN;return{a:my-b*mx,b}};

/* ---------- швидке перетворення Фур’є ---------- */
K.fft=(re,im)=>{const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let len=2;len<=n;len<<=1){const h=len>>1,an=-2*Math.PI/len;for(let k=0;k<h;k++){const c=Math.cos(an*k),s=Math.sin(an*k);for(let i=k;i<n;i+=len){const j=i+h,xr=re[j]*c-im[j]*s,xi=re[j]*s+im[j]*c;re[j]=re[i]-xr;im[j]=im[i]-xi;re[i]+=xr;im[i]+=xi}}}};
K.windows={
 rect:n=>new Float64Array(n).fill(1),
 hann:n=>Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)),
 bh:n=>Float64Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return .35875-.48829*Math.cos(a)+.14128*Math.cos(2*a)-.01168*Math.cos(3*a)})};

/* ---------- контрольний код: виявляє випадкову правку файлу, а не захищає від підробки ---------- */
K.code=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return K.hex(h>>>0,8)};
K.b64e=s=>{const b=typeof Buffer!=='undefined'?Buffer.from(s,'utf8').toString('base64'):btoa(String.fromCharCode(...new TextEncoder().encode(s)));return b};
K.b64d=s=>typeof Buffer!=='undefined'?Buffer.from(s,'base64').toString('utf8'):new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));

if(typeof document==='undefined'){module.exports=K;return}

/* ================= лише браузер ================= */
K.$=(s,r=document)=>r.querySelector(s);
K.$$=(s,r=document)=>[...r.querySelectorAll(s)];
K.esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* h('div.cls#id',{attr},...children) */
K.h=(sel,props,...kids)=>{
 const m=sel.match(/^([a-z0-9]*)(.*)$/i),e=document.createElement(m[1]||'div');
 for(const p of m[2].match(/[.#][^.#]+/g)||[])p[0]==='.'?e.classList.add(p.slice(1)):e.id=p.slice(1);
 if(props&&(typeof props!=='object'||props.nodeType||Array.isArray(props))){kids.unshift(props);props=null}
 for(const [k,v] of Object.entries(props||{})){if(v==null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='html')e.innerHTML=v;else if(k in e&&k!=='list'&&k!=='form'&&typeof v!=='string')e[k]=v;else e.setAttribute(k,v===true?'':v)}
 for(const c of kids.flat(3))if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));
 return e};
K.svg=(vb,html,cls='')=>{const t=document.createElement('template');t.innerHTML='<svg viewBox="'+vb+'" class="'+cls+'" aria-hidden="true">'+html+'</svg>';return t.content.firstChild};

/* ---------- кольори екрана приладу ---------- */
K.C={bg:'#000',grid:'#27313a',grid2:'#3b4751',text:'#b9c3cc',dim:'#7f8b96',white:'#fff',ch1:'#ffd60a',ch2:'#45d2ff',ch3:'#ff7ad9',ch4:'#46e08c',bad:'#ff7a5c',panel:'#0d1216'};
/* палітра водоспаду: чорний – синій – блакитний – жовтий – білий */
K.lut=(()=>{const s=[[0,0,0,0],[.22,14,30,92],[.48,18,110,180],[.68,69,210,255],[.86,255,214,10],[1,255,255,240]],L=new Uint8ClampedArray(256*3);for(let i=0;i<256;i++){const t=i/255;let j=1;while(j<s.length-1&&t>s[j][0])j++;const a=s[j-1],b=s[j],u=(t-a[0])/(b[0]-a[0]);for(let c=0;c<3;c++)L[i*3+c]=a[c+1]+(b[c+1]-a[c+1])*u}return L})();
K.heat=(t)=>{const i=K.clamp(Math.round(t*255),0,255)*3;return 'rgb('+K.lut[i]+','+K.lut[i+1]+','+K.lut[i+2]+')'};
K.font=(px,w=600)=>w+' '+px+'px Sofia, "Arial Narrow", sans-serif';
K.fontT=(px,w=500)=>w+' '+px+'px Golos, system-ui, sans-serif';

/* ---------- екран: полотно з урахуванням щільності пікселів ---------- */
K.Screen=class{
 constructor(canvas,draw){this.el=canvas;this.ctx=canvas.getContext('2d');this.draw=draw;this.w=this.h=0;this.fps=0;this.last=0;this.dirty=true;this.frame=0;
  const fit=()=>{
   const r=canvas.parentElement?.getBoundingClientRect();
   if(!r||r.width<1||r.height<1){this.w=this.h=0;return}
   const d=Math.min(2.5,window.devicePixelRatio||1),w=Math.max(10,Math.round(r.width)),h=Math.max(10,Math.round(r.height));if(w===this.w&&h===this.h&&d===this.d)return;this.w=w;this.h=h;this.d=d;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);canvas.style.width=w+'px';canvas.style.height=h+'px';this.dirty=true;if(this.live)this.tick(performance.now(),true)};
  this.ro=new ResizeObserver(fit);this.ro.observe(canvas.parentElement);fit();
  const loop=t=>{if(this.dead)return;this.live=true;requestAnimationFrame(loop);if(document.hidden)return;if(this.fps&&t-this.last>=1000/this.fps-2){this.frame++;this.dirty=true}if(this.dirty)this.tick(t)};
  requestAnimationFrame(loop);if(document.fonts)document.fonts.ready.then(()=>{this.dirty=true})}
 play(f){this.fps=f;this.dirty=true}
 redraw(){this.dirty=true}
 tick(t,now){if(this.dead||!this.w||!this.h)return;this.last=t;this.dirty=false;const c=this.ctx;c.setTransform(this.d,0,0,this.d,0,0);c.clearRect(0,0,this.w,this.h);if(this.draw)this.draw(c,this.w,this.h,t)}
 stop(){this.dead=true;this.ro.disconnect()}
};
/* ---------- малювання ---------- */
K.text=(c,s,x,y,o={})=>{c.font=o.t?K.fontT(o.size||13,o.w):K.font(o.size||15,o.w);c.fillStyle=o.color||K.C.text;c.textAlign=o.align||'left';c.textBaseline=o.base||'alphabetic';if(o.halo){c.lineWidth=o.halo;c.strokeStyle=o.haloColor||'#000';c.lineJoin='round';c.strokeText(s,x,y)}c.fillText(s,x,y);return c.measureText(s).width};
K.line=(c,x1,y1,x2,y2,color,w=1,dash)=>{c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dash||[]);c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([])};
/* осі: o = {x,y,w,h, x0,x1,y0,y1, xt:[...], yt:[...], fx,fy, xl,yl, log} */
K.axes=(c,o)=>{
 const X=o.log?v=>o.x+(Math.log10(v)-Math.log10(o.x0))/(Math.log10(o.x1)-Math.log10(o.x0))*o.w:v=>o.x+(v-o.x0)/(o.x1-o.x0)*o.w,Y=v=>o.y+o.h-(v-o.y0)/(o.y1-o.y0)*o.h;
 c.lineWidth=1;for(const v of o.xt||[]){const x=Math.round(X(v))+.5;K.line(c,x,o.y,x,o.y+o.h,K.C.grid);if(o.fx!==null){const s=(o.fx||String)(v);c.font=K.font(o.size||15);const m=c.measureText(s).width/2;K.text(c,s,K.clamp(x,o.x-24+m,Math.max(o.x,o.x+o.w+8-m)),o.y+o.h+17,{align:'center',size:o.size||15})}}
 for(const v of o.yt||[]){const y=Math.round(Y(v))+.5;K.line(c,o.x,y,o.x+o.w,y,K.C.grid);if(o.fy!==null)K.text(c,(o.fy||String)(v),o.x-7,y+5,{align:'right',size:o.size||15})}
 c.strokeStyle=K.C.grid2;c.strokeRect(o.x+.5,o.y+.5,o.w,o.h);
 if(o.xl)K.text(c,o.xl,o.x+o.w,o.y+o.h+(o.fx===null?16:33),{align:'right',size:14,color:K.C.dim});if(o.yl)K.text(c,o.yl,o.x,o.y-6,{size:14,color:K.C.dim});
 return{X,Y,ix:o.log?p=>10**(Math.log10(o.x0)+(p-o.x)/o.w*(Math.log10(o.x1)-Math.log10(o.x0))):p=>o.x0+(p-o.x)/o.w*(o.x1-o.x0),iy:p=>o.y0+(o.y+o.h-p)/o.h*(o.y1-o.y0)}};
K.tag=(c,s,x,y,color,o={})=>{c.font=K.font(o.size||15,700);const w=c.measureText(s).width+10,h=(o.size||15)+5;let X=o.align==='center'?x-w/2:o.align==='right'?x-w:x;if(o.max)X=K.clamp(X,o.min||0,o.max-w);c.fillStyle=color;c.fillRect(X,y,w,h);c.fillStyle=o.ink||'#000';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(s,X+5,y+h-6);return w};
K.dot=(c,x,y,r,color,stroke)=>{c.beginPath();c.arc(x,y,r,0,7);if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}};
/* перетягування по екрану */
K.pointer=(el,o)=>{let on=null;const p=e=>{const r=el.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 el.addEventListener('pointerdown',e=>{if(e.button>0)return;const q=p(e),g=o.down&&o.down(q.x,q.y,e);if(g){on=g===true?{}:g;el.setPointerCapture(e.pointerId);e.preventDefault();o.move&&o.move(q.x,q.y,on,e)}});
 el.addEventListener('pointermove',e=>{const q=p(e);if(on){o.move&&o.move(q.x,q.y,on,e)}else if(o.hover)el.style.cursor=o.hover(q.x,q.y)||'default'});
 const up=e=>{if(on){const q=p(e);o.up&&o.up(q.x,q.y,on);on=null}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)};
K.calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
root.K=K;
})(typeof window==='object'?window:globalThis);
