
(function(root){
'use strict';
const K=root.K,M=root.M3,G=root.G,U={};

const NB=/(\d) (?=(?:МГц|ГГц|кГц|дБм?|мкс|мс|с|хв|год|Вт·год|В|А|мА|ГБ|МБ|млн|тис\.|%|°C|Ом|м|діб|біти?|розрядів|годин|хвилин|MHz|GHz|kHz|dBm?|µs|ms|s|min|h|Wh|V|A|mA|GB|MB|KB|ohms|m|days?|bits?|hours?|minutes?)(?![A-Za-zА-Яа-яіїєґІЇЄҐ’]))/g,nb=U.nb=t=>typeof t==='string'?t.replace(NB,'$1\u00a0').replace(/No. (?=\d)/g,'No.\u00a0'):Array.isArray(t)?t.map(nb):t;
const h0=K.h,h=K.h=(s,p,...k)=>{if(p&&typeof p==='object'&&!p.nodeType&&!Array.isArray(p))return h0(s,typeof p.html==='string'?{...p,html:nb(p.html)}:p,...nb(k));return h0(s,nb(p),...nb(k))};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
U.I={ok:'<path d="M5 12.5l4.6 4.6L19.5 7"/>',no:'<path d="M6 6l12 12M18 6L6 18"/>',l:'<path d="M9 5a8 8 0 1 0 9 3"/><path d="M4 4.5l5 .5-.8 5"/>',r:'<path d="M15 5a8 8 0 1 1-9 3"/><path d="M20 4.5l-5 .5.8 5"/>',top:'<rect x="5" y="5" width="14" height="14" rx="1.5"/><circle cx="12" cy="12" r="1.6"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',moon:'<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2z"/>',next:'<path d="M5 12h14M13 6l6 6-6 6"/>',file:'<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',left:'<path d="M14 6l-6 6 6 6"/>',right:'<path d="M10 6l6 6-6 6"/>',up:'<path d="M6 14l6-6 6 6"/>',down:'<path d="M6 10l6 6 6-6"/>'};
U.icon=n=>K.svg('0 0 24 24',U.I[n],'i');
let keep=[];U.track=x=>(keep.push(x),x);U.clear=()=>{for(const x of keep)try{x.stop()}catch{}keep=[]};
U.screen=(cls,aria,draw)=>{const c=h('canvas',{role:'img','aria-label':aria}),b=h('div.scr'+cls,c),s={el:b,canvas:c};queueMicrotask(()=>{s.s=U.track(new K.Screen(c,(x,w,hh,t)=>draw(x,w,hh,t)));if(s.fps)s.s.play(s.fps)});s.redraw=()=>s.s&&s.s.redraw();s.play=f=>{s.fps=f;s.s&&s.s.play(f)};return s};


U.Model=class{
 constructor(host,o){this.o=o;this.sel=null;this.st=o.st||{};this.pos={};this.set(o.at||{});this.yaw=this.model.yaw;this.pitch=this.model.pitch;
  this.box=U.screen('.mv',o.aria||'A model of the device that can be turned',(c,w,hh)=>this.draw(c,w,hh));this.el=this.box.el;this.canvas=this.box.canvas;this.canvas.tabIndex=0;this.hots=h('div.hots');this.el.append(this.hots,
   h('div.turn',h('button',{type:'button','aria-label':'Turn left',onclick:()=>this.go(this.yaw+45,this.pitch)},U.icon('l')),h('button',{type:'button','aria-label':'Turn right',onclick:()=>this.go(this.yaw-45,this.pitch)},U.icon('r')),h('button',{type:'button','aria-label':'Look from above or from the side',onclick:()=>this.go(this.yaw,this.pitch>60?24:this.pitch>10?84:34)},U.icon('top'))));
  host.append(this.el);if(o.hot)this.buildHots();
  let d=null;this.canvas.addEventListener('pointerdown',e=>{if(e.button)return;d={x:e.clientX,y:e.clientY,yaw:this.yaw,pitch:this.pitch,m:0};this.canvas.setPointerCapture(e.pointerId);this.tw=null});
  this.canvas.addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.m=Math.max(d.m,Math.hypot(dx,dy));if(d.m<4)return;this.yaw=d.yaw+dx*.55;if(e.pointerType==='mouse')this.pitch=K.clamp(d.pitch+dy*.4,-50,88);this.box.redraw()});
  const up=e=>{if(d&&d.m<6&&e.type==='pointerup'&&this.o.pick){const r=this.canvas.getBoundingClientRect(),id=this.at(e.clientX-r.left,e.clientY-r.top);if(id)this.o.pick(id)}d=null};this.canvas.addEventListener('pointerup',up);this.canvas.addEventListener('pointercancel',()=>{d=null});
  this.canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[15,0],ArrowRight:[-15,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[e.key];if(k){e.preventDefault();this.go(this.yaw+k[0],K.clamp(this.pitch+k[1],-50,88))}})}
 set(at){this.model=M.models[this.o.dev](at);this.box&&this.box.redraw()}
 buildHots(){this.hots.replaceChildren();this.hb={};this.o.hot.forEach((p,i)=>{const b=h('button.hot',{type:'button','aria-label':this.o.quiz?'Part '+(i+1)+' ?':(i+1)+'. '+p.n,onclick:()=>this.o.pick(p.id)},this.o.quiz?'?':String(i+1));this.hb[p.id]=b;this.hots.append(b)});this.box.redraw()}
 select(id,turn){this.sel=id;if(this.hb)for(const k in this.hb)this.hb[k].classList.toggle('on',k===id);const p=id&&this.model.parts[id];if(p&&turn)this.go(...p.v);else this.box.redraw()}
 go(yaw,pitch){let d=(yaw-this.yaw)%360;if(d>180)d-=360;if(d<-180)d+=360;if(K.calm()){this.yaw+=d;this.pitch=pitch;return this.box.redraw()}this.tw={a:this.yaw,b:this.pitch,d,e:pitch-this.pitch,t:performance.now()};this.box.redraw()}
 at(x,y){const c=document.createElement('canvas').getContext('2d');if(!this.hit)return null;for(let i=this.hit.length-1;i>=0;i--){const[id,p]=this.hit[i];c.beginPath();p.forEach(([a,b],k)=>k?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.lineWidth=10;if(c.isPointInPath(x,y)||c.isPointInStroke(x,y))return id}return null}
 draw(c,w,hh){if(this.tw){const q=Math.min(1,(performance.now()-this.tw.t)/420),e=1-(1-q)**3;this.yaw=this.tw.a+this.tw.d*e;this.pitch=this.tw.b+this.tw.e*e;if(q>=1)this.tw=null;requestAnimationFrame(()=>this.box.redraw())}
  const mo=this.model,hv=hh-(w<480?38:0),V=M.view(this.yaw,this.pitch),s=M.fit(mo,w,hv,this.o.hot?28:14),cx=w/2-s*dot(V.x,mo.mid),cy=hv/2-s*dot(V.y,mo.mid);
  const r=M.render(c,mo,{yaw:this.yaw,pitch:this.pitch,s,cx,cy,d:this.box.s.d,sel:this.sel,st:this.st,hit:!!this.o.pick});this.hit=r.hit;
  if(!this.o.hot)return;const L=[];for(const p of this.o.hot){const a=mo.parts[p.id],b=this.hb[p.id],vis=dot(a.n,V.d)>.04;b.classList.toggle('far',!vis);const x=cx+s*dot(V.x,a.a),y=cy+s*dot(V.y,a.a),nx=dot(V.x,a.n)+(x-w/2)/w*.8,ny=dot(V.y,a.n)+(y-hv/2)/hv*.9,l=Math.hypot(nx,ny)||1;L.push({id:p.id,x,y,tx:x+nx/l*32,ty:y+ny/l*32,vis,b})}
  for(const q of L){const o=this.pos[q.id];q.px=o?o[0]+(q.tx-o[0])*.4:q.tx;q.py=o?o[1]+(q.ty-o[1])*.4:q.ty}
  for(let k=0;k<60;k++)for(let i=0;i<L.length;i++){const A=L[i];if(!A.vis)continue;for(let j=i+1;j<L.length;j++){const B=L[j];if(!B.vis)continue;let dx=B.px-A.px,dy=B.py-A.py,l=Math.hypot(dx,dy);if(l<32){if(l<.5){dx=1;dy=.3*(j-i);l=1}const m=(32-l)/2/l;A.px-=dx*m;A.py-=dy*m;B.px+=dx*m;B.py+=dy*m}}A.px=K.clamp(A.px,15,w-15);A.py=K.clamp(A.py,15,A.px>w-172?hh-73:hh-15)}
  let mv=0;for(const q of L){const o=this.pos[q.id];if(q.vis&&o)mv=Math.max(mv,Math.hypot(o[0]-q.px,o[1]-q.py));this.pos[q.id]=[q.px,q.py];q.b.style.transform='translate('+(q.px-13).toFixed(1)+'px,'+(q.py-13).toFixed(1)+'px)';if(q.vis){const on=q.id===this.sel;K.line(c,q.x,q.y,q.px,q.py,on?'#8a6d00':'rgba(16,22,27,.55)',on?2:1);K.dot(c,q.x,q.y,2.4,on?'#8a6d00':'#10161b','#ffffffaa')}}
  if(mv>.6)requestAnimationFrame(()=>this.box.redraw())}
};

U.thumb=(dev,cv)=>{const d=2,w=cv.width/d,hh=cv.height/d,c=cv.getContext('2d'),mo=M.models[dev]({}),y=mo.yaw,p=mo.pitch,V=M.view(y,p);const pine=dev==='pine';const s=M.fit(mo,w,hh,pine?-6:-2);c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,hh);M.render(c,mo,{yaw:y,pitch:p,s,cx:w/2-s*dot(V.x,mo.mid),cy:hh/2-s*dot(V.y,mo.mid),d,shadow:false,st:{}})};


U.photo=(P,num,o)=>{const f=h('figure.ph'),w=h('div.ph-w',h('img',{src:o.src(P.src),alt:P.alt,width:P.w,height:P.h,loading:'lazy',decoding:'async'}));f.append(w);const sv=K.svg('0 0 100 100','');sv.setAttribute('preserveAspectRatio','none');w.append(sv);
 for(const[id,x,y,lx,ly]of P.m){if(lx!==undefined){const l=document.createElementNS('http://www.w3.org/2000/svg','path');l.setAttribute('d','M'+x+' '+y+'L'+lx+' '+ly);sv.append(l)}const b=h('button.hot',{type:'button','data-id':id,'aria-label':o.quiz?'Mark on the photo ?':num(id)+'. '+o.name(id),onclick:()=>o.pick(id)},o.quiz?'?':String(num(id)));b.style.left=(lx??x)+'%';b.style.top=(ly??y)+'%';w.append(b)}
 f.append(h('figcaption',{html:P.cap}));f.select=id=>K.$$('.hot',f).forEach(b=>b.classList.toggle('on',b.dataset.id===id));return f};


U.seg=(label,opts,val,on,cls='')=>{const g=h('div.seg'+cls,{role:'radiogroup','aria-label':label});const set=v=>{val=v;K.$$('button',g).forEach((b,i)=>{const s=opts[i][0]===v;b.setAttribute('aria-checked',s);b.tabIndex=s||(!opts.some(o=>o[0]===v)&&!i)?0:-1})};
 for(const[id,t]of opts)g.append(h('button',{type:'button',role:'radio',onclick:()=>{set(id);on(id)}},t));g.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const i=opts.findIndex(o=>o[0]===val),j=(i+d+opts.length)%opts.length;set(opts[j][0]);on(opts[j][0]);g.children[j].focus()});set(val);g.set=set;return g};
U.hold=(b,f)=>{let t=0,i=0;const go=()=>{f();t=setTimeout(go,i++?70:380)},stop=()=>{clearTimeout(t);i=0};b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();b.focus({preventScroll:true});b.setPointerCapture(e.pointerId);go()});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,stop);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}})};

U.stepper=(o)=>{let v=o.v;const out=h('b',{'aria-live':'polite'}),mi=h('button',{type:'button','aria-label':o.n+': less'},'−'),pl=h('button',{type:'button','aria-label':o.n+': more'},'+');
 const show=()=>{out.replaceChildren(o.f?o.f(v):K.fmt(v,o.d??0),o.u?h('i',' '+o.u):'');const i=o.l?o.l.indexOf(v):0;mi.disabled=o.l?i<=0:v<=o.min+1e-9;pl.disabled=o.l?i>=o.l.length-1:v>=o.max-1e-9};
 const mv=d=>{let n;if(o.l){const i=K.clamp(o.l.indexOf(v)+d,0,o.l.length-1);n=o.l[i]}else n=+K.clamp(v+d*o.step,o.min,o.max).toFixed(5);if(n!==v){v=n;show();o.on(v)}};U.hold(mi,()=>mv(-1));U.hold(pl,()=>mv(1));show();const el=h('div.stp',h('span',o.n),h('div',mi,out,pl));el.set=x=>{v=x;show()};return el};
U.range=o=>{const out=h('b'),i=h('input',{type:'range',min:String(o.min),max:String(o.max),step:String(o.step),'aria-label':o.n});i.value=o.v;const f=()=>{out.textContent=(o.f?o.f(+i.value):K.fmt(+i.value,o.d||0))+(o.u?' '+o.u:'')};i.addEventListener('input',()=>{f();o.on(+i.value)});f();const el=h('div.rng',h('span',o.n),out,i);el.set=x=>{i.value=x;f()};return el};

const keys=t=>{const o=[];let i=0;for(const m of t.matchAll(/(^|\s)(--?[A-Za-z][\w-]*(?:[ =][^\s|&;<>-]\S*)?)/g)){const a=m.index+m[1].length;if(m[2].length>30)continue;o.push(t.slice(i,a),h('span.nw',m[2]));i=a+m[2].length}o.push(t.slice(i));return o};
U.term=(lines,cls='')=>{const p=h('pre.term'+cls,{tabindex:'0'});for(const l of lines){const c=l[0]==='$';p.append(h('span'+(c?'.c':l[0]==='!'?'.e':''),c?keys(l):l[0]==='!'?l.slice(1):l),'\n')}return p};
U.code=t=>{const b=h('button.cp',{type:'button',onclick:async()=>{try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected'}setTimeout(()=>b.textContent='Copy',1600)}},'Copy'),p=h('pre.term',keys(t));return h('div.code',p,b)};
U.more=(t,...k)=>h('details.more',h('summary',t),...k);


U.Sdr=class{
 constructor(host,o){this.o=o;this.hist=[];this.r=K.rng(o.seed||7);this.box=U.screen('.sdr','Spectrum and waterfall of the receiver',(c,w,hh)=>this.draw(c,w,hh));this.el=this.box.el;host.append(this.el);this.box.play(K.calm()?2:14)}
 reset(){this.hist=[];this.fill=1;this.box.redraw()}
 draw(c,w,hh){const{dev}=this.o,s=this.o.get(),n=this.o.need(),bits=this.o.bits&&this.o.bits(),x0=38,W=w-x0-8,top=22,H1=Math.round((hh-62)*.5),y2=top+H1+8,H2=hh-y2-24,nb=Math.min(256,Math.max(140,Math.round(W/1.6)));
  const p=G.psd(dev,s,n,nb,{bits}),lo=dev==='lime'?-130:-105,Y=v=>top+H1-(K.clamp(v,lo,0)-lo)/(-lo)*H1,X=i=>x0+(i+.5)/nb*W,r=this.r;let row;
  
  const quiet=n.wide||n.near?null:G.psd(dev,s,{...n,p:-190},nb,{bits});if(!this.hist.length)this.fill=1;
  for(let k=this.fill?H2:1;k>0;k--){this.run=(this.run||0)-1;if(this.run<0){this.on=!this.on;this.run=(this.on?5:3)+(r()*7|0)}const q=quiet&&!this.on?quiet:p;row=new Float32Array(nb);for(let i=0;i<nb;i++)row[i]=q[i]+10*Math.log10((-Math.log(1-r())-Math.log(1-r())-Math.log(1-r()))/3);this.hist.unshift(row)}this.fill=0;if(this.hist.length>H2)this.hist.length=H2;
  c.fillStyle='#000';c.fillRect(0,0,w,hh);for(let v=0;v>=lo;v-=20){const y=Math.round(Y(v))+.5;K.line(c,x0,y,x0+W,y,K.C.grid);K.text(c,K.fmt(v,0),x0-5,y+4,{align:'right',size:12.5})}
  const f0=s.fc-s.fs/2,fx=f=>x0+(f-f0)/s.fs*W;
  
  const a=K.clamp(fx(n.f-n.bw/2),x0,x0+W),b=K.clamp(fx(n.f+n.bw/2),x0,x0+W),inn=n.f>f0&&n.f<f0+s.fs;if(inn){c.fillStyle='rgba(70,224,140,.16)';c.fillRect(Math.min(a,(a+b)/2-3),top,Math.max(6,b-a),H1)}
  const h2=s.bw/2/s.fs*W,cx=x0+W/2;if(s.bw<s.fs){c.strokeStyle='#5d6b77';c.setLineDash([4,4]);c.lineWidth=1;for(const q of[cx-h2,cx+h2]){c.beginPath();c.moveTo(q,top);c.lineTo(q,top+H1);c.stroke()}c.setLineDash([])}
  c.beginPath();for(let i=0;i<nb;i++)i?c.lineTo(X(i),Y(row[i])):c.moveTo(X(i),Y(row[i]));c.strokeStyle=K.C.ch1;c.lineWidth=1.4;c.stroke();c.lineTo(X(nb-1),top+H1);c.lineTo(X(0),top+H1);c.closePath();c.fillStyle='rgba(255,214,10,.10)';c.fill();
  const im=c.createImageData(nb,this.hist.length);let k=0;const base=G.psd(dev,{...s},{...n,p:-190,near:null},8,{bits})[1]-10*Math.log10(nb/8),z0=base-4,z1=Math.max(base+34,Math.min(0,base+60));for(const q of this.hist)for(let i=0;i<nb;i++){const t=K.clamp((q[i]-z0)/(z1-z0),0,1)*255|0;im.data[k++]=K.lut[t*3];im.data[k++]=K.lut[t*3+1];im.data[k++]=K.lut[t*3+2];im.data[k++]=255}
  const t=this.tmp||(this.tmp=document.createElement('canvas'));t.width=nb;t.height=Math.max(1,this.hist.length);t.getContext('2d').putImageData(im,0,0);c.imageSmoothingEnabled=false;c.drawImage(t,x0,y2,W,this.hist.length);c.strokeStyle=K.C.grid2;c.lineWidth=1;c.strokeRect(x0+.5,top+.5,W,H1);c.strokeRect(x0+.5,y2+.5,W,H2);
  for(const u of[0,.5,1]){const f=f0+u*s.fs;K.text(c,K.fmt(f,s.fs<=5?2:1),x0+u*W,hh-7,{align:u?u===1?'right':'center':'left',size:14})}K.text(c,'MHz',x0-5,hh-7,{align:'right',size:12.5,color:K.C.dim});
  K.text(c,'dB relative to full scale',x0,15,{size:12.5,color:K.C.dim});const l=G.levels(dev,s,n,bits);if(l.margin<0)K.tag(c,'OVERLOAD',w-10,4,K.C.bad,{align:'right',size:14});else if(inn)K.text(c,'▼',K.clamp((a+b)/2,x0+6,x0+W-6),top+9,{align:'center',size:12,color:K.C.ch4})}
};


U.Fall=class{
 constructor(host,o){this.o=o;this.m=o.m||{A:{f:o.f0+(o.f1-o.f0)*.28,t:o.T*.3},B:{f:o.f0+(o.f1-o.f0)*.62,t:o.T*.62}};this.cur='A';this.box=U.screen('.fall','Waterfall: frequency runs horizontally, time from top to bottom',(c,w,hh)=>this.draw(c,w,hh));this.el=this.box.el;
  this.sel=U.seg('Active marker',[['A','A'],['B','B']],'A',v=>{this.cur=v;this.fresh=1;this.box.redraw()});const nud=(i,l,df,dt)=>{const b=h('button',{type:'button','aria-label':l},U.icon(i));U.hold(b,()=>{const m=this.m[this.cur];m.f=K.clamp(m.f+df*this.px,o.f0,o.f1);m.t=K.clamp(m.t+dt*this.py,0,o.T);this.upd()});return b};
  this.out=h('div.mk',{'aria-live':'polite'});host.append(this.el,h('div.mkb',h('span.lb','Marker'),this.sel,h('div.nud',nud('left','Marker left',-1,0),nud('right','Marker right',1,0),nud('up','Marker up',0,-1),nud('down','Marker down',0,1))),this.out);
  this.px=(o.f1-o.f0)/300;this.py=o.T/300;
  K.pointer(this.box.canvas,{down:(x,y)=>{if(!this.g)return;const g=this.g,m=this.m[this.cur],near=k=>Math.hypot(this.X(this.m[k].f)-x,this.Y(this.m[k].t)-y);const k=!this.fresh&&['A','B'].find(q=>q!==this.cur&&near(q)<18&&near(this.cur)>26);this.fresh=0;if(k){this.cur=k;this.sel.set(k)}return x>g.x-10&&x<g.x+g.w+10},move:(x,y)=>{const g=this.g,m=this.m[this.cur];m.f=K.clamp(o.f0+(x-g.x)/g.w*(o.f1-o.f0),o.f0,o.f1);m.t=K.clamp((y-g.y)/g.h*o.T,0,o.T);this.upd()}});this.upd()}
 X(f){const g=this.g,o=this.o;return g.x+(f-o.f0)/(o.f1-o.f0)*g.w}Y(t){return this.g.y+t/this.o.T*this.g.h}
 upd(){const o=this.o,{A,B}=this.m,ft=o.ft||(t=>K.fmt(t,2)+' s'),c=(n,...v)=>h('div',h('span',n),v.map(x=>h('b',x))),lv=k=>{const x=this.level(k);return Number.isFinite(x)?', '+K.fmt(x,0)+' dB':''};this.out.replaceChildren(c('Marker A',K.fmt(A.f,3)+' MHz',ft(A.t)+(o.lvl?lv('A'):'')),c('Marker B',K.fmt(B.f,3)+' MHz',ft(B.t)+(o.lvl?lv('B'):'')),c('Difference',K.fmt(Math.abs(A.f-B.f)*1000,0)+' kHz',(o.fd||(t=>K.fmt(t,2)+' s'))(Math.abs(A.t-B.t))));this.box&&this.box.redraw();o.on&&o.on(this.m)}
 
 level(k){if(!this.data)return NaN;const o=this.o,m=this.m[k],{n,rows,d}=this.data,i=Math.round((m.f-o.f0)/(o.f1-o.f0)*n-.5),j=Math.round(m.t/o.T*rows-.5);let v=-99;for(let a=-4;a<=4;a++)for(let b=-8;b<=8;b++){const x=i+a,y=j+b;if(x>=0&&x<n&&y>=0&&y<rows)v=Math.max(v,d[y][x])}return v}
 remake(){this.data=null;this.img=null;this.box.redraw();requestAnimationFrame(()=>this.upd())}
 draw(c,w,hh){const o=this.o,g=this.g={x:44,y:10,w:w-54,h:hh-38};this.px=(o.f1-o.f0)/g.w;this.py=o.T/g.h;const n=Math.min(420,Math.round(g.w)),rows=Math.min(420,Math.round(g.h));
  if(!this.data||this.data.n!==n||this.data.rows!==rows){const r=K.rng(o.seed||5),d=[];for(let j=0;j<rows;j++)d.push(o.row(n,j/rows*o.T,o.T/rows,r));this.data={n,rows,d};const im=c.createImageData(n,rows);let k=0;const z0=o.z0??-3,z1=o.z1??30;for(const q of d)for(let i=0;i<n;i++){if(!q){const s=((i+k/4/n)|0)%6<3?26:38;im.data[k++]=s;im.data[k++]=s+4;im.data[k++]=s+8;im.data[k++]=255;continue}const t=K.clamp((q[i]-z0)/(z1-z0),0,1)*255|0;im.data[k++]=K.lut[t*3];im.data[k++]=K.lut[t*3+1];im.data[k++]=K.lut[t*3+2];im.data[k++]=255}const t=document.createElement('canvas');t.width=n;t.height=rows;t.getContext('2d').putImageData(im,0,0);this.img=t;requestAnimationFrame(()=>this.upd())}
  c.fillStyle='#000';c.fillRect(0,0,w,hh);c.imageSmoothingEnabled=false;c.drawImage(this.img,g.x,g.y,g.w,g.h);c.strokeStyle=K.C.grid2;c.strokeRect(g.x+.5,g.y+.5,g.w,g.h);
  for(const t of o.tt){const y=this.Y(t);K.line(c,g.x-4,y,g.x,y,K.C.dim);K.text(c,(o.tf||String)(t),g.x-7,y+5,{align:'right',size:13.5})}for(const f of o.ff){const x=this.X(f);K.line(c,x,g.y+g.h,x,g.y+g.h+4,K.C.dim);c.font=K.font(14);const s=K.fmt(f,o.fdg??1),m=c.measureText(s).width/2;K.text(c,s,K.clamp(x,g.x+m-2,g.x+g.w-m),hh-8,{align:'center',size:14})}K.text(c,'MHz',g.x-7,hh-8,{align:'right',size:12.5,color:K.C.dim});
  if(o.nomark)return;for(const k of['B','A'].sort(a=>a===this.cur?1:-1)){const m=this.m[k],x=this.X(m.f),y=this.Y(m.t),col=k==='A'?'#fff':K.C.ch3,on=k===this.cur;c.globalAlpha=on?1:.75;K.line(c,x,g.y,x,g.y+g.h,col,1,[5,4]);K.line(c,g.x,y,g.x+g.w,y,col,1,[5,4]);c.globalAlpha=1;K.dot(c,x,y,on?6:4,'rgba(0,0,0,.4)',col);K.tag(c,k==='A'?'A':'B',x+(x>w-40?-26:8),y>g.y+26?y-25:y+6,col,{size:15})}}
};

U.lens=(S)=>{const cap=h('p.note');const b=U.screen('.lens','Magnifier: the signal under the marker over 20 milliseconds',(c,w,hh)=>{c.fillStyle='#000';c.fillRect(0,0,w,hh);const g=b.g,x0=44,W=w-54,H=hh-26,r=K.rng(3),fs=.3;const im=c.createImageData(150,110);let k=0;for(let j=0;j<110;j++){const q=[];if(g)for(let z=0;z<14;z++)q.push(...G.lens(g,(j+z/14)/110*20));for(let i=0;i<150;i++){const f=b.f-fs/2+(i+.5)/150*fs;let p=.05+.13*r(),hit=0;for(const s of q)if(s.on){const u=Math.abs(f-s.f)/(fs/150);if(u<2.6)hit+=1-u*.3}if(hit)p=Math.max(p,Math.min(.95,g.m==='lora'?.42+hit*.16:hit*.11));if(b.cw&&Math.abs(f-b.cw)<.002)p=.75;const t=K.clamp(p,0,1)*255|0;im.data[k++]=K.lut[t*3];im.data[k++]=K.lut[t*3+1];im.data[k++]=K.lut[t*3+2];im.data[k++]=255}}const t=document.createElement('canvas');t.width=150;t.height=110;t.getContext('2d').putImageData(im,0,0);c.imageSmoothingEnabled=false;c.drawImage(t,x0,6,W,H-6);c.strokeStyle=K.C.grid2;c.strokeRect(x0+.5,6.5,W,H-6);K.text(c,'0',x0-6,16,{align:'right',size:13});K.text(c,'20 ms',x0-6,H,{align:'right',size:13});K.text(c,'±150 kHz from marker A',x0+W,hh-6,{align:'right',size:13,color:K.C.dim})});
 const el=h('div.lens-w',b.el,cap);el.look=(m,fc)=>{b.f=m.f;b.g=null;b.cw=null;let t='Nothing under the marker: only noise.';for(const g of S.sig){if(g.k==='burst'&&Math.abs(g.f-m.f)<g.bw/2+.03&&g.on.some(([a,z])=>m.t>=a-.03&&m.t<=z+.03)){b.g=g;t={lora:'The frequency runs upward through the whole band again and again. This is what LoRa looks like.',ook:'A signal at one frequency that comes and goes. This is on-off keying (OOK).',fsk:'Two frequencies in turn. This is frequency-shift keying (FSK).'}[g.m];break}if((g.k==='dc'&&Math.abs(fc-m.f)<.03)||(g.k==='cw'&&Math.abs(g.f-m.f)<.03)){b.cw=g.k==='dc'?fc:g.f;t='An even line without breaks. There are no data in it. A shift of the center will show where it comes from.'}}cap.textContent=nb(t);b.redraw()};return el};


U.Wave=class{
 constructor(host,o){this.o=o;this.z=o.z||1;this.p=0;this.box=U.screen('.wave',o.aria,(c,w,hh)=>this.draw(c,w,hh));this.el=this.box.el;const zb=U.seg('Zoom',[[1,'The whole frame'],[4,'×4'],[8,'×8']],this.z,v=>{this.z=v;this.p=K.clamp(this.p,0,1-1/v);this.sl.hidden=v===1;this.box.redraw()},'.sm');this.sl=h('input',{type:'range',min:'0',max:'1000',value:'0','aria-label':'Scroll the frame'});this.sl.hidden=this.z===1;this.sl.addEventListener('input',()=>{this.p=this.sl.value/1000*(1-1/this.z);this.box.redraw()});host.append(this.el,h('div.zoom',zb,this.sl));
  let d=null;const cv=this.box.canvas;cv.addEventListener('pointerdown',e=>{if(this.z>1){d={x:e.clientX,p:this.p};cv.setPointerCapture(e.pointerId)}});cv.addEventListener('pointermove',e=>{if(!d)return;this.p=K.clamp(d.p-(e.clientX-d.x)/cv.clientWidth/this.z,0,1-1/this.z);this.sl.value=this.p/(1-1/this.z)*1000;this.box.redraw()});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{d=null})}
 draw(c,w,hh){const o=this.o,D=o.data(),N=D.length,x0=44,W=w-52,top=24,H=hh-top-28,[lo,hi]=o.y,a=this.p*N,b=a+N/this.z,X=i=>x0+(i-a)/(b-a)*W,Y=v=>top+H-(K.clamp(v,lo,hi)-lo)/(hi-lo)*H;c.fillStyle='#000';c.fillRect(0,0,w,hh);for(const v of o.yt){const y=Y(v);K.line(c,x0,y,x0+W,y,K.C.grid);K.text(c,K.fmt(v,0),x0-6,y+5,{align:'right',size:13.5})}K.text(c,o.yl,x0,15,{size:13,color:K.C.dim});
  c.save();c.beginPath();c.rect(x0,top-2,W,H+4);c.clip();const R=o.read?o.read():{};for(const g of R.grid||[]){const x=X(g);if(x>=x0&&x<=x0+W)K.line(c,x,top,x,top+H,'#33424e')}
  c.beginPath();const st=Math.max(1,Math.floor((b-a)/W/1.5));for(let i=Math.max(0,Math.floor(a));i<=Math.min(N-1,Math.ceil(b));i+=st){const x=X(i),y=Y(D[i]);i>a?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=K.C.ch1;c.lineWidth=1.5;c.stroke();
  const ly=Y(o.line());K.line(c,x0,ly,x0+W,ly,K.C.ch3,2,[7,4]);const wide=(b-a)/W;for(const m of R.marks||[]){const x=X(m.i);if(x<x0+4||x>x0+W-4)continue;if(m.w){c.fillStyle=m.b?'rgba(69,210,255,.34)':'rgba(255,255,255,.2)';c.fillRect(X(m.w[0]),top+H-7,X(m.w[1])-X(m.w[0]),7)}else K.dot(c,x,Y(m.y),2.6,'#fff');if((R.px||0)/wide>11)K.text(c,String(m.b),x,top+11,{align:'center',size:16,w:700,color:m.b?K.C.ch2:'#fff'})}c.restore();
  c.strokeStyle=K.C.grid2;c.strokeRect(x0+.5,top+.5,W,H);for(const u of[0,.5,1])K.text(c,K.fmt((a+u*(b-a))*o.dt*1000,this.z>1||N*o.dt<.02?1:0),x0+u*W,hh-9,{align:u?u===1?'right':'center':'left',size:14});K.text(c,'ms',x0-6,hh-9,{align:'right',size:13,color:K.C.dim})}
};
root.U=U;
})(window);
