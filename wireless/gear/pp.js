/* Навчальний екран приставки PortaPack із прошивкою Mayhem.
   Поля стоять там само, де в приладі: 240 × 320 точок, клітинка літери 8 × 16. Сигнали змодельовані. */
(function(root){
'use strict';
const K=root.K,G=root.G,PP={};
const FG='#ffffff',LT='#a9a9a9',BAR='#404040',BTN='#585858',CY='#37e3e3',GR='#33e033',RD='#ff3a2e',YL='#ffe14d',OR='#ffa033';
/* палітра водоспаду приладу: чорний, синій, зелений, червоний */
const LUT=(()=>{const s=[[0,0,0,0],[86,0,0,255],[171,0,255,0],[255,255,0,0]],o=new Uint8ClampedArray(768);for(let i=0;i<256;i++){let j=1;while(j<3&&i>s[j][0])j++;const a=s[j-1],b=s[j],u=(i-a[0])/(b[0]-a[0]);for(let c=0;c<3;c++)o[i*3+c]=a[c+1]+(b[c+1]-a[c+1])*u}return o})();
const T=(c,s,x,y,fg=FG,bg)=>{if(bg){c.fillStyle=bg;c.fillRect(x,y,s.length*8,16)}c.fillStyle=fg;c.font='13.34px JB,ui-monospace,Consolas,monospace';c.textAlign='left';c.textBaseline='alphabetic';for(let i=0;i<s.length;i++)if(s[i]!==' ')c.fillText(s[i],x+i*8,y+12)};
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
const mid=(c,s,x,y,w,fg,bg)=>T(c,s,Math.round(x+(w-s.length*8)/2),y,fg,bg);
const freq=f=>{const k=Math.round(f*1e4);return String(Math.floor(k/1e4)).padStart(4)+'.'+String(k%1e4).padStart(4,'0')};
PP.freq=freq;
/* прості піктограми 16 × 16 */
const ic=(c,n,x,y,col)=>{c.save();c.translate(x,y);c.strokeStyle=c.fillStyle=col;c.lineWidth=2;c.lineJoin='round';c.lineCap='round';const P=(...a)=>{c.beginPath();a.forEach(([p,q],i)=>i?c.lineTo(p,q):c.moveTo(p,q));c.stroke()},F=(...a)=>{c.beginPath();a.forEach(([p,q],i)=>i?c.lineTo(p,q):c.moveTo(p,q));c.fill()},O=(p,q,r,f)=>{c.beginPath();c.arc(p,q,r,0,7);f?c.fill():c.stroke()};
 ({rx(){P([8,1],[8,9]);P([5,6.5],[8,9.5],[11,6.5]);P([2,11],[2,14],[14,14],[14,11])},tx(){P([8,10],[8,2]);P([5,4.5],[8,1.5],[11,4.5]);P([2,11],[2,14],[14,14],[14,11])},trx(){P([2,5],[13,5]);P([10.5,2.5],[13.5,5],[10.5,7.5]);P([14,11],[3,11]);P([5.5,8.5],[2.5,11],[5.5,13.5])},
  recon(){O(6.5,6.5,4.5);P([10,10],[14,14])},cap(){O(8,8,6,1)},rep(){F([4,2],[13,8],[4,14])},glass(){for(const[a,b]of[[1.5,5],[4.5,9],[7.5,13],[10.5,7],[13.5,3]])P([a+.5,14],[a+.5,14-b])},util(){P([3,13],[9,7]);O(11,5,3);P([4,4],[12,12])},game(){c.strokeRect(1.5,4,13,8);P([5,6.5],[5,9.5]);P([3.5,8],[6.5,8]);O(11,8,1,1)},
  set(){O(8,8,3.2);for(let i=0;i<8;i++){const a=i*Math.PI/4;P([8+4.8*Math.cos(a),8+4.8*Math.sin(a)],[8+6.6*Math.cos(a),8+6.6*Math.sin(a)])}},usb(){c.strokeRect(4.5,6,7,8);P([6,6],[6,2],[10,2],[10,6])},back(){P([14,8],[2.5,8]);P([7,3],[2,8],[7,13])},aud(){F([1,6],[4,6],[8,2],[8,14],[4,10],[1,10]);P([11,5],[12.5,8],[11,11])},ble(){P([5,4.5],[11,11],[8,14],[8,2],[11,5],[5,11.5])},
  poc(){c.strokeRect(2,4,12,8);P([4.5,7],[11.5,7])},son(){O(8,5.5,4,1);P([8,10],[8,14])},sub(){c.strokeRect(5,6,6,8);P([8,6],[8,2])},wea(){P([8,2],[8,9]);O(8,11.5,2.6,1)},bat(){c.lineWidth=1.4;c.strokeRect(4.5,3,7,11);R(c,6.5,1,3,2,col);R(c,6,7,4,5.6,col)},sd(){F([3,2],[10,2],[13,5],[13,14],[3,14])}}[n]||(()=>{}))();c.restore()};

/* ================= прилад без сторінки: стан, поля, малювання ================= */
PP.Core=class{
 constructor(o={}){this.o=o;this.s=Object.assign({f:433.92,stp:11,amp:0,lna:16,vga:16,rate:500,fmt:'C16',trim:0,att:0,gp:0,gmin:423,gmax:443,glna:16,gvga:16,gamp:0,gm:120,n:7,free:14.8},o.s);this.t=0;this.rnd=K.rng(o.seed||5);this.hist=[];this.rec=null;this.wx=(o.wx||[]).map(q=>({...q}));this.li=0;this.st=[];this.fi=0;this.open(o.app||'menu');this.ready=1}
 get app(){return this.st[this.st.length-1]}
 ch(){this.ready&&this.o.on&&this.o.on(this)}
 note(t){this.o.note&&this.o.note(t)}
 /* ---- перехід між екранами ---- */
 open(app){this.stop();this.st=app==='menu'?['menu']:app==='hackon'?['menu','hackon']:['weather','audio'].includes(app)?['menu','receive',app]:['menu',app];this.enter()}
 push(a){this.st.push(a);this.enter()}
 pop(){if(this.app==='hackon'||this.st.length<2)return;this.stop();const was=this.st.pop();this.enter(was)}
 reset(){this.stop();this.st=['menu'];this.enter()}
 enter(was){this.hist=[];this.w=this.build();const d={capture:'rec',glass:'gp',weather:this.wx.length?'list':'freq',keypad:'done',wxd:'done',hack:'yes'}[this.app];let i=this.w.findIndex(q=>q.id===(was?{keypad:'freq',wxd:'list',capture:'m4',glass:'m6',hack:'m10',receive:'m0',weather:'r7'}[was]:d));if(i<0)i=this.w.findIndex(q=>q.id!=='back');this.fi=Math.max(0,i);this.ch()}
 cur(){return this.w[this.fi]}
 to(id){const i=this.w.findIndex(q=>q.id===id);if(i>=0){this.fi=i;this.ch()}return i>=0}
 /* ---- кнопки, коліщатко, дотик ---- */
 key(k){if(this.app==='hackon')return this.note('У режимі HackRF кнопки й екран не діють. Повертає RESET.');if(k==='ok')return this.sel();const a=this.cur(),X=a.x+a.w/2,Y=a.y+a.h/2;let b=-1,bs=1e9;this.w.forEach((q,i)=>{if(q===a)return;const dx=q.x+q.w/2-X,dy=q.y+q.h/2-Y;let m;if(k==='left'&&dx<-3)m=-dx+5*Math.abs(dy);else if(k==='right'&&dx>3)m=dx+5*Math.abs(dy);else if(k==='up'&&dy<-3)m=-dy+.6*Math.abs(dx);else if(k==='down'&&dy>3)m=dy+.6*Math.abs(dx);else return;if((k==='left'||k==='right')&&Math.abs(dy)>Math.max(a.h,q.h)*.6&&Math.abs(dy)>20)return;if(m<bs){bs=m;b=i}});if(a.keys&&a.keys(k))return this.ch();if(b>=0){this.fi=b;this.ch()}}
 enc(d){if(this.app==='hackon')return this.note('У режимі HackRF коліщатко не діє. Повертає RESET.');const a=this.cur();if(a.enc){a.enc(d);this.ch()}else if(a.grid){const g=this.w.filter(q=>q.grid),i=g.indexOf(a);this.fi=this.w.indexOf(g[(i+d+g.length)%g.length]);this.ch()}}
 sel(){const a=this.cur();if(a&&a.sel){a.sel();this.ch()}}
 tap(x,y){if(this.app==='hackon')return this.note('У режимі HackRF екран не діє. Повертає RESET.');let b=-1,bs=1e9;this.w.forEach((q,i)=>{const dx=Math.max(q.x-x,0,x-q.x-q.w),dy=Math.max(q.y-y,0,y-q.y-q.h),m=Math.hypot(dx,dy);if(m<9&&m<bs){bs=m;b=i}});if(b<0)return;const q=this.w[b],same=this.fi===b;this.fi=b;if(q.tap)q.tap(x,y);if(q.btn||same)q.sel&&q.sel();this.ch()}
 /* ---- поля ---- */
 build(){const s=this.s,P=this,W=[],add=q=>W.push(Object.assign({h:16},q)),num=(id,x,y,n,get,set,o={})=>add({id,x,y,w:n*8,t:()=>String(get()).padStart(n),enc:d=>{set(d)},...o}),amp=(k,x,y)=>num(k,x,y,1,()=>s[k],d=>{s[k]=d>0?1:0}),lna=(k,x,y)=>num(k,x,y,2,()=>s[k],d=>{s[k]=K.clamp(s[k]+8*d,0,40)}),vga=(k,x,y)=>num(k,x,y,2,()=>s[k],d=>{s[k]=K.clamp(s[k]+2*d,0,62)});
  const grid=(items,cols,h,pre)=>items.forEach(([n,i,col,f],k)=>add({id:pre+k,x:k%cols*240/cols,y:16+Math.floor(k/cols)*h,w:240/cols,h,btn:1,grid:1,ic:i,col,n,sel:f})),no=t=>()=>P.note(t);
  if(this.app!=='menu'&&this.app!=='hackon')add({id:'back',x:0,y:0,w:16,btn:1,sel:()=>P.pop(),back:1});
  const tuner=()=>{add({id:'freq',x:0,y:16,w:72,t:()=>freq(s.f),enc:d=>{s.f=K.clamp(+(s.f+d*(P.app==='weather'?.01:G.PPS[s.stp][1])).toFixed(5),1,7250)},sel:()=>P.push('keypad')})};
  ({menu(){grid([['Receive','rx',CY,()=>P.push('receive')],['Transmit','tx',CY,no('У курсі не передаємо: розділ Transmit у тренажері вимкнено.')],['Transceiver','trx',CY,no('У курсі не передаємо: цей розділ у тренажері вимкнено.')],['Recon','recon',GR,no('Recon сам обходить перелік частот. У тренажері його немає.')],['Capture','cap',RD,()=>P.push('capture')],['Replay','rep',GR,no('Replay передає запис в ефір. У тренажері повтор лише на стенді: крок 5.')],['Looking Glass','glass',GR,()=>P.push('glass')],['Utilities','util',CY,no('Тут лежать файли, обмін карткою SD Over USB та інші засоби. У тренажері їх немає.')],['Games','game',CY,no('Ігри залишимо на перерву.')],['Settings','set',CY,no('У тренажері налаштування прошивки не змінюють.')],['HackRF','usb',CY,()=>P.push('hack')]],2,48,'m')},
   receive(){grid([['..','back',LT,()=>P.pop()],['Audio','aud',GR,no('Audio приймає голос і радіомовлення. У тренажері його немає.')],['BLE Rx','ble',GR,no('BLE Rx показує маяки Bluetooth. У тренажері його немає.')],['POCSAG','poc',GR,no('POCSAG читає пейджери. Чужі повідомлення не читаємо.')],['Radiosnde','son',GR,no('Radiosnde приймає метеозонди. У тренажері його немає.')],['Search','recon',YL,no('Search шукає сигнали в діапазоні. У тренажері його немає.')],['SubGhzD','sub',YL,no('SubGhzD читає пульти. Чужі пульти не записуємо.')],['Weather','wea',GR,()=>P.push('weather')]],3,48,'r')},
   capture(){tuner();num('stp',80,16,5,()=>G.PPS[s.stp][0],d=>{s.stp=K.clamp(s.stp+d,0,G.PPS.length-1)});amp('amp',128,16);lna('lna',144,16);vga('vga',168,16);
    add({id:'rate',x:40,y:32,w:40,t:()=>(s.rate===12.5?'12k5':s.rate+'k').padEnd(5),enc:d=>{P.stop();const was=s.rate;s.rate=G.PPR[K.clamp(G.PPR.indexOf(s.rate)+d,0,G.PPR.length-1)];if(s.rate>=1500&&was<1500)s.fmt='C8';if(s.rate<=1250&&was>1250)s.fmt='C16'}});
    add({id:'fmt',x:144,y:32,w:24,t:()=>s.fmt.padEnd(3),enc:()=>{s.fmt=s.fmt==='C16'?'C8':'C16'}});add({id:'trim',x:184,y:32,w:52,btn:1,sel:()=>{s.trim^=1}});add({id:'rec',x:0,y:48,w:16,btn:1,sel:()=>P.toggle()})},
   glass(){num('gmin',32,16,4,()=>s.gmin,d=>{s.gmin=K.clamp(s.gmin+d,1,s.gmax-3);s.gp=0;P.hist=[]});num('gmax',104,16,4,()=>s.gmax,d=>{s.gmax=K.clamp(s.gmax+d,s.gmin+3,7250);s.gp=0;P.hist=[]});lna('glna',168,16);vga('gvga',216,16);amp('gamp',224,32);
    add({id:'gp',x:16,y:48,w:160,t:()=>G.PPG[s.gp][0].padEnd(20),enc:d=>{s.gp=(s.gp+d+G.PPG.length)%G.PPG.length;if(s.gp){[,s.gmin,s.gmax]=G.PPG[s.gp];P.hist=[]}}});add({id:'gm',x:96,y:64,w:72,t:()=>freq(s.gmin+(s.gm+.5)*(s.gmax-s.gmin)/240),enc:d=>{s.gm=K.clamp(s.gm+d,0,239)}})},
   weather(){tuner();amp('amp',104,16);lna('lna',120,16);vga('vga',144,16);add({id:'clr',x:0,y:32,w:56,h:32,btn:1,sel:()=>{P.wx.forEach(q=>{q.seen=0;q.wait=P.rnd()*q.every});P.li=0}});
    add({id:'list',x:0,y:80,w:240,h:224,enc:d=>{const n=P.rows().length;P.li=K.clamp(P.li+d,0,Math.max(0,n-1))},keys:k=>{const n=P.rows().length;if(k==='down'&&P.li<n-1){P.li++;return 1}if(k==='up'&&P.li>0){P.li--;return 1}},tap:(x,y)=>{const i=Math.floor((y-80)/16);if(i<P.rows().length)P.li=i},sel:()=>{const q=P.rows()[P.li];if(q){P.d=q;P.push('wxd')}}})},
   wxd(){add({id:'done',x:140,y:276,w:96,h:32,btn:1,sel:()=>P.pop()})},
   keypad(){P.kp={v:String(+s.f.toFixed(4)),n:1};'123456789<0.'.split('').forEach((k,i)=>add({id:'k'+k,x:i%3*80,y:48+Math.floor(i/3)*48,w:80,h:48,btn:1,grid:1,key:k,sel:()=>{const q=P.kp;if(k==='<')q.v=q.v.slice(0,-1);else if(k==='.'){if(q.n)q.v='';if(!q.v.includes('.'))q.v+='.'}else{if(q.n)q.v='';if((q.v.split('.')[1]||'').length<4&&q.v.length<9)q.v+=k}q.n=0}}));add({id:'clear',x:0,y:248,w:112,h:40,btn:1,grid:1,key:'Clear',sel:()=>{P.kp={v:'',n:0}}});add({id:'done',x:120,y:248,w:120,h:40,btn:1,grid:1,key:'Done MHz',sel:()=>{const f=parseFloat(P.kp.v);if(!(f>=1&&f<=7250))return P.note('Прилад налаштовується від 1 до 7250 МГц.');s.f=+f.toFixed(4);P.pop()}})},
   hack(){add({id:'yes',x:40,y:224,w:64,h:48,btn:1,key:'YES',sel:()=>{P.st=['menu','hackon'];P.enter()}});add({id:'no',x:136,y:224,w:64,h:48,btn:1,key:'NO',sel:()=>P.pop()})},
   hackon(){add({id:'none',x:-90,y:-90,w:1})}}[this.app])();return W}
 rows(){return this.wx.filter(q=>q.seen!==0).sort((a,b)=>a.age-b.age)}
 /* ---- запис на картку ---- */
 toggle(){this.rec?this.stop():this.start()}
 start(){const s=this.s;this.rec={t0:this.t,name:'BBD_'+String(s.n).padStart(4,'0'),rate:s.rate,fmt:s.fmt,f:s.f,drop:s.rate>1250?Math.min(99,Math.round((1-1250/s.rate)*100)):0};this.o.onstart&&this.o.onstart(this.rec)}
 stop(){if(!this.rec)return;const r=this.rec,s=this.s;this.rec=null;r.t1=this.t;r.dur=r.t1-r.t0;r.mb=r.rate*1000*(r.fmt==='C16'?4:2)*r.dur*(1-r.drop/100)/1e6;s.free=Math.max(0,s.free-r.mb/1000);this.last=r;s.n++;this.o.onrec&&this.o.onrec(r)}
 /* ---- час: один крок – 50 мс ---- */
 tick(dt=.05){this.t+=dt;const a=this.app;if(a==='capture'){this.hist.unshift(G.ppRow(this.s,this.o.air?this.o.air(this.t):[],this.rnd));if(this.hist.length>236)this.hist.length=236}
  else if(a==='glass'){this.gk=(this.gk||0)+1;if(this.gk%3===0||this.fill){this.hist.unshift(G.glassRow(this.s,this.o.aps||[],this.rnd));if(this.hist.length>196)this.hist.length=196}}
  if(this.wx.length)for(const q of this.wx){if(q.seen===0){q.wait-=dt;if(q.wait<=0){q.seen=1;q.age=0}continue}q.age+=dt;if(q.age>=q.every)q.age=0}}
 /* порожній водоспад одразу заповнюємо минулими секундами */
 warm(){if(this.hist.length||!['capture','glass'].includes(this.app))return;const t=this.t,n=this.app==='capture'?236:196;this.fill=1;this.t-=n*.05;for(let i=0;i<n;i++)this.tick(.05);this.t=t;this.fill=0}
 /* режим HackRF: справжній прилад показує схему приймального тракту без назв; числа з’являються, коли під’єднається програма */
 chain(c){const L=(...p)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()},B=y=>{c.fillStyle='#000';c.fillRect(33,y+1,22,22);c.strokeRect(33,y+1,22,22)},O=(x,y)=>{c.beginPath();c.arc(x,y,11,0,7);c.fillStyle='#000';c.fill();c.stroke()},A=y=>{c.beginPath();c.moveTo(33,y+1);c.lineTo(55,y+1);c.lineTo(44,y+23);c.closePath();c.fillStyle='#000';c.fill();c.stroke()},X=y=>{O(44,y+12);L([37,y+5],[51,y+19]);L([51,y+5],[37,y+19])};
  c.strokeStyle=FG;c.lineWidth=2;c.lineJoin='round';L([44,66],[44,320]);L([34,66],[44,78],[54,66]);B(128);L([37,146],[42,146],[47,135],[52,135]);X(160);A(192);X(224);B(256);L([37,263],[42,263],[47,274],[52,274]);A(288);O(220,300);L([213,304],[213,296],[220,296],[220,304],[227,304],[227,296]);T(c,'PPK',208,270)}
 draw(c){const s=this.s,a=this.app;R(c,0,0,240,320,'#000');if(a==='hackon')return this.chain(c);R(c,0,0,240,16,BAR);
  const ti={menu:'MAYHEM',receive:'Receivers',capture:'Capture',glass:'Looking Glass',weather:'Weather',wxd:'Weather',keypad:'Frequency',hack:'HackRF mode'}[a];T(c,ti,a==='menu'?4:20,0);ic(c,'bat',206,0,GR);ic(c,'sd',223,0,GR);
  const f=this.w[this.fi],inv=q=>q===f&&!this.blur;
  if(a==='menu'||a==='receive')for(const q of this.w){if(q.back){ic(c,'back',0,0,inv(q)?YL:FG);continue}const on=inv(q);R(c,q.x,q.y,q.w,q.h,on?FG:BTN);R(c,q.x,q.y,q.w,1,on?FG:'#8a8a8a');R(c,q.x+q.w-1,q.y,1,q.h,'#222');R(c,q.x,q.y+q.h-1,q.w,1,'#222');ic(c,q.ic,q.x+q.w/2-8,q.y+6,on&&q.col===CY?'#0a8f8f':on&&q.col===YL?'#b58a00':on&&q.col===GR?'#0c9a0c':q.col);mid(c,q.n,q.x,q.y+26,q.w,on?'#000':FG)}
  if(a==='menu'){R(c,0,304,240,16,BAR);T(c,'n_261230',0,304);T(c,this.clock(),176,304)}
  const field=q=>{if(q.t)inv(q)?T(c,q.t(),q.x,q.y,'#000',FG):T(c,q.t(),q.x,q.y)},back=()=>{const q=this.w[0];ic(c,'back',0,0,inv(q)?YL:FG)},but=(q,t)=>{const on=inv(q);R(c,q.x+1,q.y+1,q.w-2,q.h-2,on?FG:BTN);if(!on)R(c,q.x+1,q.y+1,q.w-2,1,'#8a8a8a');mid(c,t,q.x,q.y+q.h/2-8,q.w,on?'#000':FG)},rssi=(x,w)=>{const l=K.clamp((s.amp*11+s.lna+s.vga)/92+.12,0,1);R(c,x,17,w,4,'#16203a');R(c,x,17,w*l,4,'#2b5cff');R(c,x,23,w,3,'#15301a');R(c,x,23,w*.72*l+4,3,GR)};
  if(a!=='menu'&&a!=='receive')back();
  if(a==='capture'){this.w.forEach(field);rssi(194,44);T(c,'Rate:',0,32,LT);T(c,'Format:',88,32,LT);const tr=this.w.find(q=>q.id==='trim'),on=inv(tr);c.strokeStyle=on?YL:LT;c.lineWidth=1;c.strokeRect(184.5,34.5,12,11);if(s.trim)T(c,'x',186,31,GR);T(c,'Trim',200,32,on?YL:FG);
   const rq=this.w.find(q=>q.id==='rec'),big=s.rate>1250;R(c,0,48,16,16,inv(rq)?FG:big?YL:'#000');if(this.rec)R(c,4,52,8,8,RD);else{c.beginPath();c.arc(8,56,5.5,0,7);c.fillStyle=RD;c.fill()}
   if(this.rec){T(c,this.rec.name,56,48);T(c,String(this.rec.drop).padStart(2)+'%',128,48,this.rec.drop?RD:FG)}const sec=Math.floor(s.free*1e9/(s.rate*1000*(s.fmt==='C16'?4:2)));T(c,(String(Math.floor(sec/3600)).padStart(3)+':'+K.pad(Math.floor(sec/60)%60)+':'+K.pad(sec%60)),168,48);
   this.scale(c,64);this.fall(c,84,236)}
  if(a==='glass'){T(c,'MIN:',0,16,LT);T(c,'MAX:',72,16,LT);T(c,'LNA',144,16,LT);T(c,'VGA',192,16,LT);T(c,'RANGE:'+String(s.gmax-s.gmin).padStart(5),0,32,LT);T(c,'FILTER:',104,32,LT);T(c,'OFF',160,32);T(c,'AMP:',192,32,LT);T(c,'P:',0,48,LT);T(c,'MARKER',0,64,LT);T(c,'MHz',176,64,LT);T(c,'RES:',0,80,LT);T(c,' 32',32,80);T(c,'F-SPCTR-V',136,80);this.w.forEach(field);R(c,0,100,240,24,'#000');const x=s.gm;c.fillStyle=RD;c.beginPath();c.moveTo(x-4,108);c.lineTo(x+5,108);c.lineTo(x+.5,123);c.fill();this.fall(c,124,196);c.globalAlpha=.55;R(c,x,124,1,196,RD);c.globalAlpha=1}
  if(a==='weather'){this.w.forEach(field);T(c,'°C',80,16);rssi(170,40);const q=this.w.find(z=>z.id==='clr');but(q,'Clear');T(c,'Log',100,34,LT);c.strokeStyle=LT;c.lineWidth=1;c.strokeRect(80.5,36.5,12,11);c.strokeRect(136.5,36.5,12,11);T(c,'S.Hem',156,34,LT);R(c,0,64,240,16,BAR);T(c,'Type',0,64);T(c,'Temp',88,64);T(c,'Hum',136,64);T(c,'Ch',176,64);T(c,'Age',208,64);const L=this.rows(),lf=inv(this.w.find(z=>z.id==='list'));L.forEach((r,i)=>{const on=lf&&i===this.li,y=80+i*16;if(on)R(c,0,y,240,16,FG);const fg=on?'#000':FG;T(c,r.type.slice(0,10),0,y,fg);T(c,r.temp.toFixed(1).padStart(5),88,y,fg);T(c,(r.hum+'%').padStart(4),136,y,fg);T(c,String(r.ch).padStart(2),176,y,fg);T(c,String(Math.floor(r.age)).padStart(3),208,y,fg)});if(!L.length)T(c,'waiting...',0,84,LT)}
  if(a==='wxd'){const r=this.d;T(c,'Weather Station',0,16,LT);[['Type:',r.type],['Id:','0x'+r.id.toString(16).toUpperCase()],['Temp:',r.temp.toFixed(2)+'°C'],['Humidity:',r.hum+'%'],['Channel:',String(r.ch)],['Battery:',r.batt+(r.batt?' LOW':' OK')],['Age:',Math.floor(r.age)+' sec']].forEach(([n,v],i)=>{T(c,n,0,32+i*16,LT);T(c,v,80,32+i*16)});but(this.w.find(z=>z.id==='done'),'Done')}
  if(a==='keypad'){mid(c,this.kp.v+' MHz',0,24,240,YL);for(const q of this.w)if(q.key)but(q,q.key)}
  if(a==='hack'){c.strokeStyle=OR;c.lineWidth=2;c.beginPath();c.moveTo(120,40);c.lineTo(138,72);c.lineTo(102,72);c.closePath();c.stroke();T(c,'!',116,54,OR);['This mode enables HackRF','functionality. To return,','press the reset button.','','Switch to HackRF mode?'].forEach((t,i)=>mid(c,t,0,96+i*18,240));for(const q of this.w)if(q.key)but(q,q.key)}}
 clock(){const d=new Date();return K.pad(d.getHours())+':'+K.pad(d.getMinutes())+':'+K.pad(d.getSeconds())}
 /* шкала під полями: відстань від центра */
 scale(c,y){const sr=this.s.rate*1000;R(c,0,y,240,20,'#000');let q=sr/4,m=1,e=0;while(q>=10){q/=10;m*=10;e++}const st=Math.ceil(q-1e-9);R(c,0,y+16,240,4,YL);R(c,36,y+16,168,4,GR);R(c,120,y,1,20,FG);for(let k=st;k*m<sr/2;k+=st){const p=Math.round(k*m*256/sr),lb=k+(e%3===0?'':e%3===1?'0':'00')+(e>=6?'M':e>=3?'k':'');R(c,120-p,y,1,20,FG);R(c,120+p,y,1,20,FG);T(c,lb,122-p,y-1);T(c,lb,118+p-lb.length*8,y-1)}}
 fall(c,y,n){const H=this.hist.length;if(!H)return;const im=c.createImageData(240,Math.min(n,H)),d=im.data;let k=0;for(let j=0;j<im.height;j++){const r=this.hist[j];for(let i=0;i<240;i++){const v=(r[i]|0)*3;d[k++]=LUT[v];d[k++]=LUT[v+1];d[k++]=LUT[v+2];d[k++]=255}}const t=this.cv||(this.cv=document.createElement('canvas'));t.width=240;t.height=im.height;t.getContext('2d').putImageData(im,0,0);c.imageSmoothingEnabled=false;c.drawImage(t,0,y)}
};
/* нерухомий екран для моделі приладу */
const still={};
PP.paint=(c,app='menu')=>{const p=still[app]||(still[app]=new PP.Core({app}));p.blur=0;p.draw(c)};

/* ================= прилад на сторінці ================= */
if(typeof document!=='undefined'){
PP.View=class{
 constructor(host,core,o={}){const h=K.h,U=root.U;this.p=core;this.acc=0;this.last=0;const note=this.note=h('p.ppn',{'aria-live':'polite'});core.o.note=t=>{note.textContent=U.nb(t);clearTimeout(this.nt);this.nt=setTimeout(()=>{note.textContent=''},7000)};
  const calm=K.calm(),scr=U.screen('.pps','Екран приладу. Стрілки переходять між полями, коліщатко змінює значення, середня кнопка вибирає.',(c,w,hh,t)=>{const x=(root.GEAR_X||1)*Math.min(.4,(t-this.last)/1000||0);this.last=t;core.warm();this.acc=Math.min(this.acc+x,(root.GEAR_X||1)*.5);while(this.acc>=.05){this.acc-=.05;core.tick(.05)}c.save();c.scale(w/240,hh/320);core.draw(c);c.restore();this.say()});scr.play(calm?6:20);this.scr=scr;
  const act=f=>()=>{f();scr.redraw()},ok=h('button.pbk.ok',{type:'button','aria-label':'Вибрати'});U.hold(ok,act(()=>core.key('ok')));
  const ar=(k,i,l)=>{const q=h('button.pbk.'+k,{type:'button','aria-label':l},U.icon(i));U.hold(q,act(()=>core.key(k)));return q},tw=(d,i,l)=>{const q=h('button.pbw',{type:'button','aria-label':l},U.icon(i));U.hold(q,act(()=>this.turn(d)));return q};
  const knob=this.knob=h('div.knob',{'aria-hidden':'true'},h('i')),rst=h('button.pbr',{type:'button',onclick:act(()=>{core.reset();o.onreset&&o.onreset()})},'RESET');
  this.el=h('div.pp',{tabindex:'-1'},scr.el,h('div.ppk',h('div.whl',tw(-1,'left','Коліщатко ліворуч: менше'),knob,tw(1,'right','Коліщатко праворуч: більше'),h('span','коліщатко')),h('div.crs',ar('up','up','Стрілка вгору'),ar('left','left','Стрілка ліворуч'),ok,ar('right','right','Стрілка праворуч'),ar('down','down','Стрілка вниз')),rst));this.el.pp=core;this.el.view=this;host.append(this.el,note);
  this.live=h('span.vh',{'aria-live':'polite'});this.el.append(this.live);
  /* коліщатко: тягнути по колу або крутити колесом миші */
  let g=null;const an=e=>{const r=knob.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI};knob.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();g={a:an(e),s:0};knob.setPointerCapture(e.pointerId)});knob.addEventListener('pointermove',e=>{if(!g)return;let d=an(e)-g.a;if(d>180)d-=360;if(d<-180)d+=360;g.a=an(e);g.s+=d;while(Math.abs(g.s)>=14){const q=Math.sign(g.s);g.s-=14*q;this.turn(q);scr.redraw()}});for(const n of['pointerup','pointercancel'])knob.addEventListener(n,()=>{g=null});
  knob.addEventListener('wheel',e=>{e.preventDefault();this.turn(e.deltaY>0?1:-1);scr.redraw()},{passive:false});
  scr.canvas.style.touchAction='manipulation';scr.canvas.addEventListener('click',e=>{const r=scr.canvas.getBoundingClientRect();core.tap((e.clientX-r.left)/r.width*240,(e.clientY-r.top)/r.height*320);scr.redraw()});
  this.el.addEventListener('keydown',e=>{if(e.target.closest('.ppk')&&(e.key==='Enter'||e.key===' '))return;const k={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok'}[e.key];if(k){e.preventDefault();core.key(k);scr.redraw()}else if(e.key==='+'||e.key==='='||e.key==='PageUp'){e.preventDefault();this.turn(1);scr.redraw()}else if(e.key==='-'||e.key==='PageDown'){e.preventDefault();this.turn(-1);scr.redraw()}});scr.canvas.tabIndex=0}
 turn(d){this.a=(this.a||0)+14*d;this.knob.style.transform='rotate('+this.a+'deg)';this.p.enc(d)}
 /* для тих, хто не бачить екрана: назва поля і значення */
 say(){const p=this.p,q=p.cur();if(!q)return;const n={freq:'Частота, МГц',stp:'Крок частоти',amp:'AMP',lna:'LNA',vga:'VGA',rate:'Rate',fmt:'Format',trim:'Trim',rec:p.rec?'Запис триває, натисніть, щоб зупинити':'Почати запис',gmin:'MIN, МГц',gmax:'MAX, МГц',glna:'LNA',gvga:'VGA',gamp:'AMP',gp:'Діапазон зі списку',gm:'MARKER, МГц',list:'Перелік датчиків',back:'Назад',clr:'Clear',done:'Done',yes:'Yes',no:'No'}[q.id]||q.n||q.key||'';const r=q.id==='list'?p.rows()[p.li]:null,t=n+(r?': '+r.type+', '+r.temp+' °C':q.t?': '+q.t().trim():'');if(t!==this.sd){this.sd=t;this.live.textContent=t}}
};
}
root.PP=PP;
})(typeof window!=='undefined'?window:globalThis);
