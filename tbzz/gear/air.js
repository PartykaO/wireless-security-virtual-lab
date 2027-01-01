/* Ефір, приймачі та завдання за варіантом. Лише числа, без сторінки: працює в браузері та в Node. */
(function(root){
'use strict';
const K=root.K||require(process.env.TBZZ_KIT||'../stand/kit.js'),G={};
const R=(v,s)=>K.rng(v*7919+s*104729+17),pick=K.pick,int=K.int,r1=(x,d=1)=>+x.toFixed(d);
const lg=x=>10*Math.log10(x),sum=(a,b)=>lg(10**(a/10)+10**(b/10));

/* ================= приймачі ================= */
G.RX={
 hackrf:{name:'HackRF One',bits:8,fs:[2,4,8,10,12.5,16,20],bw:[1.75,2.5,3.5,5,6,7,8,9,10,12,14,15,20],
  gains:[{id:'amp',n:'Підсилювач amp',l:[0,1],f:x=>x?'увімк.':'вимк.'},{id:'lna',n:'Підсилення LNA',l:[0,8,16,24,32,40],u:'дБ'},{id:'vga',n:'Підсилення VGA',l:Array.from({length:32},(_,i)=>i*2),u:'дБ'},{id:'att',n:'Атенюатор на вході',l:[0,10,20,30],u:'дБ'}],
  gain:s=>11*s.amp+s.lna+s.vga-s.att,fs0:-2,nf:s=>s.att+(s.amp?7+(40-s.lna)*.1:12+(40-s.lna)*.35)},
 lime:{name:'LimeSDR-USB',bits:12,fs:[2,5,10,20,30.72,40,61.44],bw:[1.5,3,5,10,20,30,50,60],
  gains:[{id:'lna',n:'Підсилення LNA',l:[0,3,6,9,12,15,18,21,24,27,30],u:'дБ'},{id:'tia',n:'Підсилення TIA',l:[0,9,12],u:'дБ'},{id:'pga',n:'Підсилення PGA',l:Array.from({length:32},(_,i)=>i-12),u:'дБ'}],
  gain:s=>s.lna+s.tia+s.pga,fs0:-8,nf:s=>4+(30-s.lna)*.45+(s.tia?0:3)}};
G.PORT={LNAL:[700,900],LNAH:[2000,2600],LNAW:[700,2600]};
const loss=(dev,s,f)=>dev==='lime'&&(f<G.PORT[s.ant][0]||f>G.PORT[s.ant][1])?25:0;
/* рівні в дБм на роз’ємі антени; density – на 1 Гц */
G.levels=(dev,s,n,bits)=>{const D=G.RX[dev],FS=D.fs0-D.gain(s),fsHz=s.fs*1e6,b=bits||D.bits,na=-174+D.nf(s),nq=FS-(6.02*b+1.76)-lg(fsHz),N=sum(na,nq),L=loss(dev,s,n.f),P=n.p-L,strong=n.near?n.near.p-loss(dev,s,n.near.f):-200,top=Math.max(P,strong);
 return{FS,N,na,nq,P,L,strong,snr:P-N-lg(n.bw*1e6),margin:FS-top}};
G.checks=(dev,s,n,bits)=>{const l=G.levels(dev,s,n,bits),half=Math.min(s.fs,s.bw)/2,off=Math.abs(n.f-s.fc),o=[],d=x=>K.fmt(x,1),add=(id,ok,t,why)=>o.push({id,ok,t,why});
 if(dev==='lime'){const p=G.PORT[s.ant];add('ant',!l.L,l.L?'Вхід '+s.ant+' не для '+K.fmt(n.f,1)+' МГц':'Вхід '+s.ant+' підходить','Вхід '+s.ant+' розрахований на '+p[0]+'–'+p[1]+' МГц.')}
 if(n.safe)add('safe',n.p-s.att<=-20,'На вході '+d(n.p-s.att)+' дБм','Потрібно не більше −20 дБм: межа HackRF −5 дБм, а запас захищає від випадкової зміни підсилення.');
 add('band',off+n.bw/2<=half*1.001,off+n.bw/2<=half*1.001?'Сигнал у смузі':'Сигнал не вміщується у смугу','Від центра до краю сигналу '+K.fmt(off+n.bw/2,2)+' МГц, а половина смуги – '+K.fmt(half,2)+' МГц.');
 if(!n.wide)add('dc',off>=n.bw/2+.1,off>=n.bw/2+.1?'Сигнал осторонь центра':'Сигнал лежить на лінії центра','У центрі екрана стоїть власна лінія приймача. Зсуньте частоту щонайменше на '+K.fmt(n.bw/2+.1,2)+' МГц.');
 if(dev==='hackrf')add('fs',s.fs>=8,s.fs>=8?'Частота дискретизації достатня':'Замала частота дискретизації','Для HackRF радять щонайменше 8 млн відліків за секунду.');
 add('filt',n.wide?s.bw<=s.fs:s.bw<=s.fs*.75+1e-9,(n.wide?s.bw<=s.fs:s.bw<=s.fs*.75+1e-9)?'Фільтр вужчий за смугу запису':'Фільтр заширокий','Фільтр має бути '+(n.wide?'не ширшим за частоту дискретизації':'не ширшим за 75 % частоти дискретизації')+', інакше сусідні сигнали накладуться на запис.');
 add('clip',l.margin>=n.head,l.margin>=0?'Запас до перевантаження '+d(l.margin)+' дБ':'Перевантаження на '+d(-l.margin)+' дБ','Потрібно щонайменше '+n.head+' дБ. Менше підсилення – більший запас.');
 add('snr',l.margin>=0&&l.snr>=n.snr,l.margin<0?'Сигнал над шумом не виміряти: перевантаження':'Сигнал над шумом '+d(l.snr)+' дБ',l.margin<0?'Спершу приберіть перевантаження: воно спотворює рівні.':'Потрібно щонайменше '+n.snr+' дБ.');
 return o};
G.passed=(dev,s,n)=>G.checks(dev,s,n).every(c=>c.ok);
/* спектр у дБ відносно повної шкали */
G.psd=(dev,s,n,nb,o={})=>{const l=G.levels(dev,s,n,o.bits),bin=s.fs*1e6/nb,nz=l.N+lg(bin)-l.FS,qz=l.nq+lg(bin)-l.FS,az=l.na+lg(bin)-l.FS,out=new Float64Array(nb),over=Math.max(0,-l.margin);
 const roll=x=>{const h=s.bw/2,a=Math.abs(x);return a<=h?0:-Math.min(70,45*Math.log2(a/h)*1.6)};
 const sig=[{f:n.f,bw:n.bw,p:l.P}];if(n.near)sig.push({f:n.near.f,bw:n.near.bw,p:l.strong});for(const q of n.also||[])sig.push({f:q.f,bw:q.bw,p:q.p-loss(dev,s,q.f)});
 for(let i=0;i<nb;i++){const x=(i+.5)/nb*s.fs-s.fs/2,rf=roll(x);let p=10**(qz/10)+10**((az+rf)/10);
  for(const g of sig){const c=g.f-s.fc,h=g.bw/2;for(const m of over>0?[1,-1,3]:[1]){const u=Math.abs(x-c*m),w=Math.max(h,s.fs/nb*.6),e=u<=w?0:-Math.min(90,(u-w)/w*(g.bw>1?60:26));p+=10**((g.p-l.FS-lg(Math.max(1,2*w*1e6/bin))+e+rf-(m===1?0:14+Math.max(0,10-over)))/10)}}
  const dc=Math.abs(x)/(s.fs/nb);p+=10**(((dev==='lime'?-74:-50)-dc*dc*(dev==='lime'?9:5))/10);
  if(over>0)p+=10**((nz+Math.min(34,over*1.3))/10);out[i]=lg(p)}
 return out};
G.cmd=(dev,s,name)=>dev==='hackrf'?'hackrf_transfer -r '+name+'.cs8 -f '+Math.round(s.fc*1e6)+' -s '+s.fs*1e6+' -b '+s.bw*1e6+' -a '+s.amp+' -l '+s.lna+' -g '+s.vga+' -n '+s.fs*1e7:
 'sdr.setAntenna(SOAPY_SDR_RX, 0, "'+s.ant+'")\nsdr.setFrequency(SOAPY_SDR_RX, 0, '+Math.round(s.fc*1e6)+')\nsdr.setSampleRate(SOAPY_SDR_RX, 0, '+s.fs*1e6+')\nsdr.setBandwidth(SOAPY_SDR_RX, 0, '+s.bw*1e6+')\nsdr.setGain(SOAPY_SDR_RX, 0, "LNA", '+s.lna+')\nsdr.setGain(SOAPY_SDR_RX, 0, "TIA", '+s.tia+')\nsdr.setGain(SOAPY_SDR_RX, 0, "PGA", '+s.pga+')';

/* ---------- потреби та налаштування ---------- */
G.needs=(dev,v)=>{const r=R(v,dev==='lime'?31:3);
 if(dev==='hackrf'){const lo=pick(r,[868.1,868.3,868.5]),ch=pick(r,[1,6,11]),wf=2407+5*ch,pm=446.00625+.0125*int(r,0,15),up=pick(r,[-1,1]);
  const A=int(r,-62,-50),B=-(int(r,1070,1092)/10),C=int(r,-48,-38),D=int(r,-7,2);
  const g3=[[0,16,16],[0,8,16],[0,8,10]].map(([amp,lna,vga])=>({amp,lna,vga,att:0}));
  return[
   {id:'n1',name:'Свій датчик',f:433.92,bw:.04,p:A,snr:20,head:6,step:.1,goal:'Запишіть датчик на 433,92 МГц. Він за кілька метрів.',start:{fc:433.92,fs:2,bw:1.75,amp:1,lna:40,vga:30,att:0},best:{fc:r1(433.92+.3*up,2),fs:8,bw:1.75,amp:0,lna:16,vga:16,att:0},file:'datchyk',why:'Датчик близько, тому вистачає середнього підсилення без amp. Частоту зсунуто на 0,3 МГц, щоб сигнал не ліг на лінію в центрі. Вузький фільтр відсікає сусідів.'},
   {id:'n2',name:'Слабкий сигнал',f:lo,bw:.125,p:B,snr:6,head:6,step:.1,goal:'Почуйте далекий передавач LoRa на '+K.fmt(lo,1)+' МГц.',start:{fc:lo,fs:8,bw:7,amp:0,lna:8,vga:10,att:0},best:{fc:r1(lo+.4*up,1),fs:8,bw:1.75,amp:1,lna:40,vga:20,att:0},file:'lora',why:'Слабкому сигналу допомагають amp і LNA: вони стоять першими й менше додають свого шуму. Саме лише VGA піднімає сигнал разом із шумом.'},
   {id:'n3',name:'Канал Wi-Fi',wide:1,f:wf,bw:16.6,p:C,snr:20,head:10,step:1,goal:'Запишіть увесь канал '+ch+' своєї точки доступу: центр '+wf+' МГц, ширина 20 МГц.',start:{fc:wf-8*up,fs:8,bw:5,amp:1,lna:24,vga:20,att:0},best:Object.assign({fc:wf,fs:20,bw:20},g3.find(g=>-2-(g.lna+g.vga)-C>=10)||g3[2]),file:'wifi_k'+ch,why:'Каналу 20 МГц потрібна вся смуга HackRF. Лінію в центрі тут не обходять: сигнал ширший за неї. Запас 10 дБ потрібен, бо рівень Wi-Fi різко стрибає.'},
   {id:'n4',name:'Рація поруч',safe:1,f:r1(pm,5),bw:.0125,p:D,snr:20,head:6,step:.1,goal:'Запишіть свою рацію на '+K.fmt(pm,5)+' МГц. Вона за два метри, на антені '+K.fmt(D,0)+' дБм.',start:{fc:446,fs:8,bw:1.75,amp:1,lna:16,vga:16,att:0},best:{fc:r1(446.1+.3*up,1),fs:8,bw:1.75,amp:0,lna:0,vga:D>-3?10:16,att:30},file:'ratsiia',why:'Такий рівень може пошкодити вхід: межа HackRF −5 дБм. Спершу атенюатор 30 дБ або більша відстань, потім підсилення.'}]}
 const f1=r1(868.95+.05*int(r,-2,2),2),c1=pick(r,[1,6]),a=2407+5*c1,b=a+25,w=r1(868.1+.1*int(r,0,2),1),lt=pick(r,[1815,1842.5,1865]),up=pick(r,[-1,1]),P=int(r,-76,-64),Q=int(r,-58,-48),S=int(r,-40,-34),W=int(r,-99,-95),L=int(r,-68,-58);
 return[
  {id:'n1',name:'Датчик 868',f:f1,bw:.1,p:P,snr:20,head:6,step:.1,goal:'Запишіть датчик на '+K.fmt(f1,2)+' МГц.',start:{ant:'LNAH',fc:f1,fs:2,bw:3,lna:0,tia:0,pga:-6},best:{ant:'LNAL',fc:r1(f1+.6*up,2),fs:5,bw:3,lna:21,tia:9,pga:0},file:'datchyk868',why:'868 МГц лежить у діапазоні входу LNAL. Вхід у програмі має збігатися з тим, куди під’єднано антену.'},
  {id:'n2',name:'Два канали Wi-Fi',wide:1,f:(a+b)/2,bw:41.6,p:Q,snr:20,head:10,step:1,goal:'Запишіть одразу канали '+c1+' і '+(c1+5)+': від '+K.fmt(a-8.3,1)+' до '+K.fmt(b+8.3,1)+' МГц.',start:{ant:'LNAL',fc:a,fs:20,bw:20,lna:30,tia:12,pga:12},best:{ant:'LNAH',fc:Math.round((a+b)/2),fs:61.44,bw:50,lna:15,tia:9,pga:0},file:'wifi_'+c1+'_'+(c1+5),why:'Два канали разом займають понад 40 МГц. HackRF такого за раз не запише, а LimeSDR у порті USB 3.0 – так.'},
  {id:'n3',name:'Слабкий біля сильного',f:w,bw:.125,p:W,snr:10,head:6,step:.1,near:{f:r1(w+.9,1),bw:.1,p:S},goal:'Поруч працює потужний передавач на '+K.fmt(w+.9,1)+' МГц. Покажіть слабкий сигнал на '+K.fmt(w,1)+' МГц і не перевантажте приймач.',start:{ant:'LNAL',fc:w,fs:5,bw:3,lna:30,tia:12,pga:19},best:{ant:'LNAL',fc:r1(w+.5,1),fs:5,bw:3,lna:15,tia:9,pga:-4},file:'dva_syhnaly',why:'Підсилення обмежує сильний сусід. Слабкий сигнал видно завдяки 12 розрядам: шум оцифрування значно нижчий, ніж у 8-розрядного HackRF.'},
  {id:'n4',name:'LTE 1800',wide:1,f:lt,bw:18,p:L,snr:20,head:10,step:.5,goal:'Запишіть несну LTE: центр '+K.fmt(lt,1)+' МГц, ширина 18 МГц.',start:{ant:'LNAL',fc:lt-9,fs:10,bw:10,lna:9,tia:0,pga:0},best:{ant:'LNAW',fc:lt,fs:30.72,bw:20,lna:21,tia:9,pga:0},file:'lte1800',why:'1800 МГц лежить між вузькими входами, тож потрібен широкий LNAW. Для смуги 18 МГц беруть 30,72 млн відліків за секунду.'}]};

/* ================= HackRF із приставкою PortaPack ================= */
G.PPR=[12.5,16,25,32,50,75,100,150,250,500,600,750,1000,1250,1500,1750,2000,2250,2500,3000,3500,4000,4500,5000,5500];
G.PPS=[['10Hz',1e-5],['50Hz',5e-5],['0.1kH',1e-4],['1kHz',.001],['5kHz',.005],['6.25k',.00625],['8.33k',.00833],['9kHz',.009],['10kHz',.01],['12.5k',.0125],['15kHz',.015],['25kHz',.025],['30kHz',.03],['50kHz',.05],['100kH',.1],['250kH',.25],['500kH',.5],['750kH',.75],['1MHz',1]];
G.PPG=[['Manual',0,0],['433 BAND',423,443],['LoRa 868EU',863,870],['BL / WIFI 2.4GHz',2320,2560],['WIFI 5GHz',5160,5900]];
/* приймач бере відліки з запасом, а потім проріджує їх до вибраної смуги Rate (кГц) */
G.ppFs=rate=>{let x=rate/1000;while(x<4)x*=2;return Math.min(20,x)};
G.ppLev=(s,n)=>G.levels('hackrf',{fc:s.f,fs:G.ppFs(s.rate),bw:1.75,amp:s.amp,lna:s.lna,vga:s.vga,att:s.att||0},n);
G.ppNeeds=v=>{const o=G.needs('hackrf',v),A=o[0],B=o[1],D=o[3],r=R(v,109),up=pick(r,[-1,1]),ch=pick(r,[1,6,11]),rest=K.shuffle(r,[1,6,11].filter(x=>x!==ch));
 return[
  {id:'n1',name:'Свій датчик',app:'capture',f:433.92,bw:.04,p:A.p,snr:20,head:6,burst:1.4,goal:'Датчик на 433,92 МГц стоїть за кілька метрів. Підготуйте його запис на картку.',start:{f:433.92,stp:11,amp:1,lna:40,vga:30,rate:2500,fmt:'C8',att:0},best:{f:r1(433.92+.1*up,2),stp:11,amp:0,lna:16,vga:16,rate:500,fmt:'C16',att:0},why:'Для близького датчика вистачає AMP 0, LNA 16, VGA 16. Частоту зсунуто на 100 кГц, щоб датчик не ліг на лінію в центрі. Rate 500k встигає записати майже кожна картка.'},
  {id:'n2',name:'Слабкий сигнал',app:'capture',f:B.f,bw:.125,p:B.p,snr:6,head:6,burst:2.2,goal:'Покажіть на водоспаді далекий передавач LoRa на '+K.fmt(B.f,1)+' МГц.',start:{f:B.f,stp:11,amp:0,lna:8,vga:10,rate:250,fmt:'C16',att:0},best:{f:r1(B.f+.15*up,2),stp:11,amp:1,lna:40,vga:20,rate:500,fmt:'C16',att:0},why:'Слабкому сигналу допомагають AMP і LNA: вони стоять першими й додають менше свого шуму. Якщо піднімати лише VGA, разом із сигналом росте й шум.'},
  {id:'n3',name:'Рація поруч',app:'capture',safe:1,f:D.f,bw:.0125,p:D.p,snr:20,head:6,burst:3,goal:'Підготуйте запис своєї рації на '+K.fmt(D.f,5)+' МГц. Вона за два метри, на антені '+K.fmt(D.p,0)+' дБм.',start:{f:446,stp:11,amp:1,lna:16,vga:16,rate:1500,fmt:'C8',att:0},best:{f:r1(Math.round(D.f*40)/40+.1*up,3),stp:11,amp:0,lna:0,vga:D.p>-3?10:16,rate:500,fmt:'C16',att:30},why:'Такий рівень може пошкодити вхід: межа −5 дБм. Спершу атенюатор 30 дБ між антеною і приладом, потім підсилення.'},
  {id:'n4',name:'Огляд 2,4 ГГц',app:'glass',f:2407+5*ch,ch,p:-int(r,40,48),head:6,aps:[{c:ch,p:-int(r,40,48),d:.82},{c:rest[0],p:-int(r,52,60),d:.3},{c:rest[1],p:-int(r,56,66),d:.16}],goal:'Покажіть увесь діапазон Wi-Fi 2,4 ГГц і поставте маркер на найзайнятіший канал.',start:{gp:1,gmin:423,gmax:443,gamp:1,glna:40,gvga:40,gm:120},best:{gp:3,gmin:2320,gmax:2560,gamp:0,glna:16,gvga:16,gm:0},why:'Looking Glass проходить широкий діапазон по шматках і показує, де є сигнали. Записати канал Wi-Fi цілком він не може: для 20 МГц потрібен режим HackRF і ноутбук.'}]};
G.ppChecks=(s,n,app)=>{const o=[],d=x=>K.fmt(x,1),add=(id,ok,t,why)=>o.push({id,ok,t,why});
 const nm={capture:'Capture',glass:'Looking Glass'}[n.app];add('app',app===n.app,app===n.app?'Відкрито '+nm:'Потрібна програма '+nm,'Поверніться в меню стрілкою вгорі ліворуч і відкрийте '+nm+'.');if(app!==n.app)return o;
 if(n.app==='glass'){const a=s.gmin<=2402&&s.gmax>=2480,w=s.gmax-s.gmin<=250,top=Math.max(...n.aps.map(x=>x.p)),mr=-2-G.RX.hackrf.gain({amp:s.gamp,lna:s.glna,vga:s.gvga,att:0})-top,m=s.gmin+(s.gm+.5)*(s.gmax-s.gmin)/240;
  add('rng',a,a?'Видно весь діапазон 2,4 ГГц':'Діапазон 2,4 ГГц видно не весь','У полі P: виберіть BL / WIFI 2.4GHz.');add('wide',w,w?'Діапазон не заширокий':'Діапазон заширокий','Що ширший діапазон, то повільніше він оновлюється.');
  add('clip',mr>=n.head,mr>=0?'Запас до перевантаження '+d(mr)+' дБ':'Перевантаження на '+d(-mr)+' дБ','Зменште підсилення: почніть з AMP 0, LNA 16, VGA 16.');add('mark',a&&Math.abs(m-n.f)<=5,a&&Math.abs(m-n.f)<=5?'Маркер на каналі '+n.ch:'Маркер не на найзайнятішому каналі','Виділіть поле MARKER і коліщатком наведіть його на найяскравішу смугу.');return o}
 const l=G.ppLev(s,n),half=s.rate/2000,off=Math.abs(n.f-s.f),e=off+n.bw/2;
 if(n.safe)add('safe',n.p-s.att<=-20,'На вході '+d(n.p-s.att)+' дБм','Потрібно не більше −20 дБм. Межа входу −5 дБм, а запас захищає від випадкового AMP.');
 add('band',e<=half*1.001,e<=half*1.001?'Сигнал у смузі':'Сигнал не вміщується у смугу','Від центра до краю сигналу '+K.fmt(e*1000,0)+' кГц, а половина Rate – '+K.fmt(half*1000,0)+' кГц.');
 add('dc',off>=n.bw/2+.03,off>=n.bw/2+.03?'Сигнал осторонь центра':'Сигнал лежить на лінії центра','У центрі стоїть власна лінія приймача. Зсуньте частоту хоча б на '+K.fmt((n.bw/2+.03)*1000,0)+' кГц.');
 add('rate',s.rate<=1000,s.rate<=1000?'Картка встигає записувати':'Rate завеликий: запис матиме дірки','Для надійного запису Rate не більший за 1000k. Понад 1250k значок запису жовтіє.');
 add('clip',l.margin>=n.head,l.margin>=0?'Запас до перевантаження '+d(l.margin)+' дБ':'Перевантаження на '+d(-l.margin)+' дБ','Потрібно щонайменше '+n.head+' дБ. Менше підсилення – більший запас.');
 add('snr',l.margin>=0&&l.snr>=n.snr,l.margin<0?'Сигнал над шумом не виміряти: перевантаження':'Сигнал над шумом '+d(l.snr)+' дБ',l.margin<0?'Спершу приберіть перевантаження: воно спотворює рівні.':'Потрібно щонайменше '+n.snr+' дБ.');return o};
/* рядок водоспаду на екрані приладу: 240 значень від 0 до 255 */
const ppv=x=>K.clamp(290+2.6*x,0,255);
G.ppRow=(s,S,rnd)=>{const o=new Float32Array(240),q={amp:s.amp,lna:s.lna,vga:s.vga,att:s.att||0},FS=-2-G.RX.hackrf.gain(q),fs=G.ppFs(s.rate)*1e6,bin=s.rate*1000/256,N=sum(-174+G.RX.hackrf.nf(q),FS-49.92-lg(fs))+lg(bin);let top=-200;for(const g of S)if(Math.abs(g.f-s.f)<s.rate/2000+.3)top=Math.max(top,g.p);const ov=Math.max(0,top-FS),nz=10**((N+Math.min(20,ov*.7)-FS)/10);
 for(let i=0;i<240;i++)o[i]=nz*(-(Math.log(1-rnd())+Math.log(1-rnd()))/2);
 const put=(f,bw,p)=>{const a=(f-bw/2-s.f)*1e6/bin+120,b=(f+bw/2-s.f)*1e6/bin+120,w=10**((p-FS-lg(Math.max(1,bw*1e6/bin)))/10);for(let i=Math.max(0,Math.floor(a-4));i<=Math.min(239,Math.ceil(b+4));i++){const u=i+.5<a?a-i-.5:i+.5>b?i+.5-b:0;if(u<4)o[i]+=w*10**(-(u*u*.9))*(.55+.9*rnd())}};
 for(const g of S){put(g.f,g.bw,g.p);if(ov>0)for(const m of[-1,3])put(s.f+(g.f-s.f)*m,g.bw,g.p-16)}
 for(let i=117;i<123;i++)o[i]+=10**((-41-(i-119.5)**2*7)/10);for(let i=0;i<240;i++)o[i]=ppv(lg(o[i]));return o};
/* один прохід Looking Glass */
G.glassRow=(s,A,rnd)=>{const o=new Float32Array(240),q={amp:s.gamp,lna:s.glna,vga:s.gvga,att:0},FS=-2-G.RX.hackrf.gain(q),df=(s.gmax-s.gmin)/240,N=sum(-174+G.RX.hackrf.nf(q),FS-122.9)+lg(Math.max(.05,df)*3e5),S=A.filter(a=>rnd()<a.d);let top=-200;for(const a of S)if(2407+5*a.c>s.gmin&&2407+5*a.c<s.gmax)top=Math.max(top,a.p);const ov=Math.max(0,top-FS);
 for(let i=0;i<240;i++){const f=s.gmin+(i+.5)*df;let p=10**((N+Math.min(20,ov*.7)-FS)/10)*(-(Math.log(1-rnd())+Math.log(1-rnd()))/2);for(const a of S){const u=Math.abs(f-2407-5*a.c),e=u<8.4?0:(u-8.4)*5;if(e<50)p+=10**((a.p-FS-18-e)/10)*(.4+1.2*rnd())}if(f>2402&&f<2480&&rnd()<.012)p+=10**((-60-FS)/10);o[i]=ppv(lg(p))}return o};
/* сигнали, що зараз в ефірі: для водоспаду приладу */
G.fallAir=X=>{const[,cw,lo,se]=X.sig;return t=>{const o=[{f:cw.f,bw:.001,p:-76}],u=((t%X.dur)+X.dur)%X.dur;if(lo.on.some(([a,b])=>u>=a&&u<b))o.push({f:lo.f,bw:lo.bw,p:-66});const w=(((t-se.on[0][0])%X.T)+X.T)%X.T;if(w<.3)o.push({f:se.f,bw:.026,p:-52});return o}};
/* перелік у програмі Weather */
G.wx=v=>{const X=G.pwm(v),r=R(v,97),T=K.shuffle(r,['Bresser3CH','InFactory','GT-WT02','FO-WH2','AuriolTH','Oregon2']).slice(0,3),me={type:'NexusTH',id:X.id,temp:X.tc,hum:int(r,35,80),ch:int(r,1,3),batt:0,age:int(r,2,6),every:14,me:1},L=[me];
 T.forEach((type,i)=>{let id;do id=int(r,16,250);while(L.some(x=>Math.abs(x.id-id)<3));L.push({type,id,temp:i===0?X.tc+pick(r,[-1,1]):int(r,-12,30),hum:int(r,30,90),ch:i===1?me.ch:int(r,1,3),batt:int(r,0,3)?0:1,age:int(r,1,40),every:int(r,18,50)})});
 const m=L.pop();L.splice(int(r,0,1),0,m);return L.sort((a,b)=>a.age-b.age)};

/* ================= водоспад HackRF ================= */
G.fallH=v=>{const r=R(v,5),lora=pick(r,[868.1,868.3,868.5]),lbw=pick(r,[125,250]),fc=pick(r,[867.7,867.8,867.9]),sf=r1(868.66+.02*int(r,0,9),2),T=r1(int(r,16,34)/10,1),t0=r1(.3+r()*(T-.5),2),dur=12,cw=r1(fc-.9+.05*int(r,0,5),2);
 const on=[];for(let t=t0;t<dur;t+=T)on.push([t,t+.3]);const lo=[];let t=.6+r()*1.2;while(t<dur-1){const d=.45+r()*.6;lo.push([r1(t,2),r1(t+d,2)]);t+=d+1.4+r()*1.8}
 return{fc,span:2.4,T,dur,shift:-.15,sig:[{k:'dc',p:26},{k:'cw',f:cw,p:17},{k:'burst',m:'lora',f:lora,bw:lbw/1000,p:19,on:lo},{k:'burst',m:'ook',f:sf,bw:.026,p:28,on}],ans:{dc:fc,cw,bw:lbw,T,f:sf},lora}};
/* водоспад LimeSDR: справжні лінії та дзеркало */
G.fallL=v=>{const r=R(v,37),fc=868,d=r1(.35+.05*int(r,0,6),2),irr=int(r,24,34),e=r1(-(d+.2+.05*int(r,0,4)),2),sg=pick(r,[-1,1]),fa=r1(fc+sg*d,2),fb=r1(fc+sg*e,2),dur=10,A=48,step=pick(r,[.12,.15,.18]),ask=pick(r,[200,250,300,350].filter(x=>Math.abs(x/1000-step)>.03));
 const g=[];let t=.3;while(t<dur){const w=.7+r()*.9;g.push([t,t+w]);t+=w+.35+r()*.5}const h=[];t=.6;while(t<dur){const w=.4+r()*.8;h.push([t,t+w]);t+=w+.6+r()*.9}
 const shift=[step,-step].find(s=>{const m=2*(fc+s)-fa;return Math.abs(m-fb)>.09&&Math.abs(m-fa)>.09&&Math.abs(m-fc)<1.42})??step;return{fc,span:3,T:dur,dur,shift,lime:1,irr,sig:[{k:'dc',p:9},{k:'burst',m:'fsk',f:fa,bw:.05,p:A,on:g},{k:'img',of:1,irr},{k:'burst',m:'fsk',f:fb,bw:.05,p:A-irr+pick(r,[-2,-1,1,2]),on:h}],ans:{img:r1(2*fc-fa,2),irr,move:2*ask},ask,fa,fb}};
/* рядок водоспаду: потужність у дБ над середнім шумом */
G.row=(S,fc,f0,df,n,t,dt,rnd,cal)=>{const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=-(Math.log(1-rnd())+Math.log(1-rnd())+Math.log(1-rnd()))/3;
 const put=(f,bw,p,soft)=>{const a=(f-bw/2-f0)/df,b=(f+bw/2-f0)/df,w=10**(p/10);for(let i=Math.max(0,Math.floor(a-6));i<=Math.min(n-1,Math.ceil(b+6));i++){const u=i<a?a-i:i>b?i-b:0;o[i]+=w*10**(-(u*u*(soft||.9)))*(.55+.9*rnd())}};
 const act=g=>{let m=0;for(const[a,b]of g.on)m=Math.max(m,Math.min(b,t+dt)-Math.max(a,t));return Math.max(0,m)/dt};
 for(const g of S.sig){if(g.k==='dc')put(fc,df*.6,g.p,.7);else if(g.k==='cw')put(g.f,df*.4,g.p,1);else{const q=g.k==='img'?S.sig[g.of]:g,x=act(q);if(!x)continue;const f=g.k==='img'?2*fc-q.f:q.f,p=(g.k==='img'?q.p-g.irr-(cal?26:0):q.p)+lg(x);if(q.m==='fsk'){put(f-q.bw/2,df*.5,p,1);put(f+q.bw/2,df*.5,p,1)}else put(f,q.bw,p,q.m==='ook'?.8:2)}}
 for(let i=0;i<n;i++)o[i]=lg(o[i]);return o};
/* лупа: миттєва частота всередині сигналу за мілісекунди */
G.lens=(g,ms)=>{if(!g)return null;if(g.m==='lora'){const Ts=g.bw>.2?4.1:8.2,k=Math.floor(ms/Ts),s=[0,.31,.72,.12,.55,.86,.4,.05][k%8],u=((ms%Ts)/Ts+(k<3?0:s))%1;return[{f:g.f-g.bw/2+g.bw*u,on:1}]}if(g.m==='ook'){const b=[1,0,1,1,0,0,1,0,1,0,0,1,1,1,0,1][Math.floor(ms/2.4)%16],p=ms%2.4;return[{f:g.f,on:p<(b?1.6:.8)?1:0}]}const b=[1,0,1,0,1,0,1,0,0,0,1,0,1,1,0,1][Math.floor(ms/1.7)%16];return[{f:g.f+(b?1:-1)*g.bw/2,on:1}]};

/* ================= запис і відтворення ================= */
G.recH=v=>{const T=G.fallH(v).T,r=R(v,7),need=3*T,rate=16,D=Math.ceil(rate*need*(1.25+r()*.5)/10)*10,sh=G.pwm(v).sh,ptx=int(r,-6,10),n=int(r,31,200);return{T,need,D,sh,ptx,n,okT:t=>t>=need-1e-9,size:(fs,t)=>2*fs*t}};
G.recL=v=>{const r=R(v,41),B=pick(r,[6,8,12,15]),t=int(r,6,20),fsn=B<=8?10:20,W=pick(r,[1.15,1.3,1.45].map(k=>Math.round(8*fsn*k/10)*10)),D=Math.ceil(8*fsn*t*(1.2+r()*.4)/100)/10;
 const id=int(r,40,180),fr=[],ph=int(r,-150,150),rp=((ph+pick(r,[-1,1])*int(r,70,120)+540)%360)-180;let clock=int(r,2,9);for(let i=0;i<5;i++){fr.push({t:clock,c:id+i,ph:ph+int(r,-4,4),bad:0});clock+=int(r,11,19)}
 const a=int(r,0,1),b=int(r,2,3);for(const[k,s]of[[a,3],[b,5]])fr.push({t:fr.find(x=>x.c===id+k&&!x.bad).t+s,c:id+k,ph:rp+int(r,-4,4),bad:1});fr.sort((x,y)=>x.t-y.t);
 return{B,t,W,D,fsn,rate:fs=>8*fs,frames:fr,baud:G.fsk(v).baud}};

/* ================= декодування ================= */
const bitsOf=b=>b.flatMap(x=>Array.from({length:8},(_,i)=>x>>(7-i)&1));
G.toBytes=b=>{const o=[];for(let i=0;i+8<=b.length;i+=8)o.push(parseInt(b.slice(i,i+8).join(''),2));return o};
G.crc8=(a,c=0)=>{for(const x of a){c^=x;for(let i=0;i<8;i++)c=c&128?(c<<1^7)&255:c<<1&255}return c};
/* амплітудний сигнал: довжина імпульсу означає біт */
G.pwm=v=>{const r=R(v,11),sh=pick(r,[250,300,350,400,450,500]),k=pick(r,[2,2.5,3]),lo=Math.round(sh*k),id=int(r,16,239),n=int(r,1,250),tc=int(r,-18,38),by=[id,n,tc+40];by.push(G.crc8(by,255));const bits=bitsOf(by),dt=20,seg=[[0,1200],[1,lo*2],[0,lo*2]];
 for(const b of bits){seg.push([1,b?lo:sh],[0,b?sh:lo])}seg.push([0,2600]);
 const N=Math.round(seg.reduce((a,s)=>a+s[1],0)/dt),env=new Float32Array(N),amp=68+r()*10,weak=int(r,6,24),jam=24+r()*5,ns=2.6,gaps=[];let i=0,b=-2,t=0;
 for(const[on,len]of seg){if(on)b++;t+=len;const e=Math.round(t/dt);if(!on&&b>=0)gaps.push([i,e]);for(;i<e&&i<N;i++){const fade=b>=weak&&b<weak+6?.78:1;env[i]=on?amp*fade:0}}
 /* сусідній передавач: слабші імпульси, поріг має бути вищим за них */
 for(const[a,e]of K.shuffle(r,gaps.slice(0,32).filter(g=>g[1]-g[0]>=20)).slice(0,5).concat([[N-110,N-70]])){const w=e-a,p=a+Math.round(w*.3),q=a+Math.round(w*.72);for(let j=p;j<q;j++)env[j]=jam*(.96+.08*r())}
 for(let j=0;j<N;j++)env[j]=Math.max(0,env[j]+5+ns*K.gauss(r));
 return{sh,lo,id,n,tc,by,bits,env,dt,amp,jam,edge:(sh+lo)/2}};
G.pwmRead=(P,thr,edge)=>{const p=[];let on=0,s=0;const E=P.env;const sm=i=>(E[i-1]??E[i])*.25+E[i]*.5+(E[i+1]??E[i])*.25;for(let i=0;i<=E.length;i++){const h=i<E.length&&sm(i)>=thr?1:0;if(h&&!on){on=1;s=i}else if(!h&&on){on=0;p.push([s,i])}}
 const len=p.map(q=>(q[1]-q[0])*P.dt);let a=0;const bits=[];const st=p.findIndex((q,i)=>len[i]>P.lo*1.5);if(st>=0)a=st+1;const used=[];for(let i=a;i<p.length;i++){if(len[i]<P.dt*2)continue;bits.push(len[i]>=edge?1:0);used.push(p[i])}
 const by=G.toBytes(bits.slice(0,32));return{pulses:p,used,bits,by,n:bits.length,ok:bits.length===32&&by.length===4&&G.crc8(by.slice(0,3),255)===by[3]}};
/* частотний сигнал: вища або нижча частота означає біт, усі символи однакової довжини */
G.BAUD=[2400,4800,9600,19200,38400];
G.fsk=v=>{const r=R(v,43),baud=pick(r,[2400,4800,9600,19200]),dev=pick(r,[20,25,30]),off=pick(r,[-1,1])*(dev+int(r,8,16)),id=int(r,16,239),n=int(r,1,250),h=int(r,24,92),body=[id,n,h],by=[0xAA,0x2D,...body,G.crc8(body)],bits=bitsOf(by),sps=20,pre=30,N=pre+bits.length*sps+34,x=new Float32Array(N);
 let y=0;for(let i=0;i<N;i++){const k=Math.floor((i-pre)/sps),on=i>=pre&&k<bits.length,want=on?(bits[k]?dev:-dev)+off:0;y+=(want-y)*.42;x[i]=on?y+3.4*K.gauss(r):(r()*2-1)*62;if(!on)y=off}
 return{baud,dev,off,id,n,h,by,bits,x,sps,pre,dt:1/(baud*sps)}};
G.fskRead=(F,center,baud)=>{const step=F.baud*F.sps/baud,bits=[],at=[];for(let k=0;;k++){const i=F.pre+(k+.5)*step;if(i>=F.pre+F.bits.length*F.sps)break;const j=Math.round(i),m=(F.x[j-2]+F.x[j-1]+F.x[j]+F.x[j+1]+F.x[j+2])/5;bits.push(m>=center?1:0);at.push(i)}
 const by=G.toBytes(bits);return{bits,at,by,step,ok:bits.length===48&&by[0]===0xAA&&by[1]===0x2D&&G.crc8(by.slice(2,5))===by[5]}};

/* ================= WiFi Pineapple ================= */
const mac=(r,p)=>[p??pick(r,['02','06','0A','0E']),...Array.from({length:5},()=>K.hex(int(r,0,255)))].join(':');
G.pine=v=>{const r=R(v,61),c1=pick(r,[1,6,11]),c2=pick(r,[1,6,11].filter(x=>x!==c1)),own=mac(r,'02'),fake=mac(r,'06'),me=mac(r,'0A'),k=K.pad(int(r,10,99)),ssid='YAVIR_'+k,test='YAVIR_TEST',cafe='FreeCafe-'+int(r,10,99),t1=int(r,14,26),j0=int(r,34,40),j1=j0+int(r,8,13);
 const nb=['Kab-'+int(r,101,540),'Print-'+int(r,10,99),'Dekanat','Audytoriia-'+int(r,1,9)],ap=[{s:ssid,b:own,c:c1,a:'WPA3',p:-int(r,44,52),own:1},{s:ssid,b:fake,c:c2,a:'Відкрита',p:-int(r,38,46),fake:1},{s:nb[0],b:mac(r),c:pick(r,[1,6,11]),a:'WPA2',p:-int(r,60,72)},{s:nb[1],b:mac(r),c:pick(r,[1,6,11]),a:'WPA2',p:-int(r,66,78)},{s:pick(r,nb.slice(2)),b:mac(r),c:pick(r,[1,6,11]),a:'WPA2',p:-int(r,58,70)}];
 const dev=[{n:'Ваш телефон',m:me,me:1,open:[test]},{n:'Ноутбук колеги',m:mac(r),open:[test,cafe]},{n:'Телефон відвідувача',m:mac(r),open:[cafe]},{n:'Планшет сусіда',m:mac(r),open:[]},{n:'Годинник відвідувача',m:mac(r),open:['Airport_Free']}];
 /* кадри в запису */
 const T=[['0x08','Beacon'],['0x04','Probe Request'],['0x05','Probe Response'],['0x28','QoS Data']],fr=[];let t=0;const seq=[[0,own],[0,fake],[3,own],[0,own],[1,'FF:FF:FF:FF:FF:FF'],[2,fake],[0,ap[2].b],[3,own],[0,own],[0,ap[3].b]];for(const[i,b]of K.shuffle(r,seq)){t+=int(r,12,96)/1000;fr.push({t:r1(t,3),st:T[i][0],nm:T[i][1],b})}
 const pn=int(r,300,900),P=[];for(let i=0;i<6;i++)P.push(pn+i);const re=int(r,1,3);P.splice(re+int(r,1,2),0,pn+re-1);const seen=new Set(),pk=P.map((x,i)=>{const bad=seen.has(x);seen.add(x);return{i:i+1,pn:x,bad}});
 /* елементи кадру Beacon */
 const cs=pick(r,['w3','mix','w2','w2p']),AK={w3:[8],mix:[2,8],w2:[2],w2p:[2]}[cs],cap={w3:0xC0,mix:0x80,w2:0,w2p:0x80}[cs],bc=pick(r,[1,6,11]),bs='LAB-'+int(r,100,999),oui=[0,15,172],rsn=[1,0,...oui,4,1,0,...oui,4,AK.length,0,...AK.flatMap(x=>[...oui,x]),cap,0];
 const tags=[{id:0,n:'Назва мережі',d:[...bs].map(c=>c.charCodeAt(0))},{id:1,n:'Швидкості',d:[0x82,0x84,0x8B,0x96]},{id:3,n:'Канал',d:[bc]},{id:48,n:'Захист (RSN)',d:rsn}];
 return{c1,c2,own,fake,me,ssid,test,cafe,ap,dev,t1,j0,j1,frames:fr,pk,cs,bc,bs,tags,akm:cs==='w3'?'sae':cs==='mix'?'both':'psk',pmf:cs==='w3'?'req':cap?'cap':'no'}};
/* хто під’єднається до приладу за вибраних обмежень */
G.joined=(P,s)=>P.dev.filter(d=>{const offer=new Set();if(s.ap)offer.add(P.test);if(s.all||s.mode==='active')for(const x of d.open)offer.add(x);
 return[...offer].some(x=>d.open.includes(x)&&(s.sf==='allow'?s.sl&&x===P.test:!(s.sl&&x===P.test)))&&(s.cf==='allow'?s.cl&&d.me:!(s.cl&&d.me))});
/* карта каналів: частка часу, зайнята кадрами Wi-Fi, та енергія, яку бачить SDR */
G.pineRow=(P,t,rnd)=>{const w=new Float32Array(13),e=new Float32Array(13),jam=t>=P.j0&&t<P.j1;P.ap.forEach((a,i)=>{if(a.fake&&t<P.t1)return;const u=(a.own?.5:a.fake?.62:.24)*(.7+.6*rnd());for(let c=1;c<=13;c++){const d=Math.abs(c-a.c);if(d<3){const g=[1,.72,.3][d]*u;w[c-1]=Math.max(w[c-1],d?0:g);e[c-1]=Math.max(e[c-1],g)}}});
 if(jam)for(let c=1;c<=13;c++){const d=Math.abs(c-P.c1);if(d<4){w[c-1]*=.04;e[c-1]=Math.max(e[c-1],(.95-d*.08)*(.86+.2*rnd()))}}
 for(let c=0;c<13;c++){w[c]=Math.min(1,w[c]+.03*rnd());e[c]=Math.min(1,e[c]+.08*rnd())}return{w,e}};

/* ================= Raspberry Pi ================= */
G.pi=v=>{const r=R(v,83),days=pick(r,[3,5,7,10]),card=pick(r,[32,64]),h=[];
 /* доба рівня своєї точки, по одному значенню на 2 хвилини */
 const base=-int(r,52,60),ev=[],x=new Float32Array(720);let a=int(r,70,150);for(let i=0;i<3;i++){const d=int(r,6,14);ev.push([a,a+d]);a+=d+int(r,130,190)}
 for(let i=0;i<720;i++)x[i]=base+1.5*K.gauss(r)+(i>240&&i<560?-.8:0);const depth=int(r,13,17);for(const[p,q]of ev)for(let i=p;i<q;i++)x[i]-=depth+1.2*K.gauss(r);
 const sp=[];for(let i=0;i<9;i++){let p,g=0;do{p=int(r,10,705)}while((ev.some(([m,n])=>p>m-12&&p<n+12)||sp.some(q=>Math.abs(q-p)<8))&&++g<200);sp.push(p);const w=int(r,1,2),dd=int(r,12,19);for(let j=0;j<w;j++)x[p+j]-=dd}
 /* живлення */
 const wh=pick(r,[74,100]),goal=pick(r,wh===74?[13,15,17]:[17,20,22]);
 /* доба ефіру */
 const f=r1(433.3+.05*int(r,0,5),2),s0=int(r,1*60,4*60),len=int(r,35,95),g0=int(r,11*60,16*60),gl=int(r,28,75),mine=434.42;
 /* журнал */
 const per=pick(r,[[20,1000],[30,600],[15,1200]]),names=[1,2,3,4].map(i=>'2026-12-'+K.pad(20+i)+'.csv'),odd=int(r,0,3),codes=names.map((n,i)=>K.code(n+v+'x'+i).toLowerCase()),now=codes.map((c,i)=>i===odd?K.code('zm'+v+i).toLowerCase():c),rate=pick(r,[250,1000,2048]),fm=pick(r,['433.92','868.3','868.95']),num=K.pad(int(r,3,48),3);
 /* потік повідомлень */
 const id=int(r,30,220),sq=int(r,20,200),miss=[],L=[];const drop=new Set();while(drop.size<int(r,2,3))drop.add(int(r,2,9));let t=int(r,0,20),tc=int(r,-60,60)/10;const M=[];for(let i=0;i<12;i++){t+=30;tc=r1(tc+int(r,-2,2)/10,1);if(!drop.has(i))M.push({sec:t,seq:sq+i,tc,id})}const src=M[int(r,1,3)],pos=int(r,5,M.length-2),rep={sec:M[pos].sec+int(r,6,14),seq:src.seq,tc:src.tc,id,bad:1};M.splice(pos+1,0,rep);const last=M.filter(m=>!m.bad).pop();
 return{days,card,base,ev,x,sp,depth,wh,goal,f,s0,len,g0,gl,mine,per,names,codes,now,odd,rate,fm,num,msgs:M,lost:drop.size,last,id}};
G.PI={iq:{n:'Сирі відліки I/Q, 2 млн/с',day:2*2*86400/1000},lvl:{n:'Рівень, раз на секунду',day:86400*42/1e9},ev:{n:'Лише події',day:.0002}};
/* детектор: рівень нижчий за медіану на поріг, не коротше за вказаний час */
G.detect=(P,thr,min)=>{const m=K.median([...P.x]),need=Math.max(1,Math.round(min/2)),out=[];let s=-1;for(let i=0;i<=P.x.length;i++){const b=i<P.x.length&&P.x[i]<m-thr;if(b&&s<0)s=i;if(!b&&s>=0){if(i-s>=need)out.push([s,i]);s=-1}}
 const hit=P.ev.filter(([a,b])=>out.some(([p,q])=>p<b&&q>a)).length,fa=out.filter(([p,q])=>!P.ev.some(([a,b])=>p<b&&q>a)).length;return{m,out,hit,fa}};
/* години роботи: плата 0,6 А, HackRF 0,5 А під час приймання, 5,1 В, перетворювач віддає 85 % */
G.hours=(P,duty,screen)=>P.wh*.85/(5.1*(.6+(screen?.1:0)+.5*duty/100));
/* доба ефіру: рядок – п’ять хвилин */
G.piRow=(P,min,f0,df,n,rnd)=>{const o=new Float32Array(n);if(min>=P.g0&&min<P.g0+P.gl)return null;for(let i=0;i<n;i++)o[i]=lg(-(Math.log(1-rnd())+Math.log(1-rnd()))/2);const put=(f,bw,p)=>{for(let i=0;i<n;i++){const u=Math.max(0,Math.abs(f0+(i+.5)*df-f)-bw/2)/df;if(u<4)o[i]=lg(10**(o[i]/10)+10**((p-u*u*2.4)/10)*(.6+.8*rnd()))}};
 if(min%15<5)put(P.mine,.01,21);if(min>=P.s0&&min<P.s0+P.len)put(P.f,.06,22);if(min>8*60&&min<19*60&&rnd()<.45)put(433.92,.02,12+6*rnd());return o};

/* ================= під’єднання ================= */
G.link=(dev,v)=>{const r=R(v,dev.charCodeAt(0));if(dev==='hackrf'){const f=pick(r,[433.92,868.3,2437]);return{f,band:f<500?'433 МГц':f<1000?'868 МГц':'2,4 ГГц',other:f<1000?'2,4 ГГц':'433 МГц'}}if(dev==='lime'){const[f,p]=pick(r,[[868.3,'RX1_L'],[2437,'RX1_H'],[1842.5,'RX1_W']]);return{f,port:p,lna:p==='RX1_L'?'LNAL':p==='RX1_H'?'LNAH':'LNAW'}}return{}};
G.mix=(dev,v,s,n)=>K.shuffle(R(v,s*13+dev.length*7+dev.charCodeAt(1)),Array.from({length:n},(_,i)=>i));
root.G=G;if(typeof module!=='undefined'&&module.exports)module.exports=G;
})(typeof window!=='undefined'?window:globalThis);
