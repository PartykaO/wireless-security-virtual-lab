
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const FS=2000,MODS=['BPSK','QPSK','8PSK','16QAM'],F=(x,d=1)=>(x>0?'+':'')+K.fmt(x,d);
const F0=2440;


const HRS=[[8,18],[7,15],[22,5],[20,6]],MIC=[[8,18],[9,13],[14,20]],inH=(h,t)=>{const m=t[0]*60+t[1],a=h[0]*60,b=h[1]*60;return a<b?m>=a&&m<=b:m>=a||m<=b},hr=h=>h?K.pad(h[0])+':00–'+K.pad(h[1])+':00':'always';
const reg=d=>{const r=K.rng(d.v*4049+17),st=['none','time','ok'][d.v%3],R=[],r10=x=>Math.round(x/10)*10,s=Math.sign(d.fw-d.f1),h=HRS[K.int(r,0,3)],add=(who,a,b,h)=>R.push({who,lo:Math.min(r10(a),r10(b)),hi:Math.max(r10(a),r10(b)),h});
 let t;do t=[K.int(r,0,23),K.int(r,1,59)];while(inH(h,t)!==(st==='ok'));
 
 add('Telemetry',d.f1-(s<0?8:18),d.f2+(s>0?8:18),null);add('Data channel',d.f3-90,d.f3+90,null);
 if(st==='none')add('Gate sensor',d.fw+s*24,d.fw+s*(24+K.int(r,3,5)*10),h);else add('Gate sensor',d.fw-s*13,d.fw+s*K.int(r,16,27),h);
 const m=-d.fw;if(Math.abs(m-d.f3)>125)add('Microphone',m-20,m+20,st==='ok'?MIC.find(q=>!inH(q,t)):null);else add('Microphone',820,860,MIC[d.v%2]);
 return{st,t,at:K.pad(t[0])+':'+K.pad(t[1]),rows:R.sort((a,b)=>a.lo-b.lo)}};
const make=v=>{const d=base(v);d.reg=reg(d);d.fa=+(F0+d.fw/1000).toFixed(4);return d};
const base=v=>{const r=K.rng(v*7919+5),bin=FS/2048,b=K.int(r,-700,-330),f1=(b+.37)*bin,D=K.int(r,40,74)/10,s=r()<.5?-1:1;
 return {v,f1,f2:f1+D,D,fw:f1+s*K.int(r,38,66)+.3,f3:K.int(r,16,58)*10,mod:MODS[(v*3+Math.floor(v/4))%4],a1:.4,a2:.3,aw:.4*10**(-47/20),seed:v*31+7}};
const points=m=>({BPSK:[[1,0],[-1,0]],QPSK:[1,3,5,7].map(k=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]),'8PSK':Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]),'16QAM':[-3,-1,1,3].flatMap(a=>[-3,-1,1,3].map(b=>[a/Math.sqrt(10),b/Math.sqrt(10)]))})[m];
const lab={n:5,make,
 cols:[['f','Frequency offset, kHz'],['p','Level, dB'],['N','FFT points'],[r=>r.w==='hann'?'Hann':'rectangular','Window'],['g','Gain, dB']],
 row:r=>({t:'FFT '+r.N+', '+(r.w==='hann'?'Hann window':'rectangular window')+', gain '+r.g+' dB',d:F(r.f)+' kHz, '+K.fmt(r.p)+' dB',h:F(r.f)+' <em>kHz</em>'+K.fmt(r.p)+' <em>dB</em>'}),
 check(v,s,d=make(v)){
  const R=s.rows,a=s.ans,at=(f,t,q)=>R.some(r=>K.near(r.f,f,t)&&q(r)),x1=K.num(a.b1),x2=K.num(a.b2),D=K.num(a.D),w=K.num(a.fa),g=d.reg,row=g.rows.find(q=>d.fw>q.lo&&d.fw<q.hi);
  
  const l1=at(d.f1,.9,r=>r.N>=2048),l2=at(d.f2,.9,r=>r.N>=2048),fine=R.filter(r=>r.N>=2048).pop(),off=fine&&!K.near(fine.f,d.f1,.9)&&!K.near(fine.f,d.f2,.9)?''+F(fine.f)+' kHz is recorded, and it is not one of the two highest lines. Press “Next peak”.':l1!==l2?'One line is recorded. Press “Next peak” again and record the second one.':null;
  return [
   {id:'r1',s:'measure',k:'m',name:'Peak with 256 FFT points',ok:R.some(r=>r.N===256&&r.f>d.f1-9&&r.f<d.f2+9)||null},
   {id:'r2',s:'measure',k:'m',name:'First line of the pair with 2048 points or more',ok:l1||null,note:l1?null:off},
   {id:'r3',s:'measure',k:'m',name:'Second line of the pair with 2048 points or more',ok:l2||null,note:l1&&!l2?off:null},
   {id:'b1',s:'analyse',k:'a',name:'Grid step with 256 points',ok:a.b1?K.near(x1,7812.5,8):null,say:K.near(x1,7.8125,.02)?'This value is in kilohertz. Write it in hertz.':'Divide 2 000 000 Hz by the number of points.',want:'2 000 000 / 256 = 7812.5 Hz'},
   {id:'b2',s:'analyse',k:'a',name:'Grid step with 2048 points',ok:a.b2?K.near(x2,976.5625,1.6):null,say:K.near(x2,.9766,.01)?'This value is in kilohertz. Write it in hertz.':'There are eight times more points, so the step must be eight times smaller.',want:'2 000 000 / 2048 = 976.6 Hz'},
   {id:'D',s:'analyse',k:'a',name:'Spacing between the lines',ok:a.D?K.near(Math.abs(D),d.D,1.05):null,say:'Subtract the smaller frequency offset from the larger one. Take two entries made with 2048 points or more.',want:K.fmt(d.D)+' kHz (an error of up to 1 kHz is allowed)'},
   {id:'mod',s:'analyse',k:'a',name:'Modulation of the wide signal',ok:a.mod?a.mod===d.mod:null,say:'Count the clusters of points on the constellation: 2, 4, 8 or 16.',want:d.mod},
   {id:'w1',s:'defend',k:'m',name:'Weak line recorded at a gain of 27 dB or more',ok:at(d.fw,1.3,r=>r.g>=27)||null,say:'An entry of the weak line away from the pair is needed.'},
   {id:'w2',s:'defend',k:'m',name:'The same line recorded at a gain of 18 dB or less',ok:at(d.fw,1.3,r=>r.g<=18)||null,say:'Reduce the gain and record the same line again.'},
   {id:'art',s:'defend',k:'a',name:'Origin of the lines on both sides of the pair',ok:a.art?a.art==='imd':null,say:'Compare by how many decibels they fell when the gain was reduced by 12 dB.',want:'distortion of an overloaded receiver'},
   {id:'fa',s:'defend',k:'d',name:'Frequency of the real weak transmitter',ok:a.fa?K.near(w,d.fa,.003):null,say:K.near(w,F0-d.fw/1000,.004)?'The offset is negative, so the frequency is below 2440 MHz.':K.near(w,d.fw,2)||K.near(w,-d.fw,2)?'This is the offset in kilohertz. Divide it by 1000 and add it to 2440 MHz.':K.near(w,F0+d.fw,2)?'The offset is given in kilohertz. Divide it by 1000.':K.near(w,F0+(d.f2+d.D)/1000,.002)||K.near(w,F0+(d.f1-d.D)/1000,.002)?'This line disappears when the gain is reduced. Look for the one that stays.':K.near(w,F0+d.f1/1000,.002)||K.near(w,F0+d.f2/1000,.002)?'This is one of the two strong lines. You need the weak one, away from them.':K.near(w,d.fa,.006)?'Write it more precisely: three decimal places.':'You need the line that is visible at both gains, away from the pair. Add its offset divided by 1000 to 2440 MHz.',want:'2440 − '+K.fmt(-d.fw/1000,3)+' = '+K.fmt(d.fa,3)+' MHz'},
   {id:'reg',s:'defend',k:'d',name:'Transmitter status by the registry',ok:a.reg?a.reg===g.st:null,say:'Find the row whose limits contain the transmitter frequency. Then compare the hours with the time of the recording.',want:g.st==='none'?'no row contains this frequency':'row “'+row.who+'”, hours '+hr(row.h)+', recorded at '+g.at+': '+(g.st==='ok'?'permitted':'outside the permitted hours')},
   {id:'act',s:'defend',k:'d',name:'Duty officer’s action',ok:a.act?a.act===(g.st==='ok'?'note':'alarm'):null,say:a.act==='jam'?'Jamming without a permit is illegal and can stop the site’s own systems.':a.act==='skip'?'The level does not show distance: a hidden transmitter deliberately uses low power.':a.act==='alarm'?'The permit is valid, so there is no reason for an alarm.':'Transmitting without a permit or outside the hours is an event to be reported.',want:g.st==='ok'?'enter the reading into the log without an alarm':'save the recording, notify the person in charge and look for the source'}]},
 solve(v){const d=make(v),q=(f,N,g,i)=>{const b=FS/N;return{i,f:+(Math.round(f/b)*b).toFixed(3),p:-20,N,w:'hann',g}};return{rows:[q(d.f1,256,30,1),q(d.f1,2048,30,2),q(d.f2,2048,30,3),q(d.fw,4096,30,4),q(d.fw,4096,15,5)],ans:{guess:'one',b1:'7812.5',b2:'976.6',D:K.fmt(d.D),mod:d.mod,art:'imd',fa:K.fmt(d.fa,3),reg:d.reg.st,act:d.reg.st==='ok'?'note':'alarm',text:'With 2048 points two lines are visible, '+K.fmt(d.D)+' kHz apart. The weak line stays at a lower gain, so it is real. Its frequency is '+K.fmt(d.fa,3)+' MHz, recorded at '+d.reg.at+'.'}}},
 evidence:(v,s)=>[...s.rows.map(r=>F(r.f)),...s.rows.map(r=>K.fmt(r.f)),s.ans.D,s.ans.fa,s.ans.b2,s.ans.mod],
 know:['The frequency grid step is Δf = f<sub>s</sub> / N, where f<sub>s</sub> is the sampling rate and N is the number of FFT points. More points mean a longer recording and a finer step.','The Hann window reduces the leakage of a strong signal into neighboring frequencies but makes the line itself twice as wide.','When the gain is reduced by 1 dB, a real line falls by 1 dB, while a third-order distortion product falls by about 3 dB.','The on-air frequency equals the center frequency plus the offset. An offset in kilohertz is divided by 1000 before you add it to megahertz.','The level does not show distance. A weak signal may belong to a hidden transmitter nearby.'],
 about:'The upper chart is the spectrum: frequency runs horizontally, level vertically. Below it is the waterfall: new rows appear at the top. The yellow number is the marker reading.',
 steps:{
  predict:{title:'One line or two?',text:()=>'<p>The duty officer at a radio post sees one high peak in the spectrum. A colleague says that two transmitters operate side by side and the analyzer merges them.</p><p class="why">The receiver digitizes a 2 MHz band. At the moment the analyzer uses 256 points.</p>',
   inputs:[{id:'guess',type:'pick',label:'What will the analyzer show if it uses 2048 points instead of 256?',opts:[['two','Two separate lines'],['one','The same single peak'],['high','The same peak, but higher']]}]},
  measure:{title:'Separate the pair of lines',text:()=>'<ul><li>Press <span class="k">Next peak</span>: the marker will move to the highest line. Record it with <b>256</b> points.</li><li>Choose <b>2048</b> points or more and narrow <span class="k">Span</span> to 100 kHz.</li><li>Record <b>both</b> highest lines separately.</li></ul>',
   where:['peak','fft','span'],
   hints:['Each press of “Next peak” moves the marker to the next highest line.','If the lines still merge, check that 2048 points are really selected and turn on the Hann window.','The two highest lines stand side by side. There may be lower ones on both sides: we will return to them at the “Defend” stage.'],
   after:(d,s)=>'<b>There are two lines</b>'+(s.ans.guess==='two'?'Your prediction came true. ':'Your prediction was different, and that is exactly why a measurement is needed. ')+'The signals have not changed: only the instrument’s ability to tell them apart has.'},
  analyse:{title:'Calculate the resolution',text:()=>'<p>The sampling rate is 2,000,000 Hz. 2048 points are a longer piece of the recording: 1.024 ms instead of 0.128 ms. Padding 256 points with zeros would make the grid denser but would not separate the lines.</p><p>Take the distance between the lines from the log.</p><p>A wide signal is visible to the right of the center. The <span class="k">View</span> key opens its constellation: each point is one received symbol.</p>',where:'view',
   inputs:[{id:'b1',label:'Grid step with 256 points',unit:'Hz'},{id:'b2',label:'Grid step with 2048 points',unit:'Hz',note:'Round to one decimal place.'},{id:'D',label:'Spacing between the two lines',unit:'kHz'},{id:'mod',type:'pick',label:'Modulation of the wide signal',opts:[['BPSK','BPSK: 2 phase states'],['QPSK','QPSK: 4 phase states'],['8PSK','8PSK: 8 phase states'],['16QAM','16-QAM: 16 states, different amplitudes']]}],
   hints:['Δf = 2 000 000 / N. For 256 points this is several thousand hertz.','To get the spacing, subtract the offset of one line from the offset of the other. Do not lose the minus signs.','Count the separate clusters on the constellation. If they form a square grid, the amplitude changes too.'],
   solution:d=>'2 000 000 / 256 = 7812.5 Hz and 2 000 000 / 2048 = 976.6 Hz. The lines are at '+F(d.f1)+' and '+F(d.f2)+' kHz.',
   after:d=>'<b>Why 256 points were not enough</b>The lines are '+K.fmt(d.D)+' kHz apart, and the grid step with 256 points is 7.8 kHz. Both fell into neighboring points and merged. The modulation describes the way of transmitting but does not name the owner of the transmitter.'},
  defend:{title:'A foreign transmitter or a receiver error?',text:()=>'<p>At the maximum gain, weak lines have appeared. Some of them were born in the receiver itself. One belongs to a real transmitter.</p><ul><li>Find the weak line <b>away from the pair</b>, at a distance of 30–70 kHz. Record it.</li><li>Reduce <span class="k">Gain</span> by 12 dB or more and record the same line again.</li><li>Calculate its on-air frequency and check it against the site’s transmitter registry.</li></ul>',where:['win','gain','peak'],
   inputs:[{id:'art',type:'pick',label:'What are the lines on both sides of the pair, at the same spacing from it?',opts:[['tx','Two more transmitters'],['imd','Distortion of an overloaded receiver'],['noise','Random noise']]},{id:'fa',label:'Frequency of the real weak transmitter',unit:'MHz',note:'Three decimal places.',pre:d=>'<p class="note">Recorded at <b>'+d.reg.at+'</b>, receiver center frequency <b>2440\u00a0MHz</b>.</p><table class="reg"><tr><th>Registry</th><th>Frequencies, MHz</th><th>Hours</th></tr>'+d.reg.rows.map(q=>'<tr><td>'+q.who+'</td><td>'+K.fmt(F0+q.lo/1000,2)+'–'+K.fmt(F0+q.hi/1000,2)+'</td><td>'+hr(q.h)+'</td></tr>').join('')+'</table>'},{id:'reg',type:'pick',label:'What does the registry say about it?',opts:[['ok','Permitted: the frequency and the hours match'],['time','Conditions violated: the frequency is there, but the hours are different'],['none','Not in the registry: the frequency is not assigned to anyone']]},{id:'act',type:'pick',label:'What will the duty officer do?',opts:[['note','Enter the reading into the log without an alarm'],['alarm','Save the recording and the settings, notify the person in charge, look for the source'],['jam','Jam this frequency until the source is found'],['skip','Nothing: the signal is weak, so the source is far away']]}],
   hints:['The rectangular window smears the strong signal and hides the weak one. Turn on the Hann window and at least 2048 points.','Set the span to 500 kHz and press “Next peak” several times until the marker reaches the line that stands apart.','Reduce the gain from 30 to 15 dB. The line that fell by 15 dB is real. The lines on both sides of the pair fall three times faster and disappear.','An offset of −250 kHz is 2440 − 0.250 = 2439.750 MHz. Calculate your line in the same way.','First find the row in the registry by frequency, and only then compare the hours with the time of the recording.'],
   solution:d=>'The real line is at '+F(d.fw)+' kHz: it stays at a lower gain. The lines at '+F(d.f1-d.D)+' and '+F(d.f2+d.D)+' kHz were created by the overloaded receiver. The transmitter frequency is '+K.fmt(d.fa,3)+' MHz. '+(d.reg.st==='none'?'No row of the registry contains it, so the transmitter is reported.':d.reg.st==='time'?'The registry permits it at other hours, but the recording was made at '+d.reg.at+', so the transmitter is reported.':'The registry permits it at this time, so a log entry is enough.'),
   after:d=>'<b>Check before raising an alarm</b>The lines 2f₁ − f₂ and 2f₂ − f₁ disappeared together with the overload, while '+F(d.fw)+' kHz stayed. '+(d.reg.st==='none'?'It is not in the registry, so this is an event. A weak level is no comfort: a hidden transmitter deliberately uses low power.':d.reg.st==='time'?'The frequency is assigned, but for other hours. Perhaps the owner broke the conditions, or perhaps someone else used the frequency. Searching for the source will help to find out.':'The permit is valid, so there is no alarm. Still, a match with the registry does not prove who exactly is transmitting: anyone can occupy a frequency.')},
  conclude:{title:'Conclusion',text:()=>'<p>Explain in 2–3 sentences why some of the lines existed only in the receiver, which transmitter is real and whether it has a permit.</p>',
   inputs:[{id:'text',type:'area',label:'Your conclusion',note:'Rely on your measurements. Press a value to insert it into the text.',ph:'After the gain was reduced, …, therefore …'}],
   hints:['Name the transmitter frequency, the time of the recording and what happened to the lines after the gain was reduced.','Explain what a match with the registry does not prove. Recall which receiver parameters are written down so that another duty officer can repeat the measurement.'],
   after:'<b>On a real bench</b>Before comparing two spectra, fix the sampling rate, the number of points, the window and the gain. With HackRF One this is done with the options of the recording command.'}},
 files:ctx=>[{label:'I/Q recording, cf32',name:'Wireless-Lab5-V'+K.pad(ctx.v)+'.sigmf-data',type:'application/octet-stream',data:()=>new Blob([lab.iq(ctx.d,1<<17,30).buffer])},{label:'SigMF description of the recording',name:'Wireless-Lab5-V'+K.pad(ctx.v)+'.sigmf-meta',type:'application/json',data:()=>new Blob([lab.meta(ctx.d)])}],
 
 iq(d,n,g){const r=K.rng(d.seed+9),o=new Float32Array(2*n),G=10**((g-30)/20),L=[[d.a1,d.f1],[d.a2,d.f2],[d.aw,d.fw]].map(([a,f])=>[a,2*Math.PI*f/FS,r()*6.283]),w3=2*Math.PI*d.f3/FS,P=points(d.mod);let q=K.pick(r,P),nx=K.pick(r,P),p3=0;
  for(let i=0;i<n;i++){let x=0,y=0;for(const l of L){x+=l[0]*Math.cos(l[2]);y+=l[0]*Math.sin(l[2]);l[2]=(l[2]+l[1])%(2*Math.PI)}const k=i%16;if(!k){q=nx;nx=K.pick(r,P)}const u=k/16,e=u*u*(3-2*u),si=q[0]*(1-e)+nx[0]*e,sq=q[1]*(1-e)+nx[1]*e,cc=Math.cos(p3),ss=Math.sin(p3);p3=(p3+w3)%(2*Math.PI);x+=.05*(si*cc-sq*ss)+K.gauss(r)*.0011;y+=.05*(si*ss+sq*cc)+K.gauss(r)*.0011;x*=G;y*=G;const z=1-.24*Math.min(x*x+y*y,1.2);o[2*i]=x*z+K.gauss(r)*9e-5;o[2*i+1]=y*z+K.gauss(r)*9e-5}return o},
 meta:d=>JSON.stringify({global:{'core:datatype':'cf32_le','core:sample_rate':FS*1000,'core:version':'1.0.0','core:hw':'synthetic signal generator, no radio hardware','core:description':'Wireless Lab 5 variant '+d.v+', synthetic training recording'},captures:[{'core:sample_start':0,'core:frequency':2440000000}],annotations:[]},null,2),
 
 enter(step,ctx){if(ctx.st&&step!=='analyse')ctx.st.view='spec'},
 mount(ctx){
  const {d}=ctx,C=K.C,rnd=K.rng(d.seed),NB=new Float32Array(1<<16);for(let i=0;i<NB.length;i++)NB[i]=K.gauss(rnd);
  const st={N:256,w:'rect',g:30,m:0,c:0,span:2000,view:'spec',run:true},NS=[256,1024,2048,4096,8192],SP=[2000,500,100,40];
  let avg=null,avgN=0,wf=null,wctx=null,ph=[0,0,0],seen=[],sym=[];
  const pts=points(d.mod);
  const rnd2=K.rng(d.seed+1);
  function frame(){
   const N=st.N,re=new Float64Array(N),im=new Float64Array(N),g=10**((st.g-30)/20),win=K.windows[st.w](N),o=Math.floor(rnd2()*60000),o2=Math.floor(rnd2()*60000);
   const L=[[d.a1,d.f1],[d.a2,d.f2],[d.aw,d.fw]].map(([a,f],i)=>{const w=2*Math.PI*f/FS,p=rnd2()*6.283;return{c:a*Math.cos(p),s:a*Math.sin(p),dc:Math.cos(w),ds:Math.sin(w)}});
   const sp=16,w3=2*Math.PI*d.f3/FS;let ap=[0,0],p3=rnd2()*6.283,off=Math.floor(rnd2()*sp),q=K.pick(rnd2,pts),nx=K.pick(rnd2,pts);
   let ws=0;
   for(let i=0;i<N;i++){let x=0,y=0;for(const l of L){x+=l.c;y+=l.s;const t=l.c*l.dc-l.s*l.ds;l.s=l.c*l.ds+l.s*l.dc;l.c=t}
    const k=(i+off)%sp;if(k===0){q=nx;nx=K.pick(rnd2,pts)}const u=k/sp,e=u*u*(3-2*u),si=q[0]*(1-e)+nx[0]*e,sq=q[1]*(1-e)+nx[1]*e,cc=Math.cos(p3),ss=Math.sin(p3);p3+=w3;x+=.05*(si*cc-sq*ss);y+=.05*(si*ss+sq*cc);
    x+=NB[(o+i)&65535]*.0011;y+=NB[(o2+i)&65535]*.0011;x*=g;y*=g;const a=x*x+y*y,z=1-.24*Math.min(a,1.2);
    re[i]=(x*z+NB[(o2+3*i)&65535]*9e-5)*win[i];im[i]=(y*z+NB[(o+5*i)&65535]*9e-5)*win[i];ws+=win[i]}
   K.fft(re,im);const P=new Float64Array(N);for(let i=0;i<N;i++){const j=(i+N/2)%N;P[i]=(re[j]*re[j]+im[j]*im[j])/(ws*ws)}
   if(!avg||avg.length!==N){avg=P;avgN=1}else{avgN=Math.min(avgN+1,8);const a=1/avgN;for(let i=0;i<N;i++)avg[i]+=(P[i]-avg[i])*a}
   for(let i=0;i<24;i++){const c=K.pick(rnd2,pts),r=.07;sym.push([c[0]*1.02+K.gauss(rnd2)*r-c[1]*.04,c[1]*.98+K.gauss(rnd2)*r+c[0]*.04])}if(sym.length>700)sym.splice(0,sym.length-700);
   return P}
  const bin=()=>FS/st.N,idx=f=>K.clamp(Math.round(f/bin())+st.N/2,0,st.N-1),fr=i=>(i-st.N/2)*bin(),lev=f=>avg?K.dB(avg[idx(f)]):-120,x0=()=>st.c-st.span/2,x1=()=>st.c+st.span/2;
  const wipe=()=>{if(wctx){wctx.fillStyle='#000';wctx.fillRect(0,0,600,150)}};
  const reset=()=>{avg=null;seen=[];wipe();for(let i=0;i<4;i++)frame()};
  const clampC=()=>{const m=(FS-st.span)/2;st.c=K.clamp(st.c,-m,m)};
  function peaks(){if(!avg)return[];const a=Math.max(1,idx(x0())),b=Math.min(st.N-2,idx(x1())),fl=K.median(Array.from(avg.subarray(a,b+1),K.dB)),o=[];for(let i=a;i<=b;i++){const p=avg[i];if(p>=avg[i-1]&&p>avg[i+1]&&K.dB(p)>fl+9){const w=Math.max(2,Math.round(st.w==='hann'?2:1));let top=true;for(let j=Math.max(0,i-w);j<=Math.min(st.N-1,i+w);j++)if(avg[j]>p)top=false;if(top)o.push([fr(i),K.dB(p)])}}return o.sort((x,y)=>y[1]-x[1]).filter((p,i,A)=>!A.slice(0,i).some(q=>Math.abs(q[0]-p[0])<1.5*bin()))}
  let last=0;
  function draw(c,w,h,t){
   if(st.run&&(!avg||t-last>70)){last=t;const P=frame();if(st.view==='spec')fall(P)}else if(!avg)frame();
   if(st.view==='iq')return iq(c,w,h);
   const small=w<520,A={x:small?38:52,y:small?80:88,w:0,h:0,x0:x0(),x1:x1(),y0:-110,y1:0};A.w=w-A.x-(small?10:18);const H=h-A.y,wh=Math.round(H*(small?.3:.34));A.h=H-wh-46;
   const step=st.span>=2000?(small?500:200):st.span>=500?(small?100:50):st.span>=100?(small?20:10):5,xt=[];for(let f=Math.ceil(A.x0/step)*step;f<=A.x1;f+=step)xt.push(f);
   const ax=K.axes(c,{...A,xt,yt:[-100,-80,-60,-40,-20],fx:x=>F(x,0),fy:x=>K.fmt(x,0),yl:'dB relative to full scale'});
   c.save();c.beginPath();c.rect(A.x,A.y,A.w,A.h);c.clip();
   const i0=Math.max(0,idx(A.x0)-1),i1=Math.min(st.N-1,idx(A.x1)+1);c.beginPath();const px=A.w/(i1-i0);
   if(px>=.8)for(let i=i0;i<=i1;i++){const x=ax.X(fr(i)),y=ax.Y(Math.max(-112,K.dB(avg[i])));i===i0?c.moveTo(x,y):c.lineTo(x,y)}
   else{let lx=-1,mx=-200;for(let i=i0;i<=i1;i++){const x=Math.round(ax.X(fr(i)));mx=Math.max(mx,K.dB(avg[i]));if(x!==lx){lx<0?c.moveTo(x,ax.Y(mx)):c.lineTo(x,ax.Y(mx));lx=x;mx=-200}}}
   c.strokeStyle=C.ch1;c.lineWidth=1.6;c.lineJoin='round';c.stroke();c.lineTo(ax.X(fr(i1)),A.y+A.h);c.lineTo(ax.X(fr(i0)),A.y+A.h);c.fillStyle='#ffd60a1f';c.fill();
   const m=fr(idx(st.m)),l=lev(m),mx=ax.X(m),my=ax.Y(l);if(m>=A.x0&&m<=A.x1){K.line(c,mx,A.y,mx,A.y+A.h,'#ffffff66',1,[3,4]);c.beginPath();c.moveTo(mx,my-3);c.lineTo(mx-8,my-17);c.lineTo(mx+8,my-17);c.closePath();c.fillStyle='#fff';c.fill()}c.restore();
   if(wf){c.imageSmoothingEnabled=false;c.drawImage(wf,A.x,A.y+A.h+34,A.w,wh);c.strokeStyle=C.grid2;c.strokeRect(A.x+.5,A.y+A.h+34.5,A.w,wh);if(m>=A.x0&&m<=A.x1)K.line(c,mx,A.y+A.h+34,mx,A.y+A.h+34+wh,'#ffffff55',1,[3,4])}
   head(c,w,small,F(m)+' kHz',K.fmt(l)+' dB','Marker');
   K.text(c,'step '+K.fmt(bin()*1000,0)+' Hz',w-(small?10:18),small?58:62,{align:'right',size:small?15:17,color:C.dim});
   rig.say('Marker '+F(m)+' kilohertz, level '+K.fmt(l)+' decibels')}
  function head(c,w,small,a,b,t){const x=small?10:16;K.text(c,t,x,20,{size:15,color:C.dim});const q=K.text(c,a,x,small?50:56,{size:small?30:38,w:700,color:C.ch1});K.text(c,b,x+q+(small?14:22),small?50:56,{size:small?30:38,w:700,color:'#fff'});K.text(c,'center 2440 MHz',w-(small?10:18),20,{align:'right',size:15,color:C.dim});if(!small)K.text(c,(st.w==='hann'?'Hann window':'rectangular window')+', '+st.N+' points',w-18,41,{align:'right',size:17,color:C.text})}
  function fall(P){const W=600,H=150;if(!wf){wf=document.createElement('canvas');wf.width=W;wf.height=H;wctx=wf.getContext('2d');wctx.fillStyle='#000';wctx.fillRect(0,0,W,H)}
   wctx.drawImage(wf,0,0,W,H-1,0,1,W,H-1);const im=wctx.createImageData(W,1),a=x0(),s=st.span/W,fl=-104+st.g*.55;for(let x=0;x<W;x++){const i=Math.max(0,idx(a+x*s)),j=Math.max(i,idx(a+(x+1)*s)-1);let p=0;for(let k=i;k<=j;k++)if(P[k]>p)p=P[k];const v=K.clamp((K.dB(p)-fl)/72,0,1),q=Math.round(v*255)*3;im.data[x*4]=K.lut[q];im.data[x*4+1]=K.lut[q+1];im.data[x*4+2]=K.lut[q+2];im.data[x*4+3]=255}wctx.putImageData(im,0,0)}
  function iq(c,w,h){const s=Math.min(w-40,h-110),cx=w/2,cy=78+(h-100)/2,R=s/2;K.text(c,'Constellation of the signal near '+F(d.f3,0)+' kHz',16,28,{size:20,w:700,color:'#fff'});K.text(c,'frequency and phase aligned, 125 thousand symbols per second',16,48,{size:16,color:C.dim});
   for(const k of[-1,-.5,0,.5,1]){K.line(c,cx+k*R,cy-R,cx+k*R,cy+R,k?C.grid:C.grid2);K.line(c,cx-R,cy+k*R,cx+R,cy+k*R,k?C.grid:C.grid2)}c.fillStyle='#45d2ffb0';for(const p of sym)c.fillRect(cx+p[0]*R*.68-1.5,cy-p[1]*R*.68-1.5,3,3);K.text(c,'I',cx+R+6,cy+5,{size:17});K.text(c,'Q',cx-4,cy-R-6,{size:17})}
  const rig=new K.Rig(ctx.host,{title:'Spectrum analyzer',aria:'Spectrum and waterfall of a 2 MHz band',draw,
   run:{get:()=>st.run,set:x=>st.run=x},
   keys:[
    {id:'marker',label:'Marker',val:()=>F(fr(idx(st.m)))+' kHz',off:()=>st.view==='iq',param:{name:'Marker, offset from the center',get min(){return -FS/2},get max(){return FS/2-bin()},get step(){return bin()},get big(){return st.span/20},unit:'kHz',d:1,get:()=>fr(idx(st.m)),set:x=>{st.m=x;seen=[];if(x<x0()||x>x1()){st.c=x;clampC()}}}},
    {id:'peak',label:'Next peak',off:()=>st.view==='iq',press:()=>{const p=peaks();if(!p.length)return rig.toast('No peaks are visible in this span.');let q=p.find(x=>!seen.some(f=>Math.abs(f-x[0])<1.6*bin()));if(!q){seen=[];q=p[0]}seen.push(q[0]);st.m=q[0];rig.pick('marker')}},
    {id:'span',label:'Span',val:()=>st.span>=1000?'2 MHz':st.span+' kHz',off:()=>st.view==='iq',press:()=>{st.span=SP[(SP.indexOf(st.span)+1)%SP.length];if(st.span<FS)st.c=st.m;clampC();seen=[];wipe()}},
    {id:'center',label:'Center',val:()=>F(st.c,0)+' kHz',off:()=>st.view==='iq'||st.span===FS,param:{name:'Center of the span',min:-1000,max:1000,get step(){return st.span/50},get big(){return st.span/5},unit:'kHz',d:0,get:()=>st.c,set:x=>{st.c=x;clampC();seen=[];wipe()}}},
    {id:'fft',label:'FFT points',val:()=>String(st.N),off:()=>st.view==='iq',press:()=>{st.N=NS[(NS.indexOf(st.N)+1)%NS.length];reset()}},
    {id:'win',label:'Window',val:()=>st.w==='hann'?'Hann':'Rectangular',off:()=>st.view==='iq',press:()=>{st.w=st.w==='hann'?'rect':'hann';reset()}},
    {id:'gain',label:'Gain',val:()=>st.g+' dB',off:()=>st.view==='iq',param:{min:0,max:30,step:3,big:6,unit:'dB',d:0,get:()=>st.g,set:x=>{if(x!==st.g){st.g=x;reset()}}}},
    {id:'view',label:'View',val:()=>st.view==='spec'?'Spectrum':'Constellation',press:()=>{st.view=st.view==='spec'?'iq':'spec'}}],
   record:{small:'marker reading · R',fn:()=>{const f=fr(idx(st.m));if(ctx.rows.some(r=>K.near(r.f,f,.002)&&r.N===st.N&&r.w===st.w&&r.g===st.g))return rig.toast('This point is already recorded with these settings.');return ctx.add({f:+f.toFixed(3),p:+lev(f).toFixed(1),N:st.N,w:st.w,g:st.g})}},
   state:r=>{r.lock(st.view==='iq'?'Return to the spectrum':'');if(r.rec)r.rec.lastChild.textContent=st.view==='iq'?'only in the “Spectrum” view':'marker reading · R'}});
  K.pointer(rig.canvas,{down:(x,y)=>{if(st.view!=='spec')return false;const small=rig.s.w<520,ax=small?38:52,aw=rig.s.w-ax-(small?10:18);if(x<ax-8||x>ax+aw+8||y<60)return false;return{ax,aw}},move:(x,y,o)=>{const f=x0()+K.clamp((x-o.ax)/o.aw,0,1)*st.span;st.m=f;seen=[];rig.pick('marker');rig.refresh();rig.redraw()},hover:()=>st.view==='spec'?'crosshair':'default'});
  st.m=fr(idx(d.f3+90));for(let i=0;i<6;i++)frame();rig.refresh();rig.play(12);
  ctx.st=st;ctx.peaks=peaks;return rig}
};
(root.LABS=root.LABS||{})[5]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
