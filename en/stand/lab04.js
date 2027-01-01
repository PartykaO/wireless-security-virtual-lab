
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const T=180,hx=(x,n)=>K.hex(x,n);
function make(v){
 const r=K.rng(v*3331+17),e1=K.int(r,70000,880000),e2=e1+K.int(r,3,60),same=v%2===0,type=v%3,tac=K.int(r,0x1100,0x6f00),p=()=>K.int(r,0,503);
 const C=[{e:e1,s:1},{e:same?e1:e2,s:2},{e:same?e2:e2+K.int(r,2,9),s:1}].map((c,i)=>({...c,i,id:c.e*256+c.s,tac:i<2?tac:tac+1,pci:p(),c:[14,78,142][i]+K.int(r,-5,5),top:-76-K.int(r,0,6),k:.36+r()*.08}));
 const gsm={lac:K.int(r,0x0a00,0x2f00),ci:K.int(r,0x1000,0xfff0)},fake={lac:K.int(r,0x7000,0xf000),ci:K.int(r,0x0001,0x0fff)},cow={e:e2+K.int(r,900,5000),s:1,tac:tac,pci:p()};cow.id=cow.e*256+1;
 const ph=C.map(()=>r()*6),lev=(c,t)=>c.top-c.k*Math.abs(t-c.c)-.0022*(t-c.c)**2+1.3*Math.sin(t/5+ph[c.i])+.8*Math.sin(t/2.3+2*ph[c.i]);
 const t0=v%4<2||type===1?K.int(r,112,126):K.int(r,22,30),L=type===2?16:13,R=[];let cur=0,hold=0,h1=0;
 for(let t=0;t<=T;t++){const lv=C.map(c=>lev(c,t));let b=[0,1,2].filter(i=>i!==cur).sort((x,y)=>lv[y]-lv[x])[0];if(lv[b]>lv[cur]+3){if(++hold>=2){cur=b;hold=0;if(!h1)h1=t;b=[0,1,2].filter(i=>i!==cur).sort((x,y)=>lv[y]-lv[x])[0]}}else hold=0;
  const c=C[cur];R.push({t,rat:'LTE',id:c.id,z:c.tac,pci:c.pci,p:Math.round(lv[cur]*2)/2,q:Math.round(lv[b]*2)/2,n:2+(t%7===3?1:0),enc:'EEA2',cell:cur,lv:lv.map(x=>Math.round(x*2)/2)})}
 const h=h1;const a0=Math.abs(t0-h)<18||h>t0&&h<t0+L?K.int(r,h+16,h+20):t0;
 for(let t=a0;t<a0+L&&t<=T;t++){const o=R[t],w=Math.sin(t*1.7)*1.2;if(type===0)Object.assign(o,{rat:'GSM',id:fake.ci,z:fake.lac,pci:null,p:Math.round((R[a0-1].p+22+w)*2)/2,q:null,n:0,enc:'A5/0',cell:-1});else if(type===1)Object.assign(o,{id:cow.id,pci:cow.pci,z:cow.tac,p:Math.round((R[a0-1].p+6+w)*2)/2,cell:-2,n:3});else Object.assign(o,{rat:'GSM',id:gsm.ci,z:gsm.lac,pci:null,p:Math.round((-93+w)*2)/2,q:Math.round((-99+w)*2)/2,n:3,enc:'A5/3',cell:-3,lv:o.lv.map(x=>x-26)})}
 return{v,C,R,h,same,type,a0,a1:Math.min(T,a0+L-1),gsm,fake,cow,seed:v}}
const cell=o=>o.rat==='LTE'?hx(o.id,7):hx(o.id,4),IND=[['rat','The generation dropped to GSM'],['reg','The cell or the area is not in the registry'],['nb','No neighbor cells are visible'],['enc','Encryption is off'],['lvl','The level rose sharply, by 20 dB or more']];
const want=d=>[['rat','reg','nb','enc','lvl'],['reg'],['rat']][d.type],CON=['sus','ask','norm'];
const lab={n:4,make,
 cols:[['t','Time, s'],['rat','Network'],[r=>cell(r),'Cell, hex'],[r=>hx(r.z,4),'Area, hex'],['p','Level, dBm'],[r=>r.q??'','Strongest neighbor, dBm'],['n','Neighbors'],['enc','Encryption']],
 row:r=>({t:K.fmt(r.t,0)+' s, '+r.rat+', area '+hx(r.z,4)+', neighbors '+r.n+', '+r.enc,d:cell(r)+', '+K.fmt(r.p)+' dBm, neighbor '+(r.q==null?'none':K.fmt(r.q)+' dBm'),h:cell(r)+' <em>'+K.fmt(r.p)+' dBm</em>'+(r.q==null?'':'<em>neighbor '+K.fmt(r.q)+'</em>')}),
 check(v,s,d=make(v)){
  const R=s.rows,a=s.ans,h=d.h,B=d.R[h-1],A=d.R[h],bf=R.filter(r=>r.t<h&&r.t>=h-3),af=R.filter(r=>r.t>=h&&r.t<=h+2),e1=Math.floor(B.id/256),e2=Math.floor(A.id/256),x=k=>K.num(a[k]),own=bf.map(r=>r.q-r.p);
  const ind=(a.ind||[]).slice().sort().join(),w=want(d).slice().sort().join();
  const eb=(k,o,e)=>({id:k,s:'analyse',k:'a',name:o===B?'Base station before the handover':'Base station after the handover',ok:a[k]?x(k)===e:null,say:x(k)===o.id?'This is the whole identifier. Drop the last two hexadecimal digits: they are the sector number.':'Take the first five hexadecimal digits of the identifier and convert them to a decimal number.',want:'0x'+hx(e,5)+' = '+e});
  return [
   {id:'bf',s:'measure',k:'m',name:'Last reading before the first handover',ok:bf.length?true:null,note:!bf.length&&R.some(r=>r.t>=d.a0-1&&r.t<=d.a1+1)?'This is the unusual segment. You will need it later; now you need a handover between LTE cells.':null},
   {id:'af',s:'measure',k:'m',name:'First reading after it',ok:af.length?true:null},
   eb('enb1',B,e1),eb('enb2',A,e2),
   {id:'kind',s:'analyse',k:'a',name:'Type of handover',ok:a.kind?a.kind===(e1===e2?'in':'out'):null,say:'Compare the two base station numbers.',want:e1===e2?'between sectors of one station':'between different stations'},
   {id:'dr',s:'analyse',k:'a',name:'Advantage of the new cell before the handover',ok:a.dr?own.some(q=>K.near(Math.abs(x('dr')),q,.26))||K.near(Math.abs(x('dr')),B.q-B.p,.6):null,say:'In the reading before the handover, subtract the level of the serving cell from the level of the strongest neighbor.',want:K.fmt(B.q)+' − ('+K.fmt(B.p)+') = '+K.fmt(B.q-B.p)+' dB'},
   {id:'an',s:'defend',k:'m',name:'Reading from the unusual segment',ok:R.some(r=>r.t>=d.a0&&r.t<=d.a1)||null,say:'On the chart, find the segment with a cell that does not appear on the rest of the route.'},
   {id:'ind',s:'defend',k:'d',name:'Signs in the unusual segment',ok:(a.ind||[]).length?ind===w:null,say:'Check each sign against the phone reading. Mark only what is really visible in the recording.',want:want(d).map(k=>IND.find(q=>q[0]===k)[1].toLowerCase()).join('; ')},
   {id:'con',s:'defend',k:'d',name:'Careful conclusion',ok:a.con?a.con===CON[d.type]:null,say:'A single sign has ordinary explanations. What matters is several independent signs at once.',want:['suspicious station','new station, the operator should confirm it','normal fallback because of weak coverage'][d.type]},
   {id:'act',s:'defend',k:'d',name:'User action',ok:a.act?a.act==='2g':null,say:'In GSM the phone does not verify that the network is authentic. What removes this?',want:'turn off 2G in the phone settings'}]},
 solve(v){const d=make(v),h=d.h,q=(t,i)=>{const o=d.R[t];return{i,t,rat:o.rat,id:o.id,z:o.z,p:o.p,q:o.q,n:o.n,enc:o.enc}},B=d.R[h-1],A=d.R[h],e1=Math.floor(B.id/256),e2=Math.floor(A.id/256);return{rows:[q(h-1,1),q(h,2),q(d.a0+3,3)],ans:{guess:'more',enb1:String(e1),enb2:String(e2),kind:e1===e2?'in':'out',dr:K.fmt(B.q-B.p),ind:want(d),con:CON[d.type],act:'2g',text:'The cell changed from '+cell(B)+' to '+cell(A)+', the generation stayed LTE. The operator’s data on permitted stations are missing.'}}},
 evidence:(v,s)=>s.rows.flatMap(r=>[cell(r),K.fmt(r.p)]).concat(s.ans.enb1,s.ans.enb2),
 know:['An LTE cell identifier (ECI) has 28 bits: 20 bits for the base station number and 8 bits for the sector number.','The phone hands over when a neighbor is consistently stronger than the current cell by several decibels. This is how the network avoids unnecessary switching.','In GSM the phone does not verify the authenticity of the network. In LTE and 5G authentication is mutual.'],
 about:'At the top is the trip plan: the yellow line leads to the cell serving the phone. Below are the signal levels over three minutes. The knob moves the phone in time.',
 steps:{
  predict:{title:'The phone changed its cell',text:()=>'<p>A phone is traveling through the city and changes its cell three times during the trip. A colleague is worried: “Someone is intercepting the connection.”</p>',
   inputs:[{id:'guess',type:'pick',label:'Is a change of cell a sign of an attack?',opts:[['yes','Yes, the cell must not change'],['no','No, never'],['more','Not by itself, additional signs are needed']]}]},
  measure:{title:'Find the first handover',text:()=>'<ul><li>Move <span class="k">Time</span> and watch the cell number.</li><li>Record the last reading <b>before</b> the first handover between LTE cells and the first reading <b>after</b> it.</li></ul>',where:['time','jump'],
   hints:['“To handover” jumps to the second before the nearest change of cell.','One step of the knob is one second. After the handover, take one step forward and record again.'],
   after:'<b>Handover captured</b>The generation has not changed, only the cell has.'},
  analyse:{title:'Read the identifier',text:()=>'<p>An LTE cell identifier is written with seven hexadecimal digits. The first <b>five</b> are the base station number, the last <b>two</b> are the sector.</p><p>Example: in the number <b>1A2B3</b>01 the base station is 0x1A2B3 = 107 187 and the sector is 1.</p>',where:'time',
   inputs:[{id:'enb1',label:'Base station number before the handover, decimal',unit:''},{id:'enb2',label:'Base station number after the handover, decimal',unit:''},{id:'kind',type:'pick',label:'What kind of handover is this?',opts:[['in','Between sectors of one base station'],['out','Between different base stations']]},{id:'dr',label:'By how many decibels was the neighbor stronger before the handover?',unit:'dB'}],
   hints:['A phone or computer calculator in programmer mode converts HEX to DEC. By hand: 0x1A2B3 = 1·65536 + 10·4096 + 2·256 + 11·16 + 3.','The advantage is calculated from the “before” reading: the neighbor level minus the level of the current cell.','A handover happens when the advantage stays above 3 dB for several seconds.'],
   solution:d=>{const B=d.R[d.h-1],A=d.R[d.h];return 'Before the handover '+cell(B)+', after it '+cell(A)+'.'},
   after:d=>'<b>Normal network operation</b>The neighbor became '+K.fmt(d.R[d.h-1].q-d.R[d.h-1].p)+' dB stronger and the network switched the phone over. This happens when you move.'},
  defend:{title:'The unusual segment',text:d=>'<p>Besides ordinary handovers, the recording has a segment with a cell that does not appear on the rest of the route. Find it and record it.</p><table class="reg"><tr><th>Operator registry</th><th>Cell</th><th>Area</th></tr>'+d.C.map(c=>'<tr><td>LTE</td><td class="mono">'+hx(c.id,7)+'</td><td class="mono">'+hx(c.tac,4)+'</td></tr>').join('')+'<tr><td>GSM</td><td class="mono">'+hx(d.gsm.ci,4)+'</td><td class="mono">'+hx(d.gsm.lac,4)+'</td></tr></table>',where:['time','jump'],
   inputs:[{id:'ind',type:'multi',label:'Which signs are visible in this segment?',note:'Mark all that the screen confirms.',opts:IND},{id:'con',type:'pick',label:'Which conclusion is justified?',opts:[['sus','A suspicious station: several independent signs coincide'],['ask','The new station is not in the registry, the other signs are ordinary: ask the operator'],['norm','A normal fallback because of weak coverage']]},{id:'act',type:'pick',label:'What can the user do so that the phone does not join a network without mutual authentication?',opts:[['bt','Turn off Bluetooth'],['2g','Turn off 2G in the settings'],['sim','Replace the SIM card']]}],
   hints:['Look at the chart: in this segment the yellow serving line has a different color.','Compare the level in the first second of the segment with the level one second earlier.','One sign is a reason to ask. Several independent signs together are a reason to consider the station suspicious.'],
   solution:d=>'The segment lasts from second '+d.a0+' to second '+d.a1+'.',
   after:d=>['<b>Five signs together</b>The level jumped, the area is unknown, there are no neighbors, encryption is off and the generation dropped. This is a reason to notify the operator and the security service. Final proof can come only from the operator or from direction finding.','<b>Unknown does not yet mean hostile</b>The station is not in the registry, but encryption works, neighbors are visible and the level is ordinary. This is what a mobile station looks like when the operator deploys it during repairs.','<b>An older network without an attack</b>LTE disappeared in the tunnel and the phone moved to a known GSM cell with A5/3 encryption. Still, GSM has no mutual authentication, so it is better to turn 2G off where it is not needed.'][d.type]},
  conclude:{title:'Conclusion',text:()=>'<p>Explain in 2–3 sentences what changed and what stayed the same during the first handover, and what evidence is missing to call the event dangerous.</p>',
   inputs:[{id:'text',type:'area',label:'Your conclusion',note:'Rely on your entries. Press a value to insert it into the text.',ph:'The cell changed from … to …, but …'}],
   hints:['Name both identifiers and the generation.','Recall who knows for certain whether the station is genuine.'],
   after:'<b>On a real bench</b>The service mode of a phone shows the same quantities. Write down the time and place of every point, otherwise a reading cannot be matched to the map.'}},
 mount(ctx){
  const {d}=ctx,C=K.C,st={t:0,run:false};ctx.st=st;let last=0,geo=null;
  const path=u=>{const x=.04+.92*u;return[x,.6+.2*Math.sin(u*5.2+.4)-.12*Math.sin(u*11)]},TW=d.C.map((c,i)=>({x:[.14,.45,.8][i],y:[.24,.2,.27][i]}));if(d.same){TW[1]={x:TW[0].x+.17,y:.2};TW[0]={...TW[1]}}
  
  const spot=(c,s,w,X,Y)=>{let a=st.t,b=st.t;while(a>0&&d.R[a-1].cell<0)a--;while(b<T&&d.R[b+1].cell<0)b++;const m=path((a+b)/2/T),up=m[1]>=.7,y=up?.2:.88,x=X(m[0]),k=x>w*.6?-1:1;c.font=K.font(16,700);const half=c.measureText(s).width/2;
   const free=q=>q>half+6&&q<w-half-6&&(up?d.C.every((z,i)=>Math.abs(X(TW[i].x)-q)>half+22):Math.abs(path(K.clamp((q/w-.04)/.92,0,1))[1]-y)>.2);
   const q=[105,-105,80,-80,130,-130,55,-55,155,-155,180,-180].map(o=>x+o*k).find(free);return[q??K.clamp(x+105*k,64,w-64),Y(y)]};
  function draw(c,w,h,t){
   if(st.run&&t-last>110){last=t;st.t=st.t>=T?0:st.t+1;rig.refresh()}
   const small=w<520,o=d.R[st.t],m=small?10:16,an=o.cell<0,col=an?C.ch3:C.ch1,big=small?26:34;
   const items=[['Network',o.rat],['Cell',cell(o)],['Level',K.fmt(o.p)+' dBm'],['Neighbor',o.q==null?'none':K.fmt(o.q)+' dBm']];let x=m;const gap=small?14:28;items.forEach(([l,s],i)=>{K.text(c,l,x,19,{size:15,color:C.dim});const q=K.text(c,s,x,19+big,{size:big,w:700,color:i===0&&o.rat==='GSM'||i===1?col:i===3?C.ch2:'#fff'});x+=Math.max(q,small?44:60)+gap});
   K.text(c,'time '+st.t+' s    area '+hx(o.z,4)+(o.pci==null?'':'    PCI '+o.pci)+'    neighbors '+o.n+'    encryption '+(o.enc==='A5/0'?'off, A5/0':o.enc),m,small?66:78,{size:small?15:18,color:C.text});
   const mt=small?78:92,mh=Math.round((h-mt)*(small?.4:.44)),X=u=>w*u,Y=u=>mt+mh*u;c.save();c.beginPath();c.rect(0,mt,w,mh);c.clip();c.fillStyle='#0a1014';c.fillRect(0,mt,w,mh);c.strokeStyle='#141c22';c.lineWidth=1;for(let i=1;i<14;i++){K.line(c,w*i/14,mt,w*i/14,mt+mh,'#131b21');}for(let i=1;i<6;i++)K.line(c,0,mt+mh*i/6,w,mt+mh*i/6,'#131b21');
   c.beginPath();for(let i=0;i<=80;i++){const p=path(i/80);i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))}c.strokeStyle='#33404a';c.lineWidth=small?9:13;c.lineCap='round';c.lineJoin='round';c.stroke();c.strokeStyle='#5d6b76';c.lineWidth=1.5;c.setLineDash([8,8]);c.stroke();c.setLineDash([]);c.lineCap='butt';
   const pp=path(st.t/T),px=X(pp[0]),py=Y(pp[1]);
   if(d.type===2){const a=path(d.a0/T),b=path(d.a1/T);c.fillStyle='#1b242b';c.fillRect(X(a[0]),Y(Math.min(a[1],b[1]))-16,X(b[0])-X(a[0]),40);const ly=Y(Math.max(a[1],b[1]))+38;K.text(c,'tunnel',(X(a[0])+X(b[0]))/2,ly>mt+mh-6?Y(Math.min(a[1],b[1]))-23:ly,{align:'center',size:15,color:C.dim})}
   d.C.forEach((q,i)=>{const T0=TW[i],tx=X(T0.x),ty=Math.max(Y(T0.y),mt+38),on=o.cell===i;if(on){K.line(c,tx,ty,px,py,C.ch1,2.5);const a=Math.atan2(py-ty,px-tx);c.beginPath();c.moveTo(tx,ty);c.arc(tx,ty,mh*.62,a-.5,a+.5);c.closePath();c.fillStyle='#ffd60a1f';c.fill()}
    c.beginPath();c.moveTo(tx,ty-15);c.lineTo(tx-9,ty+13);c.lineTo(tx+9,ty+13);c.closePath();c.fillStyle=on?C.ch1:'#8b97a1';c.fill();if(!(d.same&&i===0))K.text(c,hx(q.e,5),tx,ty-21,{align:'center',size:small?15:17,w:700,color:on?C.ch1:C.text,halo:4})});
   if(an){const lbl=o.cell===-3?'GSM':o.cell===-2?'new station':'unknown station',[qx,qy]=spot(c,lbl,w,X,Y);K.line(c,qx,qy,px,py,C.ch3,2.5,[6,5]);K.dot(c,qx,qy,15,'#000',C.ch3);K.text(c,'?',qx,qy+7,{align:'center',size:22,w:700,color:C.ch3});K.text(c,lbl,qx,qy-21<mt+16?qy+33:qy-21,{align:'center',size:16,w:700,color:C.ch3,halo:4})}
   K.dot(c,px,py,11,'#000',an?C.ch3:'#fff');K.dot(c,px,py,5,an?C.ch3:'#fff');c.restore();
   const A={x:small?38:52,y:mt+mh+26,w:0,h:0,x0:0,x1:T,y0:-115,y1:-55};A.w=w-A.x-(small?10:18);A.h=h-A.y-38;const ax=K.axes(c,{...A,xt:small?[0,60,120,180]:[0,30,60,90,120,150,180],yt:[-100,-80,-60],fy:y=>K.fmt(y,0),yl:'level, dBm',xl:'seconds'});geo={ax,A};c.save();c.beginPath();c.rect(A.x,A.y,A.w,A.h);c.clip();
   d.C.forEach((q,i)=>{c.beginPath();d.R.forEach((z,k)=>{const y=ax.Y(z.lv[i]);k?c.lineTo(ax.X(k),y):c.moveTo(ax.X(k),y)});c.strokeStyle=['#45d2ff66','#46e08c66','#b9c3cc66'][i];c.lineWidth=1.5;c.stroke()});
   for(let k=1;k<=T;k++){const a=d.R[k-1],b=d.R[k];c.beginPath();c.moveTo(ax.X(k-1),ax.Y(a.p));c.lineTo(ax.X(k),ax.Y(b.p));c.strokeStyle=b.cell<0?C.ch3:C.ch1;c.lineWidth=3;c.stroke();if(a.id!==b.id)K.line(c,ax.X(k),A.y,ax.X(k),A.y+A.h,'#ffffff30',1,[3,4])}
   K.line(c,ax.X(st.t),A.y,ax.X(st.t),A.y+A.h,'#fff',1.5);K.dot(c,ax.X(st.t),ax.Y(o.p),5,'#fff');c.restore();
   rig.say('Time '+st.t+' seconds, '+o.rat+', cell '+cell(o)+', level '+K.fmt(o.p)+' decibel-milliwatts')}
  const rig=new K.Rig(ctx.host,{title:'Drive test',aria:'Trip plan and a chart of the cell levels',draw,run:{get:()=>st.run,set:x=>st.run=x,on:'Stop',offt:'Drive'},
   keys:[{id:'time',label:'Time',val:()=>st.t+' s',param:{name:'Time since the start of the trip',min:0,max:T,step:1,big:10,unit:'s',d:0,get:()=>st.t,set:x=>{st.t=x}}},
    {id:'jump',label:'To handover',press:()=>{let k=st.t+2;while(k<=T&&d.R[k].id===d.R[k-1].id)k++;if(k>T){k=1;while(k<=T&&d.R[k].id===d.R[k-1].id)k++}st.t=Math.max(0,k-1);st.run=false;rig.pick('time')}},
    {id:'back',label:'To start',press:()=>{st.t=0;rig.pick('time')}}],
   record:{small:'phone reading · R',fn:()=>{const o=d.R[st.t];if(ctx.rows.some(r=>r.t===o.t))return rig.toast('This second is already recorded.');return ctx.add({t:o.t,rat:o.rat,id:o.id,z:o.z,p:o.p,q:o.q,n:o.n,enc:o.enc})}}});
  K.pointer(rig.canvas,{down:(x,y)=>geo&&y>geo.A.y-6,move:x=>{st.run=false;st.t=K.clamp(Math.round(geo.ax.ix(x)),0,T);rig.pick('time');rig.redraw()},hover:(x,y)=>geo&&y>geo.A.y-6?'crosshair':'default'});rig.play(12);return rig}
};
(root.LABS=root.LABS||{})[4]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
