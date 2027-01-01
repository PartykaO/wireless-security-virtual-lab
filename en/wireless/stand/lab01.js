
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;

const make=v=>{const f=[868,2400,5200][(v-1)%3],P=5+(v+2)%14,n=[2,2.7,3.1,1.8,2.5,3,2.3,2.8,1.9,3.2,2.6,2.9,3.4][(v*2)%13],p1=P-20*Math.log10(4*Math.PI*f*1e6/299792458);return{v,f,P,n,p1,lev:(d,a=0)=>p1+a-10*n*Math.log10(Math.max(d,.5)),seed:v*131+3}};
const own=(R,d,a=0)=>{const x=R.filter(r=>K.near(r.d,d,.3)&&r.a===a);return x.length?x[x.length-1].p:NaN};
const good=(R,d,D)=>R.some(r=>r.a===0&&K.near(r.d,d,.3)&&K.near(r.p,D.lev(d),1.1));
const PT=[5,10,20,40];
const lab={n:1,make,
 cols:[['d','Distance, m'],['p','Level, dBm'],['N','Samples averaged'],['a','Power change, dB']],
 row:r=>({t:'Distance '+K.fmt(r.d,r.d%1?1:0)+' m, averaging '+r.N+(r.a?', power '+(r.a>0?'+':'')+K.fmt(r.a,0)+' dB':''),d:K.fmt(r.p)+' dBm',h:K.fmt(r.p)+' <em>dBm</em>'}),
 check(v,s,D=make(v)){
  const R=s.rows,a=s.ans,x=k=>K.num(a[k]),p5=own(R,5),p10=own(R,10),p20=own(R,20),p40=own(R,40);
  const xs=[],ys=[];for(const r of R)if(r.a===0&&r.d>=2&&K.near(r.p,D.lev(r.d),2)){xs.push(Math.log10(r.d));ys.push(r.p)}const nf=xs.length>2?-K.fit(xs,ys).b/10:NaN;
  const p60=own(R,60,0),d26=p20-p60;
  return [
   ...PT.map(d=>{const any=R.some(r=>r.a===0&&K.near(r.d,d,.3)),ok=good(R,d,D);return{id:'p'+d,s:'measure',k:'m',name:'Level at '+d+' m',ok:ok?true:any?false:null,say:'The reading deviated by chance. Turn on averaging of 50 and record it again.'}}),
   {id:'drop',s:'analyse',k:'a',name:'Level drop from 5 to 10 m',ok:a.drop?K.near(Math.abs(x('drop')),Math.abs(p5-p10),.26)||K.near(Math.abs(x('drop')),D.lev(5)-D.lev(10),.35):null,say:'Subtract the reading at 10 m from the reading at 5 m. Both numbers are negative.',want:Number.isFinite(p5-p10)?K.fmt(p5)+' − ('+K.fmt(p10)+') = '+K.fmt(p5-p10)+' dB':'the difference between your two readings'},
   {id:'n',s:'analyse',k:'a',name:'Path loss exponent n',ok:a.n?K.near(x('n'),D.n,.2)||K.near(x('n'),nf,.12):null,say:Math.abs(x('n'))>10?'This is the slope of the line per decade. Divide it by 10.':x('n')<0?'The path loss exponent is a positive number: only the slope has a minus sign.':'Turn on the line on the chart and divide the slope in decibels per decade by 10.',want:K.fmt(D.n)+' (about '+K.fmt(nf,2)+' in your measurements)'},
   {id:'marg',s:'analyse',k:'a',name:'Margin at 40 m relative to −80 dBm',ok:a.marg?K.near(x('marg'),p40+80,.26)||K.near(x('marg'),D.lev(40)+80,.35):null,say:'Subtract −80 from the reading at 40 m. If the level is below the threshold, the margin is negative.',want:Number.isFinite(p40)?K.fmt(p40)+' − (−80) = '+K.fmt(p40+80)+' dB':'the reading at 40 m plus 80'},
   {id:'f60',s:'defend',k:'m',name:'Level beyond the fence, 60 m, brought below −80 dBm',ok:R.some(r=>K.near(r.d,60,.6)&&(r.p<-80||D.lev(60,r.a)<-80)&&K.near(r.p,D.lev(60,r.a),1.6))||null,say:'Put the receiver at 60 m, change the power and record a reading below −80 dBm.'},
   {id:'d26',s:'defend',k:'a',name:'Level difference between 20 and 60 m',ok:a.d26?K.near(Math.abs(x('d26')),D.lev(20)-D.lev(60),.9)||K.near(Math.abs(x('d26')),d26,.26):null,say:'Take both readings at the same power and subtract the smaller from the larger.',want:K.fmt(D.lev(20)-D.lev(60))+' dB by the model, an error of up to 0.9 dB is allowed'},
   {id:'can',s:'defend',k:'d',name:'Is changing the power alone enough',ok:a.can?a.can===(D.lev(20)-D.lev(60)>10?'yes':'no'):null,say:'Change the power and watch the two lamps on the plan: is there a value at which the requirement is met at both 20 and 60 m?',want:D.lev(20)-D.lev(60)>10?'yes: the difference is more than 10 dB':'no: the difference is less than 10 dB'},
   {id:'enc',s:'defend',k:'d',name:'Protection against eavesdropping',ok:a.enc?a.enc==='enc':null,say:'A sensitive antenna can receive a weak signal too, and the network name is visible in other frames.',want:'WPA3 encryption with mandatory management frame protection'}]},
 solve(v){const D=make(v),R=[...PT,60].map((d,i)=>({i,d,p:+D.lev(d).toFixed(1),N:50,a:0})),a=Math.floor(-80.5-D.lev(60));R.push({i:9,d:60,p:+D.lev(60,a).toFixed(1),N:50,a});return{rows:R,ans:{guess:6,drop:K.fmt(R[0].p-R[1].p),n:K.fmt(D.n),marg:K.fmt(R[3].p+80),d26:K.fmt(R[2].p-R[4].p),can:D.lev(20)-D.lev(60)>10?'yes':'no',enc:'enc',text:'At 5 m the level was '+K.fmt(R[0].p)+' dBm, at 10 m it was lower. Indoors there are reflections and walls, so the model margin does not guarantee a link.'}}},
 evidence:(v,s)=>[...s.rows.map(r=>K.fmt(r.p)),s.ans.drop,s.ans.n,s.ans.marg,s.ans.d26],
 know:['The level falls linearly with the logarithm of distance: P(d) = P(1 m) − 10·n·lg d. In free space n = 2, in a long corridor slightly less, in built-up areas 3–4.','The link margin is the difference between the received level and the receiver sensitivity. Minus a minus: −65 − (−80) = 15 dB.','The instantaneous level jumps because of reflections. Averaging 50 samples reduces the spread about seven times.'],
 about:'The plan is at the top: the access point is on the left, the fence is 60 m away. You can drag the receiver. Below is a chart of your entries; its distance axis is logarithmic.',
 steps:{
  predict:{title:'Twice as far',text:D=>'<p>An administrator is moving a workstation from 5 to 10 meters away from the access point. He asks whether the signal will be strong enough and whether the network can be heard in the street.</p><p class="why">Your variant: a simulated radio link at '+K.group(D.f)+' MHz, transmitter '+D.P+' dBm.</p>',
   inputs:[{id:'guess',type:'range',label:'By how many decibels will the level fall when the distance grows from 5 to 10 m?',min:0,max:20,step:1,start:10,unit:'dB'}]},
  measure:{title:'Measure the level at four points',text:()=>'<ul><li>Turn on <span class="k">Averaging</span> 50: the instantaneous level jumps.</li><li>Record the reading at <b>5, 10, 20 and 40 m</b>. The knob moves the receiver; you can also drag it on the plan.</li></ul>',where:['avg','next','rec'],
   hints:['“Next point” puts the receiver at 5, 10, 20, 40 and 60 m in turn.','Wait until the instrument has collected all 50 samples, and only then record.'],
   after:(D,s)=>'<b>Compare with your prediction</b>You expected '+K.fmt(+s.ans.guess,0)+' dB. You will calculate the measured drop at the next step.'},
  analyse:{title:'Find the law',text:()=>'<p>The <span class="k">Line</span> key draws a line through your points. Its slope is shown in decibels per decade, that is, per tenfold increase in distance.</p>',where:'fit',
   inputs:[{id:'drop',label:'Level drop from 5 to 10 m',unit:'dB'},{id:'n',label:'Path loss exponent n',unit:'',note:'The instrument shows the slope k with its sign, so n = −k / 10.'},{id:'marg',label:'Margin at 40 m if the receiver sensitivity is −80 dBm',unit:'dB',neg:true}],
   hints:['To get the drop, subtract the reading at 10 m from the reading at 5 m: −48.2 − (−55.7) = 7.5 dB.','P(d) = P(1 m) − 10·n·lg d. At ten times the distance the level falls by 10·n decibels.','Margin = reading − (−80). If the reading is −92 dBm, the margin is −12 dB: the receiver will not hear the signal.'],
   solution:D=>'By the model: '+K.fmt(D.lev(5))+' dBm at 5 m, '+K.fmt(D.lev(10))+' dBm at 10 m, '+K.fmt(D.lev(40))+' dBm at 40 m.',
   after:(D,s)=>'<b>In the model, each doubling of the distance costs '+K.fmt(3.0103*D.n)+' dB</b>Your measurements: '+[0,1,2].map(i=>'from '+PT[i]+' to '+PT[i+1]+' m: '+K.fmt(own(s.rows,PT[i])-own(s.rows,PT[i+1]))+' dB').join(', ')+'. The small differences are measurement error; the law is the same. Your prediction was '+K.fmt(+s.ans.guess,0)+' dB.'},
  defend:{title:'Can the network be heard beyond the fence?',text:()=>'<p>Requirements for the site:</p><ul><li>at the workstation, <b>20 m</b>, no less than −70 dBm;</li><li>beyond the fence, <b>60 m</b>, below −80 dBm.</li></ul><p>Put the receiver at 60 m and record the level. Then use the <span class="k">Power</span> key to find a value, and record a reading that meets the requirement beyond the fence. The lamps on the plan show both requirements.</p>',where:['next','pow'],
   inputs:[{id:'d26',label:'Level difference between 20 and 60 m at the same power',unit:'dB'},{id:'can',type:'pick',label:'Can both requirements be met by changing only the power?',opts:[['yes','Yes, there is a value at which both lamps are lit'],['no','No, a directional antenna or another place for the access point is needed']]},{id:'enc',type:'pick',label:'An outside observer has taken an antenna with a gain of 15 dB. What will protect the data?',opts:[['hide','Hiding the network name'],['enc','WPA3 with mandatory management frame protection'],['low','Reducing the power by another 1 dB']]}],
   hints:['“Next point” has a 60 m position too. Record the level there without changing the power.','A power change shifts both levels equally. So only the difference between them matters.','The requirements are 10 dB apart: −70 and −80. If the level difference is smaller, no power will do.'],
   solution:D=>''+K.fmt(D.lev(20))+' dBm at 20 m, '+K.fmt(D.lev(60))+' dBm at 60 m. The difference is '+K.fmt(D.lev(20)-D.lev(60))+' dB, while the requirements are 10 dB apart.',
   after:D=>'<b>Power is not a cipher</b>'+(D.lev(20)-D.lev(60)>10?'In your variant the requirements are compatible. ':'In your variant power alone will not help. ')+'Still, a more sensitive antenna will hear the signal even farther away. So encryption protects the data, and reduced coverage only narrows the circle of observers.'},
  conclude:{title:'Conclusion',text:()=>'<p>Explain in 2–3 sentences how the level depends on distance, and why a margin calculated from the model does not yet guarantee a link in a real classroom.</p>',
   inputs:[{id:'text',type:'area',label:'Your conclusion',note:'Rely on your measurements. Press a value to insert it into the text.',ph:'When the distance grew from 5 to 10 m, the level …'}],
   hints:['Name two measured levels and the difference between them.','Recall what the model leaves out: walls, people, other transmitters, antenna rotation.'],
   after:'<b>On a real bench</b>Repeat the measurement with your own access point. Do not change the antenna orientation between points and take at least 50 samples at each.'}},
 enter(step,ctx){if(ctx.st){if(step!=='defend')ctx.st.a=0;ctx.rig.refresh();ctx.heat()}},
 mount(ctx){
  const {d:D}=ctx,C=K.C,r=K.rng(D.seed+Date.now()%1000),st={d:3,N:1,a:0,fit:false,run:true};ctx.st=st;let buf=[],hist=[],heatC=null,hk='';
  const reset=()=>{buf=[];hist=[]},sig=()=>{const x=D.lev(st.d,st.a)+K.gauss(r)*2.1;return x},cur=()=>buf.length?K.mean(buf.slice(-st.N)):NaN,full=()=>buf.length>=st.N;
  const W0=-24,W1=82;let last=0,G={};
  ctx.heat=()=>{hk=''};
  function heat(w,h){const k=w+'x'+h+'/'+st.a;if(k===hk)return heatC;hk=k;const cw=Math.ceil(w/5),ch=Math.ceil(h/5);heatC=heatC||document.createElement('canvas');heatC.width=cw;heatC.height=ch;const x=heatC.getContext('2d'),im=x.createImageData(cw,ch),s=(W1-W0)/w*5;for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){const px=W0+(i+.5)*s,py=(j+.5-ch/2)*s,q=K.clamp((D.lev(Math.hypot(px,py),st.a)+97)/72,0,1),k=Math.round(q*255)*3,o=(j*cw+i)*4;im.data[o]=K.lut[k]*.72;im.data[o+1]=K.lut[k+1]*.72;im.data[o+2]=K.lut[k+2]*.72;im.data[o+3]=255}x.putImageData(im,0,0);return heatC}
  function draw(c,w,h,t){
   if(st.run&&t-last>38){let k=K.clamp(Math.round((t-last)/40),1,25);last=t;while(k--){const x=sig();buf.push(x);if(buf.length>50)buf.shift();hist.push(x);if(hist.length>120)hist.shift()}}
   const small=w<520,m=small?10:16,top=small?64:72,mh=Math.round((h-top)*(small?.5:.54)),s=(w)/(W1-W0),X=x=>(x-W0)*s,cy=top+mh/2;G={s,X,cy,top,mh};
   const p=cur();K.text(c,'Distance',m,20,{size:15,color:C.dim});const a=K.text(c,K.fmt(st.d,st.d%1?1:0)+' m',m,small?52:56,{size:small?31:38,w:700,color:'#fff'}),x2=m+a+(small?18:34);
   K.text(c,'Level',x2,20,{size:15,color:C.dim});K.text(c,K.fmt(p)+' dBm',x2,small?52:56,{size:small?31:38,w:700,color:C.ch1});
   const sd=2.1/Math.sqrt(Math.min(buf.length||1,st.N));K.text(c,full()?'error ±'+K.fmt(sd)+' dB':'averaging '+buf.length+' / '+st.N,w-m,20,{align:'right',size:15,color:full()?C.dim:C.ch2});K.text(c,K.group(D.f)+' MHz, '+K.fmt(D.P+st.a,0)+' dBm',w-m,41,{align:'right',size:small?15:17});
   
   c.save();c.beginPath();c.rect(0,top,w,mh);c.clip();c.imageSmoothingEnabled=true;c.drawImage(heat(w,mh),0,top,w,mh);
   for(const q of PT){c.beginPath();c.arc(X(0),cy,q*s,0,7);c.strokeStyle='#ffffff38';c.lineWidth=1;c.stroke();if((q>5||!small)&&cy-q*s*.72-18>top)K.text(c,q+' m',X(0)+q*s*.72,cy-q*s*.72-3,{size:14,color:'#e9eef2',halo:3})}
   const d80=10**((D.p1+st.a+80)/(10*D.n));c.beginPath();c.arc(X(0),cy,d80*s,0,7);c.strokeStyle=C.ch2;c.lineWidth=2;c.setLineDash([7,5]);c.stroke();c.setLineDash([]);
   c.fillStyle='#ffffff14';c.fillRect(X(60),top,w-X(60),mh);K.line(c,X(60),top,X(60),top+mh,'#fff',2,[2,6]);K.line(c,X(60)+3,top,X(60)+3,top+mh,'#fff',1);
   c.save();c.translate(X(60)+17,top+mh-10);c.rotate(-Math.PI/2);K.text(c,'fence, 60 m',0,0,{size:15,color:'#fff',halo:3});c.restore();if(!small)K.text(c,'street',X(71),top+20,{align:'center',size:16,color:'#fff',halo:3});
   
   const wx=X(19.4),wy=cy+4.8*s,def=ctx.step==='defend',l20=D.lev(20,st.a),l60=D.lev(60,st.a);c.fillStyle='#fff';c.fillRect(wx-8,wy-6,16,10);c.fillRect(wx-2,wy+4,4,4);if(!small||def)K.text(c,'workstation, 20 m',wx,wy+24,{align:'center',size:15,color:'#fff',halo:3});
   if(def){for(const [x,y,ok,s1] of[[wx,wy-20,l20>=-70,'≥ −70'],[X(60)-(small?26:34),cy-30,l60<-80,'< −80']]){K.dot(c,x-22,y-5,7,ok?C.ch4:C.bad,'#000');K.text(c,s1,x-11,y,{size:17,w:700,color:'#fff',halo:4})}}
   
   K.dot(c,X(0),cy,6,'#fff');for(const q of[11,17]){c.beginPath();c.arc(X(0),cy,q,-2.3,-.85);c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}
   
   const rx=X(st.d*Math.cos(st.th||0)),ry=cy+st.d*Math.sin(st.th||0)*s;G.rx=rx;G.ry=ry;K.line(c,X(0),cy,rx,ry,'#ffffffa0',1,[3,4]);K.dot(c,rx,ry,13,'#0009',C.ch1);K.dot(c,rx,ry,4,C.ch1);
   
   const r80=d80*s;if(r80<X(W1)-X(0)-10){const bw=48,OB=[[X(60)-4,top,X(60)+6,top+mh],[X(60),top+mh-98,X(60)+21,top+mh-6],[rx-15,ry-15,rx+15,ry+15],[wx-12,wy-10,wx+12,wy+10],[X(0)-19,cy-19,X(0)+19,cy+10]];if(!small)OB.push([X(71)-26,top+4,X(71)+26,top+26]);if(!small||def)OB.push([wx-60,wy+9,wx+60,wy+30]);if(def)OB.push([wx-36,wy-36,wx+34,wy-12],[X(60)-(small?26:34)-36,cy-48,X(60),cy-22]);for(const q of PT)if(q>5||!small)OB.push([X(0)+q*s*.72-2,cy-q*s*.72-16,X(0)+q*s*.72+32,cy-q*s*.72+2]);
    const free=(x,y,O)=>x>3&&x+bw<w-3&&y-14>top&&y+4<top+mh&&!O.some(o=>x<o[2]&&x+bw>o[0]&&y-13<o[3]&&y+3>o[1]);
    search:for(const O of[OB,OB.slice(1)])for(const u of[r80*.6,.3*mh,.2*mh,.38*mh,-.3*mh,-.2*mh,-.38*mh,.1*mh,-.1*mh,r80*.8,-r80*.8,r80*.95,-r80*.95])for(const k of[1,-1]){if(Math.abs(u)>r80*.96)continue;const x=X(0)+Math.sqrt(r80*r80-u*u)+(k>0?7:-7-bw),y=cy+u+5;if(free(x,y,O)){K.text(c,'−80 dBm',x,y,{size:15,color:C.ch2,halo:4});break search}}}
   c.restore();
   
   const A={x:small?40:54,y:top+mh+26,w:0,h:0,x0:2,x1:80,y0:Math.min(-100,Math.floor((D.lev(60)-6)/10)*10),y1:Math.ceil((D.lev(2)+4)/10)*10,log:true};A.w=w-A.x-(small?12:18);A.h=h-A.y-(small?38:40);const yt=[],ys=(A.y1-A.y0)/20>4||A.h*10/(A.y1-A.y0)<16?20:10;for(let y=Math.ceil(A.y0/ys)*ys;y<=A.y1;y+=ys)yt.push(y);
   const ax=K.axes(c,{...A,xt:[2,5,10,20,40,60],yt,fy:y=>K.fmt(y,0),yl:'dBm',xl:'distance, m'});c.save();c.beginPath();c.rect(A.x,A.y-8,A.w+1,A.h+8);c.clip();K.line(c,A.x,ax.Y(-80),A.x+A.w,ax.Y(-80),C.ch2,1.5,[7,5]);
   const R=ctx.rows.filter(q=>q.a===0&&q.d>=2),dx=ax.X(st.d);K.line(c,dx,A.y,dx,A.y+A.h,'#ffffff40',1,[3,4]);
   if(st.fit&&new Set(R.map(q=>q.d)).size>1){const F=K.fit(R.map(q=>Math.log10(q.d)),R.map(q=>q.p)),f=x=>F.a+F.b*Math.log10(x);K.line(c,ax.X(2),ax.Y(f(2)),ax.X(80),ax.Y(f(80)),'#fff',2);const y=ax.Y(f(26));K.text(c,K.fmt(F.b)+' dB per decade',Math.min(ax.X(14),A.x+A.w-150),Math.max(A.y+20,ax.Y(f(14))-14),{size:19,w:700,color:'#fff',halo:5})}
   if(buf.length)K.dot(c,dx,ax.Y(p),4,'#ffd60a88');for(const q of ctx.rows)if(q.d>=2)K.dot(c,ax.X(q.d),ax.Y(q.p),q.a?4:6,q.a?null:C.ch1,q.a?C.ch3:'#000');c.restore();
   if(!R.length)K.text(c,'your entries will appear here',A.x+A.w/2,A.y+A.h/2,{align:'center',size:18,color:C.dim});
   rig.say('Distance '+K.fmt(st.d)+' meters, level '+K.fmt(p)+' decibel-milliwatts')}
  const go=x=>{if(x!==st.d){st.d=x;reset()}},NP=[...PT,60];
  const rig=new K.Rig(ctx.host,{title:'Level meter',aria:'Site plan with the access point and the receiver, and a chart of level versus distance',draw,run:{get:()=>st.run,set:x=>st.run=x},
   keys:[{id:'dist',label:'Distance',val:()=>K.fmt(st.d,st.d%1?1:0)+' m',param:{name:'Distance to the access point',min:2,max:80,step:.5,big:5,unit:'m',d:1,get:()=>st.d,set:go}},
    {id:'next',label:'Next point',press:()=>{const i=NP.findIndex(x=>x>st.d+.01);st.th=0;go(NP[i<0?0:i]);rig.pick('dist')}},
    {id:'avg',label:'Averaging',val:()=>st.N===1?'off':st.N+' samples',on:()=>st.N>1,press:()=>{st.N=st.N===1?10:st.N===10?50:1}},
    {id:'fit',label:'Line',val:()=>st.fit?'shown':'hidden',on:()=>st.fit,press:()=>{if(!st.fit&&new Set(ctx.rows.filter(q=>q.a===0).map(q=>q.d)).size<2)return rig.toast('Record at least two points first.');st.fit=!st.fit}},
    {id:'pow',label:'Power',val:()=>(st.a>0?'+':'')+K.fmt(st.a,0)+' dB',off:()=>ctx.step!=='defend',param:{name:'Transmitter power change',min:-50,max:20,step:1,big:5,unit:'dB',d:0,get:()=>st.a,set:x=>{if(x!==st.a){st.a=x;reset()}}}}],
   record:{small:'average level · R',fn:()=>{if(!full())return rig.toast('The instrument is still averaging: '+buf.length+' of '+st.N+'.');return ctx.add({d:st.d,p:+cur().toFixed(1),N:st.N,a:st.a})}}});
  K.pointer(rig.canvas,{down:(x,y)=>y>G.top&&y<G.top+G.mh,move:(x,y)=>{const px=W0+x/G.s,py=(y-G.cy)/G.s,q=Math.hypot(px,py);let a=Math.atan2(py,px);if(Math.abs(a)<.09)a=0;st.th=a;go(K.clamp(Math.round(q*2)/2,2,80));rig.pick('dist');rig.refresh();rig.redraw()},hover:(x,y)=>y>G.top&&y<G.top+G.mh?'grab':'default'});
  rig.scr.classList.add('grab');rig.play(25);return rig}
};
(root.LABS=root.LABS||{})[1]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
