
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const TECH={ble:'Bluetooth Low Energy',lora:'LoRaWAN',zb:'Zigbee',th:'Thread'},TS=['ble','lora','zb','th'];
const tm=(t,u)=>u==='min'?K.fmt(t/60,2)+' min':K.fmt(t,2)+' s';
function make(v){
 const r=K.rng(v*2711+9),tech=TS[(v-1)%4],PL={ble:[.8,1,1.25,.5,1.5,2],lora:[600,300,900,480,720,1200,360],zb:[10,5,15,7.5,20,12,25],th:[60,30,120,45,90,75]}[tech],P=PL[Math.floor((v-1)/4)%PL.length],N=12,c0=K.int(r,1200,64000),hx=n=>Array.from({length:n},()=>K.hex(K.int(r,0,255))).join(' ');
 const lost=new Set([K.int(r,2,4)]);if(v%3)lost.add(K.int(r,6,9));const jit={ble:.01,lora:.004*P,zb:.02*P,th:.01*P}[tech];
 const ad=[0xc0|K.int(r,0,63),...Array.from({length:5},()=>K.int(r,0,255))].map(x=>K.hex(x)).join(':'),dev='0x'+K.hex(0x01000000+K.int(r,0,0xffffff),8),pan='0x'+K.hex(K.int(r,0x1000,0xfffe),4),sh='0x'+K.hex(K.int(r,0x1000,0xf000),4),rl='0x'+K.hex(K.int(r,1,58)*1024+K.int(r,1,9),4),ch=[15,20,25][v%3],sf=K.int(r,7,11),key={ble:['Access Address','PDU type','Service Data UUID'],lora:['Modulation','MHDR','DevAddr','FCnt'],zb:['Profile','Cluster'],th:['RLOC16','6LoWPAN','UDP port']}[tech];
 const fields=(c,k)=>tech==='ble'?[['Channel',[37,38,39][k%3]+', '+[2402,2426,2480][k%3]+' MHz'],['Access Address','0x8E89BED6'],['PDU type','ADV_NONCONN_IND'],['Device address',ad],['Service Data UUID','0xFCD2'],['Counter',String(c)],['Data',hx(4)+', encrypted'],['Authentication code',hx(4)]]
  :tech==='lora'?[['Frequency',['868.1','868.3','868.5'][k%3]+' MHz'],['Modulation','LoRa, SF'+sf+', 125 kHz'],['MHDR','0x40, Unconfirmed Data Up'],['DevAddr',dev],['FCnt',String(c)],['FPort','10'],['Data',hx(6)+', encrypted'],['Authentication code',hx(4)]]
  :tech==='zb'?[['Channel',ch+', '+(2405+5*(ch-11))+' MHz'],['PAN ID',pan],['Short address',sh],['Profile','0x0104, Home Automation'],['Cluster','0x0402, temperature'],['NWK frame counter',String(c)],['Data',hx(4)+', encrypted'],['Authentication code',hx(4)]]
  :[['Channel',ch+', '+(2405+5*(ch-11))+' MHz'],['PAN ID',pan],['RLOC16',rl],['6LoWPAN','compressed IPv6 header'],['UDP port','5540, Matter'],['MAC frame counter',String(c)],['Data',hx(8)+', encrypted'],['Authentication code',hx(4)]];
 const F=[],s0=-62-K.int(r,0,10);let t=P*(.25+r()*.4);for(let k=0;k<N;k++){if(!lost.has(k))F.push({t:t+(tech==='ble'?r()*jit:(r()-.5)*jit),c:c0+k,s:s0+Math.round(K.gauss(r)*1.5),f:fields(c0+k,k)});t+=P}
 const src=F[K.int(r,1,3)],at=F.findIndex(x=>x.t>P*(6.6+r()*2)),a=F[at-1],b=F[at],R={t:a.t+(b.t-a.t)*(.3+r()*.35),c:src.c,s:s0+K.int(r,9,14),f:src.f.map(x=>x.slice()),rep:true};F.push(R);F.sort((x,y)=>x.t-y.t);F.forEach((x,i)=>x.no=i+1);
 return{v,tech,P,F,lost:lost.size,rep:R.no,src:src.no,u:tech==='lora'?'min':'s',T:N*P,key,cn:{ble:'Counter',lora:'FCnt',zb:'NWK frame counter',th:'MAC frame counter'}[tech]}}

const clean=(d,r)=>{const a=d.F[r.a-1],b=d.F[r.b-1];return a&&b&&!a.rep&&!b.rep&&Math.abs(a.c-b.c)===1};


const mine=(d,r)=>{if(r.k==='dt'){const a=d.F[r.a-1],b=d.F[r.b-1];return!!a&&!!b&&K.near(Math.abs(b.t-a.t),r.dt,.002)}const f=d.F[r.no-1];return!!f&&f.f.some(q=>q[0]===r.name&&q[1]===r.val)};
const pairs=(d,R)=>{const m=new Map;for(const r of R)if(r.k==='dt'&&(Math.abs(r.b-r.a)===1||clean(d,r)))m.set(Math.min(r.a,r.b)+'-'+Math.max(r.a,r.b),r);return[...m.values()]};
const lab={n:3,make,
 cols:[[r=>r.k==='dt'?'frames '+r.a+' and '+r.b:'frame '+r.no,'Frames'],[r=>r.k==='dt'?'interval, s':r.name,'Quantity'],[r=>r.k==='dt'?+r.dt.toFixed(3):r.val,'Value']],
 local(r,d){if(r.k!=='f'||mine(d,r))return r;const f=d.F[r.no-1],x=f&&f.f[r.j];return x&&K.sig(x[1])===K.sig(r.val)?{...r,name:x[0],val:x[1]}:r},
 row:(r,d)=>r.k==='dt'?{t:'Interval between frames '+r.a+' and '+r.b,d:tm(r.dt,d.u)}:{t:'Field of frame '+r.no+': '+r.name,d:r.val},
 check(v,s,d=make(v)){
  const R=s.rows.filter(r=>mine(d,r)),a=s.ans,D=R.filter(r=>r.k==='dt'&&clean(d,r)),U=new Set(D.map(r=>Math.min(r.a,r.b))),Fk=new Set(R.filter(r=>r.k==='f'&&d.key.includes(r.name)).map(r=>r.name)),P=K.num(a.P)*(d.u==='min'?60:1),V=pairs(d,R),fine=V.length>=3&&K.near(K.median(V.map(r=>r.dt)),d.P,.05*d.P);
  return [
   {id:'dt',s:'measure',k:'m',name:'Three intervals between adjacent frames',ok:U.size>=3||fine||null,note:V.length>=3&&U.size<3&&!fine?'Most of the intervals are distorted by a loss or a foreign frame. Add one more pair.':V.length?'Different adjacent pairs: '+V.length+'.':R.some(r=>r.k==='dt')?'There are other frames between the recorded ones. Take adjacent frames.':null},
   {id:'fl',s:'measure',k:'m',name:'Two fields specific to this technology only',ok:Fk.size>=2||null,note:Fk.size?'Specific fields: '+Fk.size:null},
   {id:'P',s:'analyse',k:'a',name:'Transmission period',ok:a.P?K.near(P,d.P,.05*d.P):null,say:K.near(P,2*d.P,.1*d.P)?'This is a doubled period: one more frame was lost in between.':d.u==='min'&&K.near(K.num(a.P),d.P,.05*d.P)?'The answer is needed in minutes.':'Take the middle value of the three intervals.',want:d.u==='min'?K.fmt(d.P/60,0)+' min':K.fmt(d.P,2)+' s'},
   {id:'lost',s:'analyse',k:'a',name:'Number of lost frames',ok:a.lost!=null&&a.lost!==''?K.num(a.lost)===d.lost:null,say:'Compare the counters of adjacent frames. If the value jumped by 2, one frame was not received.',want:String(d.lost)},
   {id:'tech',s:'analyse',k:'a',name:'Device technology',ok:a.tech?a.tech===d.tech:null,say:'Compare the field names: DevAddr – LoRaWAN, RLOC16 – Thread, profile and cluster – Zigbee, Access Address – BLE.',want:TECH[d.tech]},
   {id:'rep',s:'defend',k:'d',name:'Number of the replayed frame',ok:a.rep?K.num(a.rep)===d.rep:null,say:K.num(a.rep)===d.src?'This is the original. Look for its copy, which arrived later.':'Look for a frame whose counter has already appeared.',want:'No. '+d.rep},
   {id:'how',s:'defend',k:'d',name:'The rule that rejects the replay',ok:a.how?a.how==='cnt':null,say:'The address in the copy is correct, and the level depends on the location. What is always old in a copy?',want:'checking the counter together with the authentication code'},
   {id:'reset',s:'defend',k:'d',name:'Consequence of a counter reset',ok:a.reset?a.reset==='rej':null,say:'The new values will be lower than the last accepted one.',want:'frames will be rejected until the sensor session is restored'}]},
 solve(v){const d=make(v),R=[],G=d.F.filter(x=>!x.rep);for(let i=1;i<G.length&&R.length<3;i++)if(G[i].c-G[i-1].c===1)R.push({i:R.length+1,k:'dt',a:G[i-1].no,b:G[i].no,dt:+(G[i].t-G[i-1].t).toFixed(3)});for(const n of d.key.slice(0,2))R.push({i:R.length+1,k:'f',no:1,j:G[0].f.findIndex(x=>x[0]===n),name:n,val:G[0].f.find(x=>x[0]===n)[1]});return{rows:R,ans:{guess:'hint',P:d.u==='min'?K.fmt(d.P/60,0):K.fmt(d.P,2),lost:String(d.lost),tech:d.tech,rep:String(d.rep),how:'cnt',reset:'rej',text:'The field '+R[3].name+' = '+R[3].val+' points to the technology. The period is stable, but that gives no reason to trust the device: its frame can be replayed.'}}},
 evidence:(v,s,d)=>[...s.rows.filter(r=>r.k!=='dt'||clean(d,r)).map(r=>r.k==='dt'?tm(r.dt,d.u):r.val),s.ans.P&&s.ans.P+' '+d.u,TECH[s.ans.tech]],
 know:['The technology is recognized by the exchange fields, not by the name or address of the device: an address is easy to copy.','The period is estimated by the median of the intervals. A single double interval usually means a lost frame.','The frame counter grows with every transmission. The receiver must reject a value that is not greater than the last accepted one.'],
 about:'At the top is the timeline: each bar is one received frame, its height shows the level. Two cursors measure the interval. Below are the fields of the frame under the first cursor.',
 steps:{
  predict:{title:'Who is transmitting?',text:()=>'<p>A receiver on the site hears an unknown device. It sends short frames from a single address. The officer on duty says, “The address is familiar, so this is our sensor.”</p>',
   inputs:[{id:'guess',type:'pick',label:'What does a familiar address prove?',opts:[['yes','This really is our sensor'],['hint','Only that someone is transmitting this address'],['no','This is definitely an attacker']]}]},
  measure:{title:'Measure the rhythm and find the features',text:()=>'<ul><li>The cursors are already on two <b>adjacent</b> frames: record the interval. You need three different pairs; <span class="k">Next pair</span> steps through them.</li><li>Look through the frame fields. Press a field and record <b>two</b> that occur in only one of the technologies in this set: LoRaWAN, Thread, Zigbee or BLE.</li></ul>',where:['rec','pair'],
   hints:['Cursor 1 and cursor 2 are selected with the keys. “Next pair” moves both one frame further.','A channel or an authentication code exists in many technologies. Look for distinctive names: DevAddr, RLOC16, Access Address, cluster.'],
   after:d=>'<b>You have both the rhythm and the features</b>At the next step, find out whether all transmitted frames reached the receiver.'},
  analyse:{title:'Build the profile',text:d=>'<p>Take the period as the <b>middle value</b> of your intervals: then one distorted interval will not spoil the result. To count the losses, look at the <b>'+d.cn+'</b> field in adjacent frames: the device increases it by one each time, even if the frame was lost on the way.</p>',where:'a',
   inputs:d=>[{id:'P',label:'Transmission period',unit:d.u},{id:'lost',label:'How many frames of the device were not received between the first and the last one?',unit:''},{id:'tech',type:'pick',label:'Technology',opts:TS.map(t=>[t,TECH[t]])}],
   hints:['Sort the intervals by size and take the one in the middle. An interval twice as long appeared where a frame was lost.','Losses are visible where the counter jumps by 2. For now, skip the frame with an old counter value.','Distinctive fields: DevAddr and FCnt – LoRaWAN; RLOC16 and compressed IPv6 – Thread; profile and cluster – Zigbee; Access Address – BLE.'],
   solution:d=>TECH[d.tech]+', period '+(d.u==='min'?K.fmt(d.P/60,0)+' min':K.fmt(d.P,2)+' s')+', lost: '+d.lost+'.',
   after:d=>'<b>'+TECH[d.tech]+'</b>A stable rhythm and the fields describe the type of device. Still, they do not prove that this device created every frame.'},
  defend:{title:'Catch the replay',text:d=>'<p>Someone recorded one of the frames and transmitted it again. The address and the authentication code in the copy are correct, because it is the same frame.</p><ul><li>Find the frame in which <b>'+d.cn+'</b> has already appeared before.</li><li>Turn on <span class="k">Protection</span> and see which frames the instrument rejects.</li></ul>',where:['a','guard'],
   inputs:[{id:'rep',label:'Number of the replayed frame',unit:''},{id:'how',type:'pick',label:'Which rule will reject the replay and let genuine frames through?',opts:[['addr','Accept only familiar addresses'],['cnt','Verify the authentication code and reject a frame if the counter has not grown'],['rssi','Reject frames with an unusually high level']]},{id:'reset',type:'pick',label:'The sensor’s battery was replaced and its counter started from zero. What will happen with the protection?',opts:[['ok','Nothing, frames will still be accepted'],['rej','Frames will be rejected until the sensor session is restored'],['off','The protection will switch itself off']]}],
   hints:['Step through the frames with the knob and watch the counter: it must only grow.','A copy usually has a different level because it is transmitted from another place. But the level alone proves nothing.','The counter is protected by the authentication code, so it cannot be changed in the copy without being noticed.'],
   solution:d=>'Frame '+d.rep+' has the same counter as frame '+d.src+'.',
   after:d=>'<b>Protection has a price</b>The counter check rejects the replay but demands order: after a battery replacement the sensor session has to be restored, otherwise genuine readings will be lost too.'+(d.tech==='lora'?' With OTAA the sensor joins again and receives new session keys. With ABP the counter must be kept in the sensor’s memory. If it is lost, the administrator sets new session keys.':'')},
  conclude:{title:'Conclusion',text:()=>'<p>Explain in 2–3 sentences which fields pointed to the technology, and why knowing the technology does not yet give a reason to trust the device.</p>',
   inputs:[{id:'text',type:'area',label:'Your conclusion',note:'Rely on your entries. Press a value to insert it into the text.',ph:'The technology is indicated by the fields …'}],
   hints:['Name one recorded field and its value.','Explain the difference between “recognized the type” and “verified the authenticity”.'],
   after:'<b>On a real bench</b>With Ubertooth One you can read the advertising frames of your own BLE tag in the same way: address, name and interval. Record only your own devices.'}},
 mount(ctx){
  const {d}=ctx,C=K.C,h=K.h,st={a:1,b:2,f:null,g:false,z:1},n=d.F.length;ctx.st=st;let geo=null;
  const r=K.rng(d.v+500),noise=Array.from({length:70},()=>[r()*d.T,-92+r()*16]);
  const acc=(()=>{let m=-1;return d.F.map(x=>{const ok=x.c>m;if(ok)m=x.c;return ok})})();
  function draw(c,w,H){const small=w<520,hh=H*.5,m=small?10:16,A={x:m+26,y:small?76:84,w:w-2*m-30,h:hh-(small?112:124),x0:0,x1:d.T,y0:-100,y1:-40};const a=d.F[st.a-1],b=d.F[st.b-1],dt=Math.abs(b.t-a.t);
   K.text(c,'Between cursors',m,20,{size:15,color:C.dim});const q=K.text(c,tm(dt,d.u),m,small?52:56,{size:small?31:38,w:700,color:C.ch1});K.text(c,'frames '+st.a+' and '+st.b,m+q+14,small?52:56,{size:small?17:20});
   K.text(c,'received: '+n+' '+K.plural(n,'frame','frames','frames'),w-m,20,{align:'right',size:15,color:C.dim});if(st.g)K.text(c,'counter check is on',w-m,41,{align:'right',size:small?14:16,color:C.ch4});
   const min=d.u==='min',s=[.5,1,2,5,10,20,30,60,120,300,600,900,1200,1800].find(x=>d.T/x<=(small?5:9)*1)||3600,xt=[];for(let x=0;x<=d.T+.001;x+=s)xt.push(x);const ax=K.axes(c,{...A,xt,yt:[-80,-60],fx:x=>min?K.fmt(x/60,0):K.fmt(x,s<1?1:0),fy:y=>K.fmt(y,0),xl:min?'minutes':'seconds'});geo={ax,A};K.text(c,'dBm',A.x-7,A.y+6,{align:'right',size:14,color:C.dim});
   for(const [t,p] of noise)K.line(c,ax.X(t),A.y+A.h,ax.X(t),ax.Y(p),'#2f3a43',2);
   const xa=ax.X(a.t),xb=ax.X(b.t);c.fillStyle='#ffd60a1c';c.fillRect(Math.min(xa,xb),A.y,Math.abs(xb-xa),A.h);
   d.F.forEach((x,i)=>{const X=ax.X(x.t),on=i+1===st.a||i+1===st.b,rj=st.g&&!acc[i];c.fillStyle=rj?C.ch3:on?'#fff':C.ch1;c.fillRect(X-(small?2:3),ax.Y(x.s),small?4:6,A.y+A.h-ax.Y(x.s));if(!on)K.text(c,String(x.no),X,ax.Y(x.s)-5,{align:'center',size:15,w:700,color:rj?C.ch3:C.text});
    if(st.g){const y=A.y+A.h-9;K.dot(c,X,y,5,acc[i]?C.ch4:C.ch3,'#000')}});
   K.line(c,xa,A.y-3,xa,A.y+A.h,C.ch2,2);K.line(c,xb,A.y-3,xb,A.y+A.h,C.ch2,2,[5,4]);
   for(const i of new Set([st.a-1,st.b-1])){const x=d.F[i];K.text(c,String(x.no),ax.X(x.t),ax.Y(x.s)-5,{align:'center',size:15,w:700,color:st.g&&!acc[i]?C.ch3:'#fff',halo:6})}
   const nr=Math.abs(xb-xa)<20,sd=xb>=xa;K.tag(c,'1',xa+(nr?sd?-1:1:0),A.y-20,C.ch2,{align:nr?sd?'right':'left':'center',max:w-4,min:2});K.tag(c,'2',xb+(nr?sd?1:-1:0),A.y-20,C.ch2,{align:nr?sd?'left':'right':'center',max:w-4,min:2})}
  const rig=new K.Rig(ctx.host,{title:'IoT receiver',over:true,tall:true,aria:'Timeline of received frames',draw,
   keys:[{id:'a',label:'Cursor 1',val:()=>'frame '+st.a,param:{name:'Frame under the first cursor',min:1,max:n,step:1,big:3,unit:'',d:0,get:()=>st.a,set:x=>{st.a=x;show()}}},
    {id:'b',label:'Cursor 2',val:()=>'frame '+st.b,param:{name:'Frame under the second cursor',min:1,max:n,step:1,big:3,unit:'',d:0,get:()=>st.b,set:x=>{st.b=x;show()}}},
    {id:'pair',label:'Next pair',press:()=>{st.f=null;st.a=st.a>=n-1?1:st.a+1;st.b=st.a+1;show()}},
    {id:'guard',label:'Protection',val:()=>st.g?'counter':'off',on:()=>st.g,off:()=>ctx.step!=='defend'&&ctx.step!=='conclude',press:()=>{st.g=!st.g}}],
   record:{label:'Record',small:'interval · R',fn:()=>{if(st.f){const x=d.F[st.a-1].f.find(q=>q[0]===st.f);if(ctx.rows.some(r=>r.k==='f'&&r.name===x[0]&&r.val===x[1]))return rig.toast('This field is already recorded.');const ok=ctx.add({k:'f',no:st.a,j:d.F[st.a-1].f.indexOf(x),name:x[0],val:x[1]});if(ok){st.f=null;show()}return ok}
     if(st.a===st.b)return rig.toast('Put the cursors on different frames.');const a=Math.min(st.a,st.b),b=Math.max(st.a,st.b);if(ctx.rows.some(r=>r.k==='dt'&&r.a===a&&r.b===b))return rig.toast('This interval is already recorded.');const dt=d.F[b-1].t-d.F[a-1].t;const q={k:'dt',a,b,dt:+dt.toFixed(3)};return ctx.add(q,b-a>1&&!clean(d,q)?'Recorded, but there are other frames between these two. Adjacent frames show the period.':clean(d,q)?'':'Recorded. This interval does not look like the period. You will find out why in the analysis.')}},
   state:q=>{if(!q.rec)return;q.rec.firstChild.textContent=st.f?'Record the field':'Record the interval';q.rec.lastChild.textContent=st.f?st.f+' · R':'between cursors · R'}});
  rig.over.style.top='50%';rig.over.style.borderTop='2px solid #3b4751';const hd=h('div.pk-h'),tr=h('div.pk-t',{style:'border:0'});rig.over.append(hd,tr);
  function show(){const x=d.F[st.a-1];hd.replaceChildren(h('b','Frame '+x.no),h('span',tm(x.t,d.u)+', '+K.fmt(x.s,0)+' dBm'));tr.replaceChildren(...x.f.map(q=>h('button',{type:'button','aria-pressed':String(st.f===q[0]),onclick:()=>{st.f=st.f===q[0]?null:q[0];show();rig.refresh()}},h('span',q[0]),h('span.mono',q[1]))));rig&&rig.redraw();rig&&rig.say('Frame '+x.no+', '+d.cn+' '+x.c+', to the second cursor '+tm(Math.abs(d.F[st.b-1].t-x.t),d.u))}
  K.pointer(rig.canvas,{down:(x,y)=>geo&&y<geo.A.y+geo.A.h+30&&y>geo.A.y-24,move:(x)=>{const t=geo.ax.ix(x);let k=0;d.F.forEach((q,i)=>{if(Math.abs(q.t-t)<Math.abs(d.F[k].t-t))k=i});const p=rig.keys[rig.cur].id==='b'?'b':'a';if(st[p]!==k+1){st[p]=k+1;show();rig.refresh()}},hover:()=>'pointer'});
  show();rig.refresh();return rig}
};
(root.LABS=root.LABS||{})[3]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
