/* Об’ємні моделі приладів. Ортогональна проєкція на звичайному полотні, без бібліотек і без WebGL.
   Кожна деталь – опукле тіло з прямокутними межами; порядок малювання рахуємо за межами, тож деталі не перетинаються. */
(function(root){
'use strict';
const M={};
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const lit=(c,k)=>{const f=x=>Math.max(0,Math.min(255,Math.round(k<=1?x*k:x+(255-x)*(k-1))));return 'rgb('+f(c[0])+','+f(c[1])+','+f(c[2])+')'};
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const LIGHT=unit([-.45,1,.62]);

/* ---------- побудова тіл ---------- */
const face=(p,n,c,o)=>Object.assign({p,n,c:rgb(c)},o||{});
/* система координат для написів на гранях прямокутника: початок, вправо, вниз */
const frames=(x0,x1,y0,y1,z0,z1)=>({top:[[x0,y1,z0],[1,0,0],[0,0,1]],front:[[x0,y1,z1],[1,0,0],[0,-1,0]],back:[[x1,y1,z0],[-1,0,0],[0,-1,0]],left:[[x0,y1,z0],[0,0,1],[0,-1,0]],right:[[x1,y1,z1],[0,0,-1],[0,-1,0]],bottom:[[x0,y0,z1],[1,0,0],[0,0,-1]]});
M.box=(b,c,o={})=>{const[x0,x1,y0,y1,z0,z1]=b,F=frames(...b),d=o.d||{},cc=o.cc||{};
 const f=(k,p,n)=>face(p,n,cc[k]||c,{fr:F[k],d:d[k]});
 return{part:o.part,bb:b,e:o.e,faces:[
  f('top',[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0]),f('bottom',[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]],[0,-1,0]),
  f('front',[[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1]],[0,0,1]),f('back',[[x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0]],[0,0,-1]),
  f('left',[[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0]],[-1,0,0]),f('right',[[x1,y1,z1],[x1,y1,z0],[x1,y0,z0],[x1,y0,z1]],[1,0,0])]}};
/* корпус із заокругленими вертикальними ребрами й фаскою зверху */
M.rbox=(b,r,c,o={})=>{const[x0,x1,y0,y1,z0,z1]=b,F=frames(...b),d=o.d||{},q=o.q||5,ch=o.ch||0,P=(s,y)=>{const out=[];for(const[cx,cz,a0]of[[x1-r,z1-r,0],[x0+r,z1-r,90],[x0+r,z0+r,180],[x1-r,z0+r,270]])for(let i=0;i<=q;i++){const a=(a0+90*i/q)*Math.PI/180;out.push([cx+(r-s)*Math.cos(a),y,cz+(r-s)*Math.sin(a)])}return out};
 const lo=P(0,y0),hi=P(0,y1-ch),tp=P(ch,y1),n=lo.length,faces=[];
 for(let i=0;i<n;i++){const j=(i+1)%n,a=hi[i],bb=hi[j],ex=bb[0]-a[0],ez=bb[2]-a[2],nn=unit([ez,0,-ex]),big=Math.hypot(ex,ez)>2*r;let k=null;if(big)k=nn[2]>.9?'front':nn[2]<-.9?'back':nn[0]>.9?'right':'left';
  faces.push(face([a,bb,lo[j],lo[i]],nn,c,{ne:!big,fr:k&&F[k],d:k&&d[k]}));if(ch)faces.push(face([tp[i],tp[j],bb,a],unit([nn[0],1,nn[2]]),c,{ne:true}))}
 faces.push(face(tp,[0,1,0],o.top||c,{fr:F.top,d:d.top}),face(lo.slice().reverse(),[0,-1,0],c,{fr:F.bottom,d:d.bottom}));
 return{part:o.part,bb:b,faces}};
/* циліндр уздовж осі: 'x+','x-','y+','z+','z-'; s – центр початку; r2 – радіус кінця */
M.cyl=(ax,s,r,len,c,o={})=>{const n=o.n||16,i=' xyz'.indexOf(ax[0])-1,sg=ax[1]==='-'?-1:1,j=(i+1)%3,k=(i+2)%3,r2=o.r2??r,A=[],B=[],N=[],off=o.a||0;
 for(let t=0;t<n;t++){const a=off+2*Math.PI*t/n,p=[...s],q=[...s];p[j]+=r*Math.cos(a);p[k]+=r*Math.sin(a);q[j]+=r2*Math.cos(a);q[k]+=r2*Math.sin(a);q[i]+=sg*len;A.push(p);B.push(q);const m=[0,0,0],am=a+Math.PI/n;m[j]=Math.cos(am);m[k]=Math.sin(am);N.push(m)}
 const faces=[];for(let t=0;t<n;t++){const u=(t+1)%n;faces.push(face([A[t],A[u],B[u],B[t]],N[t],c,{ne:n>8}))}
 const nx=[0,0,0];nx[i]=sg;const fr=(()=>{const e=[...s];e[i]+=sg*len;return i===0?[e,[0,0,-sg],[0,-1,0]]:i===2?[e,[sg,0,0],[0,-1,0]]:[e,[1,0,0],[0,0,1]]})();
 faces.push(face(B,nx,o.cap||c,{fr,d:o.d}),face(A.slice().reverse(),nx.map(x=>-x),c));
 const R=Math.max(r,r2),bb=[0,0,0,0,0,0],lo=[...s],hi=[...s];lo[j]-=R;hi[j]+=R;lo[k]-=R;hi[k]+=R;if(sg>0)hi[i]+=len;else lo[i]-=len;for(let t=0;t<3;t++){bb[2*t]=lo[t];bb[2*t+1]=hi[t]}
 return{part:o.part,bb,faces}};
/* гнучкий кабель: ламана в просторі, заокруглена під час малювання */
M.wire=(pts,w,c,o={})=>{const bb=[0,1,2].flatMap(i=>[Math.min(...pts.map(p=>p[i]))-w/2,Math.max(...pts.map(p=>p[i]))+w/2]);return{part:o.part,bb:o.bb||bb,wire:pts,w,c:rgb(c),faces:[]}};

/* ---------- порядок малювання ---------- */
const order=(S,d)=>{const n=S.length,after=S.map(()=>[]),deg=new Int32Array(n),E=1e-3;
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const A=S[a].bb,B=S[b].bb;let aF=true,bF=true,sep=false;
  for(let i=0;i<3;i++){if(A[2*i+1]<=B[2*i]+E){sep=true;if(d[i]>0)aF=false;else if(d[i]<0)bF=false}else if(B[2*i+1]<=A[2*i]+E){sep=true;if(d[i]>0)bF=false;else if(d[i]<0)aF=false}}
  if(!sep)continue;if(aF&&!bF){after[b].push(a);deg[a]++}else if(bF&&!aF){after[a].push(b);deg[b]++}}
 const out=[],done=new Uint8Array(n),key=S.map(s=>[0,1,2].reduce((t,i)=>t+d[i]*(s.bb[2*i]+s.bb[2*i+1]),0));
 for(let k=0;k<n;k++){let best=-1;for(let i=0;i<n;i++)if(!done[i]&&deg[i]<=0&&(best<0||key[i]<key[best]))best=i;if(best<0)for(let i=0;i<n;i++)if(!done[i]&&(best<0||key[i]<key[best]))best=i;done[best]=1;out.push(best);for(const j of after[best])deg[j]--}
 return out};

/* ---------- кадр ---------- */
M.view=(yaw,pitch)=>{const a=yaw*Math.PI/180,b=pitch*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 return{x:[ca,0,sa],y:[-sb*sa,-cb,sb*ca].map((v,i)=>i===1?-cb:v),d:[-sa*cb,sb,ca*cb]}};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
M.render=(ctx,model,o)=>{const V=M.view(o.yaw,o.pitch),s=o.s,X=p=>o.cx+s*dot(V.x,p),Y=p=>o.cy+s*dot(V.y,p),S=model.solids;
 const ok='o'+V.d.map(x=>x>1e-6?1:x<-1e-6?0:2).join('');model.cache=model.cache||{};const ord=model.cache[ok]||(model.cache[ok]=order(S,V.d));
 const dpr=o.d||1,hit=o.hit?[]:null;ctx.lineJoin='round';
 if(o.shadow!==false){const b=model.base;ctx.save();ctx.fillStyle=o.shade||'rgba(16,22,27,.10)';if(V.d[1]>0)for(const g of[0,3,6]){ctx.beginPath();[[b[0]-g,b[2]-g],[b[1]+g,b[2]-g],[b[1]+g,b[3]+g],[b[0]-g,b[3]+g]].forEach(([x,z],i)=>{const p=[x,b[4]||0,z];i?ctx.lineTo(X(p),Y(p)):ctx.moveTo(X(p),Y(p))});ctx.fill()}ctx.restore()}
 for(const i of ord){const t=S[i],on=o.sel&&t.part===o.sel;
  if(t.wire){ctx.save();ctx.lineCap='round';const P=t.wire.map(p=>[X(p),Y(p)]);const path=()=>{ctx.beginPath();ctx.moveTo(...P[0]);for(let k=1;k<P.length-1;k++){const m=[(P[k][0]+P[k+1][0])/2,(P[k][1]+P[k+1][1])/2];ctx.quadraticCurveTo(...P[k],...(k===P.length-2?P[k+1]:m))}if(P.length===2)ctx.lineTo(...P[1])};path();ctx.strokeStyle=lit(t.c,.55);ctx.lineWidth=t.w*s;ctx.stroke();path();ctx.strokeStyle=lit(t.c,1.12);ctx.lineWidth=t.w*s*.45;ctx.stroke();ctx.restore();continue}
  for(const f of t.faces){const v=dot(f.n,V.d);if(v<=.001)continue;const L=.62+.42*Math.max(0,dot(f.n,LIGHT));
   ctx.beginPath();f.p.forEach((p,k)=>k?ctx.lineTo(X(p),Y(p)):ctx.moveTo(X(p),Y(p)));ctx.closePath();
   ctx.fillStyle=on?lit([255,214,10],.55+.5*Math.max(0,dot(f.n,LIGHT))):lit(f.c,L);ctx.fill();
   if(f.ne){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.7}else{ctx.strokeStyle=on?'#7a6300':lit(f.c,L*(f.c[0]+f.c[1]+f.c[2]<190?1.6:.72));ctx.lineWidth=.8}ctx.stroke();
   if(hit&&t.part)hit.push([t.part,f.p.map(p=>[X(p),Y(p)])]);
   if(f.d&&!(on&&t.part&&!f.keep)){const[q,u,w]=f.fr;ctx.save();ctx.beginPath();f.p.forEach((p,k)=>k?ctx.lineTo(X(p),Y(p)):ctx.moveTo(X(p),Y(p)));ctx.clip();ctx.setTransform(dpr*s*dot(V.x,u),dpr*s*dot(V.y,u),dpr*s*dot(V.x,w),dpr*s*dot(V.y,w),dpr*X(q),dpr*Y(q));f.d(ctx,o.st||{},L);ctx.restore()}}
 }
 return{X,Y,V,hit}};
/* масштаб, за якого модель уміщується у вікно за будь-якого повороту */
M.fit=(model,w,h,m=26)=>{const b=model.fit;return Math.min((w-2*m)/(2*Math.hypot(b[0],b[2])),(h-2*m)/(b[1]+2*Math.hypot(b[0],b[2])*.62))};

/* ---------- спільні деталі ---------- */
const T=(c,t,x,y,px,col,o={})=>{c.save();c.translate(x,y);if(o.r)c.rotate(o.r*Math.PI/180);c.scale(px/20,px/20);c.font=(o.w||700)+' 20px Sofia,"Arial Narrow",sans-serif';c.textAlign=o.a||'center';c.textBaseline='middle';c.fillStyle=col;if(o.sx)c.scale(o.sx,1);c.fillText(t,0,0);c.restore()};
const disc=(c,x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill()};
const led=(c,x,y,r,col,on)=>{if(on){const g=c.createRadialGradient(x,y,0,x,y,r*3.4);g.addColorStop(0,col);g.addColorStop(.35,col);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-r*3.4,y-r*3.4,r*6.8,r*6.8);disc(c,x,y,r,'#fff');c.globalAlpha=.55;disc(c,x,y,r,col);c.globalAlpha=1}else disc(c,x,y,r,'#0a0b0c')};
const GOLD='#c79a34',STEEL='#b9bfc5';
const along=(ax,s,d)=>{const i='xyz'.indexOf(ax[0]),p=[...s];p[i]+=(ax[1]==='-'?-1:1)*d;return p};
const smaF=(ax,s,part,col=GOLD)=>{const out=[M.cyl(ax,s,4.7,1,col,{part}),M.cyl(ax,along(ax,s,1),4.5,2,col,{part,n:6})];for(let i=0;i<6;i++)out.push(M.cyl(ax,along(ax,s,3+i*1.25),i%2?2.85:3.15,1.25,col,{part,cap:i===5?'#e9dfc4':col,d:i===5?c=>{disc(c,0,0,2.1,'#f1ead8');disc(c,0,0,.62,'#5b430c')}:null}));return out};
/* антена на шарнірі: ставимо на роз’єм, далі вертикальний стрижень */
const antenna=(ax,s,o={})=>{const c='#1f2224',h=o.h||95,L=o.l||0,a=along(ax,s,L),e=along(ax,a,11),b=e.map(x=>x);const i='xyz'.indexOf(ax[0]),g=ax[1]==='-'?-1:1,bx=[b[0]-4.2,b[0]+4.2,b[1]-4.2,b[1]+4.2,b[2]-4.2,b[2]+4.2];bx[2*i]=Math.min(b[i],b[i]+g*8.4);bx[2*i+1]=Math.max(b[i],b[i]+g*8.4);const m=[(bx[0]+bx[1])/2,bx[3],(bx[4]+bx[5])/2];
 return[M.cyl(ax,a,4.4,11,o.nut||c,{part:o.part,n:14}),M.box(bx,c,{part:o.part}),M.cyl('y+',m,4.2,h*.55,c,{part:o.part,r2:3.6}),M.cyl('y+',[m[0],m[1]+h*.55,m[2]],3.4,h*.45,c,{part:o.part,r2:2.9})]};
M.smaF=smaF;M.antenna=antenna;

/* ================= HackRF One ================= */
M.models={};
/* корпус 78 × 120 мм лежить екраном догори: верхній торець – далі від глядача, нижній – ближче */
M.models.hackrf=(at={})=>{const h4=at.v==='h4',S=[],Y=26,body=h4?'#d3d9de':'#2b2e31',top=h4?'#e4e9ed':'#25282b',ink=h4?'#3b4249':'#cfd5d9',P={ant:[-24.5,8,-60],cki:[-25.1,8,60],cko:[-7.4,8,60]};
 const face=c=>{c.fillStyle='#08090a';c.fillRect(10.5,10,57,77);if(root.PP){c.save();c.translate(13,13.4);c.scale(52/240,52/240);root.PP.paint(c,at.scr||'menu');c.restore()}T(c,h4?'PortaPack H4M':'PortaPack H2',39,6,4.2,ink,{w:600});for(const[x,z]of[[5,5],[73,5],[5,115],[73,115]]){disc(c,x,z,2.4,'#101214');disc(c,x,z,1,'#4a4f54')}};
 const q=x=>39-x,upper=(c,st)=>{for(const[x,k,col]of[[19.9,'v33','#ff9d2e'],[7.2,'v18','#ff4a3d'],[2.7,'rf','#ffd60a'],[-1.9,'usb','#ff9d2e'],[-6.4,'rx','#46e08c'],[-11,'tx','#ff4a3d']])led(c,q(x),18,1,col,st[k]);[['RESET',26.5],['3V3',19.9],['DFU',13.4],['1V8',7.2],['RF',2.7],['USB',-1.9],['RX',-6.4],['TX',-11],['ANTENNA',-24.5]].forEach(([s,x])=>T(c,s,q(x),s==='ANTENNA'?6:12.4,s==='ANTENNA'?3:2.9,ink,{r:s==='ANTENNA'?0:-90,w:600,a:'center'}))};
 const lower=c=>{for(const[s,x]of[['CLKIN',-25.1],['CLKOUT',-7.4],['USB',13.4]])T(c,s,x+39,8,3,ink,{w:600})};
 S.push(M.rbox([-39,39,0,Y,-60,60],6,body,{ch:1.4,top,d:{top:face,back:upper,front:lower}}));
 S.push(M.cyl('z-',[26.5,8,-60],2.1,1.5,'#1d8fd6',{part:'rst'}),M.cyl('z-',[13.4,8,-60],2.1,1.5,'#1d8fd6',{part:'dfu'}),...smaF('z-',P.ant,'ant'),...smaF('z+',P.cki,'clk'),...smaF('z+',P.cko,'clk'));
 S.push(M.box([20.4,31.6,14.6,15.8,at.sd===0?-60.3:-62.4,-60],at.sd===0?'#050607':'#3a6ea8',{part:'sd'}));
 S.push(M.box(h4?[8.8,18,6.2,9.6,60,60.5]:[9,17.8,5.6,9.4,60,60.5],'#9aa1a7',{part:'usb',cc:{front:'#0c0d0e'},d:{front:c=>{c.fillStyle='#cfd4d8';c.fillRect(1.3,1.5,6.2,.9)}}}),M.cyl('z+',[28,14,60],3.1,.7,'#15171a',{part:'jk',cap:'#2a2d30',d:c=>disc(c,0,0,1.8,'#050607')}));
 if(h4){S.push(M.cyl('y+',[0,Y,43],14.6,1.5,'#14161a',{part:'whl',n:36,cap:'#191c20',d:c=>{c.fillStyle='#9fb0bd';for(const[a,b]of[[0,-11],[11,0],[0,11],[-11,0]]){c.save();c.translate(a,b);c.rotate(Math.atan2(b,a)+Math.PI/2);c.beginPath();c.moveTo(0,-1.5);c.lineTo(1.5,1);c.lineTo(-1.5,1);c.fill();c.restore()}for(let i=0;i<16;i++)disc(c,7.4*Math.cos(i*Math.PI/8),7.4*Math.sin(i*Math.PI/8),.35,'#8d9aa5')}}),M.cyl('y+',[0,Y+1.5,43],4.6,.6,'#22262b',{part:'btn',n:24}),M.box([39,40.8,12.6,18.6,-9,3],'#1b1e21',{part:'pwr',d:{right:c=>{c.fillStyle='#6d7780';for(let i=0;i<4;i++)c.fillRect(2.4+i*2,1.4,.8,3.2)}}}),M.box([-40.4,-39,12.6,18.6,-8,2],'#1b1e21'))}
 else{S.push(M.cyl('y+',[-18,Y,42],12.4,1.2,'#101214',{part:'whl',n:30}),M.cyl('y+',[-18,Y+1.2,42],11.2,11.6,'#1a1c1f',{part:'whl',n:30,cap:'#2266cc'}),M.cyl('y+',[-18,Y+12.8,42],9.6,.7,'#1f2225',{part:'pwr',n:30,cap:'#25292d'}));for(const[a,b]of[[0,-8.4],[-8.4,0],[0,0],[8.4,0],[0,8.4]])S.push(M.cyl('y+',[18+a,Y,42+b],3.3,4.2,'#cbc8c2',{part:'btn',n:16}))}
 if(at.ant)S.push(...antenna(at.ant==='ant'?'z-':'z+',P[at.ant],{l:10.6,h:80,nut:at.rp?'#8a6a1f':'#1f2224'}));
 if(at.cable)S.push(M.box([7.6,19.2,3.4,11.6,60.5,74],'#191b1d'),M.wire([[13.4,7.5,74],[13.4,7.2,90],[17,3,102],[32,2,116]],at.cable==='thin'?2.2:3.6,'#23262a'));
 const w=at.ant||at.cable;return{solids:S,base:[-39,39,-60,60],fit:[w?52:44,w?96:30,w?88:70],mid:[0,at.ant?26:10,at.cable?8:0],yaw:-24,pitch:54,
  parts:{scr:{a:[0,Y,-14],n:[0,1,0],v:[-14,66]},whl:h4?{a:[-9,Y+1.5,50],n:[-.3,1,.3],v:[-16,58]}:{a:[-28,Y+7,46],n:[-1,.5,.5],v:[8,46]},btn:h4?{a:[0,Y+2.1,43],n:[0,1,0],v:[-10,62]}:{a:[18,Y+4.2,42],n:[0,1,.1],v:[-20,58]},pwr:h4?{a:[40.8,15.6,-3],n:[1,.25,0],v:[-58,34]}:{a:[-18,Y+13.5,42],n:[0,1,0],v:[-12,62]},ant:{a:[-24.5,9,-71],n:[0,.45,-1],v:[168,32]},sd:{a:[26,15.4,-62.4],n:[0,0,-1],v:[172,22]},rst:{a:[26.5,8,-61.6],n:[0,0,-1],v:[166,20]},dfu:{a:[13.4,8,-61.6],n:[0,0,-1],v:[170,20]},led:{a:[5,8,-60],n:[0,0,-1],v:[176,20]},tx:{a:[-8.7,8,-60],n:[0,0,-1],v:[184,20]},usb:{a:[13.4,7.5,60.6],n:[0,0,1],v:[-10,20]},jk:{a:[28,14,60.7],n:[0,0,1],v:[-14,22]},clk:{a:[-16,8,71],n:[0,.2,1],v:[16,24]}}}};

/* ================= LimeSDR-USB (розташування за складальним кресленням версії 1.4) ================= */
const LI={J4:['RX1_H',66.8,4.2],J3:['RX1_L',73.2,4.2],J5:['RX1_W',79.6,4.2],J9:['RX2_H',86.3,4.2],J8:['RX2_L',91.9,9.2],J10:['RX2_W',95.2,19.7],J1:['TX1_1',95,42],J2:['TX1_2',91,55.8],J6:['TX2_1',78.9,54.4],J7:['TX2_2',66.1,55]};
M.lime=LI;
M.models.lime=(at={})=>{const X=x=>x-50,Z=z=>z-30,y=5.6,S=[],PX={'RX1_L':'l1','RX1_H':'h1','RX1_W':'w1'};
 const top=c=>{c.strokeStyle='#a5914a';c.lineWidth=1.6;c.strokeRect(.8,.8,98.4,58.4);c.beginPath();c.moveTo(62.6,1);c.lineTo(62.6,22);c.moveTo(62.6,40);c.lineTo(62.6,59);c.stroke();for(const[x,z]of[[3.6,3.6],[96.4,3.6],[3.6,56.4],[96.4,56.4]]){disc(c,x,z,2.6,'#c7a94f');disc(c,x,z,1.6,'#e9edf0')}
  for(const k in LI){const[t,x,z]=LI[k];const up=z<12,rt=x>94;T(c,t,rt?x-4.6:x,rt?z:up?z+4.6:z-4.6,2.7,'#f2f5f7',{r:180,w:600,a:rt?'left':'center'})}
  T(c,'LimeSDR-USB',59.3,30,4.6,'#f2f5f7',{r:90});T(c,'6–12 V',14,48.6,2.6,'#f2f5f7',{r:180,w:600});T(c,'USB 3.0',10.6,30,2.6,'#f2f5f7',{r:90,w:600});T(c,'REF CLK',13.2,14.6,2.4,'#f2f5f7',{r:180,w:600});
  c.fillStyle='#8d9bab';for(let i=0;i<150;i++){const a=(i*61.8)%100,b=(i*37.7+i*i*.13)%60;if(a>63&&a<98||a<4||b<2||b>58)continue;c.fillRect(a,b,1.1,.6)}
  c.fillStyle='#b9a77a';for(let i=0;i<34;i++){const an=-Math.PI*.05+i*Math.PI*2/34,r=9.6+(i%3)*2;c.fillRect(76+r*Math.cos(an),29.8+r*Math.sin(an)*1.15,1.3,.8)}};
 S.push(M.box([-50,50,4,y,-30,30],'#174a86',{cc:{front:'#8d7c3e',back:'#8d7c3e',left:'#8d7c3e',right:'#8d7c3e',bottom:'#123a69'},d:{top}}));
 for(const[x,z]of[[3.6,3.6],[96.4,3.6],[3.6,56.4],[96.4,56.4]])S.push(M.cyl('y+',[X(x),0,Z(z)],2.2,4,'#d5d9dc',{n:10}));
 const chip=(x0,x1,z0,z1,h,c,part,t)=>S.push(M.box([X(x0),X(x1),y,y+h,Z(z0),Z(z1)],c,{part,d:t?{top:c2=>t.forEach(([s,px,dy])=>T(c2,s,(x1-x0)/2,(z1-z0)/2+dy,px,'#aab2b8',{r:180,w:600}))}:null}));
 chip(69.9,82.3,23.5,36,1.6,'#222527','lms',[['LMS7002M',2.6,0]]);chip(31.9,55.9,17.9,41.9,2.2,'#1d2022','fpga',[['ПЛІС',5,0]]);chip(15.2,26.2,24.4,35.4,1.4,'#222527',null,[['FX3',2.6,0]]);
 chip(20,30,46.4,56,5,'#3b3f42');chip(31.1,42.9,44.4,53.6,5,'#3b3f42');chip(49.5,60.7,43.4,57.4,4.4,'#26292c');chip(17,23.6,2.2,8,7,'#1a1c1e');chip(25.4,32.6,2,7.4,1.4,'#26292c');chip(36,42,3,8,3.4,'#3b3f42');chip(45,53,5,9,1.4,'#26292c');chip(10.6,16.4,37.4,42.6,6.4,'#1a1c1e');
 for(const[x,z]of[[66.2,14.6],[72.4,12.6],[78.9,12],[85.6,12.6],[88.4,18.6],[88.8,27.2],[89,37.4],[86.2,46],[78.4,49.4],[68.6,46.6]])S.push(M.box([X(x),X(x+3.4),y,y+2.6,Z(z),Z(z+3.4)],'#3f444b'));
 for(const k in LI){const[t,x,z]=LI[k],part=t[0]==='T'?'tx':t[2]==='2'?'r2':PX[t];S.push(M.box([X(x-1.5),X(x+1.5),y,y+.7,Z(z-1.5),Z(z+1.5)],'#e4ddc8',{part}),M.cyl('y+',[X(x),y+.7,Z(z)],1.05,1.3,'#d8ab3f',{part,n:12,cap:'#8a6a1f',d:c=>disc(c,0,0,.35,'#f4e3b0')}))}
 for(const[x,z]of[[10.9,11],[15.4,11]])S.push(M.box([X(x-1.5),X(x+1.5),y,y+.7,Z(z-1.5),Z(z+1.5)],'#e4ddc8',{part:'ck'}),M.cyl('y+',[X(x),y+.7,Z(z)],1.05,1.3,'#d8ab3f',{part:'ck',n:12,cap:'#8a6a1f'}));
 S.push(M.box([X(-18),X(6),y,y+4.6,Z(24),Z(36)],'#c3c9ce',{part:'usb',cc:{left:'#2b78c9'},d:{top:c=>{c.fillStyle='#6f777e';c.fillRect(4,2.4,2.6,2.2);c.fillRect(4,7.4,2.6,2.2)},left:c=>{c.fillStyle='#d6dadd';c.fillRect(0,0,12,.5);c.fillRect(0,4.1,12,.5);c.fillRect(1,2.2,10,1.6)}}}));
 S.push(M.box([X(-.6),X(10.5),y,y+10.6,Z(45.3),Z(51.9)],'#17191b',{part:'dc',d:{left:c=>{disc(c,3.3,5,2.7,'#05070a');disc(c,3.3,5,.8,'#d5d9dc')}}}));
 S.push(M.box([X(0),X(4.6),y,y+3,Z(12.8),Z(18.6)],'#e9edf0',{part:null,d:{left:(c,st)=>{led(c,1.6,1.5,.9,'#46e08c',st.p1);led(c,4.2,1.5,.9,'#46e08c',st.p2)}}}));
 if(at.port){const j=Object.values(LI).find(q=>q[0]===at.port),x=X(j[1]),z=Z(j[2]),o=j[2]<30?-1:1;S.push(M.cyl('y+',[x,y+2,z],1.7,1.5,'#c79a34',{n:10}));const ez=o*46;S.push(M.wire([[x,y+3.6,z],[x,y+11,z+o*3],[x,y+10,z+o*9],[x,8,ez-o*3]],1.4,'#30343a',{bb:[x-1,x+1,y+3.5,y+12,Math.min(z,ez),Math.max(z,ez)]}));S.push(...antenna(o<0?'z-':'z+',[x,8,ez],{l:0,h:72,nut:at.rp?'#8a6a1f':'#c79a34'}))}
 if(at.usb){S.push(M.box([X(-34),X(-18),3.4,12.4,Z(21.6),Z(38.4)],at.usb==='2'?'#1d2023':'#2a6fb5'),M.wire([[X(-34),7.6,0],[X(-46),7.4,0],[X(-58),4,-3],[X(-74),2,-12]],4,at.usb==='2'?'#1d2023':'#2a5f98'))}
 if(at.dc)S.push(M.cyl('x-',[X(-.6),y+5.6,Z(48.6)],3,12,'#17191b'),M.wire([[X(-12.6),y+5.6,Z(48.6)],[X(-24),8,Z(49)],[X(-40),2,Z(54)]],2.6,'#17191b'));
 return{solids:S,base:[-50,50,-30,30],fit:[at.port||at.usb?66:62,at.port?92:18,at.port?46:32],mid:[at.usb?-6:-4,at.port?32:6,0],yaw:205,pitch:46,
  parts:{l1:{a:[X(73.2),8,Z(4.2)],n:[0,1,-.5],v:[196,44]},h1:{a:[X(66.8),8,Z(4.2)],n:[0,1,-.5],v:[186,44]},w1:{a:[X(79.6),8,Z(4.2)],n:[0,1,-.5],v:[206,44]},r2:{a:[X(91.9),8,Z(9.2)],n:[.3,1,-.4],v:[222,44]},tx:{a:[X(91),8,Z(55.8)],n:[.3,1,.4],v:[318,44]},usb:{a:[X(-10),10.2,0],n:[-.3,1,0],v:[118,40]},dc:{a:[X(5),16.2,Z(48.6)],n:[0,1,0],v:[62,38]},lms:{a:[X(76),7.2,Z(29.8)],n:[0,1,0],v:[230,58]},fpga:{a:[X(44),7.8,Z(30)],n:[0,1,0],v:[200,60]},ck:{a:[X(13.2),8,Z(11)],n:[0,1,-.4],v:[158,46]}}}};

/* ================= WiFi Pineapple Mark VII (схематична модель) ================= */
M.models.pine=(at={})=>{const n=at.ants===undefined?3:at.ants,S=[];
 const top=(c,st)=>{T(c,'WiFi Pineapple',52,46,11,'#5c6167',{w:600});T(c,'Mark VII',52,57,8,'#5c6167',{w:600});disc(c,70,96,1.3,'#0d0e0f');if(st.led)led(c,70,96,1.3,st.led,1)};
 const front=c=>{c.strokeStyle='#0c0d0e';c.lineWidth=.8;c.beginPath();c.moveTo(24,8.6);c.lineTo(35,8.6);c.arc(35,12,3.4,-Math.PI/2,Math.PI/2);c.lineTo(24,15.4);c.stroke()};
 const left=c=>{c.fillStyle='#0e0f10';for(let i=0;i<13;i++)c.fillRect(34+i*4.6,7,2,10)};
 S.push(M.rbox([-52,52,0,24,-52,52],4,'#2e3134',{ch:.9,top:'#282b2e',d:{top,front,left}}),
  M.cyl('z+',[-17,12,52],2.2,1.1,'#1b1d1f',{part:'bt'}),M.box([-4.8,4.8,10,14,52,52.5],'#aab1b7',{part:'uc',cc:{front:'#0b0c0d'},d:{front:c=>{c.fillStyle='#8d959c';c.fillRect(1.7,1.6,6.2,.8)}}}),M.box([21,35,8,15.4,52,52.5],'#c3c9ce',{part:'ua',cc:{front:'#0b0c0d'},d:{front:c=>{c.fillStyle='#e6e9eb';c.fillRect(1.4,1,11.2,2.6)}}}));
 const A=[['x-',[-52,12,-40]],['z-',[8,12,-52]],['x+',[52,12,36]]];
 A.forEach(([ax,p],i)=>{S.push(M.cyl(ax,p,3.4,4,GOLD,{part:'an'}));if(i<n)S.push(...antenna(ax,along(ax,p,4),{part:'an',h:112}))});
 if(at.cable){S.push(M.box([-6.2,6.2,8.6,15.4,52.5,68],'#191b1d'),M.wire([[0,12,68],[0,11,82],[6,3,96],[24,2,112]],3.8,'#23262a'))}
 return{solids:S,base:[-52,52,-52,52],fit:[78,n?136:26,at.cable?92:74],mid:[0,n?54:12,at.cable?8:0],yaw:32,pitch:26,
  parts:{an:{a:[-66,44,-40],n:[-1,.2,0],v:[28,22]},uc:{a:[0,12,52.5],n:[0,0,1],v:[12,20]},ua:{a:[28,12,52.5],n:[0,0,1],v:[-10,20]},bt:{a:[-17,12,53.1],n:[0,0,1],v:[24,20]},ld:{a:[18,24,44],n:[0,1,.2],v:[14,44]},vn:{a:[-52,12,10],n:[-1,0,0],v:[62,20]}}}};

/* ================= Raspberry Pi 4 Model B ================= */
M.models.pi=(at={})=>{const X=x=>x-42.5,Z=yb=>28-yb,y=1.4,S=[];
 const top=c=>{for(const[x,yb]of[[3.5,3.5],[61.5,3.5],[3.5,52.5],[61.5,52.5]]){disc(c,x,56-yb,3,'#d9b53c');disc(c,x,56-yb,1.4,'#e9edf0')}T(c,'Raspberry Pi 4 Model B',33,11.4,3,'#eef5f0',{w:600});T(c,'HDMI0',26,43.6,2.2,'#eef5f0',{w:600});T(c,'HDMI1',39.5,43.6,2.2,'#eef5f0',{w:600});T(c,'POWER IN',11.4,45.4,2,'#eef5f0',{w:600});T(c,'DISPLAY',8.4,28,2,'#eef5f0',{r:90,w:600});T(c,'CAMERA',50.4,43,2,'#eef5f0',{r:90,w:600});
  c.fillStyle='#8fb39c';for(let i=0;i<120;i++){const a=(i*52.3)%64+6,b=(i*29.7+i*i*.11)%40+9;c.fillRect(a,b,1.2,.7)}c.fillStyle='#c9a86a';for(let i=0;i<26;i++)c.fillRect((i*23.1)%50+10,(i*17.3)%26+14,1.5,.9)};
 const ledF=(c,st)=>{};
 S.push(M.box([-42.5,42.5,0,y,-28,28],'#2a8652',{cc:{front:'#c9b45e',back:'#c9b45e',left:'#c9b45e',right:'#c9b45e',bottom:'#1f6a40'},d:{top:(c,st)=>{top(c);led(c,1.7,46.6,.8,'#ff4a3d',st.pwr);led(c,1.7,49,.8,'#46e08c',st.act)}}}));
 const bx=(x0,x1,b0,b1,h,c,part,o={})=>S.push(M.box([X(x0),X(x1),y,y+h,Z(b1),Z(b0)],c,Object.assign({part},o)));
 bx(21.8,36.8,25,40,2.4,'#c6c9cb','sc',{d:{top:c=>{c.strokeStyle='#9fa5a9';c.lineWidth=.4;c.strokeRect(1.2,1.2,12.6,12.6)}}});bx(39.4,48.6,24,38,1.1,'#1f2224');bx(54,60,23.6,29.6,1,'#1f2224');bx(55,60.4,37,42.4,1,'#1f2224');bx(7.6,18.6,39,48.4,1.7,'#c9cdd0','wf');
 bx(2.6,5.4,17,39,5.4,'#1c1e20',null);bx(45.2,48,.6,22.6,5.4,'#1c1e20',null);bx(58,63,44.4,49.4,2.4,'#1c1e20',null);
 const port=(x0,x1,b0,b1,h,part,inner)=>S.push(M.box([X(x0),X(x1),y,y+h,Z(b1),Z(b0)],'#c3c8cc',{part,d:{right:inner}}));
 const usb=blue=>c=>{for(const q of[1.4,8.6]){c.fillStyle='#0b0c0d';c.fillRect(1,q,11.2,5.8);c.fillStyle=blue?'#1f8be0':'#e4e7e9';c.fillRect(2,q+(q<5?.8:.8),9.2,1.9)}};
 port(69.5,87.2,2.4,15.6,16,'u2',usb(0));port(69.5,87.2,20.4,33.6,16,'u3',usb(1));port(65.9,87.2,37.7,53.8,13.6,'et',c=>{c.fillStyle='#0b0c0d';c.fillRect(2.2,2.6,11.7,8.6);c.fillStyle='#c79a34';for(let i=0;i<8;i++)c.fillRect(3.6+i*1.2,2.6,.6,1.8)});
 const fr=(x0,x1,h,part,c,inner)=>S.push(M.box([X(x0),X(x1),y,y+h,Z(7.4),Z(-1.2)],c,{part,d:{front:inner}}));
 fr(6.7,15.7,3.2,'pw','#c3c8cc',c=>{c.fillStyle='#0b0c0d';c.fillRect(.8,.7,7.4,1.8);c.fillStyle='#8d959c';c.fillRect(2.2,1.35,4.6,.5)});for(const x of[26,39.5])fr(x-3.6,x+3.6,3,'hd','#c3c8cc',c=>{c.fillStyle='#0b0c0d';c.fillRect(.8,.7,5.6,1.5)});
 S.push(M.box([X(50.5),X(57.5),y,y+6,Z(12),Z(0)],'#1c1e20',{part:'au'}),M.cyl('z+',[X(54),y+3,Z(0)],3,2.4,'#1c1e20',{part:'au',cap:'#1c1e20',d:c=>disc(c,0,0,1.8,'#050607')}));
 S.push(M.box([X(7.1),X(57.9),y,y+2.5,Z(55),Z(50)],'#17191b',{part:'gp'}));for(let i=0;i<20;i++)for(const q of[53.8,51.2])S.push(M.box([X(8.05+i*2.54),X(8.7+i*2.54),y+2.5,y+8,Z(q+.32),Z(q-.32)],'#d8ab3f',{part:'gp'}));
 S.push(M.box([X(1.5),X(13),-1.7,0,Z(34),Z(22)],'#b4babf',{part:'sd'}));if(at.sd!==0)S.push(M.box([X(-2.6),X(1.5),-1.2,-.2,Z(33.5),Z(22.5)],'#1d1f22',{part:'sd'}));
 if(at.pw){S.push(M.box([X(5.4),X(17),y-.9,y+4.4,Z(-1.2),Z(-15)],at.pw==='ok'?'#17191b':'#e9edf0'),M.wire([[X(11.2),y+1.7,Z(-15)],[X(11.2),y+1.4,Z(-25)],[X(8),0,Z(-36)],[X(-4),-1,Z(-46)]],at.pw==='ok'?3.4:2.4,at.pw==='ok'?'#17191b':'#d5d9dc'))}
 if(at.et)S.push(M.box([X(87.2),X(101),y+2,y+11,Z(51.4),Z(40)],'#cfe0ea'),M.wire([[X(101),y+6.5,Z(45.7)],[X(112),y+6,Z(45.7)],[X(122),1,Z(42)],[X(136),0,Z(34)]],4.6,'#2f6fd0'));
 if(at.rx)S.push(M.box([X(87.2),X(102),y+1.4,y+7,Z(15),Z(3)],'#1c1e20'),M.wire([[X(102),y+4.2,Z(9)],[X(112),y+4,Z(9)],[X(122),1,Z(4)],[X(134),0,Z(-6)]],3.4,'#23262a'));
 const w=at.pw||at.et||at.rx;return{solids:S,base:[-42.5,42.5,-28,28,-1.7],fit:[w?66:52,18,w?44:32],mid:[w?6:0,4,w?6:0],yaw:-28,pitch:42,
  parts:{pw:{a:[X(11.2),y+3.2,Z(1)],n:[0,.6,1],v:[20,32]},hd:{a:[X(32.8),y+3,Z(1)],n:[0,.6,1],v:[-6,32]},au:{a:[X(54),y+6,Z(4)],n:[0,.8,.7],v:[-8,34]},u2:{a:[X(80),y+16,Z(9)],n:[.4,1,0],v:[-52,30]},u3:{a:[X(80),y+16,Z(27)],n:[.4,1,0],v:[-58,30]},et:{a:[X(78),y+13.6,Z(45.7)],n:[.4,1,0],v:[-64,30]},gp:{a:[X(32),y+8,Z(52.5)],n:[0,1,-.2],v:[-20,48]},sd:{a:[X(-2),-.7,Z(28)],n:[-1,-.3,0],v:[60,-24]},wf:{a:[X(13),y+1.7,Z(43.7)],n:[0,1,0],v:[24,50]},sc:{a:[X(29.3),y+2.4,Z(32.5)],n:[0,1,0],v:[-24,52]}}}};
root.M3=M;
})(typeof window!=='undefined'?window:globalThis);
