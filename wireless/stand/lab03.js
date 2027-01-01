/* ЛР 3. Профілі пристроїв IoT: приймач із часовою шкалою. */
(function(root){
'use strict';
const node=typeof module!=='undefined',K=node?require('./kit.js'):root.K;
const TECH={ble:'Bluetooth Low Energy',lora:'LoRaWAN',zb:'Zigbee',th:'Thread'},TS=['ble','lora','zb','th'];
const tm=(t,u)=>u==='хв'?K.fmt(t/60,2)+' хв':K.fmt(t,2)+' с';
function make(v){
 const r=K.rng(v*2711+9),tech=TS[(v-1)%4],PL={ble:[.8,1,1.25,.5,1.5,2],lora:[600,300,900,480,720,1200,360],zb:[10,5,15,7.5,20,12,25],th:[60,30,120,45,90,75]}[tech],P=PL[Math.floor((v-1)/4)%PL.length],N=12,c0=K.int(r,1200,64000),hx=n=>Array.from({length:n},()=>K.hex(K.int(r,0,255))).join(' ');
 const lost=new Set([K.int(r,2,4)]);if(v%3)lost.add(K.int(r,6,9));const jit={ble:.01,lora:.004*P,zb:.02*P,th:.01*P}[tech];
 const ad=[0xc0|K.int(r,0,63),...Array.from({length:5},()=>K.int(r,0,255))].map(x=>K.hex(x)).join(':'),dev='0x'+K.hex(0x01000000+K.int(r,0,0xffffff),8),pan='0x'+K.hex(K.int(r,0x1000,0xfffe),4),sh='0x'+K.hex(K.int(r,0x1000,0xf000),4),rl='0x'+K.hex(K.int(r,1,58)*1024+K.int(r,1,9),4),ch=[15,20,25][v%3],sf=K.int(r,7,11),key={ble:['Access Address','Тип PDU','Service Data UUID'],lora:['Модуляція','MHDR','DevAddr','FCnt'],zb:['Профіль','Кластер'],th:['RLOC16','6LoWPAN','Порт UDP']}[tech];
 const fields=(c,k)=>tech==='ble'?[['Канал',[37,38,39][k%3]+', '+[2402,2426,2480][k%3]+' МГц'],['Access Address','0x8E89BED6'],['Тип PDU','ADV_NONCONN_IND'],['Адреса пристрою',ad],['Service Data UUID','0xFCD2'],['Лічильник',String(c)],['Дані',hx(4)+', зашифровано'],['Код автентичності',hx(4)]]
  :tech==='lora'?[['Частота',['868,1','868,3','868,5'][k%3]+' МГц'],['Модуляція','LoRa, SF'+sf+', 125 кГц'],['MHDR','0x40, Unconfirmed Data Up'],['DevAddr',dev],['FCnt',String(c)],['FPort','10'],['Дані',hx(6)+', зашифровано'],['Код автентичності',hx(4)]]
  :tech==='zb'?[['Канал',ch+', '+(2405+5*(ch-11))+' МГц'],['PAN ID',pan],['Коротка адреса',sh],['Профіль','0x0104, Home Automation'],['Кластер','0x0402, температура'],['Лічильник кадрів NWK',String(c)],['Дані',hx(4)+', зашифровано'],['Код автентичності',hx(4)]]
  :[['Канал',ch+', '+(2405+5*(ch-11))+' МГц'],['PAN ID',pan],['RLOC16',rl],['6LoWPAN','стиснений заголовок IPv6'],['Порт UDP','5540, Matter'],['Лічильник кадрів MAC',String(c)],['Дані',hx(8)+', зашифровано'],['Код автентичності',hx(4)]];
 const F=[],s0=-62-K.int(r,0,10);let t=P*(.25+r()*.4);for(let k=0;k<N;k++){if(!lost.has(k))F.push({t:t+(tech==='ble'?r()*jit:(r()-.5)*jit),c:c0+k,s:s0+Math.round(K.gauss(r)*1.5),f:fields(c0+k,k)});t+=P}
 const src=F[K.int(r,1,3)],at=F.findIndex(x=>x.t>P*(6.6+r()*2)),a=F[at-1],b=F[at],R={t:a.t+(b.t-a.t)*(.3+r()*.35),c:src.c,s:s0+K.int(r,9,14),f:src.f.map(x=>x.slice()),rep:true};F.push(R);F.sort((x,y)=>x.t-y.t);F.forEach((x,i)=>x.no=i+1);
 return{v,tech,P,F,lost:lost.size,rep:R.no,src:src.no,u:tech==='lora'?'хв':'с',T:N*P,key,cn:{ble:'Лічильник',lora:'FCnt',zb:'Лічильник кадрів NWK',th:'Лічильник кадрів MAC'}[tech]}}
/* інтервал придатний, якщо це сусідні справжні кадри без утрат між ними */
const clean=(d,r)=>{const a=d.F[r.a-1],b=d.F[r.b-1];return a&&b&&!a.rep&&!b.rep&&Math.abs(a.c-b.c)===1};
/* різні пари сусідніх кадрів. Одна може бути збита втратою або повтором: середнє за величиною все одно дасть період */
/* запис зроблено саме в цьому варіанті: інтервали мають свій розкид, а поля – свої значення */
const mine=(d,r)=>{if(r.k==='dt'){const a=d.F[r.a-1],b=d.F[r.b-1];return!!a&&!!b&&K.near(Math.abs(b.t-a.t),r.dt,.002)}const f=d.F[r.no-1];return!!f&&f.f.some(q=>q[0]===r.name&&q[1]===r.val)};
const pairs=(d,R)=>{const m=new Map;for(const r of R)if(r.k==='dt'&&(Math.abs(r.b-r.a)===1||clean(d,r)))m.set(Math.min(r.a,r.b)+'-'+Math.max(r.a,r.b),r);return[...m.values()]};
const lab={n:3,make,
 cols:[[r=>r.k==='dt'?'кадри '+r.a+' і '+r.b:'кадр '+r.no,'Кадри'],[r=>r.k==='dt'?'інтервал, с':r.name,'Величина'],[r=>r.k==='dt'?+r.dt.toFixed(3):r.val,'Значення']],
 local(r,d){if(r.k!=='f'||mine(d,r))return r;const f=d.F[r.no-1],x=f&&f.f[r.j];return x&&K.sig(x[1])===K.sig(r.val)?{...r,name:x[0],val:x[1]}:r},
 row:(r,d)=>r.k==='dt'?{t:'Інтервал між кадрами '+r.a+' і '+r.b,d:tm(r.dt,d.u)}:{t:'Поле кадру '+r.no+': '+r.name,d:r.val},
 check(v,s,d=make(v)){
  const R=s.rows.filter(r=>mine(d,r)),a=s.ans,D=R.filter(r=>r.k==='dt'&&clean(d,r)),U=new Set(D.map(r=>Math.min(r.a,r.b))),Fk=new Set(R.filter(r=>r.k==='f'&&d.key.includes(r.name)).map(r=>r.name)),P=K.num(a.P)*(d.u==='хв'?60:1),V=pairs(d,R),fine=V.length>=3&&K.near(K.median(V.map(r=>r.dt)),d.P,.05*d.P);
  return [
   {id:'dt',s:'measure',k:'m',name:'Три інтервали між сусідніми кадрами',ok:U.size>=3||fine||null,note:V.length>=3&&U.size<3&&!fine?'Більшість інтервалів збито втратою або чужим кадром. Додайте ще одну пару.':V.length?'Різних сусідніх пар: '+V.length+'.':R.some(r=>r.k==='dt')?'Між записаними кадрами є інші. Візьміть сусідні.':null},
   {id:'fl',s:'measure',k:'m',name:'Два поля, характерні лише для цієї технології',ok:Fk.size>=2||null,note:Fk.size?'Характерних полів: '+Fk.size:null},
   {id:'P',s:'analyse',k:'a',name:'Період передавання',ok:a.P?K.near(P,d.P,.05*d.P):null,say:K.near(P,2*d.P,.1*d.P)?'Це подвоєний період: між кадрами загубився ще один.':d.u==='хв'&&K.near(K.num(a.P),d.P,.05*d.P)?'Відповідь потрібна у хвилинах.':'Візьміть середнє за величиною значення з трьох інтервалів.',want:d.u==='хв'?K.fmt(d.P/60,0)+' хв':K.fmt(d.P,2)+' с'},
   {id:'lost',s:'analyse',k:'a',name:'Кількість утрачених кадрів',ok:a.lost!=null&&a.lost!==''?K.num(a.lost)===d.lost:null,say:'Порівняйте лічильники сусідніх кадрів. Якщо значення стрибнуло на 2, один кадр не прийнято.',want:String(d.lost)},
   {id:'tech',s:'analyse',k:'a',name:'Технологія пристрою',ok:a.tech?a.tech===d.tech:null,say:'Порівняйте назви полів: DevAddr – LoRaWAN, RLOC16 – Thread, профіль і кластер – Zigbee, Access Address – BLE.',want:TECH[d.tech]},
   {id:'rep',s:'defend',k:'d',name:'Номер повтореного кадру',ok:a.rep?K.num(a.rep)===d.rep:null,say:K.num(a.rep)===d.src?'Це оригінал. Шукайте його копію, яка прийшла пізніше.':'Шукайте кадр, чий лічильник уже траплявся раніше.',want:'№ '+d.rep},
   {id:'how',s:'defend',k:'d',name:'Правило, що відхиляє повтор',ok:a.how?a.how==='cnt':null,say:'Адреса в копії правильна, а рівень залежить від місця. Що в копії завжди старе?',want:'перевірка лічильника разом із кодом автентичності'},
   {id:'reset',s:'defend',k:'d',name:'Наслідок скидання лічильника',ok:a.reset?a.reset==='rej':null,say:'Нові значення стануть меншими за останнє прийняте.',want:'кадри відхилятимуться, доки не відновлять сеанс датчика'}]},
 solve(v){const d=make(v),R=[],G=d.F.filter(x=>!x.rep);for(let i=1;i<G.length&&R.length<3;i++)if(G[i].c-G[i-1].c===1)R.push({i:R.length+1,k:'dt',a:G[i-1].no,b:G[i].no,dt:+(G[i].t-G[i-1].t).toFixed(3)});for(const n of d.key.slice(0,2))R.push({i:R.length+1,k:'f',no:1,j:G[0].f.findIndex(x=>x[0]===n),name:n,val:G[0].f.find(x=>x[0]===n)[1]});return{rows:R,ans:{guess:'hint',P:d.u==='хв'?K.fmt(d.P/60,0):K.fmt(d.P,2),lost:String(d.lost),tech:d.tech,rep:String(d.rep),how:'cnt',reset:'rej',text:'Поле '+R[3].name+' = '+R[3].val+' вказує на технологію. Період стабільний, але це не дає права довіряти пристрою: його кадр можна повторити.'}}},
 evidence:(v,s,d)=>[...s.rows.filter(r=>r.k!=='dt'||clean(d,r)).map(r=>r.k==='dt'?tm(r.dt,d.u):r.val),s.ans.P&&s.ans.P+' '+d.u,TECH[s.ans.tech]],
 know:['Технологію впізнають за полями обміну, а не за назвою чи адресою пристрою: адресу легко скопіювати.','Період оцінюють за медіаною інтервалів. Один подвійний інтервал зазвичай означає втрачений кадр.','Лічильник кадрів зростає з кожним передаванням. Отримувач має відхиляти значення, яке не більше за останнє прийняте.'],
 about:'Угорі часова шкала: кожен стовпчик – один прийнятий кадр, висота показує рівень. Два курсори вимірюють інтервал. Унизу поля кадру під першим курсором.',
 steps:{
  predict:{title:'Хто це передає?',text:()=>'<p>На території об’єкта приймач чує невідомий пристрій. Він передає короткі кадри з однієї адреси. Черговий каже: «Адреса знайома, отже це наш датчик».</p>',
   inputs:[{id:'guess',type:'pick',label:'Що доводить знайома адреса?',opts:[['yes','Це справді наш датчик'],['hint','Лише те, що цю адресу хтось передає'],['no','Це точно зловмисник']]}]},
  measure:{title:'Виміряйте ритм і знайдіть ознаки',text:()=>'<ul><li>Курсори вже стоять на двох <b>сусідніх</b> кадрах: запишіть інтервал. Потрібні три різні пари, їх перебирає <span class="k">Наступна пара</span>.</li><li>Перегляньте поля кадру. Натисніть на поле й запишіть <b>два</b>, які трапляються лише в одній із технологій цього набору: LoRaWAN, Thread, Zigbee або BLE.</li></ul>',where:['rec','pair'],
   hints:['Курсор 1 і курсор 2 вибирають клавішами. «Наступна пара» переносить обидва на один кадр далі.','Канал чи код автентичності є в багатьох технологіях. Шукайте власні назви: DevAddr, RLOC16, Access Address, кластер.'],
   after:d=>'<b>Є і ритм, і ознаки</b>На наступному кроці з’ясуйте, чи всі передані кадри дійшли до приймача.'},
  analyse:{title:'Складіть профіль',text:d=>'<p>Період візьміть як середнє <b>за величиною</b> з ваших інтервалів: тоді один збитий інтервал не зіпсує результату. Щоб порахувати втрати, перегляньте поле <b>'+d.cn+'</b> у сусідніх кадрах: пристрій збільшує його на одиницю щоразу, навіть якщо кадр загубився дорогою.</p>',where:'a',
   inputs:d=>[{id:'P',label:'Період передавання',unit:d.u},{id:'lost',label:'Скільки кадрів пристрою не прийнято між першим і останнім?',unit:''},{id:'tech',type:'pick',label:'Технологія',opts:TS.map(t=>[t,TECH[t]])}],
   hints:['Упорядкуйте інтервали за величиною й візьміть той, що посередині. Удвічі довший з’явився там, де кадр загубився.','Втрати видно там, де лічильник стрибає на 2. Кадр зі старим значенням лічильника поки пропустіть.','Характерні поля: DevAddr і FCnt – LoRaWAN; RLOC16 і стиснений IPv6 – Thread; профіль і кластер – Zigbee; Access Address – BLE.'],
   solution:d=>TECH[d.tech]+', період '+(d.u==='хв'?K.fmt(d.P/60,0)+' хв':K.fmt(d.P,2)+' с')+', утрачено '+d.lost+'.',
   after:d=>'<b>'+TECH[d.tech]+'</b>Стабільний ритм і поля описують тип пристрою. Проте вони не доводять, що кожен кадр створив саме він.'},
  defend:{title:'Спіймайте повтор',text:d=>'<p>Хтось записав один із кадрів і передав його ще раз. Адреса й код автентичності в копії правильні, адже це той самий кадр.</p><ul><li>Знайдіть кадр, у якому <b>'+d.cn+'</b> уже траплявся раніше.</li><li>Увімкніть <span class="k">Захист</span> і подивіться, які кадри прилад відхилить.</li></ul>',where:['a','guard'],
   inputs:[{id:'rep',label:'Номер повтореного кадру',unit:''},{id:'how',type:'pick',label:'Яке правило відхилить повтор і пропустить справжні кадри?',opts:[['addr','Приймати лише знайомі адреси'],['cnt','Перевіряти код автентичності та відхиляти кадр, якщо лічильник не зріс'],['rssi','Відхиляти кадри з незвично високим рівнем']]},{id:'reset',type:'pick',label:'Датчику замінили батарею, і лічильник почався з нуля. Що буде із захистом?',opts:[['ok','Нічого, кадри й далі прийматимуться'],['rej','Кадри відхилятимуться, доки не відновлять сеанс датчика'],['off','Захист сам вимкнеться']]}],
   hints:['Перегортайте кадри ручкою й стежте за лічильником: він має лише зростати.','Копія зазвичай має інший рівень, бо її передають з іншого місця. Але сам рівень нічого не доводить.','Лічильник захищено кодом автентичності, тому змінити його в копії непомітно не можна.'],
   solution:d=>'Кадр № '+d.rep+' має той самий лічильник, що й кадр № '+d.src+'.',
   after:d=>'<b>Захист має ціну</b>Перевірка лічильника відхиляє повтор, але вимагає порядку: після заміни батареї треба відновити сеанс датчика, інакше пропадуть і справжні покази.'+(d.tech==='lora'?' За OTAA датчик приєднується знову й отримує нові ключі сеансу. За ABP лічильник має зберегтися в пам’яті датчика. Якщо його втрачено, адміністратор задає нові ключі сеансу.':'')},
  conclude:{title:'Висновок',text:()=>'<p>Поясніть у 2–3 реченнях, які поля вказали на технологію і чому визначена технологія ще не дає права довіряти пристрою.</p>',
   inputs:[{id:'text',type:'area',label:'Ваш висновок',note:'Спирайтеся на свої записи. Натисніть на значення, щоб вставити його в текст.',ph:'На технологію вказують поля …'}],
   hints:['Назвіть одне записане поле та його значення.','Поясніть різницю між «розпізнали тип» і «перевірили справжність».'],
   after:'<b>На реальному стенді</b>З Ubertooth One так само читають рекламні кадри власної мітки BLE: адресу, назву й інтервал. Записуйте лише свої пристрої.'}},
 mount(ctx){
  const {d}=ctx,C=K.C,h=K.h,st={a:1,b:2,f:null,g:false,z:1},n=d.F.length;ctx.st=st;let geo=null;
  const r=K.rng(d.v+500),noise=Array.from({length:70},()=>[r()*d.T,-92+r()*16]);
  const acc=(()=>{let m=-1;return d.F.map(x=>{const ok=x.c>m;if(ok)m=x.c;return ok})})();
  function draw(c,w,H){const small=w<520,hh=H*.5,m=small?10:16,A={x:m+26,y:small?76:84,w:w-2*m-30,h:hh-(small?112:124),x0:0,x1:d.T,y0:-100,y1:-40};const a=d.F[st.a-1],b=d.F[st.b-1],dt=Math.abs(b.t-a.t);
   K.text(c,'Між курсорами',m,20,{size:15,color:C.dim});const q=K.text(c,tm(dt,d.u),m,small?52:56,{size:small?31:38,w:700,color:C.ch1});K.text(c,'кадри '+st.a+' і '+st.b,m+q+14,small?52:56,{size:small?17:20});
   K.text(c,'прийнято '+n+' '+K.plural(n,'кадр','кадри','кадрів'),w-m,20,{align:'right',size:15,color:C.dim});if(st.g)K.text(c,'перевірка лічильника увімкнена',w-m,41,{align:'right',size:small?14:16,color:C.ch4});
   const min=d.u==='хв',s=[.5,1,2,5,10,20,30,60,120,300,600,900,1200,1800].find(x=>d.T/x<=(small?5:9)*1)||3600,xt=[];for(let x=0;x<=d.T+.001;x+=s)xt.push(x);const ax=K.axes(c,{...A,xt,yt:[-80,-60],fx:x=>min?K.fmt(x/60,0):K.fmt(x,s<1?1:0),fy:y=>K.fmt(y,0),xl:min?'хвилини':'секунди'});geo={ax,A};K.text(c,'дБм',A.x-7,A.y+6,{align:'right',size:14,color:C.dim});
   for(const [t,p] of noise)K.line(c,ax.X(t),A.y+A.h,ax.X(t),ax.Y(p),'#2f3a43',2);
   const xa=ax.X(a.t),xb=ax.X(b.t);c.fillStyle='#ffd60a1c';c.fillRect(Math.min(xa,xb),A.y,Math.abs(xb-xa),A.h);
   d.F.forEach((x,i)=>{const X=ax.X(x.t),on=i+1===st.a||i+1===st.b,rj=st.g&&!acc[i];c.fillStyle=rj?C.ch3:on?'#fff':C.ch1;c.fillRect(X-(small?2:3),ax.Y(x.s),small?4:6,A.y+A.h-ax.Y(x.s));if(!on)K.text(c,String(x.no),X,ax.Y(x.s)-5,{align:'center',size:15,w:700,color:rj?C.ch3:C.text});
    if(st.g){const y=A.y+A.h-9;K.dot(c,X,y,5,acc[i]?C.ch4:C.ch3,'#000')}});
   K.line(c,xa,A.y-3,xa,A.y+A.h,C.ch2,2);K.line(c,xb,A.y-3,xb,A.y+A.h,C.ch2,2,[5,4]);
   /* номери кадрів під курсорами пишемо поверх ліній */for(const i of new Set([st.a-1,st.b-1])){const x=d.F[i];K.text(c,String(x.no),ax.X(x.t),ax.Y(x.s)-5,{align:'center',size:15,w:700,color:st.g&&!acc[i]?C.ch3:'#fff',halo:6})}
   const nr=Math.abs(xb-xa)<20,sd=xb>=xa;K.tag(c,'1',xa+(nr?sd?-1:1:0),A.y-20,C.ch2,{align:nr?sd?'right':'left':'center',max:w-4,min:2});K.tag(c,'2',xb+(nr?sd?1:-1:0),A.y-20,C.ch2,{align:nr?sd?'left':'right':'center',max:w-4,min:2})}
  const rig=new K.Rig(ctx.host,{title:'Приймач IoT',over:true,tall:true,aria:'Часова шкала прийнятих кадрів',draw,
   keys:[{id:'a',label:'Курсор 1',val:()=>'кадр '+st.a,param:{name:'Кадр під першим курсором',min:1,max:n,step:1,big:3,unit:'',d:0,get:()=>st.a,set:x=>{st.a=x;show()}}},
    {id:'b',label:'Курсор 2',val:()=>'кадр '+st.b,param:{name:'Кадр під другим курсором',min:1,max:n,step:1,big:3,unit:'',d:0,get:()=>st.b,set:x=>{st.b=x;show()}}},
    {id:'pair',label:'Наступна пара',press:()=>{st.f=null;st.a=st.a>=n-1?1:st.a+1;st.b=st.a+1;show()}},
    {id:'guard',label:'Захист',val:()=>st.g?'лічильник':'вимкнено',on:()=>st.g,off:()=>ctx.step!=='defend'&&ctx.step!=='conclude',press:()=>{st.g=!st.g}}],
   record:{label:'Записати',small:'інтервал · R',fn:()=>{if(st.f){const x=d.F[st.a-1].f.find(q=>q[0]===st.f);if(ctx.rows.some(r=>r.k==='f'&&r.name===x[0]&&r.val===x[1]))return rig.toast('Це поле вже записано.');const ok=ctx.add({k:'f',no:st.a,j:d.F[st.a-1].f.indexOf(x),name:x[0],val:x[1]});if(ok){st.f=null;show()}return ok}
     if(st.a===st.b)return rig.toast('Поставте курсори на різні кадри.');const a=Math.min(st.a,st.b),b=Math.max(st.a,st.b);if(ctx.rows.some(r=>r.k==='dt'&&r.a===a&&r.b===b))return rig.toast('Цей інтервал уже записано.');const dt=d.F[b-1].t-d.F[a-1].t;const q={k:'dt',a,b,dt:+dt.toFixed(3)};return ctx.add(q,b-a>1&&!clean(d,q)?'Записано, але між цими кадрами є інші. Період показують сусідні.':clean(d,q)?'':'Записано. Цей інтервал не схожий на період. В аналізі з’ясуєте чому.')}},
   state:q=>{if(!q.rec)return;q.rec.firstChild.textContent=st.f?'Записати поле':'Записати інтервал';q.rec.lastChild.textContent=st.f?st.f+' · R':'між курсорами · R'}});
  rig.over.style.top='50%';rig.over.style.borderTop='2px solid #3b4751';const hd=h('div.pk-h'),tr=h('div.pk-t',{style:'border:0'});rig.over.append(hd,tr);
  function show(){const x=d.F[st.a-1];hd.replaceChildren(h('b','Кадр '+x.no),h('span',tm(x.t,d.u)+', '+K.fmt(x.s,0)+' дБм'));tr.replaceChildren(...x.f.map(q=>h('button',{type:'button','aria-pressed':String(st.f===q[0]),onclick:()=>{st.f=st.f===q[0]?null:q[0];show();rig.refresh()}},h('span',q[0]),h('span.mono',q[1]))));rig&&rig.redraw();rig&&rig.say('Кадр '+x.no+', '+d.cn+' '+x.c+', до другого курсора '+tm(Math.abs(d.F[st.b-1].t-x.t),d.u))}
  K.pointer(rig.canvas,{down:(x,y)=>geo&&y<geo.A.y+geo.A.h+30&&y>geo.A.y-24,move:(x)=>{const t=geo.ax.ix(x);let k=0;d.F.forEach((q,i)=>{if(Math.abs(q.t-t)<Math.abs(d.F[k].t-t))k=i});const p=rig.keys[rig.cur].id==='b'?'b':'a';if(st[p]!==k+1){st[p]=k+1;show();rig.refresh()}},hover:()=>'pointer'});
  show();rig.refresh();return rig}
};
(root.LABS=root.LABS||{})[3]=lab;if(node)module.exports=lab;
})(typeof window==='object'?window:globalThis);
