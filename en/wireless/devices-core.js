

(function(root){"use strict";
const med=a=>{if(!a.length)return NaN;const s=Float64Array.from(a).sort(),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const pctl=(a,p)=>{const s=Float64Array.from(a).sort();return s[Math.min(s.length-1,Math.floor(p*s.length))]};
const rng=s=>{let a=(s*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
const hex=(u,sep=':')=>[...u].map(x=>x.toString(16).padStart(2,'0')).join(sep).toUpperCase();

/* ---------- PCAP / PCAPNG ---------- */
function pcap(buf){
  const u=new Uint8Array(buf),d=new DataView(u.buffer,u.byteOffset,u.byteLength);if(u.length<24)throw Error('The file is empty or too short.');
  const m=d.getUint32(0,true),out=[];
  if(m===0x0A0D0D0A){let p=0,le=true,ifs=[];
    while(p+12<=u.length){const type=d.getUint32(p,true);if(type===0x0A0D0D0A){le=d.getUint32(p+8,true)===0x1A2B3C4D;ifs=[]}
      const len=d.getUint32(p+4,le);if(len<12||len%4||p+len>u.length)break;const t=type===0x0A0D0D0A?type:d.getUint32(p,le);
      if(t===1){const o={link:d.getUint16(p+8,le),res:1e-6};let q=p+16;while(q+4<=p+len-4){const c=d.getUint16(q,le),l=d.getUint16(q+2,le);if(!c)break;if(c===9&&l>=1){const x=u[q+4];o.res=x&128?2**-(x&127):10**-x}q+=4+Math.ceil(l/4)*4}ifs.push(o)}
      else if(t===6&&len>=32){const i=ifs[d.getUint32(p+8,le)],cl=d.getUint32(p+20,le);if(i&&p+28+cl<=p+len-4)out.push({t:(d.getUint32(p+12,le)*4294967296+d.getUint32(p+16,le))*i.res,link:i.link,data:u.subarray(p+28,p+28+cl)})}
      p+=len}
    if(!out.length)throw Error('The PcapNG file has no recorded frames.');return out}
  const ns=[0xA1B23C4D,0x4D3CB2A1].includes(m),le=m===0xA1B2C3D4||m===0xA1B23C4D;if(!le&&m!==0xD4C3B2A1&&m!==0x4D3CB2A1)throw Error('This is not a PCAP or PcapNG file.');
  const link=d.getUint32(20,le)&0xFFFF;let p=24;while(p+16<=u.length){const cl=d.getUint32(p+8,le);if(p+16+cl>u.length)break;out.push({t:d.getUint32(p,le)+d.getUint32(p+4,le)*(ns?1e-9:1e-6),link,data:u.subarray(p+16,p+16+cl)});p+=16+cl}
  if(!out.length)throw Error('The file has no recorded frames.');return out}

/* ---------- 1. HackRF: hackrf_sweep CSV ---------- */
function sweep(text){
  const rows=[];let bins=0;
  for(const l of text.split(/\r?\n/)){if(!l.trim())continue;const c=l.split(',').map(x=>x.trim());if(c.length<7||!/^\d{4}-\d\d-\d\d$/.test(c[0]))continue;const lo=+c[2],w=+c[4],v=c.slice(6).map(Number);if(!(lo>0)||!(w>0)||v.some(x=>!Number.isFinite(x)))continue;rows.push([lo,w,v]);bins+=v.length;if(bins>12e6)throw Error('The recording is too large. Repeat it with -N 1000.')}
  if(!rows.length)throw Error('This is not a hackrf_sweep table: there are no lines “date, time, frequency, levels”.');
  const S=[];let cur=new Map();for(const r of rows){if(cur.has(r[0])){S.push(cur);cur=new Map()}cur.set(r[0],r)}S.push(cur);
  const keys=[...S.reduce((a,m)=>m.size>a.size?m:a,S[0]).keys()].sort((a,b)=>a-b),full=S.filter(m=>keys.every(k=>m.has(k)));if(!full.length)throw Error('There is no complete pass over the range.');
  const f=[];for(const k of keys){const [lo,w,v]=full[0].get(k);v.forEach((_,i)=>f.push((lo+(i+.5)*w)/1e6))}
  const P=full.map(m=>{const a=new Float32Array(f.length);let i=0;for(const k of keys)for(const x of m.get(k)[2])a[i++]=x;return a}).filter(a=>a.length===f.length);
  const mean=f.map((_,i)=>{let s=0;for(const a of P)s+=10**(a[i]/10);return 10*Math.log10(s/P.length)}),mid=f.map((_,i)=>med(P.map(a=>a[i])));
  return {f,P,mean,mid,n:P.length,step:f.length>1?f[1]-f[0]:0,noise:med(mean)}}
function compare(bg,on,own){
  if(bg.f.length!==on.f.length||Math.abs(bg.f[0]-on.f[0])>.01||Math.abs(bg.f.at(-1)-on.f.at(-1))>.01)throw Error('The recordings have a different range or frequency step. Repeat both with the same -f and -w.');
  const f=on.f,raw=f.map((_,i)=>on.mean[i]-bg.mean[i]),k=Math.max(1,Math.round(.7/on.step)),d=raw.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-k);j<=Math.min(f.length-1,i+k);j++){s+=raw[j];n++}return s/n});
  let pk=0;d.forEach((x,i)=>{if(x>d[pk])pk=i});const thr=Math.max(3,d[pk]-8),gap=Math.max(1,Math.round(1.5/on.step));let a=pk,b=pk;
  for(let i=pk,g=0;i>=0&&g<=gap;i--){if(d[i]>=thr){a=i;g=0}else g++}for(let i=pk,g=0;i<f.length&&g<=gap;i++){if(d[i]>=thr){b=i;g=0}else g++}
  const ins=(i,m=0)=>f[i]>=f[a]-m&&f[i]<=f[b]+m,lv=P=>P.map(r=>{let s=0,n=0;for(let i=a;i<=b;i++){s+=10**(r[i]/10);n++}return 10*Math.log10(s/n)}),B=lv(bg.P),O=lv(on.P),lim=pctl(B,.95)+3;
  const excess=med(raw.filter((_,i)=>i>=a&&i<=b)),out=f.map((_,i)=>i).filter(i=>!ins(i,6)),lift=out.length?med(out.map(i=>on.mid[i]-bg.mid[i])):0;
  return {noise:bg.noise,peak:d[pk],excess,lo:f[a],hi:f[b],width:f[b]-f[a]+on.step,centre:(f[a]+f[b])/2,active:O.filter(x=>x>lim).length/O.length,lift,verdict:lift>=5?'over':d[pk]<6?'none':own&&Math.abs((f[a]+f[b])/2-own)>6?'other':'seen'}}

/* ---------- 2. Ubertooth: BLE advertising ---------- */
const crc24=(u,a,b)=>{let s=0xAAAAAA;for(let i=a;i<b;i++){let c=u[i];for(let j=0;j<8;j++){const n=(s^c)&1;c>>=1;s>>>=1;if(n)s^=0xDA6000}}return s};
const ADV={0:'ADV_IND',1:'ADV_DIRECT_IND',2:'ADV_NONCONN_IND',4:'SCAN_RSP',6:'ADV_SCAN_IND'};
function ble(buf){
  const P=pcap(buf),links=[...new Set(P.map(p=>p.link))];if(!links.some(l=>[251,256,192].includes(l)))throw Error('The file has no Bluetooth LE frames. Link type '+links.join(', ')+'. Record with the ubertooth-btle command and the option -r or -q.');
  const D=new Map();let adv=0,bad=0,other=0;const t0=P[0].t;
  for(const p of P){let u=p.data,ch=null,rssi=null;
    if(p.link===256){if(u.length<10)continue;const fl=u[8]|u[9]<<8;ch=u[0];if(fl&2)rssi=u[1]<<24>>24;u=u.subarray(10)}
    else if(p.link===192){if(u.length<8)continue;u=u.subarray(u[2]|u[3]<<8)}
    else if(p.link!==251)continue;
    if(u.length<9||(u[0]|u[1]<<8|u[2]<<16|u[3]<<24)>>>0!==0x8E89BED6){other++;continue}
    const ty=u[4]&15,len=u[5];if(u.length<6+len+3){bad++;continue}
    if(crc24(u,4,6+len)!==(u[6+len]|u[7+len]<<8|u[8+len]<<16)){bad++;continue}
    if(!ADV[ty]||len<6){other++;continue}adv++;
    const a=u.slice(6,12).reverse(),key=hex(a),rnd=!!(u[4]&64),kind=!rnd?'public':a[0]>>6===3?'static':a[0]>>6===1?'rpa':a[0]>>6===0?'nrpa':'other';
    let o=D.get(key);if(!o)D.set(key,o={key,kind,rnd:+rnd,top:(a[0]>>6).toString(2).padStart(2,'0'),t:[],rssi:[],name:'',types:new Set()});o.types.add(ADV[ty]);if(ty!==4)o.t.push(p.t-t0);if(rssi!==null)o.rssi.push(rssi);
    if(ty!==1){let q=12,e=6+len;while(q<e){const l=u[q];if(!l||q+1+l>e)break;if((u[q+1]===8||u[q+1]===9)&&l>1)try{o.name=new TextDecoder('utf-8',{fatal:true}).decode(u.subarray(q+2,q+1+l))}catch{}q+=1+l}}}
  if(!D.size)throw Error(bad?'No advertising frame has a correct checksum. Put the tag closer and repeat the recording.':'No BLE advertising frames were found.');
  const L=[...D.values()].sort((a,b)=>b.t.length-a.t.length);L.forEach((o,i)=>{o.no=i+1;o.level=o.rssi.length?med(o.rssi):null;o.gap=interval(o.t);o.conn=o.types.has('ADV_IND')});
  return {list:L,adv,bad,other,dur:P.at(-1).t-t0,random:L.filter(o=>o.kind!=='public').length/L.length}}
/* Smallest regular spacing: missed packets give multiples of it. */
function interval(t){const d=[];for(let i=1;i<t.length;i++){const x=(t[i]-t[i-1])*1000;if(x>15)d.push(x)}if(d.length<8)return null;const q=pctl(d,.12),b=d.filter(x=>x<1.5*q);return b.length>=4?med(b):null}
const KIND={public:'Public, constant',static:'Random static',rpa:'Random private, changes',nrpa:'Random one-time, changes',other:'Reserved type'};
const findTag=(R,q)=>{q=String(q||'').trim();if(!q)return null;const h=q.replace(/[^0-9a-f]/gi,'').toUpperCase();return R.list.find(o=>o.name&&o.name.toLowerCase()===q.toLowerCase())||(/^[0-9a-f:\-\s]{4,17}$/i.test(q)&&h.length>=4?R.list.find(o=>o.key.replace(/:/g,'').endsWith(h)):null)||null};

/* ---------- 3. Wi-Fi: beacons ---------- */
const AKM={1:'802.1X',2:'PSK',3:'FT-802.1X',4:'FT-PSK',5:'802.1X-SHA256',6:'PSK-SHA256',8:'SAE',9:'FT-SAE',11:'802.1X Suite B',12:'802.1X 192-bit',18:'OWE',24:'SAE-EXT',25:'FT-SAE-EXT'},CIPH={1:'WEP-40',2:'TKIP',4:'CCMP-128',5:'WEP-104',8:'GCMP-128',9:'GCMP-256',10:'CCMP-256'};
function radiotap(u){const len=u[2]|u[3]<<8;if(len>u.length||len<8)return null;const g=o=>(u[o]|u[o+1]<<8|u[o+2]<<16|u[o+3]<<24)>>>0,pr=g(4);let p=8,x=pr;while(x&0x80000000){x=g(p);p+=4;if(p>len)return {len}}const o={len};const al=n=>{p=Math.ceil(p/n)*n};
  if(pr&1){al(8);p+=8}if(pr&2){o.fcs=!!(u[p]&16);o.badfcs=!!(u[p]&64);p++}if(pr&4)p++;if(pr&8){al(2);o.freq=u[p]|u[p+1]<<8;p+=4}if(pr&16)p+=2;if(pr&32)o.rssi=u[p]<<24>>24;return o}
const chan=f=>!f?null:f===2484?14:f<2500?(f-2407)/5:f<5950?(f-5000)/5:(f-5950)/5;
function rsn(u){const o={akm:[],pair:[],group:null,mfpc:false,mfpr:false},w=p=>u[p]|u[p+1]<<8,std=p=>u[p]===0&&u[p+1]===15&&u[p+2]===0xAC?u[p+3]:0;if(u.length<8)return o;o.group=std(2);let p=6,n=w(p);p+=2;while(n-->0&&p+4<=u.length){o.pair.push(std(p));p+=4}if(p+2>u.length)return o;n=w(p);p+=2;while(n-->0&&p+4<=u.length){o.akm.push(std(p));p+=4}if(p+2<=u.length){const c=w(p);o.mfpr=!!(c&64);o.mfpc=!!(c&128)}return o}
function wifi(buf){
  const P=(Array.isArray(buf)?buf:[buf]).flatMap(pcap),links=[...new Set(P.map(p=>p.link))];if(!links.some(l=>l===127||l===105))throw Error('The file has no 802.11 frames (link type '+links.join(', ')+'). The adapter was not in monitor mode.');
  const D=new Map();let be=0,other=0;
  for(const p of P){let u=p.data,r={};if(p.link===127){r=radiotap(u);if(!r||r.badfcs)continue;u=u.subarray(r.len,r.fcs?u.length-4:u.length)}else if(p.link!==105)continue;
    if(u.length<38||u[0]!==0x80){other++;continue}be++;const key=hex(u.subarray(16,22));let o=D.get(key);if(!o)D.set(key,o={key,n:0,rssi:[],ssid:'',ch:null,priv:false,rsn:null,wpa:false,wps:false,seen:new Set()});o.n++;if(r.rssi!==undefined)o.rssi.push(r.rssi);o.priv=!!(u[34]&16);
    let q=36,ds=null,ht=null;while(q+2<=u.length){const id=u[q],l=u[q+1],b=u.subarray(q+2,q+2+l);if(b.length<l)break;
      if(id===0){const s=l&&b.some(x=>x)?new TextDecoder().decode(b):'';if(s)o.ssid=s}else if(id===3&&l)ds=b[0];else if(id===61&&l)ht=b[0];else if(id===48)o.rsn=rsn(b);else if(id===221&&l>=4&&b[0]===0&&b[1]===0x50&&b[2]===0xF2){if(b[3]===1)o.wpa=true;if(b[3]===4)o.wps=true}q+=2+l}
    o.ch=ds??ht??chan(r.freq)??o.ch}
  if(!D.size)throw Error('The recording has no Beacon frames.');
  const L=[...D.values()].sort((a,b)=>a.ch-b.ch||b.n-a.n);L.forEach((o,i)=>{o.no=i+1;o.level=o.rssi.length?med(o.rssi):null;o.sec=sec(o)});
  return {list:L,beacons:be,other,chans:[...new Set(L.map(o=>o.ch))],sae:L.filter(o=>o.rsn?.akm.some(a=>[8,9,24,25].includes(a))).length/L.length}}
function sec(o){if(!o.rsn)return o.wpa?'WPA':o.priv?'WEP':'Open';const a=o.rsn.akm,s=a.some(x=>[8,9,24,25].includes(x)),p=a.some(x=>[2,4,6].includes(x));return a.includes(18)?'OWE':a.some(x=>[1,3,5,11,12].includes(x))?'802.1X':s&&p?'WPA2/WPA3':s?'WPA3':p?'WPA2':'Other'}
const REQ=[['sae','SAE authentication only'],['ccmp','CCMP or GCMP cipher, no TKIP'],['pmf','Management frame protection is mandatory (MFPR = 1)'],['wps','WPS is off']];
function breaks(o){const r=o.rsn,b=[];if(!r||!r.akm.length||!r.akm.every(a=>[8,9,24,25].includes(a)))b.push('sae');if(!r||!r.pair.length||!r.pair.every(c=>[4,8,9,10].includes(c))||o.wpa)b.push('ccmp');if(!r?.mfpr)b.push('pmf');if(o.wps)b.push('wps');return b}
const macs=s=>String(s||'').toUpperCase().match(/(?:[0-9A-F]{2}[:\-]){5}[0-9A-F]{2}/g)?.map(x=>x.replace(/-/g,':'))||[];
function ours(R,ssid,reg){const m=macs(reg),same=R.list.filter(o=>o.ssid&&o.ssid===String(ssid||'').trim()),own=same.filter(o=>m.includes(o.key));return {same,own:own[0]||null,alien:same.filter(o=>!m.includes(o.key))}}

/* ---------- 4. Raspberry Pi: level of our own access point ---------- */
const TS=[3,4,5,6,8,10,12],KS=[1,2,3],NEED={recall:.8,fp:2},EDGE=10;
function pi(text,from,to){
  if(!/^\s*(#[^\n]*\n\s*)?t_s\s*,\s*level_dbm/.test(text))throw Error('This is not a sensor file: the first line of the table must be t_s,level_dbm.');
  const P=[];for(const l of text.split(/\r?\n/)){const m=l.match(/^\s*(\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)?\s*$/);if(m)P.push({t:+m[1],x:m[2]===undefined?null:+m[2]})}
  if(P.length>20000)throw Error('The recording is too large.');const heard=P.filter(p=>p.x!==null);if(heard.length<30)throw Error('The access point was heard fewer than 30 times. Check the BSSID and frequency or make a longer recording.');
  if(!(to>from))throw Error('The end of the event must be later than the start.');for(const p of P)p.part=Math.abs(p.t-from)<EDGE||Math.abs(p.t-to)<EDGE?'edge':p.t>from&&p.t<to?'in':'out';
  const q=P.filter(p=>p.part==='out'&&p.x!==null),ev=P.filter(p=>p.part==='in');if(q.length<20||ev.length<8)throw Error('Too few measurements outside the event or during it. Check the start and end times.');
  const base=med(q.map(p=>p.x)),dev=q.map(p=>Math.abs(p.x-base)).sort((a,b)=>a-b),grid={};
  /* An empty field is “not heard”: it neither raises an alarm nor resets the counter. */
  const run=(T,k)=>{let c=0;return P.map(p=>{if(p.x===null)return false;c=Math.abs(p.x-base)>T?c+1:0;return c>=k})};
  for(const T of TS)for(const k of KS){const a=run(T,k),m={tp:0,fp:0,fn:0,tn:0,delay:null};P.forEach((p,i)=>{if(p.x===null||p.part==='edge')return;m[p.part==='in'?(a[i]?'tp':'fn'):a[i]?'fp':'tn']++});const f=P.find((p,i)=>a[i]&&p.t>=from&&p.t<=to);if(f)m.delay=f.t-from;m.p=m.tp+m.fp?m.tp/(m.tp+m.fp):null;m.r=m.tp/(m.tp+m.fn);m.ok=m.r>=NEED.recall&&m.fp<=NEED.fp;grid[T+'/'+k]=m}
  const lv=ev.filter(p=>p.x!==null).map(p=>p.x);return {P,base,spread:dev[Math.floor(.95*dev.length)],event:lv.length?med(lv):null,lost:P.filter(p=>p.x===null).length,step:med(P.slice(1).map((p,i)=>p.t-P[i].t)),from,to,grid,run,any:Object.values(grid).some(m=>m.ok)}}

/* ---------- Checking: the same code serves the page and the teacher panel ---------- */
const num=x=>{const s=String(x??'').trim().replace(/\s/g,'').replace('%','').replace(',','.').replace('−','-');return s===''?NaN:Number(s)},near=(a,b,d)=>Math.abs(num(a)-b)<=d+1e-9;
const VER=[['seen','Our transmitter is visible: the level rose in its channel, the noise outside the channel did not change'],['other','The level rose in another channel: this is not our transmitter'],['none','There is no difference: no transmitter is detected from these recordings'],['over','The receiver is overloaded: the level rose across the whole range, the recording has to be repeated']];
const PROOF={hackrf:[['own','The transmitter we switched on creates this level at this place'],['clean','There are no foreign devices in the network'],['foe','A violator operates in the band']],
 ble:[['both','A constant address and a name'],['name','Only the name: the address changes'],['addr','Only the constant address'],['no','There is nothing constant in the advertising frames']],
 pi:[['level','The level of our access point changed, the cause has to be checked on site'],['twin','An evil twin is working instead of our access point'],['jam','The channel is being jammed on purpose']],
 wifi:[['alien','There is an access point with our name that is not in the registry'],['ok','All the access points with our name are in the registry'],['lost','Our access point is not in the recording']]};
function ref(st,x){
  if(st==='hackrf'){const c=x.cmp;return {noise:c.noise,centre:c.centre,excess:c.excess,width:c.width,active:c.active,lift:c.lift,verdict:c.verdict}}
  if(st==='ble'){const o=x.tag,s=['public','static'].includes(o.kind);return {random:100*x.R.random,gap:o.gap,kind:o.kind,proof:s?(o.name?'both':'addr'):o.name?'name':'no',count:x.R.list.length}}
  if(st==='pi')return {base:x.R.base,spread:x.R.spread,grid:Object.fromEntries(Object.entries(x.R.grid).map(([k,m])=>[k,{tp:m.tp,fp:m.fp,fn:m.fn,tn:m.tn,p:m.p,r:m.r,ok:m.ok}])),any:x.R.any};
  const o=x.O;return {sae:100*x.R.sae,count:x.R.list.length,same:o.same.length,breaks:o.own?breaks(o.own):null,ch:o.own?.ch??null,proof:!o.own?'lost':o.alien.length?'alien':'ok'}}
function judge(st,r,a){
  if(st==='hackrf')return [['noise level without the transmitter',near(a.noise,r.noise,3)],...(['seen','other'].includes(r.verdict)?[['center frequency',near(a.centre,r.centre,2.5)],['how much the level rose',near(a.excess,r.excess,4)]]:[]),['assessment of the recording',a.verdict===r.verdict],['what the measurement proves',a.proof==='own'||r.verdict!=='seen']];
  if(st==='ble')return [['share of random addresses',near(a.random,r.random,1.5)],...(r.gap?[['tag interval',near(a.gap,r.gap,Math.max(12,.08*r.gap))]]:[]),['address type',a.kind===r.kind],['what gives the tag away',a.proof===r.proof]];
  if(st==='pi'){const m=r.grid[a.T+'/'+a.k];return [['baseline',near(a.base,r.base,2)],['threshold and confirmation',!!m&&(m.ok||!r.any)],['detector precision',!!m&&(m.p===null?/^[-–—−]?$/.test(String(a.p??'').trim()):near(a.p,m.p,.011))],['detector recall',!!m&&near(a.r,m.r,.011)],['decision about the requirements',a.fit===(r.any?'yes':'no')],['what the alarm means',a.proof==='level']]}
  return [['share of networks with SAE',near(a.sae,r.sae,1.5)],['number of access points with our name',near(a.same,r.same,0)],...(r.breaks?[['violated requirements',JSON.stringify([...(a.breaks||[])].sort())===JSON.stringify([...r.breaks].sort())]]:[]),['conclusion about the access points',a.proof===r.proof]]}

/* ---------- Training records in the real file formats ---------- */
const T0=1767225600; /* invented date: 1 January 2026 */
function csvSweep(r,o){const N=60,L=[],hum=o.hum;
  for(let s=0;s<N;s++){const on=o.tx&&r()<.62,own=[],nb=o.nb.map(n=>r()<n[2]);const tm=new Date((T0+s*.05)*1000).toISOString();
    /* hackrf_sweep gives 5 MHz rows, the second one is 10 MHz higher */
    for(let b=2400;b<2500;b+=20)for(const k of [0,10,5,15]){const lo=b+k,v=[];for(let i=0;i<11;i++){const f=lo+(i+.5)*5/11;let p=10**((o.floor+1.6*gauss(r))/10);const add=(c,w,db)=>{const x=Math.abs(f-c);p+=10**((o.floor+db-(x<=w/2?0:Math.min(60,(x-w/2)*7))+1.8*gauss(r))/10)};if(on)add(o.c,17,o.db);o.nb.forEach((n,j)=>{if(nb[j])add(n[0],17,n[1])});for(const h of hum)if(Math.abs(f-h[0])<h[1]/2)p+=10**((o.floor+h[2])/10);v.push((10*Math.log10(p)).toFixed(2))}
      L.push([tm.slice(0,10),tm.slice(11,23)+'000',lo*1e6,(lo+5)*1e6,'454545.45',44,...v].join(', '))}}return L.join('\n')+'\n'}
function trainHackrf(v){const r=rng(v*131+7),kind={3:'over',5:'none',6:'other'}[v%7]||'seen',ch=1+Math.floor(r()*13),c=2407+5*ch,floor=-72+r()*8,far=(c<2445?2472:2417),nb=[[far,5+r()*5,.35]],hum=[0,1,2,3].map(()=>[2400+r()*95,.6+r()*1.2,4+r()*6]),st=[c<2445?2467:2422,14+r()*8,.7];
  return {ch,kind,own:c,bg:csvSweep(rng(v*17+1),{floor,c,tx:false,nb,hum}),on:csvSweep(rng(v*19+2),{floor:floor+(kind==='over'?9:0),c,tx:kind==='seen'||kind==='over',db:kind==='over'?30:16+r()*14,hum,nb:kind==='other'?[...nb,st]:nb})}}
const pcapng=(link,pk)=>{const B=[],u32=x=>[x&255,x>>>8&255,x>>>16&255,x>>>24&255],blk=(t,b)=>{while(b.length%4)b.push(0);const l=b.length+12;B.push(...u32(t),...u32(l),...b,...u32(l))};blk(0x0A0D0D0A,[...u32(0x1A2B3C4D),1,0,0,0,255,255,255,255,255,255,255,255]);blk(1,[link&255,link>>8,0,0,...u32(0),9,0,1,0,6,0,0,0,0,0,0,0]);for(const [t,d] of pk){const us=Math.round(t*1e6),hi=Math.floor(us/4294967296);blk(6,[...u32(0),...u32(hi),...u32(us>>>0),...u32(d.length),...u32(d.length),...d])}return Uint8Array.from(B)};
function trainBle(v){const r=rng(v*277+3),n=6+Math.floor(r()*7),kinds=['public','static','rpa','rpa','nrpa','static'],pk=[],tagKind=['static','rpa','public'][v%3],tag='LABS-TAG-'+String(v).padStart(2,'0');
  for(let k=0;k<=n;k++){const own=!k,kind=own?tagKind:kinds[Math.floor(r()*6)],a=Array.from({length:6},()=>Math.floor(r()*256));a[0]=kind==='public'?a[0]&0xFC:a[0]&63|({static:192,rpa:64,nrpa:0})[kind];const iv=own?[.1,.1525,.2112,.25,.3175,.4175,.5][v%7]:[.1,.1525,.25,.5,1.0225][Math.floor(r()*5)],lv=own?-52-r()*12:-62-r()*28,ty=own||r()<.6?0:2,nm=own?[...new TextEncoder().encode(tag)]:[],ad=[2,1,6,...(own?[nm.length+1,9,...nm]:[5,255,255,255,Math.floor(r()*256),Math.floor(r()*256)])],loss=own?.35:.45;
    for(let t=r()*iv;t<60;t+=iv+r()*.01){if(r()<loss)continue;const p=[ty|(kind==='public'?0:64),6+ad.length,...[...a].reverse(),...ad],c=crc24(p,0,p.length),L=Math.round(lv+2.5*gauss(r));if(r()<.06)p[8+Math.floor(r()*(p.length-8))]^=1<<Math.floor(r()*8);pk.push([T0+t,[0,L&255,0x80,0,0xD6,0xBE,0x89,0x8E,0x13,0,0xD6,0xBE,0x89,0x8E,...p,c&255,c>>8&255,c>>16&255]])}}
  pk.sort((a,b)=>a[0]-b[0]);return {tag,file:pcapng(256,pk)}}
function trainWifi(v){const r=rng(v*389+11),n=6+Math.floor(r()*7),pk=[],SS='YAVIR-LAB',mac=()=>[2|Math.floor(r()*64)<<2,...Array.from({length:5},()=>Math.floor(r()*256))],own=mac(),twin=v%5<2,
  prof=[{akm:[8],r:1,c:1},{akm:[2,8],r:0,c:1},{akm:[2],r:0,c:0,wps:1},{akm:[8],r:1,c:1,wps:1},{akm:[2],r:0,c:0}],N=[{m:own,s:SS,ch:[1,6,11][v%3],...prof[v%5===4?0:(v*3+1)%5],l:-48-r()*10}];
  if(twin)N.push({m:mac(),s:SS,ch:[1,6,11][(v+1)%3],...(r()<.5?{open:1}:prof[4]),l:-44-r()*20});
  for(let k=0;k<n;k++)N.push({m:mac(),s:'net-'+(100+Math.floor(r()*900)),ch:[1,1,6,6,11,11,3,9][Math.floor(r()*8)],...(r()<.1?{open:1}:prof[[4,4,2,1,0][Math.floor(r()*5)]]),l:-60-r()*28});
  N.forEach(o=>{const s=[...new TextEncoder().encode(o.s)],w=x=>[x&255,x>>8&255],f=2407+5*o.ch,cap=o.open?1:0x11,rs=o.open?[]:(()=>{const b=[1,0,0,15,0xAC,4,1,0,0,15,0xAC,4,...w(o.akm.length),...o.akm.flatMap(a=>[0,15,0xAC,a]),...w((o.r?64:0)|(o.c?128:0))];return [48,b.length,...b]})(),wps=o.wps?[221,14,0,0x50,0xF2,4,0x10,0x4A,0,1,0x10,0x10,0x44,0,1,2]:[];
    let q=Math.floor(r()*4000);for(let t=r()*.1;t<40;t+=.1024){q++;/* the adapter hops between three channels */if(Math.floor(t/2)%3!==(o.ch<4?0:o.ch<9?1:2)||r()<.12)continue;const L=Math.round(o.l+2*gauss(r)),ts=Math.floor(t*1e6);
      pk.push([T0+t,[0,0,14,0,0x2A,0,0,0,0,0,...w(f),0xA0,0,L&255].slice(0,8).concat([0,0,...w(f),0xA0,0,L&255]),[0x80,0,0,0,255,255,255,255,255,255,...o.m,...o.m,...w(q<<4&65535),ts&255,ts>>8&255,ts>>16&255,ts>>24&255,0,0,0,0,100,0,...w(cap),0,s.length,...s,1,4,0x82,0x84,0x8B,0x96,3,1,o.ch,...rs,...wps]])}});
  pk.sort((a,b)=>a[0]-b[0]);return {ssid:SS,reg:hex(own),file:pcapng(127,pk.map(([t,h,b])=>{h[2]=h.length;return [t,[...h,...b]]}))}}
function trainPi(v){const r=rng(v*523+17),b=-50-r()*12,s=1.3+r()*.7,weak=v%8===4,drop=weak?1+r()*1.2:6.2+r()*3.2,from=60*(3+Math.floor(r()*3)),to=from+60*(2+Math.floor(r()*2)),L=['# tbzz-sensor 1','t_s,level_dbm'];
  for(let i=0;i<120;i++){const t=i*5+r()*.4,k=Math.max(0,Math.min(1,(t-from)/6))*Math.max(0,Math.min(1,(to+6-t)/6)),miss=r()<.04,bump=r()<.06?-(6+r()*5):0;L.push(t.toFixed(1)+','+(miss?'':(Math.round(b+Math.sin(i/19)*.8+s*gauss(r)+bump-drop*k)).toFixed(1)))}
  return {from,to,file:L.join('\n')+'\n'}}
/* Reference for a training record: used by the teacher panel. */
function training(st,v){if(st==='hackrf'){const t=trainHackrf(v);return {t,x:{cmp:compare(sweep(t.bg),sweep(t.on),t.own)}}}if(st==='ble'){const t=trainBle(v),R=ble(t.file);return {t,x:{R,tag:findTag(R,t.tag)}}}if(st==='pi'){const t=trainPi(v);return {t,x:{R:pi(t.file,t.from,t.to)}}}const t=trainWifi(v),R=wifi(t.file);return {t,x:{R,O:ours(R,t.ssid,t.reg)}}}
root.Dev={pi,TS,KS,NEED,pcap,sweep,compare,ble,findTag,wifi,ours,breaks,macs,ref,judge,training,num,near,KIND,AKM,CIPH,REQ,VER,PROOF,med};if(typeof module!=='undefined')module.exports=root.Dev;
})(typeof window!=='undefined'?window:globalThis);
