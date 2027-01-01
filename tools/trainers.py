"""Знімки окремих тренажерів для розширених робіт: lr*.webp, sec-*.webp, com-*.webp.
Запуск із кореня репозиторію: python3 tools/trainers.py [вираз або -] [uk|en] [тека]
Англійські знімки йдуть в en/guide, їхні розміри – в i18n/shot-size.json; українські – в guide,
розміри – в TBZZ_SHOTS файла lab-guides.js. Після цього: node i18n/build.js -s."""
import sys,json,io,os,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/..');ONLY=sys.argv[1] if len(sys.argv)>1 and sys.argv[1]!='-' else '';L=sys.argv[2] if len(sys.argv)>2 else 'en';EN=L=='en'
OUT=sys.argv[3] if len(sys.argv)>3 else ROOT+('/en/wireless/guide/' if EN else '/wireless/guide/')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
SRV=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT));SRV.handle_error=lambda *a:None;threading.Thread(target=SRV.serve_forever,daemon=True).start();BASE=f'http://127.0.0.1:{SRV.server_port}/'+('en/wireless/' if EN else 'wireless/')
# помічники на сторінці: set – значення поля, clk – натиснути, by – елемент за текстом, w – пауза
HELP='''window.w=ms=>new Promise(r=>setTimeout(r,ms));window.Q=s=>[...document.querySelectorAll(s)];window.q1=s=>document.querySelector(s);
window.set=(s,v)=>{const e=typeof s==='string'?q1(s):s;if(!e)throw Error('немає '+s);if(e.type==='checkbox')e.checked=v;else e.value=v;if(e.type!=='checkbox'&&e.value!==String(v))throw Error('не приймає '+(e.id||e.name)+' '+v);for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))};
window.clk=s=>{const e=typeof s==='string'?q1(s):s;if(!e)throw Error('немає '+s);e.click()};window.num=(x,d)=>x.toFixed(d).replace('.',document.documentElement.lang==='en'?'.':',');/* стан сторінки: зберегти й перезавантажити */window.keep=(k,o)=>{localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)||'{}'),l:document.documentElement.lang,...o}));return'RELOAD'};window.by=(s,re)=>{const e=Q(s).find(e=>re.test(e.textContent));if(!e)throw Error('немає '+re);return e};'''
I='index.html?case=99#'
# id: [сторінка, ширина вікна, дії, [місця номерів], ділянка, {поля}]; місце – селектор CSS (усі видимі збіги разом) або js:вираз
S={
'lr1-1':[I+'channel',1040,"set('#d',20);set('#n',3)",['#dLabel,#dO,#d','#nLabel,#nO,#n','js:q1("#loss").closest(".panel")','#pathPlot'],'js:[q1("#f").closest(".panel"),q1("#loss").closest(".panel")]'],
'lr1-2':[I+'channel',1040,"set('#d',20);set('#n',3);set('#j',10)",['#bLabel,#bO,#b','#jLabel,#jO,#j','js:q1("#snr").parentElement'],'js:[q1("#f").closest(".panel"),q1("#loss").closest(".panel")]'],
'lr1-3':[I+'mod',1040,"set('#scheme','16-QAM');set('#count','10000')",['label:has(#scheme),label[for=scheme],#scheme','label:has(#count),label[for=count],#count','#resample','#iq'],'js:[q1("#scheme").closest(".panel"),q1("#iq").closest(".panel")]'],
'lr1-4':[I+'measure',1040,"set('#variant',99);clk('#generate')",['label:has(#env),label[for=env],#env','#generate','js:q1("#nhat").closest(".panel")','#export'],'js:[q1("#env").closest(".panel"),q1("#nhat").closest(".panel")]'],
'lr2-1':['wifi-security.html',1040,"set('#variant',99);clk('#apply');set('#ap','C')",['[data-tab=arch]','label:has(#ap),#ap','#archCheck'],'js:[q1("[data-tab=arch]").parentElement,q1("#arch")]'],
'lr2-2':['wifi-security.html',1040,"set('#variant',99);clk('#apply');clk('[data-tab=frames]')",['label:has(#frameType),#frameType','label:has(#frameMode),#frameMode','#frameCheck'],'#frames'],
'lr2-3':['wifi-security.html',1040,"set('#variant',99);clk('#apply');clk('[data-tab=audit]')",['#auditTable','label:has(#auditA),#auditA','label:has(#auditB),#auditB','#auditCheck'],'#audit'],
'lr2-4':['packet-analyzer-v2.html',1040,"set('#variant',99);clk('#load');await w(200);set('#filter','wlan');clk('#apply')",['#filter','js:Q("#packets tr").slice(0,6)'],'js:[q1("#filter").closest("section"),...Q("#packets tr").slice(0,6)]'],
'lr2-5':['wifi-security.html',1040,"set('#variant',99);clk('#apply');clk('[data-tab=report]')",['#note1','#note3','#saveReport'],'#report'],
'lr3-1':['iot-security.html',1040,"set('#variant',99);clk('#load')",['label:has(#variant)','#load','label:has(#device)','label:has(#filter)'],'js:[q1("#variant").closest("section,.panel,.controls"),q1("#trace h2"),q1("#device").closest(".controls")]'],
'lr3-2':['iot-security.html',1040,"set('#variant',99);clk('#load')",['label:has(#device)','js:q1("#events").closest("table")','label:has(#tech)','label:has(#period)','label:has(#protection)','#saveProfile'],'#trace'],
'lr3-3':['iot-security.html',1040,"set('#variant',99);clk('#load');tab('ble')",['label:has(#pair)','label:has(#enc)','label:has(#gatt)'],'#ble'],
'lr3-4':['iot-security.html',1040,"set('#variant',99);clk('#load');tab('energy');clk('#calcE');clk('#calcL')",['#calcE','#calcL'],'js:[q1("#energy h2"),q1("#calcE").parentElement,q1("#calcL").parentElement]'],
'lr3-5':['iot-security.html',1040,"set('#variant',99);clk('#load');tab('risk')",['label:has(#topRisk)','#riskNote','#checkRisk'],'#risk'],
'lr4-1':['mobile-security.html',1040,"set('#variant',99);clk('#load');set('#gen','NR');set('#temp',true)",['label:has(#gen)','label:has(#temp)','label:has(#scheme)'],'#identity'],
'lr4-2':['mobile-security.html',1040,"set('#variant',99);clk('#load');tab('trace')",['#plot','label:has(#filter)','#csv'],'js:[q1("#plot"),...Q("#rows tr").slice(0,5)]'],
'lr4-3':['mobile-security.html',1040,"set('#variant',99);clk('#load');tab('detect');for(const t of[1,2]){set('#threshold',t);clk('#trial')}clk('#reveal');set('#threshold',3);clk('#trial')",['label:has(#threshold)','#trial','#reveal','js:Q("#detect table").at(-1)'],'js:[q1("#detect h2"),Q("#detect table").at(-1),q1("#detect")&&q1("#threshold")]'],
'lr4-4':['mobile-security.html',1040,"set('#variant',99);clk('#load');tab('report')",['#asset','#defense','#save'],'#report'],
'lr5-1':['sdr-modulation.html',1040,"set('#variant',99);clk('#load')",['label:has(#record)','label:has(#fft)','label:has(#hann)','#spectrum'],'js:[q1("#variant").closest(".controls")||q1("#variant"),q1("#spectrum")]'],
'lr5-2':['sdr-modulation.html',1040,"set('#variant',99);clk('#load');clk('#sync');q1('#constellation').style.width='52%'",['#constellation','label:has(#center)','label:has(#bw)','label:has(#guess)','#savePrediction'],'js:[q1("#constellation"),q1("#savePrediction"),q1("#note")]'],
'lr5-3':['sdr-modulation.html',1040,"set('#variant',99);clk('#load');for(let k=0;k<4;k++){set('#record',k);set('#center','2440');set('#bw','200');set('#guess','QPSK');set('#note','…');clk('#savePrediction')}clk('#reveal')",['#reveal','js:q1("#reviewRows").closest("table")'],'js:[q1("#reveal"),q1("#reviewRows").closest("table"),q1("#quality")]'],
'lr5-4':['radio.html?lab=5&v=99',1060,"await w(900);clk('#pause')",['js:[q1("#freq").previousElementSibling,q1("#fc").parentElement,q1("#freq")]','js:[q1("#db").parentElement,q1("#gain")]','#plot','#record'],'js:[q1("section.screen"),q1("#record").closest("section,aside,div.panel,.panel")||q1("#rx")]'],
'lr6-1':[I+'perimeter',1040,"set('#limP',-75)",['label:has(#limP),label[for=limP],#limP','js:Q("#plotP article")[0]','js:M2OUT()'],'label:has(#limP)'],
'lr6-2':[I+'perimeter',1040,"set('#guessP','…');clk('#openP')",['label:has(#class0P)','label:has(#why0P)'],'js:Q("#casesP article").slice(0,2)'],
'lr6-3':[I+'perimeter',1040,"set('#guessP','…');clk('#openP');perimeterData(LEGACY_CASE).forEach((r,i)=>set('#class'+i+'P',r[6]));clk('#checkP')",['#endP','#saveP'],'#finishP'],
'lr7-1':[I+'signatures',1040,"",['js:q1("#cards6 svg")','label:has(#v006)','label:has(#p06)'],'js:q1("#cards6 article")',{'z':2.4}],
'lr7-2':[I+'signatures',1040,"const D=signatureData(LEGACY_CASE),pr=(r,k)=>[[10,30,25],[15,20,30]].findIndex(a=>a.filter((x,i)=>r[i]===x).length>=k)+1;D.forEach((r,i)=>{for(let j=0;j<3;j++)set('#v'+i+j+'6',r[j]);set('#p'+i+'6',pr(r,2))});set('#before6','…');clk('#reveal6')",['#truth6','#score6'],'#journal6'],
'lr8-1':[I+'flightlog',1040,"",['js:Q("#flCases article")[1]','label:has(#flT1)','label:has(#flA1)','label:has(#flM1)'],'js:Q("#flCases article")[1]'],
'lr8-2':[I+'flightlog',1040,"const D=flightData(LEGACY_CASE);D.forEach((r,i)=>{const x=r[3].filter(e=>/^(Стан|Status): /.test(e[1])).pop(),a=x?2000-x[0]:null,M=[...q1('#flM'+i).options].map(o=>o.textContent);set('#flT'+i,r[0]);set('#flA'+i,a===null?'–':a);set('#flM'+i,x&&a<=500?M.indexOf(x[1].split(': ')[1])-1:0)});set('#flReason','…');clk('#flCheck')",['#flFacts','#flCompare'],'js:[q1("#flFacts"),q1("#flFields"),q1("#flCompare")]'],
'lr9-1':[I+'gnss',1040,"",['js:Q("#gCards article")[1].querySelector("table")','js:Q("#gCards article")[1].querySelector("svg")','js:Q("#gCards article")[1].querySelectorAll("label")[0]','js:Q("#gCards article")[1].querySelectorAll("label")[1]'],'js:Q("#gCards article")[1]'],
'lr9-2':[I+'gnss',1040,"Q('#gCards article').forEach((a,i)=>{set(a.querySelector('select'),[1,3,2,4,1,5][i]);set(a.querySelector('textarea'),'…')});q1('#gFirst').requestSubmit()",['#gKey','#gResult'],'js:[q1("#gHeading"),q1("#gKey"),q1("#gResult")]'],
'lr10-1':[I+'audit',1040,"set('#audit select',30)",['#audit select','js:Q("#audit>p")[0]','js:Q("#audit>p")[1]'],'js:[q1("#audit .band"),Q("#audit>p")[1]]'],
'lr10-2':[I+'audit',1040,"set('#audit select',30)",['js:Q("#audit form label")[0]','js:Q("#audit form label")[3]','js:q1("#audit form textarea")','js:q1("#audit form button[type=submit]")'],'js:[q1("#audit form p")||q1("#audit form label"),...Q("#audit form label").slice(0,4)]'],
'lr1-5':['bench.html?lab=1&v=99',760,"for(const d of[4,7,12,20,34,62,100,150]){q1('#dist').value=d;clk('[data-act=measure]')}q1('#dist').value=20",['#map','label:has(#dist)','[data-act=measure]'],'js:Q("section.box")[0]'],
'lr1-6':['bench.html?lab=1&v=99',760,"for(const d of[4,7,12,20,34,62,100,150]){q1('#dist').value=d;clk('[data-act=measure]')}const P=JSON.parse(localStorage.getItem('tbzz.bench.v1.1.99')).pts,g=Bench.fit(P),f=Bench.field(99),n=Math.round(g.n*20)/20,a=Math.round(g.a*2)/2,e=a-10*n*Math.log10(f.fence);return keep('tbzz.bench.v1.1.99',{n,a,ans:{reach:num(10**((a-f.sens)/(10*n)),1),edge:num(e,1),out:e>=f.sens?'1':'0',cut:num(e-f.sens,1)}})",['js:q1("input[data-r=a]").closest("label")','js:Q(".kv>div")[1]','js:Q("section.box")[2]'],'js:Q("section.box").slice(1,3)',{'then':"clk('[data-check]')"}],
'lr6-4':['bench.html?lab=6&v=99',760,"return keep('tbzz.bench.v1.6.99',{duty:.3,bw:0,touched:true})",['js:q1("input[data-r=duty]").closest("label")','table.mx'],'js:Q("section.box")[0]'],
'lr6-5':['bench.html?lab=6&v=99',760,"const m=Bench.matrix(Bench.windows(99).rows.filter(o=>o.part==='test'),{duty:.3,bw:0});return keep('tbzz.bench.v1.6.99',{duty:.3,bw:0,touched:true,locked:true,ans:{p:num(m.precision,2),r:num(m.recall,2)}})",['table.mx','js:q1("input[data-a=p]").closest(".f")'],'js:Q("section.box").slice(0,2)'],
'lr6-6':['ai-detector.html?v=99',760,"const M=AICheck.make(99);return keep('tbzz.ai.v1.99',{ran:true,ans:{acc:num(100*M.mTest.acc,1),exp:num(M.expect,1)}})",['table.mx','js:q1("input[data-a=acc]").closest(".f")','#tl','js:q1("#after table")'],'js:Q("section.box").slice(0,2)'],
'lr6-7':['ai-detector.html?v=99',760,"const M=AICheck.make(99),low=Object.entries(M.shuffle).sort((a,b)=>a[1]-b[1])[0][0];return keep('tbzz.ai.v1.99',{ran:true,tried:Object.keys(M.shuffle),feat:low,ans:{acc:num(100*M.mTest.acc,1),exp:num(M.expect,1),why:M.type,way:M.best}})",['.tabs','js:q1(".tabs").parentElement.querySelector("table")','js:q1(".tabs").parentElement.querySelector(".f")','js:q1("select[data-a=why]").closest(".f")'],'js:Q("section.box").slice(2,4)'],
'lr7-3':['bench.html?lab=7&v=99',760,"",['js:Q("canvas[data-ep]")[1]','js:Q(".ep .s")[1]','js:Q("select[data-say]")[1]'],'js:Q(".ep").slice(0,6)'],
'lr7-4':['bench.html?lab=7&v=99',760,"const E=Bench.post(99).eps,d=E.filter(e=>e.truth==='drone');return keep('tbzz.bench.v1.7.99',{say:Object.fromEntries(E.map(e=>[e.id,e.truth])),locked:true,ans:{n:String(d.length),rr:num(d.filter(e=>Bench.radioOnly(e)==='drone').length/d.length,2),rm:'1',miss:'b'}})",['js:Q("section.box")[1].querySelector("table")','js:q1("input[data-a=n]").closest(".f")'],'js:Q("section.box").slice(1,3)',{'then':"clk('[data-check]')"}],
'lr8-3':['bench.html?lab=8&v=99',760,"",['js:q1("select[data-feat]").closest("label")','js:Q("section.box")[0].querySelector("svg")'],'js:Q("section.box")[0]'],
'lr8-4':['bench.html?lab=8&v=99',760,"const rules=[{empty:true,cls:'none'},{c:[['hops','>=',1000]],cls:'personal'},{c:[['hops','>=',70]],cls:'control'},{c:[['hops','>=',10]],cls:'telemetry'},{c:[['flat','<',.55]],cls:'analog'},{c:[['burst','<',.1]],cls:'digital'}],m=Bench.confusion(Bench.sources(99).train,rules,'wlan');if(!(m.acc>=.84))throw Error('правила дають '+m.acc);return keep('tbzz.bench.v1.8.99',{rules,other:'wlan',locked:true})",['js:Q(".rule")[0]','table.mx'],'js:[Q("section.box")[1],...Q("table.mx tr").slice(0,5)]'],
'lr9-3':['bench.html?lab=9&v=99',760,"return keep('tbzz.bench.v1.9.99',{sig:'diff',x:5,hold:3,b0:0,b1:40})",['label:has([data-sig])','js:q1("[data-b=b0]").closest("label")','#gn'],'js:Q("section.box")[0]'],
'lr9-4':['bench.html?lab=9&v=99',760,"for(const s of['cn','agc','diff']){set('[data-sig]',s);set('[data-hold]',3);if(s==='diff')set('[data-x]','5');clk('[data-act=run]')}const g=Bench.gnss(99);for(const[k,x]of[['t0',g.start],['type',g.type],['sh',g.shade[0]],['fix','b']])set('[data-a='+k+']',x);clk('[data-check]')",['js:q1("[data-x]").closest(".row")','js:Q("section.box")[1].querySelector("table")','js:q1("input[data-a=t0]").closest(".f")'],'js:Q("section.box").slice(1,3)'],
'lr10-3':['bench.html?lab=10&v=30',760,"return keep('tbzz.bench.v1.10.30',AUD(30))",['js:Q("section.box")[0].querySelector("svg")','js:Q("section.box")[1].querySelector("table")'],'js:Q("section.box").slice(0,2)'],
'lr10-4':['bench.html?lab=10&v=30',760,"return keep('tbzz.bench.v1.10.30',AUD(30))",['js:Q("section.box")[2]','js:q1("input[data-a=b]").closest(".f")'],'js:Q("section.box").slice(2,4)',{'then':"clk('[data-check]')"}],
'lr10-5':['range.html?v=30',1040,"RNG();await w(200)",['js:Q("button[data-do^=chk]:not([disabled])")[0]','js:Q(".act button:not([disabled])")[0]'],'js:[q1(".bar"),q1(".g")]',{'max':1000}],
'com-3':['report-studio.html?lab=2&v=99',1040,"",['label:has(#files)','label:has(#shotFiles)'],'js:[by("h2",/^2\\./),q1("#shotFiles")]'],
'com-4':['cyber-defense.html?lab=2&v=99',1040,"CYB();clk('#reveal');set('#policy',2);clk('#trial')",['#comparison','label:has(#chosen)','#analysis'],'#evaluation'],
}
for n in range(1,11):S[f'sec-{n}']=[f'cyber-defense.html?lab={n}&v={99 if n<10 else 30}',1040,"CYB();set('#policy',2)",['label:has(#policy),#policy','#trial','#reveal'],'js:[q1("#policy").closest("section").querySelector("h2"),q1("#test table"),q1("#reveal")]']
EXTRA='''window.AUD=v=>{/* перевірки за вагою в межах часу, правильні статуси, найкращий набір заходів і відповіді */
 const B=Bench,a=B.audit(v),tested=[],stat={};let t=0,best=null;for(const r of[...B.REQ].sort((x,y)=>y[3]-x[3]||x[5]-y[5]))if(t+r[5]<=a.time){t+=r[5];tested.push(r[0])}for(const r of B.REQ)stat[r[0]]=tested.includes(r[0])?(a.checks[r[0]].bad?'bad':'ok'):'open';
 for(let m=0;m<1<<B.FIX.length;m++){const s=B.FIX.filter((_,i)=>m>>i&1),c=s.reduce((x,f)=>x+f[2],0);if(c>a.budget)continue;const ids=s.map(f=>f[0]),k=B.risk(a,tested,ids);if(!best||k<best.k||k===best.k&&c<best.c)best={k,c,ids}}
 const n=tested.length,bad=tested.filter(id=>a.checks[id].bad).length;return{tested,stat,fixes:best.ids,locked:true,ans:{b:String(bad),o:String(10-n),p:num((n-bad)/n,2),r:String(best.k),z:'b'}}};
window.M2OUT=()=>{/* подія M2 поза дозволеним часом 09:00–09:30 */const k=perimeterData(LEGACY_CASE).findIndex(r=>/^[MМ]2$/.test(r[2])&&(r[1]>'09:30'||r[1]<'09:00'));if(k<0)throw Error('немає M2 поза часом');return Q('#plotP article')[k]};
window.CYB=()=>{for(const k of[0,1]){set('#policy',k);clk('#trial')}};
window.RNG=()=>{const K=Object.keys(localStorage);clk('[data-go]');for(let t=0;t<3;t++){const b=Q('button[data-do^=chk]:not([disabled])');if(b[0])b[0].click();clk('[data-end]')}const b=Q('button[data-do^=chk]:not([disabled])');if(b[1])b[1].click()};'''
MARK='''([L,area,o])=>{const get=s=>{let r=s.startsWith('js:')?(0,eval)(s.slice(3)):[...document.querySelectorAll(s)];r=(r instanceof Element?[r]:[...r]).filter(Boolean).map(e=>e.tagName==='TEXTAREA'&&e.closest('label')||e);const v=r.map(e=>e.getBoundingClientRect()).filter(b=>b.width>2&&b.height>2);if(!v.length)throw Error('не знайдено '+s);const x=Math.min(...v.map(b=>b.left)),y=Math.min(...v.map(b=>b.top));return{x:x+scrollX,y:y+scrollY,w:Math.max(...v.map(b=>b.right))-x,h:Math.max(...v.map(b=>b.bottom))-y}};
 const A=get(area),R=L.map(get),box=document.createElement('div');box.style.cssText='position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';document.body.append(box);const used=[];
 R.forEach((r,i)=>{const p=4,f=document.createElement('div');f.style.cssText=`position:absolute;left:${r.x-p}px;top:${r.y-p}px;width:${r.w+2*p}px;height:${r.h+2*p}px;box-sizing:border-box;border:2.5px solid #e8590c;border-radius:8px;box-shadow:0 0 0 1px #ffffffb0`;box.append(f);
  let x=Math.max(2,r.x-p-20),y=Math.max(2,r.y-p-20);while(used.some(u=>Math.hypot(u[0]-x,u[1]-y)<27))x+=28;used.push([x,y]);const n=document.createElement('div');n.textContent=i+1;n.style.cssText=`position:absolute;left:${x}px;top:${y}px;width:26px;height:26px;border-radius:50%;background:#e8590c;color:#fff;font:700 15px/26px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff`;box.append(n)});
 const X=document.documentElement,x0=Math.max(0,Math.min(A.x-18,...R.map(r=>r.x-26))),x1=Math.min(X.scrollWidth,A.x+A.w+18),low=Math.max(A.y+A.h,...(o.max?[]:R.map(r=>r.y+r.h)));let y0=Math.max(0,Math.min(A.y-18,...R.map(r=>r.y-26))),y1=Math.min(X.scrollHeight,low+18);if(o.max)y1=Math.min(y1,y0+o.max);
 /* межа знімка не має різати рядок тексту чи кнопку навпіл */const T=[],add=(b,e)=>{if(b.width>1&&b.height>1&&b.height<60&&b.right>x0&&b.left<x1&&e.checkVisibility())T.push([b.top+scrollY,b.bottom+scrollY])};const W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=W.nextNode();)if(n.data.trim()&&!box.contains(n)){const g=document.createRange();g.selectNodeContents(n);for(const b of g.getClientRects())add(b,n.parentElement)}for(const e of document.querySelectorAll('button,select,input,textarea,.btn'))add(e.getBoundingClientRect(),e);
 for(let k=0;k<5;k++){const c=T.filter(t=>t[0]<y0&&t[1]>y0+1);if(!c.length)break;y0=Math.max(0,Math.min(...c.map(t=>t[0]))-5)}for(let k=0;k<5;k++){const c=T.filter(t=>t[0]<y1-1&&t[1]>y1);if(!c.length)break;const t=Math.min(...c.map(t=>t[0]))-3;y1=t>=low+5||o.max?t:Math.min(X.scrollHeight,Math.max(...c.map(t=>t[1]))+5);if(t>=low+5||o.max)break}
 return{x:x0,y:y0,width:x1-x0,height:y1-y0}}'''
sizes={};bad=0
with sync_playwright() as p:
    b=p.chromium.launch()
    for k,v in S.items():
        if ONLY and not re.search(ONLY,k):continue
        u,W,js,m,area=v[:5];o=v[5] if len(v)>5 else {}
        c=b.new_context(viewport={'width':W,'height':900},device_scale_factor=o.get('z',1.5),locale='en-US' if EN else 'uk-UA',timezone_id='Europe/Kyiv',color_scheme='light',reduced_motion='reduce',accept_downloads=True);g=c.new_page();g.on('dialog',lambda d:d.accept())
        try:
            RUN=lambda js:g.evaluate('async js=>await (0,eval)("(async()=>{"+js+"})()")',js)
            g.goto(BASE+u);g.wait_for_timeout(600);g.add_script_tag(content=HELP+EXTRA);r=RUN(js);g.wait_for_timeout(250)
            if r=='RELOAD':g.reload();g.wait_for_timeout(600);g.add_script_tag(content=HELP+EXTRA);RUN(o.get('then',''));g.wait_for_timeout(250)
            g.add_style_tag(content='*{caret-color:transparent!important;scroll-behavior:auto!important}');g.evaluate('document.activeElement&&document.activeElement.blur()');r=g.evaluate(MARK,[m,area,o]);im=Image.open(io.BytesIO(g.screenshot(clip=r,full_page=True))).convert('RGB');im.save(OUT+k+'.webp','WEBP',quality=80,method=6);sizes[k]=list(im.size)
        except Exception as e:bad+=1;print('ПОМИЛКА',k,' '.join(str(e).split())[:200])
        c.close()
    b.close()
f=ROOT+'/i18n/shot-size.json'
if EN and len(sys.argv)<4:
    old=json.load(open(f,encoding='utf-8')) if os.path.exists(f) else {};old.update(sizes);open(f,'w',encoding='utf-8').write(json.dumps(old,separators=(',',':')))
elif not EN and len(sys.argv)<4:
    f=ROOT+'/wireless/lab-guides.js';t=open(f,encoding='utf-8').read();m=re.search(r'window\.TBZZ_SHOTS=(\{[^}]*\})',t);old=json.loads(m.group(1));old.update(sizes);open(f,'w',encoding='utf-8').write(t[:m.start(1)]+json.dumps(old,separators=(',',':'))+t[m.end(1):])
print('знімків',len(sizes),'помилок',bad)
