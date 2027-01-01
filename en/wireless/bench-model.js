/* Data models for the six benches. Every record is synthetic and reproducible from the variant number. */
const Bench=(()=>{
  function kit(v,k){
    let a=(v*2654435761+k*40503+977)>>>0;
    const r=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
    const int=(a,b)=>a+Math.floor(r()*(b-a+1)),norm=s=>s*(r()+r()+r()+r()+r()+r()-3)*1.41;
    return {r,int,norm,uni:(a,b)=>a+(b-a)*r(),pick:a=>a[int(0,a.length-1)],mix:a=>{for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]}return a}};
  }
  const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2},mean=a=>a.reduce((s,x)=>s+x,0)/a.length;

  /* ---- 1. Field survey: received level on a site with a fence ---- */
  function field(v){
    const k=kit(v,101),mhz=k.pick([868,2437,5745]),n=+k.uni(2.2,{868:3.5,2437:3,5745:2.7}[mhz]).toFixed(2),tx=mhz===5745?20:k.pick([10,13,16,20]),gain=k.int(0,3),fence=k.int(55,95);
    const at1=tx+gain-(20*Math.log10(mhz)-27.55),sens=Math.round(at1-10*n*Math.log10(fence))-k.int(5,14),waves=Array.from({length:6},()=>[k.uni(.02,.09),k.uni(.02,.09),k.uni(0,6.28),k.uni(.5,1.1)]);
    const shadow=(x,y)=>waves.reduce((s,[a,b,p,g])=>s+g*Math.sin(a*x+b*y+p),0);
    // x, y in metres from the transmitter; "shot" makes repeated readings differ.
    function read(x,y,shot){const d=Math.max(1,Math.hypot(x,y)),q=kit(v*1000+Math.round(x*7+y*13),200+shot);return {d:+d.toFixed(1),dBm:Math.round((at1-10*n*Math.log10(d)+shadow(x,y)+q.norm(.8))*10)/10}}
    return {v,mhz,n,tx,gain,sens,fence,at1,read};
  }
  function fit(points){
    const x=points.map(p=>Math.log10(p.d)),y=points.map(p=>p.dBm),mx=mean(x),my=mean(y),sxx=x.reduce((s,a)=>s+(a-mx)**2,0);
    if(sxx<1e-6)return null;const b=x.reduce((s,a,i)=>s+(a-mx)*(y[i]-my),0)/sxx,a=my-b*mx;
    return {a,n:-b/10,rms:Math.sqrt(mean(y.map((q,i)=>(q-a-b*x[i])**2)))};
  }
  const reach=(f,level)=>10**((f.a-level)/(10*f.n));

  /* ---- 6. Detector of an unauthorised transmitter: 200 windows, part of them empty ---- */
  function windows(v){
    const k=kit(v,106),shift=k.uni(-.04,.04),out=[];
    const make=(cls,lost)=>{
      const [mb,sb,md,sd]={own:[.34,.105,.64,.12],alien:[.59,.095,.53,.105],unknown:[.5,.085,.27,.095]}[cls];
      return {cls,bw:lost?null:+lim(mb+shift+k.norm(sb),.05,.95).toFixed(3),duty:lost?null:+lim(md+shift+k.norm(sd),.01,.99).toFixed(3),level:lost?null:-k.int(58,91)};
    };
    for(const part of ['train','test']){
      const n={own:k.int(33,37),alien:k.int(28,32)},set=[];n.unknown=88-n.own-n.alien;
      for(const c in n)for(let i=0;i<n[c];i++)set.push(make(c,false));
      const lostUnknown=k.int(3,6);for(let i=0;i<12;i++)set.push(make(i<lostUnknown?'unknown':k.pick(['own','alien']),true));
      out.push(...k.mix(set).map(o=>({...o,part})));
    }
    out.forEach((o,i)=>o.id='M'+String(i).padStart(3,'0'));
    return {v,rows:out,fn:k.pick([2,3,4,5]),fp:1};
  }
  const flag=(o,t)=>o.bw!==null&&o.duty<t.duty&&o.bw>=t.bw;
  function matrix(rows,t){
    const m={tp:0,fp:0,fn:0,tn:0,lost:0,lostPos:0};
    for(const o of rows){const pos=o.cls==='unknown';if(o.bw===null){m.lost++;if(pos)m.lostPos++;continue}const f=flag(o,t);m[f?(pos?'tp':'fp'):(pos?'fn':'tn')]++}
    m.precision=m.tp+m.fp?m.tp/(m.tp+m.fp):null;m.recall=m.tp+m.fn?m.tp/(m.tp+m.fn):null;m.through=m.tp/(m.tp+m.fn+m.lostPos);return m;
  }
  function bestRule(d,part='train'){
    const rows=d.rows.filter(o=>o.part===part);let best=null;
    for(let a=.1;a<=.8;a+=.01)for(let b=0;b<=.7;b+=.02){const t={duty:+a.toFixed(2),bw:+b.toFixed(2)},m=matrix(rows,t),cost=d.fn*m.fn+d.fp*m.fp;if(!best||cost<best.cost)best={t,cost,m}}
    return best;
  }

  /* ---- 7. Observation post: twelve 20 s episodes from three sensors ---- */
  // ac: confidence range, op: chance that the camera sees the object, mask: wind hides the harmonics, tool: engine at constant speed.
  const KINDS={
    video:{t:'drone',rf:['video','control'],ac:[.55,.9],op:.6,mask:.25},control:{t:'drone',rf:['control'],ac:[.45,.85],op:.5,mask:.3},silent:{t:'drone',rf:[],ac:[.6,.9],op:.75,mask:0},masked:{t:'drone',rf:[],ac:[.35,.55],op:1,mask:1},busy:{t:'drone',rf:['video','wifi'],ac:[.4,.8],op:.5,mask:.3},
    wifi:{t:'none',rf:['wifi'],ac:[.05,.25],op:0},car:{t:'none',rf:['wifi'],ac:[.6,.8],op:0,car:true},tool:{t:'none',rf:['wifi'],ac:[.6,.88],op:0,tool:true},bird:{t:'none',rf:[],ac:[.05,.2],op:1},bt:{t:'none',rf:['bt'],ac:[.05,.25],op:0},blind:{t:'unclear',rf:null,ac:[.08,.25],op:-1}
  };
  function post(v){
    const k=kit(v,107),kinds=k.mix(['video','control','silent','masked','busy','wifi','car','tool','bird','bt','blind',k.pick(['video','control','silent'])]);
    const eps=kinds.map((kind,i)=>{
      const d=KINDS[kind],seen=d.op<0?null:d.op===1?true:d.op===0?false:k.r()<d.op,masked=d.mask!==undefined&&k.r()<d.mask,drone=d.t==='drone';
      const tone=drone?k.int(140,240):d.tool?k.pick([100,117,133,150]):d.car?k.int(45,90):null;
      return {id:i+1,kind,truth:d.t,on:d.rf!==null,rf:d.rf||[],seed:v*100+i,ac:+(masked?k.uni(.33,.5):k.uni(...d.ac)).toFixed(2),
        tone,harm:drone&&!masked||!!d.tool,drift:drone&&!masked?k.int(9,24):d.tool?k.int(0,1):d.car?k.int(10,30):null,optical:seen,look:seen?(kind==='bird'?'bird':'frame'):null,start:k.int(1,5),stop:k.int(15,19),bw:k.pick([10,18]),f:k.pick([2420.5,2447,2456.5,2468])};
    });
    return {v,eps};
  }
  // Radio-only decision a careful operator could make from the waterfall.
  const radioOnly=e=>!e.on?'unclear':e.rf.some(x=>x==='video'||x==='control')?'drone':'none';
  function fall(e,cols=200,rows=100){
    const k=kit(e.seed,307),lv=new Float32Array(cols*rows),f0=2400,px=83.5/cols;
    for(let i=0;i<lv.length;i++)lv[i]=-96+k.norm(2.2);
    if(!e.on)return {lv:null,cols,rows};
    const put=(row,f,b,l)=>{for(let x=Math.max(0,Math.floor((f-b/2-f0)/px));x<=Math.min(cols-1,Math.floor((f+b/2-f0)/px));x++)if(row>=0&&row<rows)lv[row*cols+x]=Math.max(lv[row*cols+x],l+k.norm(1.6))};
    const span=[e.start*5,e.stop*5];
    for(const s of e.rf){
      if(s==='video')for(let r=span[0];r<span[1];r++)put(r,e.f,e.bw,-66);
      if(s==='control'){const grid=k.mix(Array.from({length:16},(_,i)=>2404+i*5));for(let r=span[0],h=0;r<span[1];r++)for(let j=0;j<2;j++)put(r,grid[h++%16],1.4,-62)}
      if(s==='wifi'){const f=k.pick([2412,2437,2462]);for(let r=0;r<rows;r++)if(k.r()<.4)put(r,f,17,-58-(k.r()<.3?9:0));}
      if(s==='bt')for(let r=0;r<rows;r++)if(k.r()<.8)for(let j=0;j<k.int(1,4);j++)put(r,k.int(2402,2480),1,-70);
    }
    return {lv,cols,rows};
  }

  /* ---- 8. Source classes from radio features; ranges follow table 2.1 of the manual ---- */
  const CLASSES=[['control','Control, frequency hopping',1],['telemetry','Telemetry',1],['analog','Analog video channel',1],['digital','Digital video channel',1],['wlan','Data transmission network',0],['personal','Personal device',0],['none','The radio method gives no answer',0]];
  const RANGE={control:[[.7,2],[55,500],[.03,.15],[1,4],[.55,.85]],telemetry:[[.2,.9],[20,85],[.01,.05],[3,9],[.5,.8]],analog:[[15,20],[0,0],[.95,1],[0,0],[.15,.62]],digital:[[10,21.5],[0,0],[.88,.99],[0,0],[.52,.95]],wlan:[[18.5,40],[0,0],[.6,.95],[0,3],[.7,.93]],personal:[[1,2],[1500,1700],[.02,.06],[.3,.7],[.45,.75]]};
  const FEATURES=[['bw','Bandwidth, MHz',2],['hops','Hops per second',0],['duty','Share of active time',3],['burst','Burst duration, ms',1],['flat','Spectrum flatness',2],['level','Level, dBm',0]];
  function sources(v){
    const k=kit(v,108),row=(cls,id)=>{
      const o={id,cls,level:-k.int(48,92)};if(cls==='none'){o.bw=o.hops=o.duty=o.burst=o.flat=o.level=null;o.why=k.pick(['control over optical fiber','autonomous flight','radio silence']);return o}
      ['bw','hops','duty','burst','flat'].forEach((f,i)=>{const [a,b]=RANGE[cls][i];o[f]=+k.uni(a,b).toFixed(FEATURES.find(x=>x[0]===f)[2])});return o};
    const build=(n,p,extra)=>{const list=[];CLASSES.forEach(([c])=>{const q=c==='none'?extra:n;for(let i=0;i<q;i++)list.push(c)});return k.mix(list).map((c,i)=>row(c,p+String(i).padStart(3,'0')))};
    return {v,train:build(13,'R',k.int(9,13)),test:build(7,'T',k.int(6,10))};
  }
  /* A rule list is evaluated from the top; each rule is {c:[[feature, op, value], …], cls}. */
  function classify(o,rules,otherwise){
    for(const r of rules){
      if(r.empty){if(o.bw===null)return r.cls;continue}
      if(o.bw!==null&&r.c.length&&r.c.every(([f,op,x])=>op==='<'?o[f]<x:o[f]>=x))return r.cls;
    }
    return o.bw===null?'?':otherwise;
  }
  function confusion(rows,rules,otherwise){
    const ids=CLASSES.map(c=>c[0]),m=Object.fromEntries(ids.map(a=>[a,Object.fromEntries([...ids,'?'].map(b=>[b,0]))]));let ok=0;
    for(const o of rows){const p=classify(o,rules,otherwise);m[o.cls][p]++;if(p===o.cls)ok++}
    const per=Object.fromEntries(ids.map(c=>{const tp=m[c][c],all=rows.filter(o=>o.cls===c).length,said=ids.reduce((s,a)=>s+m[a][c],0);return [c,{precision:said?tp/said:null,recall:all?tp/all:null}]}));
    return {m,per,acc:ok/rows.length};
  }
  const goodRules=[{empty:true,cls:'none'},{c:[['hops','>=',1000]],cls:'personal'},{c:[['hops','>=',70]],cls:'control'},{c:[['hops','>=',10]],cls:'telemetry'},{c:[['flat','<',.55]],cls:'analog'},{c:[['burst','<',.1]],cls:'digital'}];

  /* ---- 9. GNSS receiver log; proportions follow a real receiver under interference ---- */
  function gnss(v){
    const k=kit(v,109),type=v%3===0?'spoof':'jam',N=300,start=k.int(120,165),len=k.int(50,85),end=start+len,base=k.int(5400,5900),sat=[0,1,2,3,4,5,6].map(i=>48.6-i*.35+k.norm(.3)),rows=[];
    const drop=k.int(4,7),agcDrop=k.uni(.3,.45),shade=[k.int(45,75),k.int(9,14)],mix=k.mix([0,1,2,3,4,5,6]),shaded=mix.slice(0,3),blip=k.int(end+25,N-18),slope=k.uni(.7,1.5);
    for(let t=0;t<N;t++){
      const on=t>=start&&t<end,dark=t>=shade[0]&&t<shade[0]+shade[1],pop=t>=blip&&t<blip+2,edge=on?Math.min(1,(t-start+1)/3):0;
      const c=sat.map((s,i)=>{let x=s+k.norm(.35);if(on&&type==='jam')x-=edge*(drop+i*.12);if(on&&type==='spoof')x=49.6+k.norm(.2);if(dark&&shaded.includes(i))x-=9+k.norm(.8);return Math.round(x*10)/10});
      const used=on&&type==='jam'?Math.round(27-edge*k.int(6,9)):dark?k.int(21,23):27;
      rows.push({t,c,cn:+median(c).toFixed(1),agc:Math.round(base*(1-(on?edge*(type==='jam'?agcDrop:.1):0)-(pop?.2:0))),jam:Math.round(on?(type==='jam'?10+edge*k.int(39,44):k.int(12,17)):pop?k.int(30,36):k.int(8,11)),used,
        hacc:+(on&&type==='jam'?.29+edge*.25+k.norm(.01):dark?.36+k.norm(.02):.29+k.norm(.005)).toFixed(3),fix:'3D',diff:+(on&&type==='spoof'?1+slope*(t-start)+k.norm(.3):Math.abs(1+k.norm(.35))).toFixed(1),event:on?1:0});
    }
    return {v,type,start,end,shade,rows};
  }
  const SIGNALS=[['cn','C/N₀, median, dB-Hz','<'],['agc','AGC counter','<'],['jam','Jamming indicator','>='],['used','Satellites in the solution','<'],['hacc','Declared error, m','>='],['diff','Discrepancy with the odometer, m','>=']];
  function alarms(rows,s,op,x,hold){let run=0;return rows.map(r=>{const y=r[s];const hit=y!==null&&y!==undefined&&(op==='<'?y<x:y>=x);run=hit?run+1:0;return run>=hold})}
  function rate(rows,al){const ev=rows.map(r=>r.event),n=ev.filter(Boolean).length,hit=al.filter((a,i)=>a&&ev[i]).length,falseS=al.filter((a,i)=>a&&!ev[i]).length,first=al.findIndex((a,i)=>a&&ev[i]),start=ev.indexOf(1);return {pd:n?hit/n:null,falseS,delay:first<0?null:rows[first].t-rows[start].t}}

  /* ---- 10. Audit of a communication node ---- */
  const days=n=>n+' '+(n%10===1&&n%100!==11?'day':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'days':'days');
  const REQ=[
    ['revoke','Operator panel','A revoked certificate gives no access',4,'Try to log in with a revoked certificate',10],
    ['guest','Guest network','A guest has no access to the control segment',5,'Contact the panel from the guest segment',10],
    ['pmf','Service Wi-Fi','WPA3 or WPA2 with mandatory PMF',3,'Read the RSN in a Beacon frame',10],
    ['fresh','Telemetry','The age of a reading is no more than 5 s',4,'Compare the record timestamp with the display time',10],
    ['loss','Radio channel','Losses are no more than 5%',3,'Send 200 test packets',15],
    ['reserve','Backup channel','Changeover takes no longer than 30 s',4,'Switch off the main channel and measure the time',20],
    ['power','Power','The backup channel has an independent power supply',5,'Switch off the mains and check the backup modem',20],
    ['gnss','Time and coordinates','There is a second independent time source',3,'Disconnect the GNSS antenna and watch the clock',20],
    ['keys','Sensors','Each sensor has its own key',4,'Compare the key fingerprints of five sensors',15],
    ['log','Event log','Events are kept for at least 30 days',2,'Find the oldest record',10]];
  const FIX=[['revoke','Check that a certificate is valid at every login',2],['guest','A separate VLAN and no access to control',2],['pmf','Turn on WPA3 and mandatory PMF',1],['fresh','Timestamp, age control, a mark for stale data',2],['loss','Another frequency and a raised antenna',3],['reserve','Automatic changeover after three lost packets',2],['power','A separate battery for the backup modem',4],['gnss','A reference oscillator and network time over another channel',4],['keys','Individual keys and a revocation procedure',3],['log','External log storage',1]];
  function audit(v){
    const k=kit(v,110),bad=new Set(k.mix(REQ.map(r=>r[0])).slice(0,k.int(4,5))),q=k.int,c={},pad=n=>String(n).padStart(2,'0');
    for(const [id] of REQ){const b=bad.has(id);let t;
      if(id==='revoke')t=b?'Login successful. The log says: user recognized, certificate status not checked.':'Response: access denied, the certificate was revoked '+days(q(2,9))+' ago.';
      if(id==='guest')t=b?'The panel page opened from the address 10.20.0.'+q(20,200)+' (guest segment).':'The connection from the address 10.20.0.'+q(20,200)+' was refused after '+q(2,5)+' attempts.';
      if(id==='pmf')t=b?k.pick(['AKM: PSK, CCMP; MFPC = 1, MFPR = 0.','AKM: PSK, CCMP; MFPC = 0, MFPR = 0.']):'AKM: SAE, CCMP; MFPC = 1, MFPR = 1.';
      if(id==='fresh'){const s=b?q(6,14):q(1,5),m=q(10,40);t='Display time 08:14:'+pad(m+s)+', record timestamp 08:14:'+pad(m)+'.'}
      if(id==='loss')t='200 packets sent, '+(b?q(170,189):q(190,198))+' received.';
      if(id==='reserve')t='The main channel was switched off at 09:20:00. The first message over the backup one: 09:'+(b?'20:'+pad(q(34,58)):'20:'+pad(q(8,30)))+'.';
      if(id==='power')t=b?'After the mains was switched off, the backup modem went out together with the main one.':'After the mains was switched off, the backup modem ran for '+q(40,90)+' min from a separate battery.';
      if(id==='gnss')t=b?'In '+q(20,40)+' min without the antenna the clock fell '+q(4,9)+' s behind. No other time source was found.':'In '+q(20,40)+' min without the antenna the clock error was '+q(1,4)+' ms, source: reference oscillator.';
      if(id==='keys')t=b?'Fingerprints: 7A41, 7A41, 7A41, 7A41, 7A41.':'Fingerprints: '+[0,1,2,3,4].map(i=>(0x3000+v*37+i*2711).toString(16).toUpperCase()).join(', ')+'.';
      if(id==='log')t='The oldest record was made '+days(b?q(6,29):q(30,75))+' ago.';
      c[id]={bad:b,text:t};
    }
    return {v,checks:c,time:q(100,120),budget:q(6,8)};
  }
  // Likelihood is the same for violated items; an unchecked item keeps a third of its weight as unknown risk.
  const weight=(id)=>REQ.find(r=>r[0]===id)[3];
  function risk(a,tested,fixes){return REQ.reduce((s,[id])=>s+(fixes.includes(id)?0:tested.includes(id)?(a.checks[id].bad?weight(id)*3:0):weight(id)),0)}
  function bestFix(a,tested){let best=null;for(let m=0;m<1024;m++){const f=FIX.filter((_,i)=>m>>i&1);if(f.reduce((s,x)=>s+x[2],0)>a.budget)continue;const r=risk(a,tested,f.map(x=>x[0]));if(!best||r<best.risk)best={risk:r,fixes:f.map(x=>x[0])}}return best}
  return {kit,median,mean,field,fit,reach,windows,flag,matrix,bestRule,post,radioOnly,fall,CLASSES,FEATURES,sources,classify,confusion,goodRules,gnss,SIGNALS,alarms,rate,REQ,FIX,audit,risk,bestFix};
})();
if(typeof module!=='undefined')module.exports=Bench;
